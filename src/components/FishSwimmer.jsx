import { useEffect, useState } from "react";
import "../styles/FishSwimmer.css";
import anglerFish from "../images/angler.gif";

export default function FishSwimmer() {
  const [fish, setFish] = useState(null);

  useEffect(() => {
    let spawnTimer;
    let removeTimer;
    let cancelled = false;

    function scheduleFish() {
      const delay = 20000 + Math.random() * 3000;

      spawnTimer = setTimeout(() => {
        if (cancelled) return;

        const duration = 12 + Math.random() * 8;
        const direction = Math.random() < 0.5 ? 1 : -1;

        setFish({
          id: Date.now(),
          duration,
          direction,
          top: 10 + Math.random() * 75,
        });

        removeTimer = setTimeout(() => {
          setFish(null);
          if (!cancelled) scheduleFish();
        }, duration * 1000);
      }, delay);
    }

    scheduleFish();

    return () => {
      cancelled = true;
      clearTimeout(spawnTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!fish) return null;

  return (
    <div
      key={fish.id}
      className={`fish-swimmer ${
        fish.direction === -1 ? "reverse" : ""
      }`}
      style={{
        top: `${fish.top}vh`,
        "--swim-duration": `${fish.duration}s`,
      }}
    >
      <img src={anglerFish} alt="" />
    </div>
  );
}