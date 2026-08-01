import test from 'node:test';
import assert from 'node:assert/strict';
import { createMap } from '../../world/map/index.js';
import { Player, createPlayerLoop } from './index.js';

function map(cells) { return createMap({ width: cells[0].length, height: cells.length, cells }); }

test('a player stops before a solid wall, even for a large update', () => {
  const player = new Player({ map: map([[1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 1, 1]]), x: 1.5, y: 1.5, speed: 10 });
  player.update(1000, { forward: true });
  assert.ok(player.x <= 1.8 + 1e-9);
  assert.equal(player.y, 1.5);
});

test('a player moves freely according to its facing direction', () => {
  const player = new Player({ map: map([[1, 1, 1, 1, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1]]), x: 1.5, y: 1.5, speed: 2 });
  player.update(500, { forward: true });
  assert.ok(Math.abs(player.x - 2.5) < 1e-9);
  assert.ok(Math.abs(player.y - 1.5) < 1e-9);
});

test('diagonal movement slides along an unblocked wall axis', () => {
  const player = new Player({ map: map([[1, 1, 1, 1, 1], [1, 0, 1, 0, 1], [1, 0, 1, 0, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1]]), x: 1.5, y: 1.5, speed: 2, angle: Math.PI / 4 });
  player.update(500, { forward: true });
  assert.ok(player.x <= 1.8 + 1e-9, `x was ${player.x}`);
  assert.ok(player.y > 2.0, `y was ${player.y}`);
});

test('a player can be driven by an EngineLoop', () => {
  const player = new Player({ map: map([[1, 1, 1, 1, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1]]), x: 1.5, y: 1.5, speed: 1 });
  player.setInput({ forward: true });
  createPlayerLoop(player, { timestep: 100 }).advanceTicks(2);
  assert.ok(Math.abs(player.x - 1.7) < 1e-9);
});
