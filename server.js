const express = require('express');
const { execFile } = require('child_process');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// The hero picker now runs as a Docker container instead of the local ./checker binary.
const CHECKER_IMAGE = process.env.CHECKER_IMAGE || 'deadlock-checker:latest';
const DOCKER_BIN = process.env.DOCKER_BIN || 'docker'; // e.g. "podman"
const CHECKER_TIMEOUT_MS = Number(process.env.CHECKER_TIMEOUT_MS) || 20000;

let hero = 'Guessing!';

app.use(express.static(path.join(__dirname, 'views')));

// Run the checker container once and resolve with the hero name it prints.
function runChecker() {
  return new Promise((resolve, reject) => {
    execFile(
      DOCKER_BIN,
      ['run', '--rm', '--network', 'none', CHECKER_IMAGE],
      { timeout: CHECKER_TIMEOUT_MS },
      (error, stdout, stderr) => {
        if (error) {
          return reject(new Error((stderr || '').trim() || error.message));
        }
        const name = stdout.trim();
        if (!name) {
          return reject(new Error('checker container printed nothing'));
        }
        resolve(name);
      }
    );
  });
}

async function refreshHero() {
  hero = await runChecker();
  console.log(`Hero Guesser picked: ${hero}`);
  return hero;
}

// Same comparison the front end uses for player guesses (case-insensitive, accent-sensitive).
function sameHero(a, b) {
  return a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;
}

// New hero prediction. Waits for the container so the response holds the fresh pick
// (the old version answered before ./checker had finished, returning the previous hero).
app.get('/api/message', async (req, res) => {
  try {
    res.json({ message: await refreshHero() });
  } catch (err) {
    console.error(`Checker container failed: ${err.message}`);
    res.status(503).json({ message: hero, error: 'checker container failed' });
  }
});

// Hero checker: is `guess` the hero the server last predicted?
//   GET /api/check?guess=Haze  ->  { guess, hero, correct: true|false }
app.get('/api/check', (req, res) => {
  const guess = typeof req.query.guess === 'string' ? req.query.guess.trim() : '';
  if (!guess) {
    return res.status(400).json({ error: 'guess query parameter is required' });
  }
  res.json({ guess, hero, correct: sameHero(guess, hero) });
});

if (require.main === module) {
  refreshHero().catch((err) => console.error(`Initial checker run failed: ${err.message}`));
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Using checker image: ${CHECKER_IMAGE}`);
  });
}

module.exports = { app, runChecker, sameHero };
