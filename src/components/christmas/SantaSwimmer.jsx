import { useEffect, useState } from "react";
import SantaSleigh from "./SantaSleigh.jsx";
import christmasConfig, { isChristmasSeason } from "../../config/christmasConfig.js";
import "../../styles/christmas.css";

const randomBetween = ({ min, max }) => min + Math.random() * (max - min);

// Santa flies across the screen the same way the fish swimmers swim:
// random height, direction and speed, behind the panels, never clickable.
export default function SantaSwimmer() {
  const [flight, setFlight] = useState(null);

  useEffect(() => {
    if (!isChristmasSeason() || !christmasConfig.decorations.santa) return;

    const { firstDelay, delay, duration, top } = christmasConfig.santa;
    let timer;

    function takeOff() {
      const seconds = randomBetween(duration);
      setFlight({
        key: Date.now(),
        duration: seconds,
        top: randomBetween(top),
        direction: Math.random() < 0.5 ? 1 : -1,
      });

      timer = setTimeout(() => {
        setFlight(null);
        timer = setTimeout(takeOff, randomBetween(delay));
      }, seconds * 1000);
    }

    timer = setTimeout(takeOff, firstDelay);

    return () => clearTimeout(timer);
  }, []);

  if (!flight) return null;

  const { width } = christmasConfig.santa;

  return (
    <div
      key={flight.key}
      className={`xmas-santa${flight.direction === -1 ? " reverse" : ""}`}
      style={{
        top: `${flight.top}vh`,
        "--flight-duration": `${flight.duration}s`,
        "--santa-width": `${width}px`,
      }}
      aria-hidden="true"
    >
      <div className="xmas-santa-bob">
        <SantaSleigh width={width} />
      </div>
    </div>
  );
}
