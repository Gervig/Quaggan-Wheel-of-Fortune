import QuagganEmoji from "./QuagganEmoji.jsx";

export default function WheelStatusMessage({ message, tone = "success" }) {
  if (!message) {
    return null;
  }

  const emojiType = tone === "error" ? "failure" : "success";

  return (
    <div className={`wheel-status-message wheel-status-message-${tone}`} aria-live="polite">
      <QuagganEmoji type={emojiType} inline size={44} className="wheel-status-message-emoji" />
      <span className="wheel-status-message-text">{message}</span>
      <QuagganEmoji type={emojiType} inline size={44} className="wheel-status-message-emoji" />
    </div>
  );
}