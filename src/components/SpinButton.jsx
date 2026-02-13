// TODO: make variables configurable in settings

// Full spin constraints
const MIN_SPINS = 3;
const MAX_SPINS = 8;

// Duration constraints (ms)
const MIN_DURATION = 2000;
const MAX_DURATION = 6000;

// TODO: add brake variables to handle deceleration curve for more natural feel

function SpinButton({ onSpin, disabled }) {
  const handleSpin = () => {
    // Pick a random duration
    const duration =
      Math.random() * (MAX_DURATION - MIN_DURATION) + MIN_DURATION;

    // Map duration → spins
    const t =
      (duration - MIN_DURATION) /
      (MAX_DURATION - MIN_DURATION);

    const minSpinsForDuration =
      MIN_SPINS + t * 1; // slightly higher for longer spins
    const maxSpinsForDuration =
      MIN_SPINS + t * (MAX_SPINS - MIN_SPINS);

    const spins = Math.floor(
      Math.random() *
        (maxSpinsForDuration - minSpinsForDuration + 1) +
        minSpinsForDuration
    );

    onSpin({
      spins,
      duration
    });
  };

  return (
    <button
      className="spin-button"
      onClick={handleSpin}
      disabled={disabled}
    >
      Spin wheel
    </button>
  );
}

export default SpinButton;
