const express = require('express');
const { execFile } = require('child_process');
const path = require('path');
const app = express();
const PORT = 3000;

let hero = "Guessing!";

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'views')));

app.get('/', (req, res) => {
 GetHero(req, res);
});

app.get('/api/message', (req, res) => {
   execFile('./checker', (error, stdout, stderr) => {
      hero = stdout;
      console.log(hero);
   });
  res.json({message: hero}); // Sending as JSON is best practice
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});