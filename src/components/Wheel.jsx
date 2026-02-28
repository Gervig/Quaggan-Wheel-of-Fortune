import { useEffect, useState, useRef } from "react";
import { fitText } from "../utils/textFitUtils";

// TODO: make pointer its own component with extra logic such as animations, sounds, etc.

function Wheel({
  names,
  spinning,
  onSpinEnd,
  winnerIndex,
  setWinnerIndex,
  showWinnerMenu,
  muted,
}) {
  const [rotation, setRotation] = useState(0);
  const animationRef = useRef();
  const pointerAudioRef = useRef(null);
  const lastEdgeIndexRef = useRef(null);

  // Calculate the index of the winning slice (the one pointed to by the pointer)
  const getWinningIndex = (rot) => {
    if (names.length === 0) return -1;
    const normalized = (360 - (rot % 360) + 90) % 360;
    const sliceAngle = 360 / names.length;
    return Math.floor(normalized / sliceAngle) % names.length;
  };

  // Idle spin effect when not spinning and winner menu is not up
  useEffect(() => {
    if (spinning || names.length === 0 || showWinnerMenu) return;
    const interval = setInterval(() => setRotation((r) => r + 0.5), 20);
    return () => clearInterval(interval);
  }, [spinning, names.length, showWinnerMenu]);

  // Spinning animation logic
  useEffect(() => {
    if (!spinning || names.length === 0) return;

    const spins = spinning.spins || 5;

    let winner = Math.floor(Math.random() * names.length);
    if (typeof winnerIndex === "number" && winnerIndex >= 0)
      winner = winnerIndex;
    else if (setWinnerIndex) setWinnerIndex(winner);

    const sliceAngle = 360 / names.length;
    const startRotation = rotation;
    const startNorm = ((startRotation % 360) + 360) % 360;
    const sliceStart = 360 - (winner * sliceAngle - 90);

    const randomOffset = Math.random() * sliceAngle * 0.85 + sliceAngle * 0.075;
    const winnerAngle = sliceStart - randomOffset;

    let delta = winnerAngle - startNorm;
    if (delta < 0) delta += 360;

    const totalRotation = spins * 360 + delta;
    const targetRotation = startRotation + totalRotation;

    let progress = 0;
    const duration = spinning.duration ?? 4500;
    const decay = 1 - Math.exp(-16 / duration);

    // Sound: reset last edge index at start of spin
    lastEdgeIndexRef.current = getWinningIndex(startRotation);

    function animate() {
      progress += (1 - progress) * decay;
      const current = startRotation + totalRotation * progress;
      setRotation(current);

      // Play sound if pointer crosses a new edge
      const currentIndex = getWinningIndex(current);
      if (
        lastEdgeIndexRef.current !== null &&
        currentIndex !== lastEdgeIndexRef.current &&
        pointerAudioRef.current
      ) {
        try {
          pointerAudioRef.current.currentTime = 0;
          pointerAudioRef.current.play();
        } catch (e) {}
      }
      lastEdgeIndexRef.current = currentIndex;

      if (progress < 0.999)
        animationRef.current = requestAnimationFrame(animate);
      else {
        setRotation(targetRotation % 360);
        if (onSpinEnd) onSpinEnd(winner);
      }
    }

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
    // Add all referenced variables to dependency array
  }, [
    spinning,
    getWinningIndex,
    names.length,
    onSpinEnd,
    rotation,
    setWinnerIndex,
    winnerIndex,
  ]);

  useEffect(() => setRotation(0), [names.length]);

  const currentWinningIndex = getWinningIndex(rotation);

  // Winner label: scale and truncate using fitText utility
  const { display: winnerDisplay, fontSize: winnerFontSize } = fitText({
    text: names[currentWinningIndex],
    maxFontSize: 28,
    minFontSize: 14,
    maxWidth: 180,
    maxLength: 18,
    fontScale: 0.6,
  });

  // Slice text calculation (wrap + scale + truncate)
  const getSliceTextProps = (name, sliceAngle, radius) => {
    const maxFontSize = 32;
    const minFontSize = 8;
    if (!name) return { fontSize: minFontSize, lines: [] };

    const words = name.split(" ");

    // initial font size based on largest word
    let fontSize = Math.min(
      maxFontSize,
      Math.max(
        minFontSize,
        (2 * Math.PI * radius * (sliceAngle / 360)) /
          Math.max(...words.map((w) => w.length * 0.6)),
      ),
    );

    // compute max lines that fit slice
    const sliceAngleRad = (sliceAngle * Math.PI) / 180;
    const maxHeight = 2 * radius * Math.sin(sliceAngleRad / 2);
    const maxLines = Math.max(1, Math.floor(maxHeight / fontSize));

    // wrap words into lines and truncate each line
    const lines = [];
    let currentLine = "";
    const maxLineLen = 14;
    for (const word of words) {
      const testLine = currentLine ? currentLine + " " + word : word;
      if (testLine.length <= maxLineLen) currentLine = testLine;
      else {
        // Truncate line if too long
        lines.push(
          currentLine.length > maxLineLen
            ? currentLine.slice(0, maxLineLen - 1) + "…"
            : currentLine,
        );
        currentLine = word;
      }
    }
    if (currentLine)
      lines.push(
        currentLine.length > maxLineLen
          ? currentLine.slice(0, maxLineLen - 1) + "…"
          : currentLine,
      );

    // truncate lines if too many
    if (lines.length > maxLines) {
      const truncated = lines.slice(0, maxLines);
      const last = truncated[maxLines - 1];
      truncated[maxLines - 1] =
        last.length > 3 ? last.slice(0, maxLineLen - 1) + "…" : last;
      return { fontSize, lines: truncated };
    }

    return { fontSize, lines };
  };

  return (
    <div className="panel wheel-panel">
      {/* Pointer edge sound */}
      <audio
        ref={pointerAudioRef}
        src={require("../sounds/coo.ogg")}
        preload="auto"
        muted={muted}
      />
      <svg width="600" height="600" viewBox="0 0 600 600">
        <circle
          cx="300"
          cy="300"
          r="240"
          fill="none"
          stroke="#444"
          strokeWidth="5"
        />
        <polygon
          points="540,300 570,290 570,310"
          fill="#e74c3c"
          stroke="#b71c1c"
          strokeWidth="3"
          style={{ filter: "drop-shadow(0 2px 4px #888)" }}
        />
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
              const textRadius = 135;
              const x = 300 + textRadius * Math.cos(radians);
              const y = 300 + textRadius * Math.sin(radians);
              const radialAngle = angle + sliceAngle / 2 - 90;

              const { fontSize: sliceFontSize, lines } = getSliceTextProps(
                name,
                sliceAngle,
                textRadius,
              );

              return (
                <g key={name}>
                  <line
                    x1={300}
                    y1={300}
                    x2={300 + 240 * Math.cos(((angle - 90) * Math.PI) / 180)}
                    y2={300 + 240 * Math.sin(((angle - 90) * Math.PI) / 180)}
                    stroke="#888"
                  />
                  <text
                    x={x}
                    y={y - ((lines.length - 1) / 2) * sliceFontSize}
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
                    {lines.map((line, i) => (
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

      {/* Winner label */}
      {names.length > 0 && !spinning && !showWinnerMenu && (
        <div
          style={{
            position: "absolute",
            left: "calc(50% + 300px)",
            top: "calc(50% - 100px)",
            transform: "none",
            width: 180,
            height: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: winnerFontSize,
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
          }}
        >
          {winnerDisplay}
        </div>
      )}
    </div>
  );
}

export default Wheel;
