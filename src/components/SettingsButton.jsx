export default function SettingsButton({ onClick, style }) {
  return (
    <button
      className="panel settings-btn"
      onClick={onClick}
      title="Wheel settings"
      style={{
        background: "none",
        border: "none",
        cursor: "pointer",
        outline: "none",
        padding: 0,
        marginRight: 8,
        ...style,
      }}
    >
      {/* Cogwheel / gear icon */}
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path
          d="M16 10a6 6 0 100 12 6 6 0 000-12zm0 9.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z"
          fill="#888"
        />
        <path
          d="M27.52 13.12l-2.14-.36a9.57 9.57 0 00-.8-1.92l1.26-1.74a1 1 0 00-.12-1.3l-1.52-1.52a1 1 0 00-1.3-.12l-1.74 1.26a9.57 9.57 0 00-1.92-.8l-.36-2.14A1 1 0 0017.9 4h-3.8a1 1 0 00-.98.48l-.36 2.14a9.57 9.57 0 00-1.92.8L9.1 6.16a1 1 0 00-1.3.12L6.28 7.8a1 1 0 00-.12 1.3l1.26 1.74a9.57 9.57 0 00-.8 1.92l-2.14.36A1 1 0 004 14.1v3.8a1 1 0 00.48.98l2.14.36c.2.67.47 1.31.8 1.92l-1.26 1.74a1 1 0 00.12 1.3l1.52 1.52a1 1 0 001.3.12l1.74-1.26c.61.33 1.25.6 1.92.8l.36 2.14a1 1 0 00.98.48h3.8a1 1 0 00.98-.48l.36-2.14c.67-.2 1.31-.47 1.92-.8l1.74 1.26a1 1 0 001.3-.12l1.52-1.52a1 1 0 00.12-1.3l-1.26-1.74c.33-.61.6-1.25.8-1.92l2.14-.36A1 1 0 0028 17.9v-3.8a1 1 0 00-.48-.98z"
          fill="#888"
        />
      </svg>
    </button>
  );
}
