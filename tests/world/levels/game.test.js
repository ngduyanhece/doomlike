import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, loadLevel, move } from '../../../src/world/levels/game.js';

test('loads the first playable level', () => {
  const game = createGame();
  assert.equal(game.level.name, 'Arrival Bay');
  assert.equal(game.status, 'playing');
});

test('key unlocks a level exit and advances progression', () => {
  const game = createGame(); loadLevel(game, 1);
  game.player = { x: 7, y: 1 }; move(game, 1, 0);
  assert.equal(game.hasKey, true);
  game.player = { x: 10, y: 4 }; move(game, 0, 1);
  assert.equal(game.level.name, 'Escape Shaft');
});

test('enemy damage can produce a lose state', () => {
  const game = createGame(); game.hp = 1; game.player = { x: 5, y: 3 }; move(game, 1, 0);
  assert.equal(game.status, 'lost');
});

test('leaving the final map produces a win state', () => {
  const game = createGame(); loadLevel(game, 2); game.hasKey = true; game.player = { x: 10, y: 2 };
  move(game, 0, -1); assert.equal(game.status, 'won');
});
