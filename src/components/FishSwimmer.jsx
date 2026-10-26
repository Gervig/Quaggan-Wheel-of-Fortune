import { useEffect, useState } from "react";
import "../styles/FishSwimmer.css";
import quagganSwimmer from "../images/quaggan_cut_frostsaw.gif";
import anglerFish from "../images/angler.gif";

const SWIMMERS = [quagganSwimmer, anglerFish];

export default function FishSwimmer() {
  const [swimmer, setSwimmer] = useState(null);

  useEffect(() => {
    let spawnTimer;
    let removeTimer;
    let cancelled = false;

    function scheduleSwimmer() {
      const delay = 20000 + Math.random() * 3000;

      spawnTimer = setTimeout(() => {
        if (cancelled) return;

        const duration = 12 + Math.random() * 8;

        setSwimmer({
          id: Date.now(),
          src: SWIMMERS[Math.floor(Math.random() * SWIMMERS.length)],
          duration,
          direction: Math.random() < 0.5 ? 1 : -1,
          top: 10 + Math.random() * 75,
        });

        removeTimer = setTimeout(() => {
          setSwimmer(null);
          if (!cancelled) scheduleSwimmer();
        }, duration * 1000);
      }, delay);
    }

    scheduleSwimmer();

    return () => {
      cancelled = true;
      clearTimeout(spawnTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!swimmer) return null;

  return (
    <div
      key={swimmer.id}
      className={`fish-swimmer ${swimmer.direction === -1 ? "reverse" : ""}`}
      style={{
        top: `${swimmer.top}vh`,
        "--swim-duration": `${swimmer.duration}s`,
      }}
    >
      <img src={swimmer.src} alt="" />
    </div>
  );
}