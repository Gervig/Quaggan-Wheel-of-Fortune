// "Low effects" mode: turns off the decorative animation (moving background, banner
// animation, Santa, swimming fish) on setups that can't paint it smoothly, e.g.
// Firefox with hardware acceleration off.
//
// Three modes, saved in localStorage:
//   auto  (default) switch to low by itself if the page measures slow, or if the
//         operating system asks for reduced motion
//   low   always low
//   full  always everything
//
// How "auto" decides: shortly after load it counts animation frames for a few
// seconds. If the page runs below GOVERNOR.minFps in two windows in a row it switches
// to low and remembers that for a week (then it measures again).
//
// The mode is applied as the class "low-effects" on <html> (see styles/lowEffects.css)
// and components that run their own animation (3D fish, 2D fish, Santa) use
// useLowEffects() to not run at all.
import { useSyncExternalStore } from "react";
import "../styles/lowEffects.css";

export const EFFECTS_MODES = ["auto", "low", "full"];

const MODE_KEY = "qwof.effects";
const SLOW_KEY = "qwof.slowSince";
const SLOW_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const GOVERNOR = {
  settleMs: 2500, // let the page finish loading before measuring
  windowMs: 3000, // length of one measurement window
  slowWindowsNeeded: 2, // consecutive slow windows before switching
  maxWindows: 6, // stop measuring after this many windows (~18 s)
  minFps: 28,
};

const storage = {
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null; // storage blocked: just run without remembering
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // storage blocked: ignore
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // storage blocked: ignore
    }
  },
};

let mode = "auto";
let slowDetected = false;
let reducedMotion = false;
let stopGovernor = () => {};
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function isLowEffects() {
  if (mode === "low") return true;
  if (mode === "full") return false;
  return slowDetected || reducedMotion;
}

export function getEffectsMode() {
  return mode;
}

function emit() {
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("low-effects", isLowEffects());
  }
  listeners.forEach((listener) => listener());
}

function hasFreshSlowFlag() {
  const since = Number(storage.get(SLOW_KEY));
  return since > 0 && Date.now() - since < SLOW_TTL_MS;
}

function markSlow() {
  slowDetected = true;
  storage.set(SLOW_KEY, String(Date.now()));
  emit();
}

function startGovernor() {
  stopGovernor();
  if (typeof window === "undefined") return;
  if (mode !== "auto" || slowDetected || reducedMotion) return;

  let timer = null;
  let frame = null;
  let stopped = false;
  let windowStart = null;
  let lastFrame = null;
  let frames = 0;
  let windowsDone = 0;
  let slowWindows = 0;

  const cancel = () => {
    clearTimeout(timer);
    timer = null;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  };

  const resetWindow = () => {
    windowStart = null;
    lastFrame = null;
    frames = 0;
  };

  const stop = () => {
    stopped = true;
    cancel();
    document.removeEventListener("visibilitychange", onVisibility);
    stopGovernor = () => {};
  };

  const tick = (now) => {
    frame = null;
    if (stopped || mode !== "auto") {
      stop();
      return;
    }
    // A long gap means the tab was suspended or hidden: throw the window away
    if (lastFrame !== null && now - lastFrame > 1000) resetWindow();
    lastFrame = now;

    if (windowStart === null) {
      windowStart = now;
    } else {
      frames += 1;
      const elapsed = now - windowStart;
      if (elapsed >= GOVERNOR.windowMs) {
        const fps = (frames * 1000) / elapsed;
        windowsDone += 1;
        slowWindows = fps < GOVERNOR.minFps ? slowWindows + 1 : 0;
        if (slowWindows >= GOVERNOR.slowWindowsNeeded) {
          markSlow();
          stop();
          return;
        }
        if (windowsDone >= GOVERNOR.maxWindows) {
          stop();
          return;
        }
        resetWindow();
      }
    }
    frame = requestAnimationFrame(tick);
  };

  const begin = () => {
    timer = null;
    if (stopped || document.hidden) return;
    resetWindow();
    frame = requestAnimationFrame(tick);
  };

  function onVisibility() {
    if (stopped) return;
    cancel();
    resetWindow();
    slowWindows = 0;
    if (!document.hidden) timer = setTimeout(begin, 1000);
  }

  document.addEventListener("visibilitychange", onVisibility);
  stopGovernor = stop;
  timer = setTimeout(begin, GOVERNOR.settleMs);
}

export function initEffects() {
  if (typeof window === "undefined") return;
  const saved = storage.get(MODE_KEY);
  mode = EFFECTS_MODES.includes(saved) ? saved : "auto";
  slowDetected = hasFreshSlowFlag();
  try {
    reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    reducedMotion = false;
  }
  emit();
  startGovernor();
}

export function setEffectsMode(next) {
  if (!EFFECTS_MODES.includes(next) || next === mode) return;
  mode = next;
  storage.set(MODE_KEY, next);
  if (next === "auto") {
    // Choosing Auto again means "measure again"
    slowDetected = false;
    storage.remove(SLOW_KEY);
  }
  emit();
  startGovernor();
}

export function useLowEffects() {
  return useSyncExternalStore(subscribe, isLowEffects, () => false);
}

export function useEffectsMode() {
  return useSyncExternalStore(subscribe, getEffectsMode, () => "auto");
}
