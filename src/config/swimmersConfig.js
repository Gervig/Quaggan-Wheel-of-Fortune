import quagganSwimmer from "../images/quaggan_cut_frostsaw.gif";
import anglerFish from "../images/angler.gif";
import dolphinSwimmer2 from "../images/dolphin_swim2.gif";

// Every swimmer that can appear. Only one of each type can be on screen at a time.
// Optional per-swimmer overrides: duration: { min, max }, top: { min, max }
export const SWIMMERS = [
  { type: "quaggan", src: quagganSwimmer, scale: 1 },
  { type: "angler", src: anglerFish, scale: 1 },
  { type: "dolphin2", src: dolphinSwimmer2, scale: 3},
];

// How often and how likely new swimmers appear
export const SPAWN_CONFIG = {
  firstCheckDelay: 2000,                // ms before the first spawn check
  checkDelay: { min: 1000, max: 2000 }, // ms between spawn checks

  // Spawn chance = decay ^ (swimmers currently on screen)
  decay: 0.3,
};

// How each swimmer moves
export const SWIM_CONFIG = {
  baseWidth: 90,                  // px, width of a swimmer at scale 1
  duration: { min: 12, max: 20 }, // seconds to cross the screen
  top: { min: 10, max: 85 },      // vertical position in vh
};