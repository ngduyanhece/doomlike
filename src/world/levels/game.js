import { getLevel, levels } from './index.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createGame() {
  const game = { levelIndex: 0, status: 'playing', hp: 5, ammo: 8, hasKey: false };
  loadLevel(game, 0);
  return game;
}

export function loadLevel(game, index) {
  const level = getLevel(index);
  if (!level) { game.status = 'won'; return game; }
  game.levelIndex = index; game.level = clone(level); game.player = clone(level.player);
  game.hasKey = false; game.status = 'playing';
  return game;
}

export function move(game, dx, dy) {
  if (game.status !== 'playing') return game;
  const next = { x: game.player.x + dx, y: game.player.y + dy };
  if (game.level.rows[next.y]?.[next.x] === '#' || !game.level.rows[next.y]) return game;
  game.player = next;
  const pickup = game.level.pickups.find((p) => p.x === next.x && p.y === next.y && !p.taken);
  if (pickup) { pickup.taken = true; pickup.type === 'key' ? game.hasKey = true : game.ammo += pickup.amount; }
  const enemy = game.level.enemies.find((e) => e.x === next.x && e.y === next.y && !e.dead);
  if (enemy) { game.hp -= enemy.damage; enemy.dead = true; if (game.hp <= 0) game.status = 'lost'; }
  if (next.x === game.level.exit.x && next.y === game.level.exit.y && (!game.level.exit.locked || game.hasKey)) loadLevel(game, game.levelIndex + 1);
  return game;
}

export function shoot(game) {
  if (game.status === 'playing' && game.ammo > 0) game.ammo -= 1;
  return game;
}

export function objectiveText(game) {
  if (game.status === 'won') return 'All sectors clear.';
  if (game.status === 'lost') return 'Signal lost.';
  return game.level.exit.locked && !game.hasKey ? 'Find the key to unlock the lift.' : game.level.objective;
}

export { levels };
