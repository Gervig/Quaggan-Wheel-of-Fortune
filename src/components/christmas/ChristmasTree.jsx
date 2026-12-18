// Shapes adapted from christmas-mode by Cody Pearce (MIT)
// https://github.com/codypearce/christmas-mode

const TIERS = [
  { top: 65, base: 165, half: 70, color: "#35ab42" },
  { top: 130, base: 250, half: 100, color: "#2e9b3a" },
  { top: 210, base: 350, half: 130, color: "#228b22" },
];

// A point on a tier: f = how far down (0-1), t = left/right (-1 to 1)
const spot = (tier, f, t) => ({
  x: 130 + t * 0.8 * TIERS[tier].half * f,
  y: TIERS[tier].top + f * (TIERS[tier].base - TIERS[tier].top),
});

const ORNAMENTS = [
  [2, 0.85, -0.7, "#e53935"], [2, 0.8, 0.65, "#ffd54f"], [2, 0.5, 0.05, "#42a5f5"],
  [2, 0.35, -0.5, "#cfd8dc"], [2, 0.4, 0.6, "#e53935"], [1, 0.8, -0.55, "#ffd54f"],
  [1, 0.75, 0.6, "#42a5f5"], [1, 0.4, 0, "#cfd8dc"], [0, 0.8, -0.35, "#e53935"],
  [0, 0.75, 0.4, "#ffd54f"], [0, 0.4, 0, "#42a5f5"],
];

const LIGHTS = [
  [2, 0.95, -0.2, "#ff4444"], [2, 0.65, -0.75, "#ffff44"], [2, 0.65, 0.8, "#44ff44"],
  [2, 0.25, 0.3, "#ff8844"], [1, 0.95, 0.1, "#4d7cff"], [1, 0.55, -0.7, "#ff4444"],
  [1, 0.55, 0.7, "#ffff44"], [1, 0.2, 0.2, "#44ff44"], [0, 0.95, -0.6, "#ff8844"],
  [0, 0.6, 0.6, "#ff4444"], [0, 0.2, -0.2, "#4d7cff"],
];

const PRESENTS = [
  { x: 15, w: 50, h: 40, box: "#e74c3c", ribbon: "#ffd700" },
  { x: 68, w: 35, h: 28, box: "#3498db", ribbon: "#fff" },
  { x: 160, w: 55, h: 44, box: "#f39c12", ribbon: "#c0392b" },
  { x: 215, w: 38, h: 32, box: "#27ae60", ribbon: "#ffd700" },
];

const STAR =
  "M 130 30 L 136 46 L 153 47 L 140 58 L 144 75 L 130 65 L 116 75 L 120 58 L 107 47 L 124 46 Z";

export default function ChristmasTree() {
  return (
    <svg className="xmas-tree" viewBox="0 0 260 400" aria-hidden="true">
      <rect x="107" y="340" width="46" height="60" rx="4" fill="#6b4423" />
      {TIERS.slice().reverse().map((tier, i) => (
        <polygon
          key={i}
          points={`${130 - tier.half},${tier.base} ${130 + tier.half},${tier.base} 130,${tier.top}`}
          fill={tier.color}
        />
      ))}
      {ORNAMENTS.map(([tier, f, t, color], i) => {
        const { x, y } = spot(tier, f, t);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="7" fill={color} />
            <circle cx={x - 2} cy={y - 2.5} r="2" fill="#fff" opacity="0.6" />
          </g>
        );
      })}
      {LIGHTS.map(([tier, f, t, color], i) => {
        const { x, y } = spot(tier, f, t);
        return (
          <circle
            key={i}
            className="xmas-tree-light"
            cx={x}
            cy={y}
            r="4"
            fill={color}
            style={{ "--bulb-color": color, animationDelay: `${-(i % 4) * 0.4}s` }}
          />
        );
      })}
      <path className="xmas-tree-star" d={STAR} fill="#ffd700" stroke="#e0a800" strokeWidth="1.5" />
      {PRESENTS.map((p, i) => (
        <g key={i}>
          <rect x={p.x} y={398 - p.h} width={p.w} height={p.h} rx="3" fill={p.box} />
          <rect x={p.x + p.w / 2 - 3} y={398 - p.h} width="6" height={p.h} fill={p.ribbon} />
          <rect x={p.x} y={398 - p.h / 2 - 3} width={p.w} height="6" fill={p.ribbon} opacity="0.85" />
        </g>
      ))}
    </svg>
  );
}
