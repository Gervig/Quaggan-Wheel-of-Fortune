import christmasConfig, { isChristmasSeason } from "../../config/christmasConfig.js";
import "../../styles/christmas.css";

// Shapes adapted from christmas-mode by Cody Pearce (MIT)
// https://github.com/codypearce/christmas-mode

function Wreath() {
  const around = (count, offset = 0) =>
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + offset;
      return {
        x: 60 + Math.cos(angle) * 40,
        y: 60 + Math.sin(angle) * 40,
        degrees: (angle * 180) / Math.PI,
      };
    });

  return (
    <svg className="xmas-items-wreath" viewBox="0 0 120 140">
      <circle cx="60" cy="60" r="40" fill="none" stroke="#228b22" strokeWidth="20" />
      {around(16).map((p, i) => (
        <ellipse
          key={i}
          cx={p.x}
          cy={p.y}
          rx="14"
          ry="6"
          fill="#1a6b1a"
          transform={`rotate(${p.degrees + 60} ${p.x} ${p.y})`}
        />
      ))}
      {around(8, Math.PI / 8).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="5" fill="#c41e3a" />
      ))}
      {around(4).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="6" fill="#ffd700" />
      ))}
      {/* Bow */}
      <path d="M 60 102 L 44 132 L 52 130 L 56 137 L 63 108 L 68 134 L 72 127 L 80 129 Z" fill="#a32020" />
      <ellipse cx="46" cy="101" rx="15" ry="9" fill="#d9362b" transform="rotate(20 46 101)" />
      <ellipse cx="74" cy="101" rx="15" ry="9" fill="#d9362b" transform="rotate(-20 74 101)" />
      <circle cx="60" cy="103" r="7" fill="#922b21" />
    </svg>
  );
}

// Sits on the top right corner of the Items panel (rendered inside .left-panel).
export default function ItemsWreath() {
  if (!isChristmasSeason() || !christmasConfig.decorations.wreath) return null;
  return <Wreath />;
}
