import { useState } from "react";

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

const SUCCESS = [QuagFingerguns, QuagHi, QuagHigh5, QuagThumbsUP];
const FAILURE = [QuagWhistle, QuagStress, QuagShrug, QuagSendHelp, QuagFace, QuagDead, QuagAwks, QuagganKeyboard];

export default function QuagganEmoji({ type, inline = false, size = 96, className = "", style }) {
  const [src] = useState(() => {
    const pool = type === "success" ? SUCCESS : FAILURE;
    return pool[Math.floor(Math.random() * pool.length)];
  });

  const baseStyle = {
    display: "block",
    margin: inline ? 0 : "8px auto 0",
    height: size,
    width: "auto",
    ...style,
  };

  return (
    <img
      src={src}
      alt=""
      className={className}
      style={baseStyle}
    />
  );
}
