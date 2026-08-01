import { ENTITY_KINDS, EntityList } from '../../render/sprites/index.js';

const DEFAULT_RANGE = 8;
const DEFAULT_DAMAGE = 25;
const DEFAULT_COOLDOWN = 250;

/**
 * A small, deterministic hitscan combat system. Enemies remain ordinary
 * render entities, so a defeated enemy naturally disappears from sprites.
 */
export class CombatSystem {
  constructor({ player, entities = new EntityList(), map = player?.map, ammo = 12, range = DEFAULT_RANGE,
    damage = DEFAULT_DAMAGE, cooldown = DEFAULT_COOLDOWN } = {}) {
    if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y) || !Number.isFinite(player.angle)) {
      throw new TypeError('CombatSystem requires a player with x, y, and angle.');
    }
    if (!(entities instanceof EntityList)) throw new TypeError('CombatSystem entities must be an EntityList.');
    for (const [name, value] of Object.entries({ ammo, range, damage, cooldown })) {
      if (!Number.isFinite(value) || value < 0) throw new RangeError(`Combat ${name} must be a non-negative finite number.`);
    }
    if (range <= 0 || damage <= 0 || cooldown <= 0) throw new RangeError('Combat range, damage, and cooldown must be greater than zero.');
    this.player = player;
    this.entities = entities;
    this.map = map;
    this.ammo = ammo;
    this.range = range;
    this.damage = damage;
    this.cooldown = cooldown;
    this.cooldownRemaining = 0;
    this._enemyId = 0;
  }

  get enemies() { return this.entities.entities.filter((entity) => entity.kind === ENTITY_KINDS.ENEMY); }

  addEnemy({ id = `enemy-${this._enemyId++}`, x, y, hp = 100, maxHp = hp, radius, contactDamage = 0, attackCooldown = 1000 } = {}) {
    if (!Number.isFinite(contactDamage) || contactDamage < 0 || !Number.isFinite(attackCooldown) || attackCooldown <= 0) {
      throw new RangeError('Enemy contactDamage must be non-negative and attackCooldown must be positive.');
    }
    const enemy = this.entities.add({ id, x, y, kind: ENTITY_KINDS.ENEMY, hp, maxHp, radius });
    enemy.contactDamage = contactDamage;
    enemy.attackCooldown = attackCooldown;
    enemy.attackRemaining = 0;
    return enemy;
  }

  /** Attempt one shot. A shot spends ammo even when no enemy is hit. */
  fire() {
    if (this.cooldownRemaining > 0 || this.ammo <= 0 || this.player.hp === 0) return { fired: false, hit: false, reason: this.ammo <= 0 ? 'empty' : 'cooldown' };
    this.ammo -= 1;
    this.cooldownRemaining = this.cooldown;
    const target = this._targetInSight();
    if (!target) return { fired: true, hit: false, target: null };
    target.hp = Math.max(0, target.hp - this.damage);
    if (target.hp === 0) target.dead = true;
    return { fired: true, hit: true, target, killed: target.dead };
  }

  /** Advance cooldowns, fire while fire input is held, and apply contact attacks. */
  update(timestep, input = {}) {
    if (!Number.isFinite(timestep) || timestep < 0) throw new RangeError('Combat timestep must be a non-negative number of milliseconds.');
    this.cooldownRemaining = Math.max(0, this.cooldownRemaining - timestep);
    const shot = input.fire ? this.fire() : null;
    this._updateContactAttacks(timestep);
    return shot;
  }

  _targetInSight() {
    const dx = Math.cos(this.player.angle);
    const dy = Math.sin(this.player.angle);
    let closest = null;
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const ex = enemy.x - this.player.x;
      const ey = enemy.y - this.player.y;
      const along = ex * dx + ey * dy;
      if (along < 0 || along > this.range) continue;
      const across = Math.abs(ex * dy - ey * dx);
      if (across > enemy.radius || this._wallBefore(along, dx, dy)) continue;
      if (!closest || along < closest.along) closest = { enemy, along };
    }
    return closest?.enemy ?? null;
  }

  _wallBefore(distance, dx, dy) {
    if (!this.map || typeof this.map.getCell !== 'function') return false;
    // Fine steps keep this intentionally simple and deterministic for short hitscan range.
    for (let travelled = 0.05; travelled < distance; travelled += 0.05) {
      const cell = this.map.getCell(Math.floor(this.player.x + dx * travelled), Math.floor(this.player.y + dy * travelled));
      if (cell === undefined || (typeof this.map.isSolid === 'function' ? this.map.isSolid(Math.floor(this.player.x + dx * travelled), Math.floor(this.player.y + dy * travelled)) : cell !== 0)) return true;
    }
    return false;
  }

  _updateContactAttacks(timestep) {
    for (const enemy of this.enemies) {
      if (enemy.dead || !enemy.contactDamage) continue;
      enemy.attackRemaining = Math.max(0, (enemy.attackRemaining ?? 0) - timestep);
      const playerRadius = this.player.radius ?? 0;
      if (enemy.attackRemaining === 0 && Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) <= enemy.radius + playerRadius) {
        damagePlayer(this.player, enemy.contactDamage);
        enemy.attackRemaining = enemy.attackCooldown;
      }
    }
  }
}

export function createCombat(options) { return new CombatSystem(options); }

/** Apply damage to a Player or compatible player-like object. */
export function damagePlayer(player, amount) {
  if (!player || !Number.isFinite(amount) || amount < 0) throw new TypeError('damagePlayer requires a player and non-negative finite damage.');
  if (typeof player.takeDamage === 'function') return player.takeDamage(amount);
  if (!Number.isFinite(player.hp)) throw new TypeError('Player must expose hp or takeDamage(amount).');
  player.hp = Math.max(0, player.hp - amount);
  return player.hp;
}

export default CombatSystem;
