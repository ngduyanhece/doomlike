import { createLoop } from '../loop/index.js';

const DEFAULT_RADIUS = 0.2;
const DEFAULT_SPEED = 3;
const DEFAULT_TURN_SPEED = Math.PI;
const EPSILON = 1e-9;

/**
 * A circular first-person player in map-cell coordinates.  `update` accepts
 * the fixed millisecond timestep supplied by EngineLoop.
 */
export class Player {
  constructor(options = {}) {
    const { map, x = 1.5, y = 1.5, angle = 0, radius = DEFAULT_RADIUS,
      speed = DEFAULT_SPEED, turnSpeed = DEFAULT_TURN_SPEED, maxHp = 100, hp = maxHp } = options;
    if (!map || (typeof map.getCell !== 'function' && typeof map.isSolid !== 'function')) {
      throw new TypeError('Player requires a map with getCell(x, y) or isSolid(x, y).');
    }
    for (const [name, value] of Object.entries({ x, y, angle, radius, speed, turnSpeed, maxHp, hp })) {
      if (!Number.isFinite(value)) throw new TypeError(`Player ${name} must be finite.`);
    }
    if (radius <= 0 || radius >= 0.5) throw new RangeError('Player radius must be greater than 0 and less than 0.5 cells.');
    if (speed < 0 || turnSpeed < 0) throw new RangeError('Player speed and turnSpeed cannot be negative.');
    if (maxHp <= 0 || hp < 0 || hp > maxHp) throw new RangeError('Player hp must be between zero and maxHp.');

    this.map = map;
    this.x = x;
    this.y = y;
    this.angle = normaliseAngle(angle);
    this.radius = radius;
    this.speed = speed;
    this.turnSpeed = turnSpeed;
    this.maxHp = maxHp;
    this.hp = hp;
    this.input = emptyInput();
    this._keyboardTarget = null;
    this._onKeyDown = (event) => this._setKey(event, true);
    this._onKeyUp = (event) => this._setKey(event, false);

    if (this.collidesAt(this.x, this.y)) throw new RangeError('Player cannot start inside a solid map cell.');
  }

  get pose() { return { x: this.x, y: this.y, angle: this.angle }; }
  get alive() { return this.hp > 0; }

  takeDamage(amount) {
    if (!Number.isFinite(amount) || amount < 0) throw new RangeError('Damage must be a non-negative finite number.');
    this.hp = Math.max(0, this.hp - amount);
    return this.hp;
  }

  setInput(input = {}) {
    for (const key of Object.keys(this.input)) this.input[key] = Boolean(input[key]);
    return this;
  }

  /** Move by a vector in world-cell coordinates, sliding on a blocked axis. */
  move(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new TypeError('Movement values must be finite.');
    const distance = Math.hypot(dx, dy);
    // Splitting a displacement makes collision independent of a reasonable
    // fixed timestep and prevents crossing a one-cell wall in one update.
    const steps = Math.max(1, Math.ceil(distance / Math.max(this.radius * 0.5, 0.01)));
    const stepX = dx / steps;
    const stepY = dy / steps;
    for (let index = 0; index < steps; index += 1) {
      if (!this.collidesAt(this.x + stepX, this.y)) this.x += stepX;
      if (!this.collidesAt(this.x, this.y + stepY)) this.y += stepY;
    }
    return this;
  }

  turn(amount) {
    if (!Number.isFinite(amount)) throw new TypeError('Turn amount must be finite.');
    this.angle = normaliseAngle(this.angle + amount);
    return this;
  }

