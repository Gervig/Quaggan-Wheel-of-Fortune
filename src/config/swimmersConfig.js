import quagganSwimmer from "../images/quaggan_cut_frostsaw.gif";
import anglerFish from "../images/angler.gif";

// Every swimmer that can appear. Only one of each type can be on screen at a time.
// Optional per-swimmer overrides: duration: { min, max }, top: { min, max }
export const SWIMMERS = [
  { type: "quaggan", src: quagganSwimmer },
  { type: "angler", src: anglerFish },
];

// How often and how likely new swimmers appear
export const SPAWN_CONFIG = {
  firstCheckDelay: 6000,                 // ms before the first spawn check
  checkDelay: { min: 6000, max: 10000 }, // ms between spawn checks

  // Spawn chance = decay ^ (swimmers currently on screen)
  // 0.3 -> 0 on screen: 100%, 1: 30%, 2: 9%, 3: 2.7% ...
  // Lower = crowds are rarer, higher = crowds are more common
  decay: 0.3,
};

// How each swimmer moves
export const SWIM_CONFIG = {
  duration: { min: 12, max: 20 }, // seconds to cross the screen
  top: { min: 10, max: 85 },      // vertical position in vh
};