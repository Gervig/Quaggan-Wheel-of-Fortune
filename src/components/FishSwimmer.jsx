import { useEffect, useRef, useState } from "react";
import "../styles/FishSwimmer.css";
import {
  SWIMMERS,
  SPAWN_CONFIG,
  SWIM_CONFIG,
} from "../config/swimmersConfig.js";

const randomBetween = ({ min, max }) => min + Math.random() * (max - min);

export default function FishSwimmer() {
  const [active, setActive] = useState([]);
  const activeRef = useRef([]); // always holds the latest list for the timers

  useEffect(() => {
    let checkTimer;
    let cancelled = false;
    const removeTimers = new Set();

    function updateActive(next) {
      activeRef.current = next;
      setActive(next);
    }

    function spawnCheck() {
      if (cancelled) return;

      const current = activeRef.current;

      // only types that aren't already swimming
      const available = SWIMMERS.filter(
        (s) => !current.some((a) => a.type === s.type),
      );

      const chance = Math.pow(SPAWN_CONFIG.decay, current.length);

      if (available.length > 0 && Math.random() < chance) {
        const picked = available[Math.floor(Math.random() * available.length)];
        const duration = randomBetween(picked.duration ?? SWIM_CONFIG.duration);
        const top = randomBetween(picked.top ?? SWIM_CONFIG.top);
        const key = `${picked.type}-${Date.now()}`;

        updateActive([
          ...current,
          {
            key,
            type: picked.type,
            src: picked.src,
            duration,
            top,
            width: SWIM_CONFIG.baseWidth * (picked.scale ?? 1),
            direction: Math.random() < 0.5 ? 1 : -1,
          },
        ]);

        const removeTimer = setTimeout(() => {
          removeTimers.delete(removeTimer);
          updateActive(activeRef.current.filter((s) => s.key !== key));
        }, duration * 1000);
        removeTimers.add(removeTimer);
      }

      checkTimer = setTimeout(
        spawnCheck,
        randomBetween(SPAWN_CONFIG.checkDelay),
      );
    }

    checkTimer = setTimeout(spawnCheck, SPAWN_CONFIG.firstCheckDelay);

    return () => {
      cancelled = true;
      clearTimeout(checkTimer);
      removeTimers.forEach(clearTimeout);
    };
  }, []);

  return (
    <>
      {active.map((s) => (
        <div
          key={s.key}
          className={`fish-swimmer ${s.direction === -1 ? "reverse" : ""}`}
          style={{
            top: `${s.top}vh`,
            "--swim-duration": `${s.duration}s`,
            "--swimmer-width": `${s.width}px`,
          }}
        >
          <img
            src={s.src}
            alt=""
            style={{ width: `${s.width}px`, maxWidth: "none" }}
          />
        </div>
      ))}
    </>
  );
}
