// Warung Senja — bootstrap: wire the canvas to the game, map clicks,
// keyboard, and apply ?shot= states for screenshots.
import { createGame } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const game = createGame(canvas);
window.__game = game;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

canvas.addEventListener('click', (ev) => {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * (canvas.width / r.width);
  const y = (ev.clientY - r.top) * (canvas.height / r.height);
  game.click(x, y);
});

window.addEventListener('keydown', (ev) => {
  game.key(ev.key);
});

game.start();
