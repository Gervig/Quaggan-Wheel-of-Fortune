import { fitText } from "../utils/textFitUtils";
import Confetti from "react-confetti";
import { useEffect, useRef } from "react";

// TODO: add toggle for confetti in settings or temp. hide button
// TODO: make confetti intensity adjustable in settings, test max performance impact

const confettiIntensity = 200;

function WinnerMenu({
  winner,
  onClose,
  onSpinAgain,
  onRemoveAndSpin,
  visible,
  muted,
}) {
  const audioRef = useRef(null);

  useEffect(() => {
    if (visible) {
      document.body.style.overflowX = "hidden";
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      }
    } else {
      document.body.style.overflowX = "";
    }
    return () => {
      document.body.style.overflowX = "";
    };
  }, [visible]);

  const { display, fontSize } = fitText({
    text: winner,
    maxFontSize: 32,
    minFontSize: 14,
    maxWidth: 240,
    maxLength: 18,
    fontScale: 0.6,
  });

  if (!visible) return null;

  return (
    <>
      <audio ref={audioRef} src={require("../sounds/nice teeth.ogg")} muted={muted} />
      <Confetti
        style={{ zIndex: 100 }}
        recycle={true}
        numberOfPieces={confettiIntensity}
      />
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
        onClick={onClose}
      >
        <div
          style={{
            background: "#fff",
            border: "2px solid #e74c3c",
            borderRadius: 16,
            boxShadow: "0 4px 16px #ccc",
            padding: 32,
            zIndex: 1010,
            maxWidth: "90vw",
            boxSizing: "border-box",
            textAlign: "center",
            overflow: "hidden",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h2>Winner!</h2>
          <div
            style={{
              fontSize,
              color: "#e74c3c",
              fontWeight: "bold",
              margin: 16,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              height: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {display}
          </div>
          <button onClick={onSpinAgain} style={{ margin: 8, fontSize: 18 }}>
            Spin again
          </button>
          <button onClick={onRemoveAndSpin} style={{ margin: 8, fontSize: 18 }}>
            Remove name and spin again
          </button>
          <button onClick={onClose} style={{ margin: 8, fontSize: 18 }}>
            Close
          </button>
        </div>
      </div>
    </>
  );
}

export default WinnerMenu;
