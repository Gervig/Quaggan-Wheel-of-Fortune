import { fitText } from "../utils/textFitUtils";
import Confetti from "react-confetti";
import { useEffect, useRef } from "react";
import makinItRain from "../images/makin_it_rain.png";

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
    <div className="panel winner-menu">
      {/* Winner sound */}
      <audio ref={audioRef} src={require("../sounds/nice teeth.ogg")} muted={muted} />

      {/* Full-screen dark overlay */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 1001,
        }}
        onClick={onClose}
      />

      {/* Confetti: fixed, covers viewport, above overlay, below modal */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: "none",
          zIndex: 1002,
        }}
      >
        <Confetti
          style={{ width: "100vw", height: "100vh" }}
          recycle={true}
          numberOfPieces={confettiIntensity}
        />
      </div>

      {/* Modal container above everything */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1003,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
        onClick={onClose}
      >
        <div
          style={{
            position: "relative",
            border: "2px solid #e74c3c",
            borderRadius: 16,
            boxShadow: "0 4px 16px #ccc",
            padding: "32px 32px 0 32px",
            maxWidth: "90vw",
            boxSizing: "border-box",
            textAlign: "center",
            overflow: "hidden",
            minHeight: "600px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            background: "#fff",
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
              pointerEvents: "none",
              zIndex: 1,
            }}
          />
          {/* Modal content */}
          <div
            style={{
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              position: "relative",
              zIndex: 2,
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

      {/* Confetti: fixed, covers viewport, behind overlay and modal */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: "none",
          zIndex: 1000,
        }}
      >
        <Confetti
          style={{ width: "100vw", height: "100vh" }}
          recycle={true}
          numberOfPieces={confettiIntensity}
        />
      </div>
    </div>
  );
}

export default WinnerMenu;
