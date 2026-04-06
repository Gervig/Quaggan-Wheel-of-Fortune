import { forwardRef, useEffect, useRef } from "react";
import TitleBanner from "./TitleBanner.jsx";
import UnderwaterBackground from "./UnderwaterBackground.jsx";

const defaultPanelStyle = {
  border: "1px solid rgba(120, 220, 255, 0.2)",
  borderRadius: 28,
  background:
    "linear-gradient(160deg, rgba(6, 24, 50, 0.96) 0%, rgba(3, 14, 32, 0.98) 100%)",
  boxShadow: "0 18px 60px rgba(0, 0, 0, 0.42)",
};

function cloneForPublish(sourceNode, kind) {
  if (!sourceNode) return null;

  const clone = sourceNode.cloneNode(true);

  if (kind === "wheel") {
    clone.querySelectorAll("button").forEach((buttonNode) => {
      buttonNode.remove();
    });

    clone.querySelectorAll("span, div, p").forEach((node) => {
      const text = (node.textContent || "").trim().toLowerCase();
      if (text === "spin" && node.children.length === 0) {
        node.remove();
      }
    });

    clone.querySelectorAll(".wheel-status-message").forEach((statusNode) => {
      statusNode.remove();
    });

    clone.style.width = "100%";
    clone.style.maxWidth = "680px";
    clone.style.aspectRatio = "1 / 1";
    clone.style.transform = "none";
    clone.style.transformOrigin = "center";
    clone.style.margin = "0 auto";
    clone.style.height = "auto";
    clone.style.setProperty("--wheel-scale", "1");
  }

  if (kind === "winner") {
    clone.querySelectorAll(".publish-button-container").forEach((publishButtonNode) => {
      publishButtonNode.remove();
    });

    clone.style.width = "100%";
    clone.style.maxWidth = "100%";
    clone.style.minHeight = "0";
    clone.style.maxHeight = "none";
    clone.style.height = "auto";
    clone.style.padding = "24px 24px 0 24px";
    clone.style.transform = "none";
    clone.style.margin = "0";
    clone.style.backdropFilter = "none";

    clone.querySelectorAll("*").forEach((node) => {
      if (node.style && node.style.backdropFilter) {
        node.style.backdropFilter = "none";
      }
    });
  }

  return clone;
}

const PublishContent = forwardRef(function PublishContent(
  {
    bannerTitle = "Quaggan Wheel",
    bannerSubtitle = "Fortune",
    leftGif,
    rightGif,
    wheelSourceNode,
    winnerSourceNode,
  },
  ref,
) {
  const wheelMountRef = useRef(null);
  const winnerMountRef = useRef(null);

  useEffect(() => {
    const mountNode = wheelMountRef.current;
    if (!mountNode) return;

    mountNode.innerHTML = "";
    const clonedWheel = cloneForPublish(wheelSourceNode, "wheel");
    if (clonedWheel) {
      mountNode.appendChild(clonedWheel);
    }
  }, [wheelSourceNode]);

  useEffect(() => {
    const mountNode = winnerMountRef.current;
    if (!mountNode) return;

    mountNode.innerHTML = "";
    const clonedWinner = cloneForPublish(winnerSourceNode, "winner");
    if (clonedWinner) {
      mountNode.appendChild(clonedWinner);

      const fitWinnerPreview = () => {
        const availableHeight = mountNode.clientHeight;
        const winnerHeight = clonedWinner.getBoundingClientRect().height;

        if (!availableHeight || !winnerHeight) return;

        const scale = Math.min(1, availableHeight / winnerHeight);
        clonedWinner.style.transform = `scale(${scale})`;
        clonedWinner.style.transformOrigin = "top center";
        clonedWinner.style.width = `${100 / scale}%`;
      };

      window.requestAnimationFrame(fitWinnerPreview);
    }
  }, [winnerSourceNode]);

  return (
    <div
      ref={ref}
      data-publish-content-root="true"
      style={{
        width: "min(1180px, 92vw)",
        height: "min(860px, calc(100vh - 52px))",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          padding: 14,
          boxSizing: "border-box",
          ...defaultPanelStyle,
          background:
            "linear-gradient(180deg, rgba(8, 27, 54, 0.98) 0%, rgba(3, 12, 28, 0.99) 100%)",
          overflow: "hidden",
        }}
      >
        <UnderwaterBackground staticMode />

        <div style={{ display: "flex", justifyContent: "center", position: "relative", zIndex: 1 }}>
          <TitleBanner
            title={bannerTitle}
            subtitle={bannerSubtitle}
            leftGif={leftGif}
            rightGif={rightGif}
            bobbing={false}
          />
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.08fr) minmax(0, 0.92fr)",
            gap: 12,
            alignItems: "stretch",
            flex: 1,
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              ...defaultPanelStyle,
              padding: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                "radial-gradient(circle at 50% 20%, rgba(64, 200, 255, 0.14), rgba(3, 14, 32, 0.96) 60%)",
              overflow: "hidden",
            }}
          >
            {wheelSourceNode ? (
              <div
                ref={wheelMountRef}
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              />
            ) : (
              <div
                style={{
                  color: "rgba(190, 230, 255, 0.8)",
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: "0.03em",
                }}
              >
                Preparing wheel preview...
              </div>
            )}
          </div>

          <div
            style={{
              ...defaultPanelStyle,
              padding: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                "radial-gradient(circle at 50% 20%, rgba(64, 200, 255, 0.12), rgba(3, 14, 32, 0.96) 60%)",
              overflow: "hidden",
            }}
          >
            {winnerSourceNode ? (
              <div
                ref={winnerMountRef}
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              />
            ) : (
              <div
                style={{
                  color: "rgba(190, 230, 255, 0.8)",
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: "0.03em",
                }}
              >
                Preparing winner menu preview...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default PublishContent;
