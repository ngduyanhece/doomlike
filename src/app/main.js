import { createGame, move, shoot } from '../world/levels/game.js';
import { renderHud, renderOverlay } from '../world/levels/hud/index.js';
import { startLoop } from '../engine/loop/index.js';

const canvas = document.querySelector('#game'); const ctx = canvas.getContext('2d');
const hud = document.querySelector('#hud'); const overlay = document.querySelector('#overlay'); let game = createGame();
const keys = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
addEventListener('keydown', (event) => { const direction = keys[event.key]; if (direction) { event.preventDefault(); move(game, ...direction); } if (event.key === ' ') shoot(game); if (event.key.toLowerCase() === 'r') game = createGame(); });
function render() {
  const level = game.level; const size = 48; ctx.fillStyle = '#161b24'; ctx.fillRect(0, 0, 640, 480);
  level.rows.forEach((row, y) => [...row].forEach((cell, x) => { ctx.fillStyle = cell === '#' ? '#48515e' : '#222a35'; ctx.fillRect(x * size + 32, y * size + 72, size - 2, size - 2); }));
  const dot = (item, color) => { ctx.fillStyle = color; ctx.fillRect(item.x * size + 44, item.y * size + 84, 24, 24); };
  level.pickups.filter((p) => !p.taken).forEach((p) => dot(p, p.type === 'key' ? '#f3c43b' : '#55c7ed'));
  level.enemies.filter((e) => !e.dead).forEach((e) => dot(e, '#d95757')); dot(level.exit, level.exit.locked && !game.hasKey ? '#8a4f9f' : '#e88636'); dot(game.player, '#dce8f5');
  renderHud(game, hud); renderOverlay(game, overlay);
}
startLoop(() => {}, render);
