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

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 600 }}>
      <svg width="600" height="600" viewBox="0 0 600 600">
        <circle cx="300" cy="300" r="240" fill="none" stroke="#444" strokeWidth="5" />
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
                    fill="#333"
                    fontSize={fontSize}
                    textAnchor="middle"
                    alignmentBaseline="middle"
                    transform={`rotate(${radialAngle} ${x} ${y})`}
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
    </div>
  );
}

export default Wheel;
