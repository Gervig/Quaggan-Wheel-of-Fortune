// Central configuration for wheel spin behavior.
// Tweak these values to change how the wheel feels.

// ─── SPIN RANGES ─────────────────────────────────────────────────────────────
// How many full rotations the wheel makes. More spins = more dramatic fast start.
export const WHEEL_MIN_SPINS = 6;
export const WHEEL_MAX_SPINS = 12;

// How long a single spin lasts (milliseconds). Longer = more time to see the slowdown.
export const WHEEL_MIN_DURATION_MS = 4000;
export const WHEEL_MAX_DURATION_MS = 8000;

// ─── DECELERATION ────────────────────────────────────────────────────────────
// Controls the shape of the slowdown curve (whole numbers work best).
//   2 → gentle, gradual deceleration
//   3 → natural "wheel" feel  ← default
//   4 → dramatic: spins very fast then brakes hard near the end
//   5 → extremely fast start, very sharp stop
export const WHEEL_DECELERATION = 3;

// ─── INTERNALS (don't touch these) ───────────────────────────────────────────
export const WHEEL_DEFAULT_SPINS = 8;
export const WHEEL_DEFAULT_DURATION_MS = 5000;
export const wheelEase = (t) => 1 - Math.pow(1 - t, WHEEL_DECELERATION);

// Helper to create randomized spin parameters (spins + duration)
// based directly on the configured min/max ranges above.
//
// - Duration is uniform between WHEEL_MIN_DURATION_MS and WHEEL_MAX_DURATION_MS
// - Spins is a random integer between WHEEL_MIN_SPINS and WHEEL_MAX_SPINS (inclusive)
export const createRandomSpinParams = () => {
  const duration =
    Math.random() * (WHEEL_MAX_DURATION_MS - WHEEL_MIN_DURATION_MS) +
    WHEEL_MIN_DURATION_MS;

  const spins =
    Math.floor(
      Math.random() * (WHEEL_MAX_SPINS - WHEEL_MIN_SPINS + 1),
    ) + WHEEL_MIN_SPINS;

  return { spins, duration };
};
