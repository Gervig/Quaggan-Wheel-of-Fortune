import { useState } from "react";
import { pickQuagganEmoji } from "../utils/quagganEmojiPool";

export default function QuagganEmoji({ type, inline = false, size = 96, className = "", style }) {
  const [src] = useState(() => pickQuagganEmoji({ type: type || "failure" }));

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
