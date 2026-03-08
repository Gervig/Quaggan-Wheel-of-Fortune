// Central configuration for wheel spin behavior.
// Tweak these values to change how the wheel feels.

// How many full spins the wheel does before landing on the winner.
export const WHEEL_DEFAULT_SPINS = 5;

// Total spin duration in milliseconds (used when no duration is provided).
export const WHEEL_DEFAULT_DURATION_MS = 4500;

// Random spin parameter constraints used when creating a new spin
// from the UI (e.g., the Spin button).
export const WHEEL_MIN_SPINS = 3;
export const WHEEL_MAX_SPINS = 8;
export const WHEEL_MIN_DURATION_MS = 2000;
export const WHEEL_MAX_DURATION_MS = 6000;

// Easing power for the ease-out curve.
// 1   -> linear (no extra braking)
// 2   -> mild ease-out
// 3+  -> stronger braking near the end
export const WHEEL_EASE_OUT_POWER = 3;

// Easing function for the spin progression.
// t is in [0, 1]; return value is also in [0, 1].
export const wheelEase = (t) => {
  const p = WHEEL_EASE_OUT_POWER;
  if (p <= 1) return t;
  return 1 - Math.pow(1 - t, p);
};

// Helper to create randomized spin parameters (spins + duration)
// based on the configured ranges above.
export const createRandomSpinParams = () => {
  const duration =
    Math.random() * (WHEEL_MAX_DURATION_MS - WHEEL_MIN_DURATION_MS) +
    WHEEL_MIN_DURATION_MS;

  const t =
    (duration - WHEEL_MIN_DURATION_MS) /
    (WHEEL_MAX_DURATION_MS - WHEEL_MIN_DURATION_MS);

  const minSpinsForDuration = WHEEL_MIN_SPINS + t * 1;
  const maxSpinsForDuration =
    WHEEL_MIN_SPINS + t * (WHEEL_MAX_SPINS - WHEEL_MIN_SPINS);

  const spins = Math.floor(
    Math.random() * (maxSpinsForDuration - minSpinsForDuration + 1) +
      minSpinsForDuration,
  );

  return { spins, duration };
};
