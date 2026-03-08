export default function PostGiveaway({
  disabled,
  isBusy,
  onSubmit,
  statusMessage,
  statusTone = "neutral",
}) {
  return (
    <div className="post-giveaway-panel">
      {statusMessage && (
        <div
          className={`post-giveaway-status post-giveaway-status-${statusTone}`}
          aria-live="polite"
        >
          {statusMessage}
        </div>
      )}

      <button
        type="button"
        className="names-btn primary post-giveaway-btn"
        disabled={disabled || isBusy}
        onClick={onSubmit}
      >
        <span>Submit</span>
        <span>Giveaway</span>
      </button>
    </div>
  );
}