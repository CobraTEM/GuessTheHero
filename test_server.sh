#!/usr/bin/env bash
# test_server.sh - starts server.js and tests the website and the hero checker
# (whether a guess against the server's Hero Guesser comes back true or false).
#
# Usage:   ./test_server.sh
# Env:     PORT           port for the test server       (default: 3100)
#          CHECKER_IMAGE  checker image the server runs  (default: deadlock-checker:latest)
#          SKIP_BUILD=1   don't build the checker image (use an existing one)
#          STRICT=1       fail (instead of warn) when heroes.json names don't match checker.c
set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-3100}"
BAD_PORT=$((PORT + 1))
BASE="http://localhost:$PORT"
export CHECKER_IMAGE="${CHECKER_IMAGE:-deadlock-checker:latest}"
SKIP_BUILD="${SKIP_BUILD:-0}"
STRICT="${STRICT:-0}"

TMP=$(mktemp -d)
BODY="$TMP/body"
LOG="$TMP/server.log"
SERVER_PID=""
BAD_PID=""

pass=0
fail=0
warn=0
ok()   { echo "  PASS  $*"; pass=$((pass + 1)); }
bad()  { echo "  FAIL  $*"; fail=$((fail + 1)); }
note() { echo "  WARN  $*"; warn=$((warn + 1)); }

cleanup() {
  [[ -n "$SERVER_PID" ]] && kill "$SERVER_PID" 2> /dev/null || true
  [[ -n "$BAD_PID" ]] && kill "$BAD_PID" 2> /dev/null || true
  if (( fail > 0 )) && [[ -f "$LOG" ]]; then
    echo; echo "---- server log ----"; cat "$LOG"
  fi
  rm -rf "$TMP"
}
trap cleanup EXIT

# req URL [curl args...]  -> prints HTTP status, body saved to $BODY
req() {
  local url="$1"; shift
  curl -s -o "$BODY" -w '%{http_code}' "$@" "$url" || echo "000"
}

# json KEY -> prints the value of KEY from the JSON in $BODY
json() {
  node -e '
    const o = JSON.parse(require("fs").readFileSync(process.argv[2], "utf8"));
    const v = o[process.argv[1]];
    process.stdout.write(v === undefined ? "" : String(v));
  ' "$1" "$BODY"
}

# check GUESS -> calls /api/check with a URL-encoded guess; prints HTTP status
check() { req "$BASE/api/check" -G --data-urlencode "guess=$1"; }

in_roster() {
  local name="$1" h
  for h in "${ROSTER[@]}"; do [[ "$h" == "$name" ]] && return 0; done
  return 1
}

wait_for() {
  local url="$1" pid="$2" i
  for ((i = 0; i < 60; i++)); do
    curl -s -o /dev/null "$url" && return 0
    kill -0 "$pid" 2> /dev/null || return 1
    sleep 0.5
  done
  return 1
}

echo "== Deadlock server tests =="

for cmd in node curl docker; do
  command -v "$cmd" > /dev/null || { echo "missing required command: $cmd"; exit 1; }
done

mapfile -t ROSTER < <(sed -n '/heroes\[\] *= *{/,/};/p' checker.c | grep -o '"[^"]*"' | tr -d '"')
(( ${#ROSTER[@]} > 0 )) || { echo "could not read the hero roster from checker.c"; exit 1; }

# ---- Setup -----------------------------------------------------------------
if [[ "$SKIP_BUILD" != "1" ]]; then
  docker build -q -t "$CHECKER_IMAGE" . > /dev/null
fi
docker image inspect "$CHECKER_IMAGE" > /dev/null 2>&1 \
  || { echo "checker image $CHECKER_IMAGE not found (build it or unset SKIP_BUILD)"; exit 1; }

if [[ ! -d node_modules/express ]]; then
  npm install --no-audit --no-fund --silent
fi

PORT="$PORT" node server.js > "$LOG" 2>&1 &
SERVER_PID=$!
if wait_for "$BASE/api/check?guess=ping" "$SERVER_PID"; then
  ok "server started on port $PORT"
else
  bad "server did not start"
  exit 1
fi

# ---- Static website -------------------------------------------------------
if [[ -f views/index.html ]]; then
  status=$(req "$BASE/")
  if [[ "$status" == 200 ]] && grep -q "Guess The Hero" "$BODY"; then
    ok "GET / serves the game page"
  else
    bad "GET / returned $status or the page is missing 'Guess The Hero'"
  fi
fi

if [[ -f views/heroes.json ]]; then
  status=$(req "$BASE/heroes.json")
  if [[ "$status" == 200 ]] && node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]))' "$BODY" 2> /dev/null; then
    ok "GET /heroes.json returns valid JSON"
  else
    bad "GET /heroes.json returned $status or invalid JSON"
  fi
