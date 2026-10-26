import quagganSwimmer from "../images/quaggan_cut_frostsaw.gif";
import anglerFish from "../images/angler.gif";
import dolphin from "../images/dolphin.png";
import dolphinSwimmer from "../images/dolphin_swim.gif";

// Every swimmer that can appear. Only one of each type can be on screen at a time.
// Optional per-swimmer overrides: duration: { min, max }, top: { min, max }
// min, max are in seconds to cross the entire screen
export const SWIMMERS = [
  {
    type: "quaggan",
    src: quagganSwimmer,
    scale: 1,
    duration: { min: 10, max: 14 },
  },
  {
    type: "angler",
    src: anglerFish,
    scale: 1,
    duration: { min: 10, max: 20 },
  },
  {
    type: "dolphin",
    src: dolphin,
    scale: 2.5,
    duration: { min: 4, max: 5 },
  },
  {
    type: "dolphin2",
    src: dolphinSwimmer,
    scale: 2.5,
    duration: { min: 3, max: 5 },
  },
];

// How often and how likely new swimmers appear
export const SPAWN_CONFIG = {
  firstCheckDelay: 10000, // ms before the first spawn check
  checkDelay: { min: 4000, max: 40000 }, // ms between spawn checks

  // Spawn chance = decay ^ (swimmers currently on screen)
  decay: 0.3,
};

// How each swimmer moves
export const SWIM_CONFIG = {
  baseWidth: 90, // px, width of a swimmer at scale 1
  duration: { min: 12, max: 20 }, // seconds to cross the screen (fallback)
  top: { min: 10, max: 85 }, // vertical position in vh
};
