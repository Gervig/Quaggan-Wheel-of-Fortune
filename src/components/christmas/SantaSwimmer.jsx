import { useEffect, useRef, useState } from "react";
import SantaSleigh from "./SantaSleigh.jsx";
import christmasConfig, { isChristmasSeason } from "../../config/christmasConfig.js";
import hoHoSound from "../../sounds/santa ho ho.mp3";
import sleighLoopSound from "../../sounds/santa sleigh loop.mp3";
import { useLowEffects } from "../../utils/lowEffects.js";
import "../../styles/christmas.css";

const randomBetween = ({ min, max }) => min + Math.random() * (max - min);
const clamp01 = (value) => Math.min(1, Math.max(0, value));

// Where Santa himself sits inside the sleigh SVG (x of his body / SVG width)
const SANTA_X = 65 / 330;
const EDGE_GAP = 30; // px, same off-screen margin the CSS animation uses

// How far through the flight (0-1) Santa is when he reaches `position` of the screen,
// counted from the side he flies in from. The CSS flight is linear, so this is also
// the fraction of the flight's duration.
function flightProgress({ position, direction, width }) {
  const vw = window.innerWidth;
  const travel = vw + width + EDGE_GAP;

  if (direction === 1) {
    const santaOffset = SANTA_X * width;
    return clamp01((vw * position + width + EDGE_GAP - santaOffset) / travel);
  }
  const santaOffset = (1 - SANTA_X) * width;
  return clamp01((vw + EDGE_GAP + santaOffset - vw * (1 - position)) / travel);
}

// Santa flies across the screen the same way the fish swimmers swim:
// random height, direction and speed, behind the panels, never clickable.
export default function SantaSwimmer({ muted = false }) {
  const [flight, setFlight] = useState(null);
  const lowEffects = useLowEffects();
  const mutedRef = useRef(muted);
  const audioRef = useRef({ bells: null, hoHo: null });

  // The mute button also silences Santa, even mid-flight
  useEffect(() => {
    mutedRef.current = muted;
    const { bells, hoHo } = audioRef.current;
    if (bells) bells.muted = muted;
    if (hoHo) hoHo.muted = muted;
  }, [muted]);

  useEffect(() => {
    setFlight(null);
    if (lowEffects || !isChristmasSeason() || !christmasConfig.decorations.santa) return;

    const { firstDelay, delay, duration, top, width, sound } = christmasConfig.santa;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const soundOn = sound.enabled && !reducedMotion;

    let bells = null;
    let hoHo = null;
    if (soundOn) {
      bells = new Audio(sleighLoopSound);
      bells.loop = true;
      bells.volume = 0;
      bells.muted = mutedRef.current;
      hoHo = new Audio(hoHoSound);
      hoHo.volume = sound.hoHoVolume;
      hoHo.muted = mutedRef.current;
      audioRef.current = { bells, hoHo };
    }

    let timer;
    let fadeTimer;
    const soundTimers = new Set();

    // Browsers block audio until the person has clicked something on the page,
    // so a rejected play() is expected and ignored.
    const play = (audio) => audio.play().catch(() => {});

    const later = (fn, ms) => {
      const id = setTimeout(() => {
        soundTimers.delete(id);
        fn();
      }, ms);
      soundTimers.add(id);
    };

    function fadeBells(target, seconds) {
      clearInterval(fadeTimer);
      const from = bells.volume;
      const steps = Math.max(1, Math.round(seconds * 20));
      let step = 0;
      fadeTimer = setInterval(() => {
        step += 1;
        bells.volume = clamp01(from + ((target - from) * step) / steps);
        if (step >= steps) {
          clearInterval(fadeTimer);
          if (target === 0) bells.pause();
        }
      }, 50);
    }

    function takeOff() {
      const seconds = randomBetween(duration);
      const direction = Math.random() < 0.5 ? 1 : -1;
      setFlight({
        key: Date.now(),
        duration: seconds,
        top: randomBetween(top),
        direction,
      });

      if (soundOn) {
        // Bells fade in while he is still off screen and out as he leaves
        const fade = Math.min(sound.fadeSeconds, seconds / 3);
        bells.currentTime = 0;
        bells.volume = 0;
        play(bells);
        fadeBells(sound.bellVolume, fade);
        later(() => fadeBells(0, fade), (seconds - fade) * 1000);

        // One "ho ho ho" when he is a third of the way across
        const progress = flightProgress({ position: sound.hoHoPosition, direction, width });
        later(() => {
          hoHo.currentTime = 0;
          play(hoHo);
        }, progress * seconds * 1000);
      }

      timer = setTimeout(() => {
        setFlight(null);
        timer = setTimeout(takeOff, randomBetween(delay));
      }, seconds * 1000);
    }

    timer = setTimeout(takeOff, firstDelay);

    return () => {
      clearTimeout(timer);
      clearInterval(fadeTimer);
      soundTimers.forEach(clearTimeout);
      if (bells) bells.pause();
      if (hoHo) hoHo.pause();
      audioRef.current = { bells: null, hoHo: null };
    };
  }, [lowEffects]);

  if (!flight || lowEffects) return null;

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
