// --- Wheel Settings ---
// DEFAULT values, overridden at runtime via WheelSettingsContext.
// All values are clamped to safe bounds.

// --- BOUNDS (hard limits for settings UI sliders) ---
export const BOUNDS = {
  spinCount:     { min: 3,    max: 20,   step: 1    },  // full rotations
  duration:      { min: 2000, max: 12000, step: 500  },  // ms (fast phase)
  crawlDuration: { min: 500,  max: 8000, step: 500  },  // ms (slow roll at end)
  winnerDelay:   { min: 0,    max: 2000, step: 100  },  // ms pause before menu
  spinSoundMuteDuration: { min: 0, max: 18000, step: 100 }, // ms of muted pointer sound at spin start
};

// --- DEFAULTS ---
export const DEFAULTS = {
  minSpins: 5,
  maxSpins: 10,
  minDurationMs: 4000,
  maxDurationMs: 8000,
  crawlDurationMs: 4000,  // extra seconds of slow rolling at the end
  winnerDelayMs: 600,     // pause before winner menu opens
  spinSoundMuteDurationMs: 1000,
};

// --- HELPERS ---

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const EASING_EXPONENT = 10;
const EASING_NORMALIZER = 1 - Math.pow(2, -EASING_EXPONENT);

export const getMaxSpinSoundMuteDurationMs = ({ maxDurationMs, crawlDurationMs }) => {
  return getSpinMotionDurationMs({ durationMs: maxDurationMs, crawlDurationMs });
};

export const sanitizeSettings = (s) => {
  const d = DEFAULTS;
  const b = BOUNDS;
  const minSpins = clamp(s?.minSpins ?? d.minSpins, b.spinCount.min, b.spinCount.max);
  const maxSpins = clamp(s?.maxSpins ?? d.maxSpins, minSpins, b.spinCount.max);
  const minDurationMs = clamp(s?.minDurationMs ?? d.minDurationMs, b.duration.min, b.duration.max);
  const maxDurationMs = clamp(s?.maxDurationMs ?? d.maxDurationMs, minDurationMs, b.duration.max);
  const crawlDurationMs = clamp(s?.crawlDurationMs ?? d.crawlDurationMs, b.crawlDuration.min, b.crawlDuration.max);
  const winnerDelayMs = clamp(s?.winnerDelayMs ?? d.winnerDelayMs, b.winnerDelay.min, b.winnerDelay.max);
  const maxSpinSoundMuteDurationMs = getMaxSpinSoundMuteDurationMs({ maxDurationMs, crawlDurationMs });
  const spinSoundMuteDurationMs = clamp(
    s?.spinSoundMuteDurationMs ?? d.spinSoundMuteDurationMs,
    b.spinSoundMuteDuration.min,
    maxSpinSoundMuteDurationMs,
  );
  return {
    minSpins,
    maxSpins,
    minDurationMs,
    maxDurationMs,
    crawlDurationMs,
    winnerDelayMs,
    spinSoundMuteDurationMs,
  };
};

export const getNormalizedSpinProgress = (t) => {
  const normalizedTime = clamp(t, 0, 1);
  return (1 - Math.pow(2, -EASING_EXPONENT * normalizedTime)) / EASING_NORMALIZER;
};

export const getNormalizedSpinVelocity = (t) => {
  const normalizedTime = clamp(t, 0, 1);
  return (
    EASING_EXPONENT *
    Math.log(2) *
    Math.pow(2, -EASING_EXPONENT * normalizedTime)
  ) / EASING_NORMALIZER;
};

export const getSpinMotionDurationMs = ({ durationMs, crawlDurationMs }) => {
  return durationMs + crawlDurationMs;
};

export const getSpinSpeedRps = ({ spins, durationMs, crawlDurationMs, elapsedMs }) => {
  const motionDurationMs = getSpinMotionDurationMs({ durationMs, crawlDurationMs });

  if (motionDurationMs <= 0 || elapsedMs < 0 || elapsedMs > motionDurationMs) {
    return 0;
  }

  const totalRotationDegrees = spins * 360;
  const normalizedTime = elapsedMs / motionDurationMs;
  const degreesPerMs =
    (totalRotationDegrees * getNormalizedSpinVelocity(normalizedTime)) /
    motionDurationMs;

  return (degreesPerMs * 1000) / 360;
};

export const createRandomSpinParams = (settings) => {
  const s = sanitizeSettings(settings);
  const duration = Math.random() * (s.maxDurationMs - s.minDurationMs) + s.minDurationMs;
  const spins = Math.floor(Math.random() * (s.maxSpins - s.minSpins + 1)) + s.minSpins;
  return { spins, duration };
};
