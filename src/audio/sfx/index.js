/**
 * Small Web Audio sound effects facade.  It intentionally creates an audio
 * context only when a sound is requested: importing this module is safe in
 * Node, SSR, and browsers that do not expose Web Audio.
 */
const EFFECTS = Object.freeze({
  shoot: [{ frequency: 140, duration: 0.07, type: 'square', gain: 0.16 }],
  pain: [{ frequency: 190, duration: 0.12, type: 'sawtooth', gain: 0.13 }],
  pickup: [
    { frequency: 520, duration: 0.07, type: 'sine', gain: 0.1 },
    { frequency: 780, duration: 0.1, delay: 0.06, type: 'sine', gain: 0.1 },
  ],
  door: [
    { frequency: 120, duration: 0.1, type: 'square', gain: 0.09 },
    { frequency: 180, duration: 0.14, delay: 0.08, type: 'square', gain: 0.09 },
  ],
  exit: [
    { frequency: 440, duration: 0.08, type: 'triangle', gain: 0.1 },
    { frequency: 660, duration: 0.1, delay: 0.08, type: 'triangle', gain: 0.1 },
  ],
});

export class Sfx {
  constructor({ muted = false, volume = 1, AudioContext } = {}) {
    if (typeof muted !== 'boolean') throw new TypeError('muted must be a boolean.');
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
      throw new RangeError('volume must be between 0 and 1.');
    }
    this.muted = muted;
    this.volume = volume;
    this._AudioContext = AudioContext;
    this._context = null;
    this._unavailable = false;
  }

  setMuted(muted = true) {
    if (typeof muted !== 'boolean') throw new TypeError('muted must be a boolean.');
    this.muted = muted;
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  play(effect) {
    if (!EFFECTS[effect]) throw new RangeError(`Unknown sound effect: ${effect}`);
    if (this.muted) return false;
    const context = this._getContext();
    if (!context) return false;

    // A resumed context is needed after a browser's first user gesture.  Do
    // not await it: a rejected resume must never affect gameplay or tests.
    try {
      const resumed = context.state === 'suspended' && context.resume?.();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
      const now = Number.isFinite(context.currentTime) ? context.currentTime : 0;
      let played = false;
      for (const tone of EFFECTS[effect]) played = this._playTone(context, now, tone) || played;
      return played;
    } catch {
      return false;
    }
  }

  shoot() { return this.play('shoot'); }
  pain() { return this.play('pain'); }
  pickup() { return this.play('pickup'); }
  door() { return this.play('door'); }
  exit() { return this.play('exit'); }

  _getContext() {
    if (this._context) return this._context;
    if (this._unavailable) return null;
    const Context = this._AudioContext ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (typeof Context !== 'function') {
      this._unavailable = true;
      return null;
    }
    try {
      this._context = new Context();
      return this._context;
    } catch {
      this._unavailable = true;
      return null;
    }
  }

  _playTone(context, now, { frequency, duration, delay = 0, type, gain }) {
    const oscillator = context.createOscillator?.();
    const envelope = context.createGain?.();
    if (!oscillator || !envelope || !context.destination) return false;
    const start = now + delay;
    const level = gain * this.volume;
    oscillator.type = type;
    oscillator.frequency?.setValueAtTime?.(frequency, start);
    envelope.gain?.setValueAtTime?.(0.0001, start);
    envelope.gain?.linearRampToValueAtTime?.(level, start + 0.01);
    envelope.gain?.exponentialRampToValueAtTime?.(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    return true;
  }
}

export function createSfx(options) { return new Sfx(options); }

/**
 * Callbacks for gameplay/world modules.  They intentionally return the
 * playback result but otherwise have no gameplay side effects.
 */
export function createSfxHooks(sfx = defaultSfx) {
  if (!sfx || typeof sfx.shoot !== 'function' || typeof sfx.pain !== 'function') {
    throw new TypeError('createSfxHooks requires an Sfx-like object.');
  }
  return Object.freeze({
    onShoot: () => sfx.shoot(),
    onPain: () => sfx.pain(),
    onPickup: () => sfx.pickup(),
    onDoor: () => sfx.door(),
    onExit: () => sfx.exit(),
  });
}

export const defaultSfx = createSfx();
export const shoot = () => defaultSfx.shoot();
export const pain = () => defaultSfx.pain();
export const pickup = () => defaultSfx.pickup();
export const door = () => defaultSfx.door();
export const exit = () => defaultSfx.exit();

export default defaultSfx;
