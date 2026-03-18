import QuagFingerguns from "../images/QuagFingerguns.webp";
import QuagHi from "../images/QuagHi.webp";
import QuagHigh5 from "../images/QuagHigh5.webp";
import QuagThumbsUP from "../images/QuagThumbsUP.webp";
import QuagWhistle from "../images/QuagWhistle.webp";
import QuagStress from "../images/QuagStress.webp";
import QuagShrug from "../images/QuagShrug.webp";
import QuagSendHelp from "../images/QuagSendHelp.webp";
import QuagFace from "../images/QuagFace.webp";
import QuagDead from "../images/QuagDead.webp";
import QuagAwks from "../images/QuagAwks.webp";
import QuagganKeyboard from "../images/KeyboardQuaggan.png";
import QuagganSanta from "../images/QuagSanta.png";
import QuagganFacepalm from "../images/QuagFacepalm.png";
import QuagganFrench from "../images/FrenchQuaggan.png";

export const SUCCESS_EMOJIS = [QuagFingerguns, QuagHi, QuagHigh5, QuagThumbsUP];
export const FAILURE_EMOJIS = [
  QuagWhistle,
  QuagStress,
  QuagShrug,
  QuagSendHelp,
  QuagFace,
  QuagDead,
  QuagAwks,
  QuagganKeyboard,
  QuagganFacepalm,
];
export const OTHER_EMOJIS = [QuagganSanta, QuagganFrench];

const ALL_EMOJIS = [...SUCCESS_EMOJIS, ...FAILURE_EMOJIS, ...OTHER_EMOJIS];

const hashString = (value) => {
  const text = String(value || "");
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
};

export const pickQuagganEmoji = ({ type = "failure", seed } = {}) => {
  const pool =
    type === "success"
      ? SUCCESS_EMOJIS
      : type === "all"
      ? ALL_EMOJIS
      : FAILURE_EMOJIS;

  if (pool.length === 0) {
    return "";
  }

  if (seed === undefined || seed === null || seed === "") {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const selectedIndex = hashString(seed) % pool.length;
  return pool[selectedIndex];
};
