import christmasConfig, { isChristmasSeason } from "../../config/christmasConfig.js";
import ChristmasTree from "./ChristmasTree.jsx";
import "../../styles/christmas.css";

// Ideas and shapes adapted from christmas-mode by Cody Pearce (MIT)
// https://github.com/codypearce/christmas-mode

const BULB_COUNT = 24;
const BULB_COLORS = ["#ff4444", "#44ff44", "#4d7cff", "#ffff44", "#ff8844"];

// One wire segment per bulb, so bulbs hang from the middle of each swag
const WIRE_PATH = Array.from(
  { length: BULB_COUNT },
  (_, i) => `Q ${i * 100 + 50} 26, ${(i + 1) * 100} 4`,
).join(" ");

// Fixed values (not Math.random) so they stay put between re-renders
const ICICLE_HEIGHTS = [34, 52, 28, 61, 40, 23, 48, 31, 57, 26, 44, 36, 63, 29, 50, 38];

function Lights() {
  return (
    <div className="xmas-lights">
      <svg viewBox={`0 0 ${BULB_COUNT * 100} 30`} preserveAspectRatio="none">
        <path
          d={`M 0 4 ${WIRE_PATH}`}
          fill="none"
          stroke="#1f4d2b"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {Array.from({ length: BULB_COUNT }, (_, i) => (
        <span
          key={i}
          className="xmas-bulb"
          style={{
            left: `${((i + 0.5) / BULB_COUNT) * 100}%`,
            "--bulb-color": BULB_COLORS[i % BULB_COLORS.length],
            animationDelay: `${-(i % 5) * 0.37}s`,
          }}
        />
      ))}
    </div>
  );
}

function Icicles() {
  return (
    <div className="xmas-icicles">
      {ICICLE_HEIGHTS.map((height, i) => (
        <svg key={i} viewBox="0 0 14 60" width="12" height={height} preserveAspectRatio="none">
          <path d="M 0 0 L 14 0 L 9 26 L 7 60 L 5 28 Z" fill="rgba(190, 228, 255, 0.75)" />
          <path d="M 5 3 L 7 40" stroke="#fff" strokeWidth="1.5" opacity="0.7" />
        </svg>
      ))}
    </div>
  );
}

function Holly({ side }) {
  return (
    <svg className={`xmas-holly ${side}`} viewBox="0 0 80 60">
      {[-55, 0, 55].map((angle) => (
        <path
          key={angle}
          d="M 40 36 Q 32 30 26 25 L 30 24 Q 25 19 29 14 L 33 18 Q 34 10 40 4 Q 46 10 47 18 L 51 14 Q 55 19 50 24 L 54 25 Q 48 30 40 36 Z"
          fill="#1e7b1e"
          stroke="#0f4d0f"
          transform={`rotate(${angle} 40 36)`}
        />
      ))}
      <circle cx="40" cy="32" r="6" fill="#cc0000" />
      <circle cx="35" cy="39" r="6" fill="#cc0000" />
      <circle cx="46" cy="39" r="6" fill="#cc0000" />
    </svg>
  );
}

function CandyCane({ side }) {
  return (
    <svg className={`xmas-candy-cane ${side}`} viewBox="0 0 30 50">
      <path d="M 8 12 L 8 10 A 8 8 0 0 1 24 10 L 24 46" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <path d="M 8 12 L 8 10 A 8 8 0 0 1 24 10 L 24 46" fill="none" stroke="#e23c3c" strokeWidth="7" strokeDasharray="4 5" />
    </svg>
  );
}

function Present({ width, height, box, ribbon }) {
  return (
    <svg width={width} height={height + 12} viewBox={`0 0 ${width} ${height + 12}`}>
      <rect y="12" width={width} height={height} rx="4" fill={box} />
      <rect x={width / 2 - 4} y="12" width="8" height={height} fill={ribbon} />
      <ellipse cx={width / 2 - 7} cy="8" rx="8" ry="4.5" fill={ribbon} transform={`rotate(20 ${width / 2 - 7} 8)`} />
      <ellipse cx={width / 2 + 7} cy="8" rx="8" ry="4.5" fill={ribbon} transform={`rotate(-20 ${width / 2 + 7} 8)`} />
      <circle cx={width / 2} cy="10" r="4" fill={ribbon} />
    </svg>
  );
}

// Static decorations. Rendered inside UnderwaterBackground, so they are always
// in front of the water and always behind the app's content.
export default function ChristmasDecorations() {
  if (!isChristmasSeason()) return null;
  const show = christmasConfig.decorations;

  return (
    <div className="xmas-decorations" aria-hidden="true">
      {show.icicles && <Icicles />}
      {show.lights && <Lights />}
      {show.holly && (
        <>
          <Holly side="left" />
          <Holly side="right" />
        </>
      )}
      {show.candyCanes && <CandyCane side="left" />}
      {show.presents && (
        <div className="xmas-presents left">
          <Present width={50} height={45} box="#c0392b" ribbon="#f1c40f" />
          <Present width={38} height={32} box="#1e8449" ribbon="#e74c3c" />
        </div>
      )}
      {show.tree && <ChristmasTree />}
    </div>
  );
}
