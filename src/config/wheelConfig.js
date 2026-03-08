// ─── Wheel Settings ──────────────────────────────────────────────────────────
// These are the DEFAULT values. They can be overridden at runtime via the
// settings modal (WheelSettingsContext). All values are clamped to safe bounds
// so nothing a user enters can break the game.

// ─── BOUNDS (hard limits — settings UI sliders use these) ────────────────────
export const BOUNDS = {
  spinCount:  { min: 3,    max: 20,   step: 1    },  // full rotations
  duration:   { min: 2000, max: 12000, step: 500  },  // ms
  deceleration: { min: 2,  max: 5,    step: 0.5  },  // ease-out power
  winnerDelay:  { min: 0,  max: 2000, step: 100  },  // ms pause before menu
};

// ─── DEFAULTS ────────────────────────────────────────────────────────────────
export const DEFAULTS = {
  minSpins: 5,
  maxSpins: 10,
  minDurationMs: 4000,
  maxDurationMs: 8000,
  deceleration: 3,     // ease-out power (2=gentle, 3=natural, 4+=dramatic)
  winnerDelayMs: 600,  // how long the wheel sits stopped before menu opens
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/** Clamp a value between min and max. */
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/** Sanitise a full settings object so no value can break the game. */
export const sanitizeSettings = (s) => {
  const d = DEFAULTS;
  const b = BOUNDS;
  const minSpins = clamp(s?.minSpins ?? d.minSpins, b.spinCount.min, b.spinCount.max);
  const maxSpins = clamp(s?.maxSpins ?? d.maxSpins, minSpins, b.spinCount.max);
  const minDurationMs = clamp(s?.minDurationMs ?? d.minDurationMs, b.duration.min, b.duration.max);
  const maxDurationMs = clamp(s?.maxDurationMs ?? d.maxDurationMs, minDurationMs, b.duration.max);
  const deceleration = clamp(s?.deceleration ?? d.deceleration, b.deceleration.min, b.deceleration.max);
  const winnerDelayMs = clamp(s?.winnerDelayMs ?? d.winnerDelayMs, b.winnerDelay.min, b.winnerDelay.max);
  return { minSpins, maxSpins, minDurationMs, maxDurationMs, deceleration, winnerDelayMs };
};

/** Build the easing function for a given deceleration power. */
export const makeWheelEase = (deceleration) => {
  const p = clamp(deceleration, BOUNDS.deceleration.min, BOUNDS.deceleration.max);
  return (t) => 1 - Math.pow(1 - t, p);
};

/** Generate random {spins, duration} within the given (sanitised) settings. */
export const createRandomSpinParams = (settings) => {
  const s = sanitizeSettings(settings);
  const duration = Math.random() * (s.maxDurationMs - s.minDurationMs) + s.minDurationMs;
  const spins = Math.floor(Math.random() * (s.maxSpins - s.minSpins + 1)) + s.minSpins;
  return { spins, duration };
};

