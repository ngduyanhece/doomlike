'use strict';

/** Apply direct damage to any health-bearing actor. Returns damage dealt. */
function damage(target, amount) {
  if (!target || typeof target !== 'object') throw new TypeError('A damage target is required');
  if (!Number.isFinite(amount) || amount < 0) throw new TypeError('Damage must be a non-negative finite number');
  if (typeof target.takeDamage === 'function') return target.takeDamage(amount);

  const healthKey = Object.prototype.hasOwnProperty.call(target, 'health') ? 'health' : 'hp';
  if (!Number.isFinite(target[healthKey])) throw new TypeError('Target must have a numeric health or hp value');
  const dealt = Math.min(target[healthKey], amount);
  target[healthKey] -= dealt;
  return dealt;
}

function isAlive(actor) {
  if (!actor || typeof actor !== 'object') return false;
  const health = Object.prototype.hasOwnProperty.call(actor, 'health') ? actor.health : actor.hp;
  return Number.isFinite(health) ? health > 0 : true;
}

module.exports = { damage, isAlive };
