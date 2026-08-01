import assert from 'node:assert/strict';
import test from 'node:test';
import { createSfx, createSfxHooks } from './index.js';

test('is a safe no-op when Web Audio is unavailable', () => {
  const sfx = createSfx({ AudioContext: undefined });
  assert.equal(sfx.shoot(), false);
  assert.equal(sfx.pain(), false);
});

test('does not construct audio while muted and supports toggling', () => {
  let constructed = 0;
  class Context { constructor() { constructed += 1; } }
  const sfx = createSfx({ muted: true, AudioContext: Context });
  assert.equal(sfx.pickup(), false);
  assert.equal(constructed, 0);
  assert.equal(sfx.toggleMute(), false);
  assert.equal(sfx.toggleMute(), true);
});

test('plays procedural tones through an injected context', () => {
  const started = [];
  class Context {
    constructor() { this.currentTime = 3; this.destination = {}; }
    createOscillator() { return { frequency: { setValueAtTime() {} }, connect() {}, start: (at) => started.push(at), stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  }
  const sfx = createSfx({ AudioContext: Context });
  assert.equal(sfx.exit(), true);
  assert.deepEqual(started, [3, 3.08]);
});

test('exposes side-effect-free gameplay and world hooks', () => {
  const calls = [];
  const hooks = createSfxHooks(Object.fromEntries(['shoot', 'pain', 'pickup', 'door', 'exit'].map((name) => [name, () => calls.push(name)])));
  hooks.onShoot(); hooks.onPain(); hooks.onPickup(); hooks.onDoor(); hooks.onExit();
  assert.deepEqual(calls, ['shoot', 'pain', 'pickup', 'door', 'exit']);
});
