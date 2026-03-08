import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import InspectWindow from "./InspectWindow.jsx";
import Spinner from "./Spinner.jsx";
import { fetchWikiImageForItem } from "../services/gw2wiki/gw2WikiService";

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
  const link = item?.chat_link || item?.name || "";
  if (item?.count > 1 && link) {
    return `${link}(${item.count})`;
  }
  return link;
}

function getPreviewImage(item, wikiThumbs) {
  if (!item) return null;
  return (
    (item.image_url && String(item.image_url).trim()) ||
    (wikiThumbs[item.id] && String(wikiThumbs[item.id]).trim()) ||
    null
  );
}

export default function WinnersPanel({
  winners,
  nameSuggestions,
  availableItems,
  onAddWinner,
  onAssignItem,
  onRemoveWinner,
  onRemoveWinnerItem,
  disabled,
}) {
  const [nameInput, setNameInput] = useState("");
  const [assigningWinnerId, setAssigningWinnerId] = useState(null);
  const [assignMenuRect, setAssignMenuRect] = useState(null);
  const [itemQuery, setItemQuery] = useState("");
  const [hoveredItem, setHoveredItem] = useState(null);
  const [hoveredRect, setHoveredRect] = useState(null);
  const [inspectedItem, setInspectedItem] = useState(null);
  const [wikiThumbs, setWikiThumbs] = useState({});
  const [wikiLoading, setWikiLoading] = useState({});
  const assignPopoverRef = useRef(null);

  const availableItemOptions = useMemo(() => {
    const query = itemQuery.trim().toLowerCase();
    return availableItems
      .filter((item) => item.count > 0)
      .filter((item) => !query || item.name?.toLowerCase().includes(query))
      .sort((left, right) => (left.name || "").localeCompare(right.name || ""));
  }, [availableItems, itemQuery]);

  const uniqueSuggestions = useMemo(
    () => Array.from(new Set(nameSuggestions.map((name) => name.trim()).filter(Boolean))),
    [nameSuggestions],
  );

  const assignedItems = useMemo(
    () => winners.map((winner) => winner.item).filter(Boolean),
    [winners],
  );

  const inspectedIndex = inspectedItem
    ? assignedItems.findIndex((item) => item.id === inspectedItem.id)
    : -1;
  const hasCircularInspectNavigation = assignedItems.length > 1 && inspectedIndex !== -1;

  useEffect(() => {
    if (!assigningWinnerId) return undefined;

    const handleClickAway = (event) => {
      if (assignPopoverRef.current?.contains(event.target)) return;
      if (event.target?.closest?.("[data-winner-assign-trigger='true']")) return;
      setAssigningWinnerId(null);
      setAssignMenuRect(null);
    };

    document.addEventListener("mousedown", handleClickAway);
    return () => {
      document.removeEventListener("mousedown", handleClickAway);
    };
  }, [assigningWinnerId]);

  useEffect(() => {
    const wikiTarget = hoveredItem || inspectedItem;
    if (!wikiTarget || !wikiTarget.name) return undefined;
    if (wikiTarget.image_url || wikiThumbs[wikiTarget.id]) return undefined;

    let cancelled = false;
    setWikiLoading((prev) => ({ ...prev, [wikiTarget.id]: true }));

    (async () => {
      const src = await fetchWikiImageForItem(wikiTarget);
      if (cancelled) return;
      if (src) {
        setWikiThumbs((prev) => ({ ...prev, [wikiTarget.id]: src }));
      }
      setWikiLoading((prev) => ({ ...prev, [wikiTarget.id]: false }));
    })();

    return () => {
      cancelled = true;
      setWikiLoading((prev) => ({ ...prev, [wikiTarget.id]: false }));
    };
  }, [hoveredItem, inspectedItem, wikiThumbs]);

  const inspectedImageSrc = inspectedItem
    ? getPreviewImage(inspectedItem, wikiThumbs) || inspectedItem.icon || null
    : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onAddWinner(trimmed);
    setNameInput("");
  };

  const openAssignMenu = (winnerId, event) => {
    if (disabled) return;
    setAssigningWinnerId(winnerId);
    setAssignMenuRect(event.currentTarget.getBoundingClientRect());
    setItemQuery("");
  };

  const handleAssign = (winnerId, item) => {
    onAssignItem(winnerId, item);
    setAssigningWinnerId(null);
    setAssignMenuRect(null);
    setItemQuery("");
  };

  const handleHoverEnter = (item, event) => {
    setHoveredItem(item);
    setHoveredRect(event.currentTarget.getBoundingClientRect());
  };

  const handleHoverLeave = () => {
    setHoveredItem(null);
    setHoveredRect(null);
  };

  const handleInspectPrev = () => {
    if (!hasCircularInspectNavigation) return;
    const prevIndex = inspectedIndex === 0 ? assignedItems.length - 1 : inspectedIndex - 1;
    setInspectedItem(assignedItems[prevIndex]);
  };

  const handleInspectNext = () => {
    if (!hasCircularInspectNavigation) return;
    const nextIndex = inspectedIndex === assignedItems.length - 1 ? 0 : inspectedIndex + 1;
    setInspectedItem(assignedItems[nextIndex]);
  };

  const handleInspectCopyLink = () => {
    if (!inspectedItem) return;
    const link = getBestItemLink(inspectedItem);
    if (!link) return;
    navigator.clipboard.writeText(link);
  };

  return (
    <div className="winners-panel">
      <div className="winners-panel-header">
        <div>
          <h2>Winners</h2>
          <p className="winners-panel-subtitle">
            Track who won and assign stash items without losing hover inspect.
          </p>
        </div>
        <form className="winners-add-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={nameInput}
            onChange={(event) => setNameInput(event.target.value)}
            placeholder="Add winner name"
            list="winner-name-suggestions"
            className="login-input winners-add-input"
            disabled={disabled}
          />
          <datalist id="winner-name-suggestions">
            {uniqueSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <button type="submit" className="names-btn primary" disabled={disabled || !nameInput.trim()}>
            Add Winner
          </button>
        </form>
      </div>

      <div className="winners-strip">
        {winners.length === 0 ? (
          <div className="winners-empty-state">
            No winners tracked yet. Add one manually or use Remove &amp; spin again from the winner menu.
          </div>
        ) : (
          winners.map((winner) => {
            const assignedItem = winner.item;
            return (
              <div key={winner.id} className="winner-card">
                <button
                  type="button"
                  className="winner-remove-btn"
                  aria-label={`Remove ${winner.name} from winners`}
                  onClick={() => onRemoveWinner(winner.id)}
                >
                  ×
                </button>

                <div className="winner-card-name" title={winner.name}>
                  {winner.name}
                </div>

                <div className="winner-card-slot-wrap">
                  {assignedItem ? (
                    <div className="winner-item-slot-shell">
                      <button
                        type="button"
                        className="winner-item-clear-btn"
                        aria-label={`Remove ${assignedItem.name} from ${winner.name}`}
                        onClick={() => onRemoveWinnerItem(winner.id)}
                      >
                        ×
                      </button>

                      <button
                        type="button"
                        className="winner-item-slot winner-item-slot-filled"
                        onMouseEnter={(event) => handleHoverEnter(assignedItem, event)}
                        onMouseLeave={handleHoverLeave}
                        onClick={() => setInspectedItem(assignedItem)}
                      >
                        <img src={assignedItem.icon} alt={assignedItem.name} className="winner-item-image" />
                      </button>

                      <button
                        type="button"
                        className="names-btn secondary winner-change-btn"
                        data-winner-assign-trigger="true"
                        onClick={(event) => openAssignMenu(winner.id, event)}
                        disabled={disabled}
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="winner-item-slot winner-item-slot-empty"
                      data-winner-assign-trigger="true"
                      onClick={(event) => openAssignMenu(winner.id, event)}
                      disabled={disabled}
                    >
                      +
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {assigningWinnerId !== null && assignMenuRect &&
        createPortal(
          <div
            ref={assignPopoverRef}
            className="winner-assign-popover"
            style={{
              left: Math.max(assignMenuRect.left - 40, 16),
              top: assignMenuRect.bottom + 10,
            }}
          >
            <div className="winner-assign-title">Assign Item</div>
            <input
              type="text"
              value={itemQuery}
              onChange={(event) => setItemQuery(event.target.value)}
              placeholder="Filter items"
              className="login-input"
              style={{ marginBottom: 10 }}
              autoFocus
            />

            <div className="winner-assign-list">
              {availableItemOptions.length === 0 ? (
                <div className="winner-assign-empty">No available items match this filter.</div>
              ) : (
                availableItemOptions.map((item) => (
                  <button
                    key={`${item.id}-${item.count}`}
                    type="button"
                    className="winner-assign-option"
                    onClick={() => handleAssign(assigningWinnerId, item)}
                  >
                    <img src={item.icon} alt="" className="winner-assign-option-icon" />
                    <span className="winner-assign-option-name">{item.name}</span>
                    <span className="winner-assign-option-count">x{item.count}</span>
                  </button>
                ))
              )}
            </div>

            <div className="winner-assign-actions">
              <button
                type="button"
                className="names-btn secondary"
                onClick={() => {
                  setAssigningWinnerId(null);
                  setAssignMenuRect(null);
                  setItemQuery("");
                }}
              >
                Close
              </button>
            </div>
          </div>,
          document.body,
        )}

      {hoveredItem && hoveredRect &&
        createPortal(
          <div className="winner-hover-card" style={{ left: hoveredRect.right + 8, top: hoveredRect.top }}>
            <div className="winner-hover-title">{hoveredItem.name}</div>
            {getPreviewImage(hoveredItem, wikiThumbs) ? (
              <img
                src={getPreviewImage(hoveredItem, wikiThumbs)}
                alt={hoveredItem.name}
                className="winner-hover-image"
                style={{ borderColor: rarityColors[hoveredItem.rarity] || "#234" }}
              />
            ) : wikiLoading[hoveredItem.id] ? (
              <div className="winner-hover-loading">
                <Spinner />
                <div>Loading image</div>
              </div>
            ) : null}
          </div>,
          document.body,
        )}

      <InspectWindow
        visible={!!inspectedItem}
        title={inspectedItem ? inspectedItem.name : ""}
        imageSrc={inspectedImageSrc}
        isImageLoading={!!(inspectedItem && wikiLoading[inspectedItem.id] && !inspectedImageSrc)}
        accentColor={inspectedItem ? rarityColors[inspectedItem.rarity] || "#234" : "#234"}
        fallbackText="No preview image available for this item."
        onClose={() => setInspectedItem(null)}
        onCopy={inspectedItem ? handleInspectCopyLink : undefined}
        onPrev={hasCircularInspectNavigation ? handleInspectPrev : undefined}
        onNext={hasCircularInspectNavigation ? handleInspectNext : undefined}
      />
    </div>
  );
}