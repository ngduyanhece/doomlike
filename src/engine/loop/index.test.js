'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EngineLoop } = require('./index');

test('a headless loop can advance a deterministic number of ticks', () => {
  let updates = 0;
  const loop = new EngineLoop({ timestep: 20, update: () => { updates += 1; } });

  assert.doesNotThrow(() => loop.advanceTicks(5));
  assert.equal(updates, 5);
  assert.equal(loop.tickCount, 5);
});

test('pausing prevents updates', () => {
  let updates = 0;
  const loop = new EngineLoop({ timestep: 10, update: () => { updates += 1; } });

  loop.pause().advanceTicks(3);
  assert.equal(updates, 0);
  loop.resume().advanceTicks(2);
  assert.equal(updates, 2);
});