fi

# ---- /api/message: Hero Guesser prediction from the Docker container -----------
status=$(req "$BASE/api/message")
HERO=$(json message 2> /dev/null || true)
if [[ "$status" == 200 ]] && in_roster "$HERO"; then
  ok "GET /api/message -> '$HERO' (a valid hero)"
else
  bad "GET /api/message returned $status with message '$HERO'"
fi

all_valid=1
for ((i = 1; i <= 3; i++)); do
  sleep 1 # checker seeds with time(NULL)
  status=$(req "$BASE/api/message")
  m=$(json message 2> /dev/null || true)
  if [[ "$status" != 200 ]] || ! in_roster "$m"; then
    all_valid=0
    bad "repeat call $i to /api/message returned $status '$m'"
  fi
done
(( all_valid )) && ok "3 more calls to /api/message all returned valid heroes"
HERO=$(json message 2> /dev/null || true) # latest pick is what /api/check compares against

# ---- /api/check: hero checker returns true / false -----------------------------
status=$(check "$HERO")
if [[ "$status" == 200 && "$(json correct)" == "true" && "$(json hero)" == "$HERO" ]]; then
  ok "check '$HERO' (the predicted hero) -> true"
else
  bad "check '$HERO' expected true, got $status $(cat "$BODY")"
fi

lower=$(printf '%s' "$HERO" | tr '[:upper:]' '[:lower:]')
status=$(check "$lower")
if [[ "$status" == 200 && "$(json correct)" == "true" ]]; then
  ok "check '$lower' (different case) -> true"
else
  bad "check '$lower' expected true, got $status $(cat "$BODY")"
fi

other=""
for h in "${ROSTER[@]}"; do [[ "$h" != "$HERO" ]] && { other="$h"; break; }; done
status=$(check "$other")
if [[ "$status" == 200 && "$(json correct)" == "false" ]]; then
  ok "check '$other' (a different hero) -> false"
else
  bad "check '$other' expected false, got $status $(cat "$BODY")"
fi

status=$(check "Definitely Not A Hero")
if [[ "$status" == 200 && "$(json correct)" == "false" ]]; then
  ok "check 'Definitely Not A Hero' -> false"
else
  bad "check with an unknown name expected false, got $status $(cat "$BODY")"
fi

status=$(req "$BASE/api/check")
if [[ "$status" == 400 ]]; then
  ok "check with no guess -> 400"
else
  bad "check with no guess expected 400, got $status"
fi

# ---- Error handling: checker image missing ------------------------------------
PORT="$BAD_PORT" CHECKER_IMAGE="deadlock-checker-missing:does-not-exist" \
  node server.js > "$TMP/bad.log" 2>&1 &
BAD_PID=$!
if wait_for "http://localhost:$BAD_PORT/api/check?guess=ping" "$BAD_PID"; then
  status=$(req "http://localhost:$BAD_PORT/api/message")
  if [[ "$status" == 503 && -n "$(json error)" ]]; then
    ok "missing checker image -> /api/message returns 503 with an error"
  else
    bad "missing checker image: expected 503, got $status $(cat "$BODY")"
  fi
else
  bad "second server (missing image) did not start"
fi

# ---- Front-end consistency: can the Hero Guesser ever be true for each hero? ----
# index.js compares the server's pick to heroes.json names with ==, so a name that
# isn't spelled the same in both files can never be counted as a correct guess.
if [[ -f views/heroes.json ]]; then
  mapfile -t MISSING < <(node -e '
    const names = new Set(require("./views/heroes.json").map(h => h.name));
    for (const r of process.argv.slice(1)) if (!names.has(r)) console.log(r);
  ' "${ROSTER[@]}")
  if (( ${#MISSING[@]} == 0 )); then
    ok "every checker.c hero has a matching name in heroes.json"
  else
    msg="${#MISSING[@]} checker.c heroes have no exact match in heroes.json (guesser can never be true): $(IFS=,; echo "${MISSING[*]}")"
    if [[ "$STRICT" == "1" ]]; then bad "$msg"; else note "$msg"; fi
  fi
fi

echo
echo "Result: $pass passed, $fail failed, $warn warnings"
(( fail == 0 ))
