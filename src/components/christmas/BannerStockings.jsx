import christmasConfig, { isChristmasSeason } from "../../config/christmasConfig.js";
import "../../styles/christmas.css";

// Shapes adapted from christmas-mode by Cody Pearce (MIT)
// https://github.com/codypearce/christmas-mode

function Stocking({ color, delay }) {
  return (
    <svg className="xmas-stocking" viewBox="0 0 80 110" style={{ animationDelay: `${delay}s` }}>
      <path d="M 32 0 L 32 14" stroke="#ffd700" strokeWidth="2" />
      <path
        d="M 15 22 L 15 70 C 15 85 18 96 35 98 C 50 100 68 94 70 82 C 72 70 65 62 54 62 L 50 62 L 50 22 Z"
        fill={color}
      />
      <ellipse cx="32.5" cy="20" rx="22" ry="10" fill="#f5f5f5" />
    </svg>
  );
}

// Hangs from the bottom edge of the title banner (rendered as a child of TitleBanner).
export default function BannerStockings() {
  if (!isChristmasSeason() || !christmasConfig.decorations.stockings) return null;

  return (
    <div className="xmas-banner-stockings" aria-hidden="true">
      <Stocking color="#c41e3a" delay={0} />
      <Stocking color="#228b22" delay={-1.3} />
    </div>
  );
}
