// --- Wheel Settings ---
// DEFAULT values, overridden at runtime via WheelSettingsContext.
// All values are clamped to safe bounds.

// --- BOUNDS (hard limits for settings UI sliders) ---
export const BOUNDS = {
  spinCount:     { min: 3,    max: 20,   step: 1    },  // full rotations
  duration:      { min: 0, max: 1000, step: 500  },  // ms (fast phase)
  crawlDuration: { min: 0,  max: 20000, step: 500  },  // ms (slow roll at end)
  decelerationCoefficient: { min: 2, max: 10, step: 0.1 }, // higher = more aggressive slowdown near the end
  winnerDelay:   { min: 0,    max: 2000, step: 100  },  // ms pause before menu
  spinSoundMuteDuration: { min: 0, max: 18000, step: 100 }, // ms of muted pointer sound at spin start
};

// --- DEFAULTS ---
export const DEFAULTS = {
  minSpins: 5,
  maxSpins: 10,
  minDurationMs: 500,
  maxDurationMs: 1000,
  minCrawlDurationMs: 10000,  // extra seconds of slow rolling at the end
  maxCrawlDurationMs: 20000,
  decelerationCoefficient: 5,
  winnerDelayMs: 200,     // pause before winner menu opens
  spinSoundMuteDurationMs: 1000,
};

// --- HELPERS ---

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

export const getMaxSpinSoundMuteDurationMs = ({ maxDurationMs, maxCrawlDurationMs, crawlDurationMs }) => {
  const resolvedMaxCrawlDurationMs = maxCrawlDurationMs ?? crawlDurationMs ?? DEFAULTS.maxCrawlDurationMs;
  return getSpinMotionDurationMs({ durationMs: maxDurationMs, crawlDurationMs: resolvedMaxCrawlDurationMs });
};

export const sanitizeSettings = (s) => {
  const d = DEFAULTS;
  const b = BOUNDS;
  const minSpins = clamp(s?.minSpins ?? d.minSpins, b.spinCount.min, b.spinCount.max);
  const maxSpins = clamp(s?.maxSpins ?? d.maxSpins, minSpins, b.spinCount.max);
  const minDurationMs = clamp(s?.minDurationMs ?? d.minDurationMs, b.duration.min, b.duration.max);
  const maxDurationMs = clamp(s?.maxDurationMs ?? d.maxDurationMs, minDurationMs, b.duration.max);
  const fallbackCrawlDurationMs = s?.crawlDurationMs ?? d.minCrawlDurationMs;
  const minCrawlDurationMs = clamp(
    s?.minCrawlDurationMs ?? fallbackCrawlDurationMs,
    b.crawlDuration.min,
    b.crawlDuration.max,
  );
  const maxCrawlDurationMs = clamp(
    s?.maxCrawlDurationMs ?? fallbackCrawlDurationMs,
    minCrawlDurationMs,
    b.crawlDuration.max,
  );
  const decelerationCoefficient = clamp(
    s?.decelerationCoefficient ?? d.decelerationCoefficient,
    b.decelerationCoefficient.min,
    b.decelerationCoefficient.max,
  );
  const winnerDelayMs = clamp(s?.winnerDelayMs ?? d.winnerDelayMs, b.winnerDelay.min, b.winnerDelay.max);
  const maxSpinSoundMuteDurationMs = getMaxSpinSoundMuteDurationMs({ maxDurationMs, maxCrawlDurationMs });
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
    minCrawlDurationMs,
    maxCrawlDurationMs,
    decelerationCoefficient,
    winnerDelayMs,
    spinSoundMuteDurationMs,
  };
};

export const getNormalizedSpinProgress = (t, decelerationCoefficient = DEFAULTS.decelerationCoefficient) => {
  const normalizedTime = clamp(t, 0, 1);
  const curvePower = Math.max(decelerationCoefficient, 1.0001);
  return 1 - Math.pow(1 - normalizedTime, curvePower);
};

export const getNormalizedSpinVelocity = (t, decelerationCoefficient = DEFAULTS.decelerationCoefficient) => {
  const normalizedTime = clamp(t, 0, 1);
  const curvePower = Math.max(decelerationCoefficient, 1.0001);
  return curvePower * Math.pow(1 - normalizedTime, curvePower - 1);
};

export const getSpinMotionDurationMs = ({ durationMs, crawlDurationMs }) => {
  return durationMs + crawlDurationMs;
};

export const getSpinSpeedRps = ({
  spins,
  durationMs,
  crawlDurationMs,
  elapsedMs,
  decelerationCoefficient = DEFAULTS.decelerationCoefficient,
}) => {
  const motionDurationMs = getSpinMotionDurationMs({ durationMs, crawlDurationMs });

  if (motionDurationMs <= 0 || elapsedMs < 0 || elapsedMs > motionDurationMs) {
    return 0;
  }

  const totalRotationDegrees = spins * 360;
  const normalizedTime = elapsedMs / motionDurationMs;
  const degreesPerMs =
    (totalRotationDegrees * getNormalizedSpinVelocity(normalizedTime, decelerationCoefficient)) /
    motionDurationMs;

  return (degreesPerMs * 1000) / 360;
};

export const createRandomSpinParams = (settings) => {
  const s = sanitizeSettings(settings);
  const duration = Math.random() * (s.maxDurationMs - s.minDurationMs) + s.minDurationMs;
  const crawlDurationMs = Math.random() * (s.maxCrawlDurationMs - s.minCrawlDurationMs) + s.minCrawlDurationMs;
  const spins = Math.floor(Math.random() * (s.maxSpins - s.minSpins + 1)) + s.minSpins;
  return { spins, duration, crawlDurationMs };
};
