# Deadlock – Guess The Hero

A browser game where you guess which Deadlock hero is shown on screen. An ExpressJS server serves the game. A small C program, packaged as a Docker image, acts as the **Hero Guesser**: it picks a random hero as its prediction, and the game shows whether that prediction was right.

## Requirements

- Docker (the server calls `docker run`, so the user running Node needs access to the Docker daemon)
- Node.js 18 or later
- For the Kubernetes manifests: `kubectl` plus a cluster (kind, minikube or any other)

## Quick start

```bash
# 1. Build the hero picker image
docker build -t deadlock-checker:latest .

# 2. Try it
docker run --rm deadlock-checker:latest      # prints e.g. "Vindicta"

# 3. Install dependencies and start the website
npm install
npm start                                    # http://localhost:3000
```

## Files in detail

### `checker.c`

- Returns a Hero Name from an array of strings.

### `Dockerfile`

- The docker image necessary for building the docker image.

### `server.js`

| Route | What it does |
|---|---|
| `GET /` and static files | Serves everything in `views/` |
| `GET /api/message` | Runs `docker run --rm --network none <CHECKER_IMAGE>`, waits for it, and returns `{ "message": "<hero>" }`. If the container fails it returns **503** with `{ "message": <last hero>, "error": "..." }` |
| `GET /api/check?guess=<name>` | Hero checker: returns `{ "guess", "hero", "correct": true \| false }`, comparing the guess with the hero last predicted by `/api/message`. Case-insensitive, same rule the game uses for player guesses. Returns **400** if `guess` is missing |

Functions:

- `runChecker()`: runs the container and returns a Promise for the hero name (rejects on a non-zero exit, timeout or empty output).
- `refreshHero()`: calls `runChecker()` and stores the result as the current prediction.
- `sameHero(a, b)`: case-insensitive name comparison (`localeCompare` with `sensitivity: 'accent'`).

The module exports `{ app, runChecker, sameHero }` and only starts listening when run directly (`node server.js`).

### `views/index.js` (front end)

- `NewRoster()`: picks a random hero index, shows its render, resets the round and calls `getStringFromServer()`.
- `getStringFromServer()`: fetches `/api/message` and shows "Hero Guesser: <name>".
- `AddHeroRender(Id)`: loads `heroes.json` and displays the hero image.
- `CheckHero(Id, input, checks)`: checks the player's guess, updates W/L/streak, plays sounds, and marks the Hero Guesser as right (`playAnimBig2`) or wrong (`playAnimFail2`) by comparing the server's pick with `heroes.json` using `==`.
- `hardmode()`: toggles hard mode (one attempt instead of three).
- `PlayAnimTag()`, `StartTimeout()`, `clearTime()`, `PlayMenuMusic()`, `startMainMusic()`, `AddSoundHover()`, `OnClickRetry()`: animation, music and sound helpers.

### `k8s/job.yaml`

A one-off `batch/v1` Job that runs the image once.

```bash
kubectl apply -f k8s/job.yaml
kubectl wait --for=condition=complete job/deadlock-checker --timeout=60s
kubectl logs job/deadlock-checker
```

It runs as non-root with a read-only root filesystem, all capabilities dropped and small CPU/memory limits. `backoffLimit: 2`, a 60 s deadline, and cleanup 10 minutes after it finishes. `imagePullPolicy: IfNotPresent` lets it use a locally loaded image:

```bash
kind load docker-image deadlock-checker:latest        # kind
minikube image load deadlock-checker:latest           # minikube
```

### `k8s/cronjob.yaml`

A `batch/v1` CronJob that runs the same container **every 5 minutes** (`*/5 * * * *`, Europe/Berlin time zone). `concurrencyPolicy: Forbid`, keeps the last 3 successful jobs and 1 failed job.

```bash
kubectl apply -f k8s/cronjob.yaml
kubectl create job --from=cronjob/deadlock-checker-cron manual-run   # trigger now
kubectl logs job/manual-run
```

### `test_c.sh`

Builds the image and checks it:

1. Reads the roster straight from `heroes[]` in `checker.c` and checks for duplicates
2. `docker build` succeeds and the image exists
3. The image runs as a non-root user
4. Runs the container `RUNS` times (1 s apart, because of the `time(NULL)` seed). Each run must exit 0 and print exactly one line that matches a roster name
5. More than one distinct hero shows up across the runs

```bash
./test_c.sh                          # build + test
RUNS=20 ./test_c.sh
SKIP_BUILD=1 CHECKER_IMAGE=my:tag ./test_c.sh
```

### `test_server.sh`

Installs dependencies if needed, builds the image (unless `SKIP_BUILD=1`), starts `server.js` on port 3100 and tests:

- `GET /` serves the game page and `GET /heroes.json` is valid JSON
- `GET /api/message` returns a hero from the `checker.c` roster (4 calls)
- **Hero checker:**
  - the predicted hero → `true`
  - the same name in lowercase → `true`
  - a different hero → `false`
  - an unknown name → `false`
  - no guess → `400`
- With a missing image, `/api/message` returns `503`
- **Front-end consistency:** warns about `checker.c` heroes whose names don't appear exactly in `heroes.json`, because the in-game Hero Guesser can never be marked right for them. With `STRICT=1` this is a failure instead of a warning

The server log is printed if anything fails, and the server is always stopped at the end.

```bash
./test_server.sh
SKIP_BUILD=1 PORT=4000 ./test_server.sh
STRICT=1 ./test_server.sh
```

### `.github/workflows/ci.yml`

Runs on changes to the C, Docker or Kubernetes files:

- **test-checker**: compiles `checker.c` with `-Wall -Wextra -Werror`, then runs `test_c.sh`.
- **test-k8s-job**: builds the image, creates a kind cluster, loads the image, validates `cronjob.yaml` with a server-side dry run, runs `job.yaml`, waits for it to finish and checks that the log output is a roster hero. Prints debug info on failure.

### `.github/workflows/ci-website.yml`

Runs on changes to the server, front end or checker: sets up Node 22, installs dependencies, runs `node --check server.js`, builds the image and runs `test_server.sh`.