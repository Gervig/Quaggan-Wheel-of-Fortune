import React, { useState, useEffect } from 'react';

function Wheel({ names }) {
  const [rotation, setRotation] = useState(0);

  // Idle spinning effect
  useEffect(() => {
    const interval = setInterval(() => {
      setRotation(r => (r + 1) % 360);
    }, 20); // Adjust speed as needed
    return () => clearInterval(interval);
  }, []);

  // Calculate the index of the winning slice (the one pointed to by the pointer)
  const getWinningIndex = () => {
    if (names.length === 0) return -1;
    // The pointer is at 0 degrees (to the right, x=540, y=300)
    // The wheel is rotated by 'rotation', so the winning index is:
    // The first slice starts at -90deg (top), so we need to offset by +90deg
    const normalized = (360 - (rotation % 360) + 90) % 360;
    const sliceAngle = 360 / names.length;
    return Math.floor(normalized / sliceAngle) % names.length;
  };
  const winningIndex = getWinningIndex();

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 600, position: 'relative' }}>
      <svg width="600" height="600" viewBox="0 0 600 600" style={{ zIndex: 1 }}>
        <circle cx="300" cy="300" r="240" fill="none" stroke="#444" strokeWidth="5" />
        {/* Pointer to the right */}
        <polygon
          points="540,300 570,290 570,310"
          fill="#e74c3c"
          stroke="#b71c1c"
          strokeWidth="3"
          style={{ filter: 'drop-shadow(0 2px 4px #888)' }}
        />
        {/* Wheel slices and names */}
        {names.length > 0 ? (
          <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: '300px 300px' }}>
            {names.map((name, idx) => {
              const sliceAngle = 360 / names.length;
              const angle = sliceAngle * idx;
              const radians = (angle + sliceAngle / 2 - 90) * Math.PI / 180;
              const textRadius = 150;
              const x = 300 + textRadius * Math.cos(radians);
              const y = 300 + textRadius * Math.sin(radians);
              const lineRadians = (angle - 90) * Math.PI / 180;
              const lineX = 300 + 240 * Math.cos(lineRadians);
              const lineY = 300 + 240 * Math.sin(lineRadians);
              const radialAngle = angle + sliceAngle / 2 - 90;
              const maxFontSize = 32;
              const minFontSize = 8;
              const availableWidth = 180;
              let fontSize = Math.max(minFontSize, Math.min(maxFontSize, availableWidth / (name.length * 0.6)));
              fontSize = Math.max(minFontSize, fontSize * (1 - 0.01 * names.length));
              return (
                <g key={name}>
                  <line x1="300" y1="300" x2={lineX} y2={lineY} stroke="#888" />
                  <text
                    x={x}
                    y={y}
                    fill={idx === winningIndex ? "#e74c3c" : "#333"}
                    fontSize={fontSize}
                    textAnchor="middle"
                    alignmentBaseline="middle"
                    transform={`rotate(${radialAngle} ${x} ${y})`}
                    style={idx === winningIndex ? { fontWeight: 'bold', textShadow: '0 0 8px #fff' } : {}}
                  >
                    {name}
                  </text>
                </g>
              );
            })}
          </g>
        ) : (
          <text x="300" y="300" textAnchor="middle" alignmentBaseline="middle" fontSize="32">Add names to start</text>
        )}
      </svg>
      {/* Optionally, show the winning name to the right of the wheel */}
      {names.length > 0 && winningIndex >= 0 && (
        <div
          style={{
            position: 'absolute',
            left: 600 + 32,
            top: 300 - 32,
            width: 180,
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'left',
            fontSize: 28,
            fontWeight: 'bold',
            color: '#e74c3c',
            background: 'rgba(255,255,255,0.95)',
            borderRadius: 12,
            boxShadow: '0 2px 8px #ccc',
            padding: '8px 20px',
            zIndex: 2,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          {names[winningIndex]}
        </div>
      )}
    </div>
  );
}

export default Wheel;
