'use strict';

const { damage, isAlive } = require('../combat');

const State = Object.freeze({
  IDLE: 'idle',
  CHASE: 'chase',
  ATTACK: 'attack',
});

function cellOf(actor) {
  if (!actor || !Number.isFinite(actor.x) || !Number.isFinite(actor.y)) {
    throw new TypeError('Actors need finite x and y coordinates');
  }
  return { x: Math.floor(actor.x), y: Math.floor(actor.y) };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Grid line of sight using a supercover traversal. At a diagonal corner both
 * adjacent cells are examined, so a ray cannot see through the corner of a wall.
 */
function hasLineOfSight(map, from, to) {
  if (!map || typeof map.isSolid !== 'function') throw new TypeError('A map with isSolid(x, y) is required');
  let { x, y } = cellOf(from);
  const end = cellOf(to);
  if (map.isSolid(x, y) || map.isSolid(end.x, end.y)) return false;

  const dx = Math.abs(end.x - x);
  const dy = Math.abs(end.y - y);
  const sx = Math.sign(end.x - x);
  const sy = Math.sign(end.y - y);
  let ix = 0;
  let iy = 0;

  while (ix < dx || iy < dy) {
    const decision = (1 + 2 * ix) * dy - (1 + 2 * iy) * dx;
    if (decision === 0) {
      // The line crosses a corner: either wall should occlude it.
      if (map.isSolid(x + sx, y) || map.isSolid(x, y + sy)) return false;
      x += sx;
      y += sy;
      ix += 1;
      iy += 1;
    } else if (decision < 0) {
      x += sx;
      ix += 1;
    } else {
      y += sy;
      iy += 1;
    }
    if (map.isSolid(x, y)) return false;
  }
  return true;
}

/** Returns the first cardinal grid step of a shortest unblocked route, or null. */
function nextStepTowards(map, from, to) {
  const start = cellOf(from);
  const goal = cellOf(to);
  if (map.isSolid(start.x, start.y) || map.isSolid(goal.x, goal.y)) return null;
  if (start.x === goal.x && start.y === goal.y) return null;

  const key = (p) => `${p.x},${p.y}`;
  const queue = [start];
  const previous = new Map([[key(start), null]]);
  const directions = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];

  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    if (current.x === goal.x && current.y === goal.y) break;
    for (const direction of directions) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const nextKey = key(next);
      if (!map.isSolid(next.x, next.y) && !previous.has(nextKey)) {
        previous.set(nextKey, current);
        queue.push(next);
      }
    }
  }
  if (!previous.has(key(goal))) return null;
  let step = goal;
  while (true) {
    const parent = previous.get(key(step));
    if (parent.x === start.x && parent.y === start.y) return step;
    step = parent;
  }
}

class EnemyAI {
  constructor({ attackRange = 1.5, attackDamage = 10 } = {}) {
    if (!Number.isFinite(attackRange) || attackRange < 0) throw new TypeError('attackRange must be non-negative');
    if (!Number.isFinite(attackDamage) || attackDamage < 0) throw new TypeError('attackDamage must be non-negative');
    this.attackRange = attackRange;
    this.attackDamage = attackDamage;
  }

  update(enemy, player, map) {
    if (!enemy || typeof enemy !== 'object') throw new TypeError('An enemy is required');
    cellOf(enemy);
    cellOf(player);
    const visible = isAlive(player) && hasLineOfSight(map, enemy, player);
    const inRange = distance(enemy, player) <= this.attackRange;

    if (!visible) {
      enemy.aiState = State.IDLE;
      return { state: State.IDLE, moved: false, damage: 0 };
    }
    if (inRange) {
      enemy.aiState = State.ATTACK;
      const dealt = damage(player, this.attackDamage);
      return { state: State.ATTACK, moved: false, damage: dealt };
    }

    enemy.aiState = State.CHASE;
    const step = nextStepTowards(map, enemy, player);
    if (!step) return { state: State.CHASE, moved: false, damage: 0 };
    enemy.x = step.x;
    enemy.y = step.y;
    return { state: State.CHASE, moved: true, damage: 0 };
  }
}

function updateEnemyAI(enemy, player, map, options) {
  return new EnemyAI(options).update(enemy, player, map);
}

module.exports = { State, EnemyAI, hasLineOfSight, nextStepTowards, updateEnemyAI };
