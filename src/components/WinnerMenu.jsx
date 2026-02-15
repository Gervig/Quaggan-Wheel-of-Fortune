import { fitText } from "../utils/textFitUtils";
import Confetti from "react-confetti";
import { useEffect, useRef } from "react";
import makinItRain from "../images/makin_it_rain.png";

// TODO: add toggle for confetti in settings or temp. hide button
// TODO: make confetti intensity adjustable in settings, test max performance impact
// TODO: confetti doesn't fall over items panel
// TODO: confetti is in the background of menu (the shadow is rendered ontop of it)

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

  // Handle modal open/close effects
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

  // Fit winner text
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
      {/* Winner sound */}
      <audio ref={audioRef} src={require("../sounds/nice teeth.ogg")} muted={muted} />

      {/* Confetti */}
      <Confetti
        style={{ zIndex: 100 }}
        recycle={true}
        numberOfPieces={confettiIntensity}
      />

      {/* Dark overlay */}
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
        {/* Modal container */}
        <div
          style={{
            position: "relative",
            background: "#fff", // default background
            border: "2px solid #e74c3c",
            borderRadius: 16,
            boxShadow: "0 4px 16px #ccc",
            padding: "32px 32px 0 32px",
            zIndex: 1010,
            maxWidth: "90vw",
            boxSizing: "border-box",
            textAlign: "center",
            overflow: "hidden",
            minHeight: "600px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* PNG overlay: absolutely positioned, below modal content */}
          <img
            src={makinItRain}
            alt="Makin it rain"
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              width: "100%",
              height: "auto",
              pointerEvents: "none", // allow clicks to pass through
              zIndex: 100, // behind content
            }}
          />

          {/* Modal content */}
          <div
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              position: "relative", // make content above PNG
              zIndex: 101,
            }}
          >
            <h2 style={{ marginTop: 0 }}>Winner!</h2>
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
      </div>
    </>
  );
}

export default WinnerMenu;