  update(timestep, input = this.input) {
    if (!Number.isFinite(timestep) || timestep < 0) throw new RangeError('Timestep must be a non-negative number of milliseconds.');
    const state = readInput(input);
    const seconds = timestep / 1000;
    this.turn((state.turnRight - state.turnLeft) * this.turnSpeed * seconds);

    const forward = state.forward - state.backward;
    const strafe = state.strafeRight - state.strafeLeft;
    if (forward || strafe) {
      const length = Math.hypot(forward, strafe);
      const localForward = forward / length;
      const localStrafe = strafe / length;
      const distance = this.speed * seconds;
      this.move(
        (Math.cos(this.angle) * localForward - Math.sin(this.angle) * localStrafe) * distance,
        (Math.sin(this.angle) * localForward + Math.cos(this.angle) * localStrafe) * distance,
      );
    }
    return this;
  }

  collidesAt(x, y) {
    const minX = Math.floor(x - this.radius);
    const maxX = Math.floor(x + this.radius);
    const minY = Math.floor(y - this.radius);
    const maxY = Math.floor(y + this.radius);
    for (let cellY = minY; cellY <= maxY; cellY += 1) {
      for (let cellX = minX; cellX <= maxX; cellX += 1) {
        if (!this._isSolid(cellX, cellY)) continue;
        const nearestX = Math.max(cellX, Math.min(x, cellX + 1));
        const nearestY = Math.max(cellY, Math.min(y, cellY + 1));
        if ((x - nearestX) ** 2 + (y - nearestY) ** 2 < this.radius ** 2 - EPSILON) return true;
      }
    }
    return false;
  }

  attachKeyboard(target = globalThis.window) {
    if (!target || typeof target.addEventListener !== 'function') throw new TypeError('Keyboard target must support addEventListener.');
    this.detachKeyboard();
    this._keyboardTarget = target;
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    return this;
  }

  detachKeyboard() {
    if (this._keyboardTarget) {
      this._keyboardTarget.removeEventListener('keydown', this._onKeyDown);
      this._keyboardTarget.removeEventListener('keyup', this._onKeyUp);
      this._keyboardTarget = null;
    }
    return this;
  }

  /** Add the player update to an existing EngineLoop without replacing its update. */
  attachToLoop(loop) {
    if (!loop || typeof loop.update !== 'function') throw new TypeError('attachToLoop requires an EngineLoop-like object.');
    const previous = loop.update;
    const player = this;
    function updatePlayer(timestep, frame) {
      player.update(timestep);
      return previous(timestep, frame);
    }
    loop.update = updatePlayer;
    return () => { if (loop.update === updatePlayer) loop.update = previous; };
  }

  _isSolid(x, y) {
    const cell = typeof this.map.getCell === 'function' ? this.map.getCell(x, y) : undefined;
    if (cell === undefined) return true; // map edges are walls for movement.
    return typeof this.map.isSolid === 'function' ? this.map.isSolid(x, y) : cell !== 0;
  }

  _setKey(event, down) {
    const action = keyAction(event?.key);
    if (action) this.input[action] = down;
  }
}

/** Create a fixed-timestep loop with the player update already installed. */
export function createPlayerLoop(player, options = {}) {
  if (!(player instanceof Player)) throw new TypeError('createPlayerLoop requires a Player.');
  const { update, ...loopOptions } = options;
  return createLoop({ ...loopOptions, update: (timestep, frame) => {
    player.update(timestep);
    if (update) update(timestep, frame);
  } });
}

export function createPlayer(options) { return new Player(options); }
export default Player;

function emptyInput() { return { forward: false, backward: false, strafeLeft: false, strafeRight: false, turnLeft: false, turnRight: false, fire: false }; }
function readInput(input = {}) { return Object.fromEntries(Object.keys(emptyInput()).map((key) => [key, input[key] ? 1 : 0])); }
function normaliseAngle(angle) { return ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); }
function keyAction(key) {
  switch (String(key).toLowerCase()) {
    case 'w': case 'arrowup': return 'forward';
    case 's': case 'arrowdown': return 'backward';
    case 'a': return 'strafeLeft';
    case 'd': return 'strafeRight';
    case 'q': case 'arrowleft': return 'turnLeft';
    case 'e': case 'arrowright': return 'turnRight';
    case ' ': case 'spacebar': case 'enter': return 'fire';
    default: return null;
  }
}
