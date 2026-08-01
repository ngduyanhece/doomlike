'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { GridMap } = require('../../../src/world/map');
const { EnemyAI, State, hasLineOfSight, nextStepTowards } = require('../../../src/gameplay/ai');

test('line of sight is blocked by a solid grid cell', () => {
  const map = GridMap.fromRows(['.....', '..#..', '.....']);
  assert.equal(hasLineOfSight(map, { x: 0, y: 1 }, { x: 4, y: 1 }), false);
  assert.equal(hasLineOfSight(map, { x: 0, y: 0 }, { x: 4, y: 0 }), true);
});

test('enemy progresses idle, chase, attack, then returns idle when player is lost', () => {
  const map = GridMap.fromRows(['.....']);
  const enemy = { x: 0, y: 0, aiState: State.IDLE };
  const player = { x: 3, y: 0, health: 25 };
  const ai = new EnemyAI({ attackRange: 1.5, attackDamage: 7 });

  assert.equal(ai.update(enemy, player, map).state, State.CHASE);
  assert.deepEqual({ x: enemy.x, y: enemy.y }, { x: 1, y: 0 });
  assert.equal(ai.update(enemy, player, map).state, State.CHASE);
  assert.equal(ai.update(enemy, player, map).state, State.ATTACK);
  assert.equal(player.health, 18);

  map.setSolid(2, 0);
  assert.equal(ai.update(enemy, player, map).state, State.IDLE);
});

test('blocked chase path routes around a solid cell and never enters a wall', () => {
  const map = GridMap.fromRows(['.....', '.#...', '.....']);
  const enemy = { x: 0, y: 1 };
  const player = { x: 4, y: 1 };

  const step = nextStepTowards(map, enemy, player);
  assert.notDeepEqual(step, { x: 1, y: 1 });
  assert.deepEqual(step, { x: 0, y: 2 });
  assert.equal(map.isSolid(step.x, step.y), false);
});
