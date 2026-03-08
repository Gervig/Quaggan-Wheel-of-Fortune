// --- Wheel Settings ---
// DEFAULT values, overridden at runtime via WheelSettingsContext.
// All values are clamped to safe bounds.

// --- BOUNDS (hard limits for settings UI sliders) ---
export const BOUNDS = {
  spinCount:     { min: 3,    max: 20,   step: 1    },  // full rotations
  duration:      { min: 2000, max: 12000, step: 500  },  // ms (fast phase)
  crawlDuration: { min: 500,  max: 6000, step: 500  },  // ms (slow roll at end)
  winnerDelay:   { min: 0,    max: 2000, step: 100  },  // ms pause before menu
};

// --- DEFAULTS ---
export const DEFAULTS = {
  minSpins: 5,
  maxSpins: 10,
  minDurationMs: 4500,
  maxDurationMs: 8500,
  crawlDurationMs: 3500,  // extra seconds of slow rolling at the end
  winnerDelayMs: 600,     // pause before winner menu opens
};

// --- HELPERS ---

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

export const sanitizeSettings = (s) => {
  const d = DEFAULTS;
  const b = BOUNDS;
  const minSpins = clamp(s?.minSpins ?? d.minSpins, b.spinCount.min, b.spinCount.max);
  const maxSpins = clamp(s?.maxSpins ?? d.maxSpins, minSpins, b.spinCount.max);
  const minDurationMs = clamp(s?.minDurationMs ?? d.minDurationMs, b.duration.min, b.duration.max);
  const maxDurationMs = clamp(s?.maxDurationMs ?? d.maxDurationMs, minDurationMs, b.duration.max);
  const crawlDurationMs = clamp(s?.crawlDurationMs ?? d.crawlDurationMs, b.crawlDuration.min, b.crawlDuration.max);
  const winnerDelayMs = clamp(s?.winnerDelayMs ?? d.winnerDelayMs, b.winnerDelay.min, b.winnerDelay.max);
  return { minSpins, maxSpins, minDurationMs, maxDurationMs, crawlDurationMs, winnerDelayMs };
};

export const createRandomSpinParams = (settings) => {
  const s = sanitizeSettings(settings);
  const duration = Math.random() * (s.maxDurationMs - s.minDurationMs) + s.minDurationMs;
  const spins = Math.floor(Math.random() * (s.maxSpins - s.minSpins + 1)) + s.minSpins;
  return { spins, duration };
};
