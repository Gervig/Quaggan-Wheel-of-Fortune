/** Christmas theme settings. */
export const christmasConfig = {
  /** Master switch for the whole theme. */
  enabled: true,
  /** Season dates in DD-MM format (same year, both inclusive). */
  season: {
    start: "01-12",
    end: "31-12",
  },
  /** Turn individual decorations on or off. */
  decorations: {
    lights: true,
    icicles: true,
    wreath: true,
    holly: true,
    stockings: true,
    candyCanes: true,
    presents: true,
    tree: true,
    santa: true,
  },
  santa: {
    firstDelay: 3000, // ms before the first flight
    delay: { min: 20000, max: 60000 }, // ms between flights
    duration: { min: 14, max: 22 }, // seconds to cross the screen
    top: { min: 8, max: 70 }, // vertical position in vh
    width: 330, // px
    sound: {
      enabled: true,
      hoHoPosition: 1 / 3, // how far across the screen Santa is when he laughs (0-1)
      hoHoVolume: 0.8,
      bellVolume: 0.4,
      fadeSeconds: 3, // sleigh bells fade in as he arrives and out as he leaves
    },
  },
};

export function isChristmasSeason(date = new Date()) {
  const { enabled, season } = christmasConfig;
  if (!enabled) return false;

  // "DD-MM" -> MMDD number, so dates can be compared
  const toNumber = (value) => {
    const [day, month] = value.split("-").map(Number);
    return month * 100 + day;
  };
  const today = (date.getMonth() + 1) * 100 + date.getDate();

  return today >= toNumber(season.start) && today <= toNumber(season.end);
}

export default christmasConfig;
