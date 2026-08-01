import test from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../../engine/player/index.js';
import { EntityList } from '../../render/sprites/index.js';
import { CombatSystem } from './index.js';

function openMap() {
  return { getCell: (x, y) => (x >= 0 && y >= 0 && x < 10 && y < 10 ? 0 : undefined), isSolid: () => false };
}

function game(options = {}) {
  const { player: playerOptions, ...combatOptions } = options;
  const map = openMap();
  const player = new Player({ map, x: 1.5, y: 1.5, angle: 0, ...playerOptions });
  return new CombatSystem({ player, map, entities: new EntityList(), cooldown: 100, damage: 25, ...combatOptions });
}

test('hits a stationary enemy in the player aim line', () => {
  const combat = game({ ammo: 2 });
  const enemy = combat.addEnemy({ x: 3.5, y: 1.5, hp: 50 });

  const result = combat.fire();

  assert.equal(result.fired, true);
  assert.equal(result.hit, true);
  assert.equal(enemy.hp, 25);
  assert.equal(combat.ammo, 1);
});

test('a shot misses an enemy outside its aim line but still costs ammo', () => {
  const combat = game({ ammo: 1 });
  const enemy = combat.addEnemy({ x: 3.5, y: 3.5 });

  const result = combat.fire();

  assert.deepEqual({ fired: result.fired, hit: result.hit }, { fired: true, hit: false });
  assert.equal(enemy.hp, 100);
  assert.equal(combat.ammo, 0);
});

test('cannot fire without ammunition', () => {
  const combat = game({ ammo: 0 });

  assert.deepEqual(combat.fire(), { fired: false, hit: false, reason: 'empty' });
});

test('lethal damage marks the target dead and removes it from active sprites', () => {
  const combat = game({ ammo: 1, damage: 100 });
  const enemy = combat.addEnemy({ x: 3.5, y: 1.5, hp: 100 });

  const result = combat.fire();

  assert.equal(result.killed, true);
  assert.equal(enemy.dead, true);
  assert.equal(combat.entities.active.includes(enemy), false);
});

test('contact attack reduces player hp', () => {
  const combat = game({ player: { hp: 100 } });
  combat.addEnemy({ x: 1.8, y: 1.5, contactDamage: 20 });

  combat.update(16);

  assert.equal(combat.player.hp, 80);
});
