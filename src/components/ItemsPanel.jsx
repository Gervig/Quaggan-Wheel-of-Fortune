import React, { useDeferredValue, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import Spinner from "./Spinner.jsx";
import InspectWindow from "./InspectWindow.jsx";
import iqLogo from "../images/iq_logo.png";
import { fetchWikiImageForItem } from "../services/gw2wiki/gw2WikiService";
import {
  clearLabelFilters,
  filterItems,
  labelDefs,
  toggleTriStateLabelFilter,
} from "../utils/itemFilters";

const rarityColors = {
  Basic: "#fff",
  Fine: "#4fc3f7",
  Masterwork: "#43a047",
  Rare: "#fbc02d",
  Exotic: "#ff9800",
  Ascended: "#e040fb",
  Legendary: "#8e24aa",
};

function getBestItemLink(item) {
  const link = item.chat_link || item.name || "";
  if (item.count > 1 && link) {
    return `${link}(${item.count})`;
  }
  return link;
}

const MESSAGE_CHAR_LIMIT = 199;

function buildAggregatedItemLinks(items) {
  const aggregated = new Map();

  items.forEach((item) => {
    const currentCount = typeof item.count === "number" ? item.count : 0;
    if (currentCount <= 0) return;

    const baseLink = item.chat_link || item.name || "";
    if (!baseLink) return;

    if (aggregated.has(baseLink)) {
      const entry = aggregated.get(baseLink);
      entry.totalCount += currentCount;
    } else {
      aggregated.set(baseLink, { link: baseLink, totalCount: currentCount });
    }
  });

  return Array.from(aggregated.values())
    .map(({ link, totalCount }) => {
      if (totalCount > 1 && link) {
        return `${link}(${totalCount})`;
      }
      return link;
    })
    .filter(Boolean);
}

function buildChatLinkBatches(links) {
  const batches = [];
  let currentBatch = [];
  let currentLength = 0;

  links.forEach((link) => {
    if (!link) return;

    // If a single link is longer than the limit, it must live alone in its own batch.
    if (link.length > MESSAGE_CHAR_LIMIT) {
      if (currentBatch.length) {
        batches.push(currentBatch);
        currentBatch = [];
        currentLength = 0;
      }
      batches.push([link]);
      return;
    }

    const separatorLength = currentBatch.length > 0 ? 1 : 0; // "\n" between links

    if (currentLength + separatorLength + link.length <= MESSAGE_CHAR_LIMIT) {
      currentBatch.push(link);
      currentLength += separatorLength + link.length;
    } else {
      if (currentBatch.length) {
        batches.push(currentBatch);
      }
      currentBatch = [link];
      currentLength = link.length;
    }
  });

  if (currentBatch.length) {
    batches.push(currentBatch);
  }

  return batches;
}

function ItemsPanel({
  isLoggedIn,
  username,
  isIqMember,
  items = [],
  labelFilters,
  setLabelFilters,
  loadError,
  loading,
  showSpinner,
  assignmentMode,
  assignmentWinnerName,
  onRemoveItem,
  onDecrementItem,
  onIncrementItem,
  onAssignItem,
  onResetItems,
  onUpdateItems,
  onAddItemRequest,
}) {
  const [hovered, setHovered] = useState(null);
  const [hoveredRect, setHoveredRect] = useState(null);
  const [popup, setPopup] = useState("");
  const [chatLinkBatches, setChatLinkBatches] = useState(null);
  const [showBatchPopup, setShowBatchPopup] = useState(false);
  const [copyButtonRect, setCopyButtonRect] = useState(null);
  const [wikiThumbs, setWikiThumbs] = useState({}); // itemId -> wiki image URL
  const [wikiLoading, setWikiLoading] = useState({}); // itemId -> boolean loading state for wiki image
  const [inspectedItem, setInspectedItem] = useState(null);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const handleLabelClick = (key) => {
    setLabelFilters((prev) => toggleTriStateLabelFilter(prev, key));
  };

  const handleClearFilters = () => {
    setLabelFilters(clearLabelFilters());
  };

  const handleRemove = (id) => onRemoveItem?.(id);

  const handleDecrement = (id) => {
    onDecrementItem?.(id);
  };

  const handleIncrement = (id) => {
    onIncrementItem?.(id);
  };

  // Filtering
  const filteredItems = filterItems(items, {
    labelFilters,
    searchTerm: deferredSearch,
  });

  const hasActiveFilters = Object.values(labelFilters).some((v) => v !== 0);

  const handleCopyLinks = (event) => {
    const links = buildAggregatedItemLinks(filteredItems);

    if (!links.length) {
      setPopup("No chat links to copy!");
      setTimeout(() => setPopup(""), 1200);
      return;
    }

    const fullMessage = links.join("\n");

    if (fullMessage.length <= MESSAGE_CHAR_LIMIT) {
      navigator.clipboard.writeText(fullMessage);
      setPopup("All chat links copied!");
      setTimeout(() => setPopup(""), 1200);
      return;
    }

    const batches = buildChatLinkBatches(links);

    if (batches.length === 1) {
      navigator.clipboard.writeText(batches[0].join("\n"));
      setPopup("Chat links copied (single long batch)!");
      setTimeout(() => setPopup(""), 1200);
      return;
    }

    const rect = event?.currentTarget?.getBoundingClientRect() || null;
    setCopyButtonRect(rect);
    setChatLinkBatches(batches);
    setShowBatchPopup(true);
  };

  const handleCopyBatch = (index) => {
    if (!chatLinkBatches || !chatLinkBatches[index]) return;
    const text = chatLinkBatches[index].join("\n");
    navigator.clipboard.writeText(text);
    setPopup(`Batch ${index + 1} copied!`);
    setShowBatchPopup(false);
    setChatLinkBatches(null);
    setTimeout(() => setPopup(""), 1200);
  };

  const handleCloseBatchPopup = () => {
    setShowBatchPopup(false);
    setChatLinkBatches(null);
  };

  const handleReset = () => {
    onResetItems?.();
    setPopup("Items reset!");
    setTimeout(() => setPopup(""), 1200);
  };

  const handleUpdate = async () => {
    await onUpdateItems?.();
    setPopup("Items updated from server!");
    setTimeout(() => setPopup(""), 1200);
  };

  const handleAddItem = () => {
    onAddItemRequest?.();
  };

  const hoveredItem = filteredItems.find((i) => i.id === hovered) || null;
  const inspectedWikiSrc = inspectedItem ? wikiThumbs[inspectedItem.id] : null;
  const inspectedImageSrc = inspectedItem
    ? (inspectedItem.image_url && String(inspectedItem.image_url).trim()) ||
      (inspectedWikiSrc && String(inspectedWikiSrc).trim()) ||
      null
    : null;

  const inspectedIndex =
    inspectedItem && filteredItems.length
      ? filteredItems.findIndex((i) => i.id === inspectedItem.id)
      : -1;

  // With circular navigation, prev/next are available whenever we
  // have an inspected item and more than one item in the filtered list
  const hasPrevInspected =
    inspectedItem && filteredItems.length > 1 && inspectedIndex !== -1;
  const hasNextInspected = hasPrevInspected;

  const handleInspectPrev = () => {
    if (!inspectedItem) return;
    const idx = filteredItems.findIndex((i) => i.id === inspectedItem.id);
    if (idx === -1 || filteredItems.length === 0) return;
    const prevIndex = idx === 0 ? filteredItems.length - 1 : idx - 1;
    setInspectedItem(filteredItems[prevIndex]);
  };

  const handleInspectNext = () => {
    if (!inspectedItem) return;
    const idx = filteredItems.findIndex((i) => i.id === inspectedItem.id);
    if (idx === -1 || filteredItems.length === 0) return;
    const nextIndex = idx === filteredItems.length - 1 ? 0 : idx + 1;
    setInspectedItem(filteredItems[nextIndex]);
  };

  const handleInspectCopyLink = () => {
    if (!inspectedItem) return;
    const link = getBestItemLink(inspectedItem);
    if (!link) {
      setPopup("No chat link to copy for this item!");
    } else {
      navigator.clipboard.writeText(link);
      setPopup("Chat link copied to clipboard!");
    }
    setTimeout(() => setPopup(""), 1200);
  };

  // Fetch GW2 wiki image for hovered or inspected item via gw2WikiService
  useEffect(() => {
    const wikiTarget = hoveredItem || inspectedItem;
    if (!wikiTarget || !wikiTarget.name) return;
    // If backend already provided a wiki image URL, no need to fetch
    if (wikiTarget.image_url) return;
    if (wikiThumbs[wikiTarget.id]) return;

    let cancelled = false;

    const targetId = wikiTarget.id;

    // Mark this item as loading from the wiki while we fetch
    setWikiLoading((prev) => ({ ...prev, [targetId]: true }));

    (async () => {
      const src = await fetchWikiImageForItem(wikiTarget);
      if (cancelled) return;
      if (src) {
        setWikiThumbs((prev) => ({ ...prev, [wikiTarget.id]: src }));
      }
      setWikiLoading((prev) => ({ ...prev, [targetId]: false }));
    })();

    return () => {
      cancelled = true;
      setWikiLoading((prev) => ({ ...prev, [targetId]: false }));
    };
  }, [hoveredItem, inspectedItem, wikiThumbs]);

  // Handler for mouse enter to set hovered and rect
  const handleItemMouseEnter = (id, event) => {
    setHovered(id);
    if (event?.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      setHoveredRect(rect);
    }
  };

  // Handler for mouse leave
  const handleItemMouseLeave = () => {
    setHovered(null);
    setHoveredRect(null);
  };

  return (
    <>
      <div className="items-panel" style={{ position: "relative", zIndex: 1002 }}>
        {assignmentMode && (
          <div style={{ marginBottom: 12, color: "#9be7ff", fontSize: 13, fontWeight: 700 }}>
            Assign mode: click an item below to give it to {assignmentWinnerName}.
          </div>
        )}
        <h2>
          {isIqMember && (
            <img
              src={iqLogo}
              alt="IQ guild logo"
              style={{
                height: 26,
                width: "auto",
                marginRight: 8,
                verticalAlign: "middle",
              }}
            />
          )}
          Items
        </h2>
        <input
          type="text"
          className="login-input"
          placeholder="Search item name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ marginBottom: 12 }}
        />
        {/* Label filter bar */}
        <div style={{ display: "flex", flexWrap: "wrap", columnGap: 18, rowGap: 10, marginBottom: 18, alignItems: "center" }}>
          {labelDefs.map(({ key }) => {
            const state = labelFilters[key];
            let bg = "#f2f2f2", color = "#222", border = "1.5px solid #ddd";
            if (state === 1)  { bg = "#43a047"; color = "#fff"; border = "1.5px solid #43a047"; }
            if (state === -1) { bg = "#e74c3c"; color = "#fff"; border = "1.5px solid #e74c3c"; }
            return (
              <button
                key={key}
                onClick={() => handleLabelClick(key)}
                style={{ position: "relative", display: "inline-flex", alignItems: "center", background: bg, color, border, borderRadius: 22, padding: "6px 18px", fontWeight: 600, fontSize: 16, cursor: "pointer", transition: "all 0.15s" }}
              >
                {state !== 0 && <span style={{ position: "absolute", left: 8, fontWeight: "bold" }}>{state === 1 ? "✓" : "✕"}</span>}
                <span style={{ paddingLeft: state !== 0 ? 16 : 0 }}>{key}</span>
              </button>
            );
          })}
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="names-btn secondary"
              style={{ marginLeft: 4 }}
            >
              Clear
            </button>
          )}
        </div>

        {loadError && (
          <div
            style={{
              marginTop: 4,
              marginBottom: 4,
              textAlign: "center",
              fontSize: 20,
              color: "rgba(180, 220, 255, 0.8)",
            }}
          >
            {loadError === "missing_api_key" ? (
              <>
                Set an API key on your{" "}
                <Link
                  to={username ? `/users/${username}` : "/"}
                  style={{ color: "#90e0ef" }}
                >
                  user page
                </Link>{" "}
                to see Guild stash
              </>
            ) : (
              loadError
            )}
          </div>
        )}

        {loading && loadError !== "missing_api_key" && showSpinner && (
          <>
            <Spinner />
            <p className="login-help-text" style={{ marginTop: 8, textAlign: "center" }}>
              Loading items from stash
            </p>
          </>
        )}

        {/* Items grid (hidden while loading) */}
        {!loading && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, minHeight: 120, overflow: "visible", position: "relative" }}>
            {filteredItems.map((item, idx) => {
              const isHovered = hovered === item.id;
              const isInspected = inspectedItem && inspectedItem.id === item.id;
              const baseBorderColor = rarityColors[item.rarity] || "#bbb";
              const borderWidth = isInspected ? 4 : 3;
              const borderColor = isInspected ? "#90e0ef" : baseBorderColor;
              const boxShadow = isInspected
                ? "0 0 22px rgba(144, 224, 239, 0.95), 0 0 10px rgba(144, 224, 239, 0.9)"
                : isHovered
                ? "0 0 8px #888"
                : undefined;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  style={{ position: "relative", width: 56, height: 56, border: `${borderWidth}px solid ${borderColor}`, borderRadius: 8, overflow: "visible", background: isInspected ? "#111827" : "#222", cursor: assignmentMode ? (item.count > 0 ? "copy" : "not-allowed") : "pointer", boxShadow, transition: "box-shadow 0.2s, border-color 0.2s, background-color 0.2s", zIndex: isHovered || isInspected ? 20 : 1 }}
                  onMouseEnter={(e) => handleItemMouseEnter(item.id, e)}
                  onMouseLeave={handleItemMouseLeave}
                  onClick={() => {
                    if (assignmentMode) {
                      if (item.count > 0) {
                        onAssignItem?.(item);
                      }
                      return;
                    }
                    setInspectedItem(item);
                  }}
                >
                  <img
                    src={item.icon}
                    alt={item.name}
                    style={{ width: "100%", height: "100%", objectFit: "contain", opacity: item.count === 0 ? 0.3 : 1, pointerEvents: "auto" }}
                  />

                  {isHovered && !assignmentMode && (
                    <>
                      <button title="Decrement" onClick={(e) => { e.stopPropagation(); handleDecrement(item.id); }}
                        style={{ position: "absolute", top: 3, left: 3, width: 18, height: 18, background: "#fbc02d", color: "#222", border: "none", borderRadius: 4, fontWeight: "bold", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 201, padding: 0 }}>–</button>
                      <button title="Increment" onClick={(e) => { e.stopPropagation(); handleIncrement(item.id); }}
                        style={{ position: "absolute", top: 3, right: 3, width: 18, height: 18, background: "#43a047", color: "#fff", border: "none", borderRadius: 4, fontWeight: "bold", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 201, padding: 0 }}>+</button>
                      <button title="Remove" onClick={(e) => { e.stopPropagation(); handleRemove(item.id); }}
                        style={{ position: "absolute", bottom: 3, left: 3, width: 18, height: 18, background: "#e74c3c", color: "#fff", border: "none", borderRadius: 4, fontWeight: "bold", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 201, padding: 0 }}>×</button>
                    </>
                  )}

                  <span style={{ position: "absolute", right: 4, bottom: 2, background: "rgba(0,0,0,0.7)", color: "#fff", fontWeight: "bold", fontSize: 16, padding: "0 6px", borderRadius: 6, pointerEvents: "none" }}>
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {/* Inspect modal for a single item (uses DTO image_url, wiki image, or icon) */}
        <InspectWindow
          visible={!!inspectedItem}
          title={inspectedItem ? inspectedItem.name : ""}
          imageSrc={inspectedImageSrc}
          isImageLoading={
            !!(
              inspectedItem &&
              wikiLoading[inspectedItem.id] &&
              !inspectedImageSrc
            )
          }
          accentColor={
            inspectedItem ? rarityColors[inspectedItem.rarity] || "#234" : "#234"
          }
          fallbackText="No preview image available for this item."
          onClose={() => setInspectedItem(null)}
          onCopy={inspectedItem ? handleInspectCopyLink : undefined}
          onPrev={hasPrevInspected ? handleInspectPrev : undefined}
          onNext={hasNextInspected ? handleInspectNext : undefined}
        />

        {/* Hover tooltip — rendered at top right of hovered item, above all UI */}
        {hoveredItem && hoveredRect &&
          createPortal(
            (() => {
              const wikiSrc = wikiThumbs[hoveredItem.id];
              const imageSrc =
                (hoveredItem.image_url && String(hoveredItem.image_url).trim()) ||
                (wikiSrc && String(wikiSrc).trim()) ||
                null;

              const isWikiLoading = !!wikiLoading[hoveredItem.id];

              return (
                <div
                  style={{
                    position: "fixed",
                    left: hoveredRect.right + 8,
                    top: hoveredRect.top,
                    zIndex: 1100,
                    background: "rgba(20, 30, 50, 0.98)",
                    border: "2px solid #234",
                    borderRadius: 10,
                    boxShadow: "0 4px 16px #001a",
                    padding: 14,
                    minWidth: imageSrc ? 120 : "auto",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: imageSrc ? 8 : 0,
                    pointerEvents: "none",
                  }}
                >
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: 16,
                  marginBottom: imageSrc ? 4 : 0,
                  color: "#cbe8ff",
                  textShadow: "0 1px 4px #001a",
                }}
              >
                {hoveredItem.name}
              </div>
              {/* Prefer DTO image_url; fall back to wiki render only (no icon fallback here) */}
              {imageSrc && (
                <img
                  src={imageSrc}
                  alt={hoveredItem.name}
                  style={{
                    width: 140,
                    height: 140,
                    objectFit: "contain",
                    borderRadius: 8,
                    border: `2px solid ${rarityColors[hoveredItem.rarity] || "#234"}`,
                    background: "#182040",
                  }}
                />
              )}
              {!imageSrc && isWikiLoading && (
                <div
                  style={{
                    marginTop: 8,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    color: "#cbe8ff",
                    fontSize: 13,
                  }}
                >
                  <Spinner />
                  <div style={{ marginTop: 4, opacity: 0.9 }}>
                    Loading image
                  </div>
                </div>
              )}
            </div>
              );
            })(),
            document.body
          )}

        {showBatchPopup && chatLinkBatches && copyButtonRect &&
          createPortal(
            <div
              style={{
                position: "fixed",
                left: copyButtonRect.left + copyButtonRect.width / 2 + 80,
                top: copyButtonRect.top,
                transform: "translate(-50%, -110%)",
                background: "#222",
                color: "#fff",
                padding: "12px 16px",
                borderRadius: 8,
                boxShadow: "0 2px 8px #0008",
                zIndex: 10001,
                minWidth: 260,
              }}
            >
              <div style={{ marginBottom: 8, fontWeight: "bold", fontSize: 14 }}>
                Chat link message too long, breaking it up into batches
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                {chatLinkBatches.map((batch, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleCopyBatch(idx)}
                    className="names-btn primary"
                    style={{ fontSize: 14, padding: "6px 10px" }}
                  >
                    Copy batch {idx + 1}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  onClick={handleCloseBatchPopup}
                  className="names-btn secondary"
                  style={{ fontSize: 12, padding: "4px 8px" }}
                >
                  Close
                </button>
              </div>
            </div>,
            document.body
          )}

        {/* Popup toast */}
        {popup && (
          <div style={{ position: "fixed", left: "50%", bottom: 32, transform: "translateX(-50%)", background: "#222", color: "#fff", padding: "10px 24px", borderRadius: 8, fontWeight: "bold", fontSize: 16, zIndex: 9999, boxShadow: "0 2px 8px #0008", pointerEvents: "none" }}>
            {popup}
          </div>
        )}
      </div>

      {/* Actions - now outside items-panel, keep above overlay */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginTop: 12,
          marginLeft: 0,
          width: "100%",
          position: "relative",
          zIndex: 1002,
        }}
      >
        <button
          onClick={handleCopyLinks}
          className="names-btn primary"
          style={{ fontSize: 14, padding: "10px 12px", flex: "1 1 calc(50% - 8px)", minWidth: 130 }}
        >
          Copy Chat Links
        </button>
        <button
          onClick={handleReset}
          className="names-btn secondary"
          style={{ fontSize: 14, padding: "10px 12px", flex: "1 1 calc(50% - 8px)", minWidth: 130 }}
        >
          Reset
        </button>
        <button
          onClick={handleAddItem}
          className="names-btn primary"
          style={{ fontSize: 14, padding: "10px 12px", flex: "1 1 calc(50% - 8px)", minWidth: 130 }}
        >
          Add item
        </button>
        {isLoggedIn && (
          <button
            onClick={handleUpdate}
            className="names-btn primary"
            style={{ fontSize: 14, padding: "10px 12px", flex: "1 1 calc(50% - 8px)", minWidth: 130 }}
          >
            Update
          </button>
        )}
      </div>
    </>
  );
}

export default ItemsPanel;
