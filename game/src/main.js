// EMBER CUP — bootstrap: canvas setup, the 60fps loop, keyboard shortcuts,
// and the test hooks the headless playtest uses (window.__soccer).
import { Game } from './game.js';
import { applyShot } from './shots.js';
import { VIEW } from './config.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const game = new Game(canvas);
window.__soccer = game;
window.__ready = true;
window.__error = null;

window.addEventListener('error', (e) => { window.__error = String(e.message || e.error); });

// Keyboard shortcuts that live outside the per-frame input polling.
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  game.sound.unlock();
  game.handleKey(e.code);
});

const params = new URLSearchParams(location.search);
const staged = applyShot(game, params);
if (staged) game.input.clearVirtual();

// Fixed-step loop: the match advances in 1/60s steps so play is identical
// at any display refresh rate.
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  try {
    let elapsed = now - last;
    last = now;
    if (elapsed > 250) elapsed = 250; // tab was hidden; don't spiral
    acc += elapsed;
    let n = 0;
    while (acc >= STEP && n < 5) {
      game.step(STEP);
      game.input.endFrame();
      acc -= STEP;
      n++;
    }
    if (n === 5) acc = 0;
    game.renderer.draw(game);
  } catch (err) {
    window.__error = String(err && err.message || err);
  }
}
requestAnimationFrame(frame);
