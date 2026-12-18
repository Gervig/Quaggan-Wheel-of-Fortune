// SVG ported from christmas-mode by Cody Pearce (MIT)
// https://github.com/codypearce/christmas-mode

// [x, y, isRudolph]
const REINDEER = [
  [115, 25], [115, 42],
  [155, 25], [155, 42],
  [195, 25], [195, 42],
  [235, 25], [235, 42],
  [275, 33, true],
];

const LEGS = [
  { x: 12, side: "back", delay: 0 },
  { x: 16, side: "back", delay: 0.1 },
  { x: 24, side: "front", delay: 0 },
  { x: 28, side: "front", delay: 0.1 },
];

const antlerPath = (x, flip) => {
  const s = flip ? -1 : 1;
  return `M ${x} 2 l ${2 * s} -6 l ${2 * s} 2 m ${-2 * s} -2 l ${1.5 * s} -4 l ${s} 1.5 m ${-2.5 * s} -5.5 l ${-0.5 * s} -2`;
};

function Reindeer({ x, y, isRudolph, delay }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g className="xmas-reindeer" style={{ animationDelay: `${delay}s` }}>
        <ellipse cx="3" cy="10" rx="3" ry="2" fill="#d4a574" />
        <ellipse cx="20" cy="12" rx="12" ry="8" fill="#6b3410" />
        <rect x="28" y="6" width="8" height="8" fill="#7a3c11" />
        <ellipse cx="38" cy="6" rx="6" ry="5" fill="#8b4513" />
        <path
          d={`${antlerPath(36, false)} ${antlerPath(40, true)}`}
          stroke="#c89a6a"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="40" cy="5" r="1.5" fill="#1a1a1a" />
        {isRudolph ? (
          <>
            <circle cx="44" cy="7" r="5" fill="#ff0000" opacity="0.35" />
            <circle cx="44" cy="7" r="2.5" fill="#ff2a2a" />
          </>
        ) : (
          <circle cx="44" cy="7" r="2" fill="#2a1810" />
        )}
        {LEGS.map((leg) => (
          <g
            key={leg.x}
            className={`xmas-leg xmas-leg-${leg.side}`}
            style={{
              transformOrigin: `${leg.x + 1.5}px 18px`,
              animationDelay: `${leg.delay}s`,
            }}
          >
            <rect x={leg.x} y="18" width="3" height="10" rx="1" fill="#6b3410" />
            <rect x={leg.x - 0.5} y="26" width="4" height="3" rx="1" fill="#2a1810" />
          </g>
        ))}
      </g>
    </g>
  );
}

export default function SantaSleigh({ width = 330 }) {
  return (
    <svg
      viewBox="0 0 330 75"
      width={width}
      height={(width * 75) / 330}
      style={{ overflow: "visible", display: "block" }}
    >
      {/* Reins */}
      <g stroke="#d4a574" strokeWidth="1.5" fill="none">
        <path d="M 100 38 L 130 36 L 170 38 L 210 36 L 250 38 L 290 40" />
        <path d="M 100 55 L 130 57 L 170 55 L 210 57 L 250 55 L 290 52" />
      </g>

      {REINDEER.map(([x, y, isRudolph], i) => (
        <Reindeer key={i} x={x} y={y} isRudolph={isRudolph} delay={i * 0.15} />
      ))}

      <g transform="translate(0, 25)">
        {/* Gift sack */}
        <ellipse cx="25" cy="20" rx="18" ry="22" fill="#8b4513" />
        <path d="M 15 2 Q 25 -2 35 2" stroke="#d4a574" strokeWidth="4" fill="none" />
        <rect x="18" y="-8" width="14" height="12" rx="1" fill="#e63946" />
        <rect x="24" y="-8" width="3" height="12" fill="#ffd700" />
        <rect x="18" y="-3" width="14" height="3" fill="#ffd700" />

        {/* Santa (drawn before the sleigh so he sits inside it) */}
        <g transform="translate(45, -25)">
          <ellipse cx="20" cy="30" rx="18" ry="20" fill="#d32f3c" />
          <rect x="5" y="32" width="30" height="5" fill="#1a1a1a" />
          <rect x="16" y="31" width="8" height="7" rx="1" fill="#ffd700" />
          <circle cx="20" cy="5" r="10" fill="#ffdab9" />
          <path d="M 8 2 Q 20 -15 32 2 L 30 5 Q 20 -5 10 5 Z" fill="#c41e3a" />
          <circle cx="32" cy="0" r="4" fill="#fff" />
          <rect x="8" y="0" width="24" height="5" rx="2" fill="#fff" />
          <ellipse cx="20" cy="12" rx="9" ry="8" fill="#fff" />
          <circle cx="16" cy="6" r="1.5" fill="#1a1a1a" />
          <circle cx="24" cy="6" r="1.5" fill="#1a1a1a" />
          <circle cx="20" cy="9" r="2.5" fill="#e8a090" />
          <path d="M 35 25 Q 50 15 48 5" stroke="#c41e3a" strokeWidth="8" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="3" r="5" fill="#fff" />
        </g>

        <path
          d="M 10 20 Q 0 20 0 30 L 0 40 Q 0 50 15 50 L 100 50 Q 115 50 120 40 L 120 25 Q 120 15 105 15 L 25 15 Q 10 15 10 20 Z"
          fill="#a01830"
          stroke="#8b0000"
          strokeWidth="2"
        />
        <path d="M -5 52 Q 0 55 20 55 L 110 55 Q 130 55 125 50" stroke="#ffd700" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M 15 15 L 105 15" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}
