import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import html2canvas from "html2canvas";
import PublishContent from "./PublishContent.jsx";

const captureOptions = {
  backgroundColor: null,
  useCORS: true,
  scale: Math.min(window.devicePixelRatio || 1, 2),
  logging: false,
  onclone: (clonedDocument) => {
    const style = clonedDocument.createElement("style");
    style.textContent = `
      .publish-copy-button,
      .publish-window-close-button,
      [style*="publishButtonStyle"],
      .publish-button-container {
        display: none !important;
      }
    `;
    clonedDocument.head.appendChild(style);
  },
};

async function canvasToBlob(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((result) => resolve(result), "image/png", 1);
  });
}

function PublishWindow({
  visible,
  onClose,
  bannerTitle,
  bannerSubtitle,
  leftGif,
  rightGif,
  wheelSelector,
  winnerSelector,
}) {
  const contentRef = useRef(null);
  const [wheelSourceNode, setWheelSourceNode] = useState(null);
  const [winnerSourceNode, setWinnerSourceNode] = useState(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  const clearState = () => {
    setWheelSourceNode(null);
    setWinnerSourceNode(null);
    setIsLoadingPreview(false);
    setIsCopying(false);
    setCopyMessage("");
  };

  useEffect(() => {
    if (!visible) {
      document.body.style.overflowX = "";
      document.body.style.overflowY = "";
      clearState();
      return undefined;
    }

    document.body.style.overflowX = "hidden";
    document.body.style.overflowY = "hidden";

    let cancelled = false;

    const locateAssets = async () => {
      setIsLoadingPreview(true);

      const wheelNode = document.querySelector(wheelSelector);
      const winnerNode = document.querySelector(winnerSelector);

      if (!wheelNode || !winnerNode) {
        if (!cancelled) {
          setIsLoadingPreview(false);
        }
        return;
      }

      try {
        if (cancelled) return;

        setWheelSourceNode(wheelNode);
        setWinnerSourceNode(winnerNode);
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to prepare publish preview:", error);
        }
      } finally {
        if (!cancelled) setIsLoadingPreview(false);
      }
    };

    const timer = window.setTimeout(() => {
      locateAssets();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.body.style.overflowX = "";
      document.body.style.overflowY = "";
    };
  }, [visible, wheelSelector, winnerSelector]);

  const handleCopyImage = async () => {
    if (!contentRef.current || isLoadingPreview) return;

    try {
      setIsCopying(true);
      setCopyMessage("");

      const canvas = await html2canvas(contentRef.current, {
        ...captureOptions,
        onclone: (clonedDocument) => {
          const style = clonedDocument.createElement("style");
          style.textContent = `
            .publish-copy-button,
            .publish-window-close-button,
            .publish-copy-label,
            .wheel-status-message,
            .publish-button-container {
              display: none !important;
            }

            [data-publish-content-root="true" *],
            [data-publish-content-root="true"] {
              backdrop-filter: none !important;
            }

            .qw-line-wheel {
              background: none !important;
              -webkit-text-fill-color: #60c8ff !important;
              color: #60c8ff !important;
              text-shadow: 0 0 16px rgba(96, 200, 255, 0.8), 0 2px 4px rgba(0, 60, 120, 0.8) !important;
            }

            .qw-line-fortune {
              background: none !important;
              -webkit-text-fill-color: #ffb820 !important;
              color: #ffb820 !important;
              text-shadow: 0 0 16px rgba(255, 180, 30, 0.8), 0 2px 4px rgba(120, 40, 0, 0.8) !important;
            }
          `;
          clonedDocument.head.appendChild(style);
        },
      });
      const blob = await canvasToBlob(canvas);

      if (!blob) {
        throw new Error("Could not create image blob.");
      }

      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        throw new Error("Clipboard image copy is not supported in this browser.");
      }

      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);

      setCopyMessage("Image copied to clipboard");
    } catch (error) {
      console.error("Failed to copy image:", error);
      setCopyMessage("Failed to copy image");
    } finally {
      setIsCopying(false);
    }
  };

  useEffect(() => {
    if (!copyMessage) return undefined;
    const timer = window.setTimeout(() => setCopyMessage(""), 2200);
    return () => window.clearTimeout(timer);
  }, [copyMessage]);

  const copyButtonDisabled = isLoadingPreview || isCopying || !wheelSourceNode || !winnerSourceNode;

  if (!visible) return null;

  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        background: "rgba(2, 10, 28, 0.72)",
        backdropFilter: "blur(6px)",
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "auto",
        }}
      >
        <div
          style={{
            minHeight: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            boxSizing: "border-box",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "min(1180px, 92vw)",
              height: "min(860px, calc(100vh - 52px))",
            }}
          >
            <PublishContent
              ref={contentRef}
              bannerTitle={bannerTitle}
              bannerSubtitle={bannerSubtitle}
              leftGif={leftGif}
              rightGif={rightGif}
              wheelSourceNode={wheelSourceNode}
              winnerSourceNode={winnerSourceNode}
            />

            <button
              type="button"
              className="publish-window-close-button"
              onClick={onClose}
              aria-label="Close publish window"
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                width: 40,
                height: 40,
                borderRadius: 999,
                border: "1px solid rgba(120, 220, 255, 0.35)",
                background: "rgba(4, 16, 34, 0.9)",
                color: "#d8f4ff",
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(0, 0, 0, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                zIndex: 2,
              }}
            >
              ×
            </button>

            <div
              className="publish-copy-label"
              style={{
                position: "absolute",
                right: 18,
                bottom: 78,
                color: "rgba(170, 230, 255, 0.92)",
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                textShadow: "0 0 10px rgba(64, 200, 255, 0.35)",
                zIndex: 2,
              }}
            >
              Copy
            </div>

            <button
              type="button"
              className="publish-copy-button"
              onClick={handleCopyImage}
              disabled={copyButtonDisabled}
              title="Copy image to clipboard"
              aria-label="Copy image to clipboard"
              style={{
                position: "absolute",
                right: 18,
                bottom: 18,
                width: 56,
                height: 56,
                borderRadius: 16,
                border: "1px solid rgba(120, 220, 255, 0.45)",
                background: copyButtonDisabled
                  ? "linear-gradient(145deg, rgba(8, 32, 60, 0.8), rgba(3, 16, 32, 0.92))"
                  : "linear-gradient(145deg, rgba(9, 44, 82, 0.96), rgba(3, 20, 40, 0.98))",
                color: copyButtonDisabled ? "rgba(180, 220, 235, 0.5)" : "#bfefff",
                cursor: copyButtonDisabled ? "not-allowed" : "pointer",
                boxShadow:
                  "0 8px 20px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(180, 235, 255, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
                transition:
                  "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",
                opacity: copyButtonDisabled ? 0.8 : 1,
                zIndex: 2,
              }}
              onMouseEnter={(event) => {
                if (copyButtonDisabled) return;
                event.currentTarget.style.transform = "translateY(-1px)";
                event.currentTarget.style.borderColor = "rgba(160, 235, 255, 0.75)";
                event.currentTarget.style.boxShadow =
                  "0 10px 22px rgba(0, 0, 0, 0.42), 0 0 18px rgba(64, 200, 255, 0.22), inset 0 1px 0 rgba(180, 235, 255, 0.18)";
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = "translateY(0)";
                event.currentTarget.style.borderColor = "rgba(120, 220, 255, 0.45)";
                event.currentTarget.style.boxShadow =
                  "0 8px 20px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(180, 235, 255, 0.12)";
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="26"
                height="26"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="12" height="12" rx="2" />
                <rect x="3" y="3" width="12" height="12" rx="2" />
              </svg>
            </button>

            {copyMessage ? (
              <div
                style={{
                  position: "absolute",
                  right: 84,
                  bottom: 34,
                  padding: "8px 12px",
                  borderRadius: 12,
                  border: "1px solid rgba(120, 220, 255, 0.3)",
                  background: "rgba(4, 16, 34, 0.92)",
                  color: "#d8f4ff",
                  fontSize: 13,
                  fontWeight: 700,
                  zIndex: 2,
                }}
              >
                {copyMessage}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default PublishWindow;
