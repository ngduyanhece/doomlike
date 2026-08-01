'use strict';

/**
 * A small fixed-timestep game loop. Times are expressed in milliseconds so it
 * can be driven by either a browser clock or a deterministic test clock.
 */
class EngineLoop {
  constructor(options = {}) {
    const timestep = options.timestep ?? options.fixedTimestep ?? (1000 / 60);
    if (!Number.isFinite(timestep) || timestep <= 0) {
      throw new RangeError('timestep must be a positive number of milliseconds');
    }

    this.timestep = timestep;
    this.update = options.update || (() => {});
    this.render = options.render || (() => {});
    this.clock = normaliseClock(options.clock);
    this.maxDelta = options.maxDelta ?? Infinity;
    this.running = false;
    this.paused = false;
    this.tickCount = 0;

    this._accumulator = 0;
    this._lastTime = null;
    this._frameHandle = null;
    this._boundFrame = (time) => this._onFrame(time);
  }

  /** Begin scheduling frames. Calling start more than once is harmless. */
  start() {
    if (this.running) return this;
    this.running = true;
    this._lastTime = this.clock.now();
    this._scheduleFrame();
    return this;
  }

  /** Stop scheduling frames. `quit` is kept as a game-oriented alias. */
  stop() {
    this.running = false;
    if (this._frameHandle !== null) {
      this.clock.cancel(this._frameHandle);
      this._frameHandle = null;
    }
    return this;
  }

  quit() {
    return this.stop();
  }

  pause() {
    this.paused = true;
    return this;
  }

  resume() {
    this.paused = false;
    // Do not turn time spent paused into a catch-up burst.
    this._lastTime = this.clock.now();
    return this;
  }

  /**
   * Process elapsed real time. This is public so headless hosts can call it
   * directly instead of starting an animation-frame scheduler.
   */
  tick(now = this.clock.now()) {
    if (!Number.isFinite(now)) throw new TypeError('tick time must be finite');
    if (this._lastTime === null) this._lastTime = now;

    let elapsed = now - this._lastTime;
    this._lastTime = now;
    if (elapsed < 0) elapsed = 0;
    elapsed = Math.min(elapsed, this.maxDelta);

    if (!this.paused) {
      this._accumulator += elapsed;
      this._runUpdates();
    }

    this.render(this._accumulator / this.timestep, this._frameInfo(elapsed));
    return this;
  }

  /** Advance exactly N simulation updates, independent of wall-clock time. */
  advanceTicks(count = 1) {
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError('count must be a non-negative integer');
    }
    if (this.paused) return this;

    for (let index = 0; index < count; index += 1) {
      this._updateOnce();
    }
    this.render(0, this._frameInfo(0));
    return this;
  }

  /** Alias useful for test runners and command-line hosts. */
  step(count = 1) {
    return this.advanceTicks(count);
  }

  _runUpdates() {
    while (this._accumulator >= this.timestep) {
      this._accumulator -= this.timestep;
      this._updateOnce();
    }
  }

  _updateOnce() {
    this.tickCount += 1;
    this.update(this.timestep, this._frameInfo(this.timestep));
  }

  _frameInfo(elapsed) {
    return {
      timestep: this.timestep,
      elapsed,
      tick: this.tickCount,
      paused: this.paused,
    };
  }

  _onFrame(time) {
    this._frameHandle = null;
    if (!this.running) return;
    this.tick(time);
    if (this.running) this._scheduleFrame();
  }

  _scheduleFrame() {
    this._frameHandle = this.clock.request(this._boundFrame);
  }
}

function normaliseClock(clock) {
  const source = clock || {};
  const now = typeof source === 'function' ? source : source.now;
  const request = source.requestAnimationFrame || source.request || globalThis.requestAnimationFrame;
  const cancel = source.cancelAnimationFrame || source.cancel || globalThis.cancelAnimationFrame;

  return {
    now: typeof now === 'function' ? now.bind(source) : () => Date.now(),
    request: typeof request === 'function'
      ? request.bind(source)
      : (callback) => setTimeout(() => callback(Date.now()), 1000 / 60),
    cancel: typeof cancel === 'function' ? cancel.bind(source) : clearTimeout,
  };
}

function createLoop(options) {
  return new EngineLoop(options);
}

module.exports = EngineLoop;
module.exports.EngineLoop = EngineLoop;
module.exports.FixedTimestepLoop = EngineLoop;
module.exports.GameLoop = EngineLoop;
module.exports.createLoop = createLoop;

