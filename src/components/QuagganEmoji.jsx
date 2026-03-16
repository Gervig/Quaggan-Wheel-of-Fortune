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

const SUCCESS = [QuagFingerguns, QuagHi, QuagHigh5, QuagThumbsUP];
const FAILURE = [QuagWhistle, QuagStress, QuagShrug, QuagSendHelp, QuagFace, QuagDead, QuagAwks];

export default function QuagganEmoji({ type }) {
  const [src] = useState(() => {
    const pool = type === "success" ? SUCCESS : FAILURE;
    return pool[Math.floor(Math.random() * pool.length)];
  });

  return (
    <img
      src={src}
      alt=""
      style={{ display: "block", margin: "8px auto 0", height: 96 }}
    />
  );
}
