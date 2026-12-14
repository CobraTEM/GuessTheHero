#!/usr/bin/env bash
# test_c.sh - builds the checker Docker image and verifies that every run
# prints exactly one Deadlock hero name taken from the heroes[] array in checker.c.
#
# Usage:   ./test_c.sh
# Env:     CHECKER_IMAGE  image tag to build/test   (default: deadlock-checker:latest)
#          RUNS           number of container runs  (default: 10)
#          SKIP_BUILD=1   test an existing image instead of building it
set -euo pipefail

cd "$(dirname "$0")"

IMAGE="${CHECKER_IMAGE:-deadlock-checker:latest}"
RUNS="${RUNS:-10}"
SKIP_BUILD="${SKIP_BUILD:-0}"

pass=0
fail=0
ok()  { echo "  PASS  $*"; pass=$((pass + 1)); }
bad() { echo "  FAIL  $*"; fail=$((fail + 1)); }

in_roster() {
  local name="$1" h
  for h in "${ROSTER[@]}"; do
    [[ "$h" == "$name" ]] && return 0
  done
  return 1
}

echo "== Deadlock checker image tests =="

# 1. Read the roster straight from checker.c (strings between "heroes[] = {" and "};")
mapfile -t ROSTER < <(sed -n '/heroes\[\] *= *{/,/};/p' checker.c | grep -o '"[^"]*"' | tr -d '"')
if (( ${#ROSTER[@]} > 0 )); then
  ok "roster parsed from checker.c (${#ROSTER[@]} heroes)"
else
  bad "could not parse any heroes from checker.c"
  exit 1
fi

dupes=$(printf '%s\n' "${ROSTER[@]}" | sort | uniq -d)
if [[ -z "$dupes" ]]; then ok "roster has no duplicate names"; else bad "duplicate names in roster: $dupes"; fi

# 2. Build the image
if [[ "$SKIP_BUILD" != "1" ]]; then
  if docker build -q -t "$IMAGE" . > /dev/null; then
    ok "docker build -t $IMAGE"
  else
    bad "docker build failed"
    exit 1
  fi
fi

if docker image inspect "$IMAGE" > /dev/null 2>&1; then
  ok "image $IMAGE exists"
else
  bad "image $IMAGE not found"
  exit 1
fi

# 3. Image runs as a non-root user
user=$(docker image inspect --format '{{.Config.User}}' "$IMAGE")
if [[ -n "$user" && "$user" != "0" && "$user" != root* ]]; then
  ok "image runs as non-root user ($user)"
else
  bad "image runs as root (User='$user')"
fi

# 4. Run the container several times; each output must be one roster name.
#    The program seeds rand() with time(NULL), so sleep 1s between runs to get a new seed.
declare -A seen=()
for ((i = 1; i <= RUNS; i++)); do
  set +e
  out=$(docker run --rm --network none "$IMAGE")
  code=$?
  set -e

  if (( code != 0 )); then
    bad "run $i: exit code $code"
  elif [[ -z "$out" ]]; then
    bad "run $i: empty output"
  elif [[ "$out" == *$'\n'* ]]; then
    bad "run $i: printed more than one line: $(printf '%q' "$out")"
  elif in_roster "$out"; then
    ok "run $i: '$out' is a Deadlock hero"
    seen["$out"]=1
  else
    bad "run $i: '$out' is NOT in the checker.c roster"
  fi
  (( i < RUNS )) && sleep 1
done

# 5. Randomness sanity check: more than one distinct hero across the runs
if (( RUNS > 1 && ${#seen[@]} > 0 )); then
  if (( ${#seen[@]} > 1 )); then
    ok "output varies between runs (${#seen[@]} distinct heroes in $RUNS runs)"
  else
    bad "same hero printed on every run (${!seen[*]}) - is the seed changing?"
  fi
fi

echo
echo "Result: $pass passed, $fail failed"
(( fail == 0 ))
