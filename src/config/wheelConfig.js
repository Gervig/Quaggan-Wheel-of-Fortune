// Central configuration for wheel spin behavior.
// Tweak these values to change how the wheel feels.

// How many full spins the wheel does before landing on the winner.
export const WHEEL_DEFAULT_SPINS = 5;

// Total spin duration in milliseconds.
export const WHEEL_DEFAULT_DURATION_MS = 4500;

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
