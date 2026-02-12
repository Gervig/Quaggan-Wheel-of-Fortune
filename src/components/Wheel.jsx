import { useEffect, useState, useRef } from "react";

// Props: names, spinning, onSpinEnd, winnerIndex
function Wheel({
  names,
  spinning,
  onSpinEnd,
  winnerIndex,
  setWinnerIndex,
  showWinnerMenu,
}) {
  const [rotation, setRotation] = useState(0);
  const animationRef = useRef();

  // Calculate the index of the winning slice (the one pointed to by the pointer)
  const getWinningIndex = (rot) => {
    if (names.length === 0) return -1;
    const normalized = (360 - (rot % 360) + 90) % 360;
    const sliceAngle = 360 / names.length;
    return Math.floor(normalized / sliceAngle) % names.length;
  };

  // Idle spin effect when not spinning
  useEffect(() => {
    if (spinning || names.length === 0) return;
    const interval = setInterval(() => {
      setRotation((r) => r + 0.5); // slower idle spin
    }, 20);
    return () => clearInterval(interval);
  }, [spinning, names.length]);

  // Spinning animation logic
  useEffect(() => {
    if (!spinning || names.length === 0) return;

    const spins = spinning.spins || 5;

    let winner = Math.floor(Math.random() * names.length);
    if (typeof winnerIndex === "number" && winnerIndex >= 0) {
      winner = winnerIndex;
    } else if (setWinnerIndex) {
      setWinnerIndex(winner);
    }

    const sliceAngle = 360 / names.length;

    const startRotation = rotation;
    const startNorm = ((startRotation % 360) + 360) % 360;

    const sliceStart = 360 - (winner * sliceAngle - 90);

    // Pick a random position inside the slice
    const useEdgeBias = false;
    let randomOffset = 0;
    if (useEdgeBias) {
      const edgeBias = Math.random() < 0.5 ? 0.15 : 0.85;
      const jitter = (Math.random() - 0.5) * sliceAngle * 0.1;
      randomOffset = sliceAngle * edgeBias + jitter;
    } else {
      randomOffset = Math.random() * sliceAngle * 0.85 + sliceAngle * 0.075;
    }

    const winnerAngle = sliceStart - randomOffset;

    let delta = winnerAngle - startNorm;
    if (delta < 0) delta += 360;

    const totalRotation = spins * 360 + delta;
    const targetRotation = startRotation + totalRotation;

    let progress = 0;
    const duration = spinning.duration ?? 4500;
    const decay = 1 - Math.exp(-16 / duration);

    function animate() {
      progress += (1 - progress) * decay;
      const current = startRotation + totalRotation * progress;
      setRotation(current);
      if (progress < 0.999) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setRotation(targetRotation % 360);
        if (onSpinEnd) onSpinEnd(winner);
      }
    }

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
    // eslint-disable-next-line
  }, [spinning]);

  // Reset rotation if names change
  useEffect(() => {
    setRotation(0);
  }, [names.length]);

  const currentWinningIndex = getWinningIndex(rotation);

  // Dynamic font sizing for winner label
  const getFontSize = (text) => {
    const max = 28;
    const min = 14;
    const base = 180 / (text.length * 0.6);
    return Math.max(min, Math.min(max, base));
  };

  // Cut off long names and add ellipsis
  const getDisplayName = (name, maxLength = 14) => {
    if (!name) return "";
    return name.length > maxLength ? name.slice(0, maxLength - 1) + "…" : name;
  };

  const displayName = getDisplayName(names[currentWinningIndex]);
  const fontSize = getFontSize(displayName);

  // Given a name and slice width, returns fontSize and lines
  const getSliceTextProps = (name, sliceAngle, radius) => {
    const maxFontSize = 32;
    const minFontSize = 8;

    if (!name) return { fontSize: minFontSize, lines: [] };

    const words = name.split(" "); // split by spaces

    // Calculate approximate max font size that fits slice
    const fontSize = Math.min(
      maxFontSize,
      Math.max(
        minFontSize,
        (2 * Math.PI * radius * (sliceAngle / 360)) /
          Math.max(...words.map((w) => w.length * 0.6)), // <-- fixed
      ),
    );

    return { fontSize, lines: words };
  };

  return (
    <div
      style={{
        position: "relative",
        width: 600,
        height: 600,
        margin: "0 auto",
      }}
    >
      {/* SVG wheel */}
      <svg width="600" height="600" viewBox="0 0 600 600" style={{ zIndex: 1 }}>
        <circle
          cx="300"
          cy="300"
          r="240"
          fill="none"
          stroke="#444"
          strokeWidth="5"
        />

        {/* Pointer */}
        <polygon
          points="540,300 570,290 570,310"
          fill="#e74c3c"
          stroke="#b71c1c"
          strokeWidth="3"
          style={{ filter: "drop-shadow(0 2px 4px #888)" }}
        />

        {/* Wheel slices */}
        {names.length > 0 ? (
          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: "300px 300px",
            }}
          >
            {names.map((name, idx) => {
              const sliceAngle = 360 / names.length;
              const angle = sliceAngle * idx;
              const radians = ((angle + sliceAngle / 2 - 90) * Math.PI) / 180;
              const textRadius = 150;
              const x = 300 + textRadius * Math.cos(radians);
              const y = 300 + textRadius * Math.sin(radians);
              const radialAngle = angle + sliceAngle / 2 - 90;

              // Use your getSliceTextProps
              const { fontSize: sliceFontSize, lines } = getSliceTextProps(
                name,
                sliceAngle,
                textRadius,
              );

              // Clip very long words
              const displayLines = lines.map((line) =>
                line.length > 14 ? line.slice(0, 13) + "…" : line,
              );

              return (
                <g key={name}>
                  {/* slice divider line */}
                  <line
                    x1={300}
                    y1={300}
                    x2={300 + 240 * Math.cos(((angle - 90) * Math.PI) / 180)}
                    y2={300 + 240 * Math.sin(((angle - 90) * Math.PI) / 180)}
                    stroke="#888"
                  />
                  {/* multi-line text */}
                  <text
                    x={x}
                    y={y - ((displayLines.length - 1) / 2) * sliceFontSize} // center vertically
                    fill={idx === currentWinningIndex ? "#e74c3c" : "#333"}
                    fontSize={sliceFontSize}
                    textAnchor="middle"
                    alignmentBaseline="middle"
                    transform={`rotate(${radialAngle} ${x} ${y})`}
                    style={
                      idx === currentWinningIndex
                        ? { fontWeight: "bold", textShadow: "0 0 8px #fff" }
                        : {}
                    }
                  >
                    {displayLines.map((line, i) => (
                      <tspan key={i} x={x} dy={i === 0 ? 0 : sliceFontSize}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </g>
        ) : (
          <text
            x="300"
            y="300"
            textAnchor="middle"
            alignmentBaseline="middle"
            fontSize="32"
          >
            Add names to start
          </text>
        )}
      </svg>

      {/* Winner label attached to pointer tip */}
      {names.length > 0 && !spinning && !showWinnerMenu && (
        <div
          style={{
            position: "absolute",
            left: "96%", // anchored to pointer tip
            top: "45%",
            width: 200,
            height: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize,
            fontWeight: "bold",
            color: "#e74c3c",
            background: "rgba(255,255,255,0.95)",
            borderRadius: 12,
            boxShadow: "0 2px 8px #ccc",
            pointerEvents: "none",
            userSelect: "none",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            transform: "translateX(0)",
          }}
        >
          {displayName}
        </div>
      )}
    </div>
  );
}

export default Wheel;
