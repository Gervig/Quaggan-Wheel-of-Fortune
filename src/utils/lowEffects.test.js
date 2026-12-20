// Tests for the low effects governor. The page's frames are simulated: each test
// decides how many milliseconds pass between frames.

let now;
let frameCallbacks;

const loadModule = () => {
  let mod;
  jest.isolateModules(() => {
    mod = require("./lowEffects");
  });
  return mod;
};

// Run the simulated page for `ms`, one frame every `frameMs`
const runFrames = (ms, frameMs) => {
  const end = now + ms;
  while (now < end) {
    now += frameMs;
    jest.setSystemTime(now);
    jest.advanceTimersByTime(frameMs);
    const callbacks = frameCallbacks;
    frameCallbacks = [];
    callbacks.forEach((cb) => cb(now));
  }
};

const rootHasLow = () => document.documentElement.classList.contains("low-effects");

beforeEach(() => {
  jest.useFakeTimers();
  now = 1_000_000;
  jest.setSystemTime(now);
  frameCallbacks = [];
  window.localStorage.clear();
  document.documentElement.className = "";
  jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    frameCallbacks.push(cb);
    return frameCallbacks.length;
  });
  jest.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {
    frameCallbacks = [];
  });
  window.matchMedia = jest.fn().mockReturnValue({ matches: false });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("a smooth page (60 fps) stays on full effects and stops measuring", () => {
  const fx = loadModule();
  fx.initEffects();
  runFrames(25000, 16);
  expect(fx.isLowEffects()).toBe(false);
  expect(rootHasLow()).toBe(false);
  expect(window.localStorage.getItem("qwof.slowSince")).toBeNull();
  // governor stopped after its windows: no frames are still being requested
  expect(frameCallbacks.length).toBe(0);
});

test("a slow page (10 fps) switches to low effects and remembers it", () => {
  const fx = loadModule();
  fx.initEffects();
  expect(fx.isLowEffects()).toBe(false);
  runFrames(12000, 100);
  expect(fx.isLowEffects()).toBe(true);
  expect(rootHasLow()).toBe(true);
  expect(window.localStorage.getItem("qwof.slowSince")).not.toBeNull();
});

test("one slow window followed by a fast one does not switch", () => {
  const fx = loadModule();
  fx.initEffects();
  runFrames(2500 + 3200, 100); // settle + one slow window
  runFrames(20000, 16); // then fast
  expect(fx.isLowEffects()).toBe(false);
});

test("a remembered slow result applies immediately on the next visit", () => {
  window.localStorage.setItem("qwof.slowSince", String(Date.now()));
  const fx = loadModule();
  fx.initEffects();
  expect(fx.isLowEffects()).toBe(true);
  expect(rootHasLow()).toBe(true);
});

test("an old slow result (over a week) is ignored and measured again", () => {
  window.localStorage.setItem("qwof.slowSince", String(Date.now() - 8 * 24 * 3600 * 1000));
  const fx = loadModule();
  fx.initEffects();
  expect(fx.isLowEffects()).toBe(false);
});

test("reduced motion preference means low effects in auto mode", () => {
  window.matchMedia = jest.fn().mockReturnValue({ matches: true });
  const fx = loadModule();
  fx.initEffects();
  expect(fx.isLowEffects()).toBe(true);
});

test("manual modes override everything, and Auto measures again", () => {
  window.localStorage.setItem("qwof.slowSince", String(Date.now()));
  const fx = loadModule();
  fx.initEffects();
  expect(fx.isLowEffects()).toBe(true);

  fx.setEffectsMode("full");
  expect(fx.isLowEffects()).toBe(false);
  expect(rootHasLow()).toBe(false);
  expect(window.localStorage.getItem("qwof.effects")).toBe("full");

  fx.setEffectsMode("low");
  expect(fx.isLowEffects()).toBe(true);
  expect(rootHasLow()).toBe(true);

  fx.setEffectsMode("auto");
  expect(window.localStorage.getItem("qwof.slowSince")).toBeNull();
  expect(fx.isLowEffects()).toBe(false);
});

test("the saved mode is restored on the next visit", () => {
  window.localStorage.setItem("qwof.effects", "low");
  const fx = loadModule();
  fx.initEffects();
  expect(fx.getEffectsMode()).toBe("low");
  expect(rootHasLow()).toBe(true);
});

test("a page that was hidden (frames stop for a long time) is not counted as slow", () => {
  const fx = loadModule();
  fx.initEffects();
  runFrames(2600, 16); // settled and measuring
  now += 60000; // tab in the background: no frames for a minute
  jest.setSystemTime(now);
  runFrames(30000, 16);
  expect(fx.isLowEffects()).toBe(false);
});

test("blocked localStorage does not break anything", () => {
  jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  const fx = loadModule();
  expect(() => fx.initEffects()).not.toThrow();
  expect(() => fx.setEffectsMode("low")).not.toThrow();
  expect(fx.isLowEffects()).toBe(true);
});
