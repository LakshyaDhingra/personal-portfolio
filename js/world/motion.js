// Animation primitives for the 3D scene: damped springs (hover, presses, wobble) and
// promise-based tweens (camera-independent object moves such as the cassette flight).
import { prefersReducedMotion } from "../utils.js";

/** A damped spring toward `target`. Low damping overshoots, which gives objects a bouncy feel. */
export class Spring {
  constructor(value = 0, { stiffness = 180, damping = 14 } = {}) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  update(dt) {
    const steps = Math.max(1, Math.ceil(dt * 240));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const a = this.stiffness * (this.target - this.value) - this.damping * this.velocity;
      this.velocity += a * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
  /** Give the spring a kick without moving its target (used for wobbles). */
  kick(v) { this.velocity += v; }
}

export const ease = {
  linear: (t) => t,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};

const tweens = new Set();

/**
 * Run `onUpdate(progress)` for `duration` seconds. Resolves when done.
 * With reduced motion the tween jumps straight to its end state.
 */
export function tween(duration, onUpdate, { easing = ease.inOutCubic, delay = 0 } = {}) {
  if (prefersReducedMotion()) { onUpdate(1); return Promise.resolve(); }
  return new Promise((resolve) => tweens.add({ t: -delay, duration, onUpdate, easing, resolve }));
}

export const wait = (s) => new Promise((r) => setTimeout(r, prefersReducedMotion() ? 0 : s * 1000));

export function updateTweens(dt) {
  for (const tw of tweens) {
    tw.t += dt;
    if (tw.t < 0) continue;
    const p = Math.min(1, tw.t / tw.duration);
    tw.onUpdate(tw.easing(p));
    if (p >= 1) { tweens.delete(tw); tw.resolve(); }
  }
}

/** Frame-rate independent smoothing factor for exponential damping. */
export const damp = (speed, dt) => 1 - Math.exp(-speed * dt);
