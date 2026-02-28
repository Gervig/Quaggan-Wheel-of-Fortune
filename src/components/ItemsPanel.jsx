import React, { useEffect, useState } from "react";
import allItems from "../mockdata/all_item_dtos.json";
import ItemDTO from "../dtos/ItemDTO";

// TODO: add frontend functionality to report broken items or fixed chat links
// TODO: maybe not needed, figure out why links break???
// Map of problematic chat links to alternative links (or undefined for fallback to name)
const brokenChatLinks = {
  "[&AgHpowAA]": "[&AgHLowAA]", // Super Staff Skin
  "[&BrxhAAA=]": undefined, // Don't know what this is
  // Add more as needed
  // "[Broken Link]": "[Alternative Link]" or undefined // Name of item (for readability)
};

// Rarity color mapping
const rarityColors = {
  Basic: "#fff",
  Fine: "#4fc3f7",
  Masterwork: "#43a047",
  Rare: "#fbc02d",
  Exotic: "#ff9800",
  Ascended: "#e040fb",
  Legendary: "#8e24aa",
};

function ItemsPanel() {
  const [items, setItems] = useState([]);
  const [hovered, setHovered] = useState(null);
  const [popup, setPopup] = useState("");
  // Label filter state: 0 = neutral, 1 = include, -1 = exclude
  const [labelFilters, setLabelFilters] = useState({
    Skins: 1,
    Dyes: 0,
    Precursors: 0,
    "Crafting Materials": 0,
  });

  // Label filter logic
  const labelDefs = [
    {
      key: "Skins",
      match: (item) => item.name && item.name.toLowerCase().includes("skin"),
    },
    {
      key: "Dyes",
      match: (item) => item.name && item.name.toLowerCase().includes("dye"),
    },
    {
      key: "Precursors",
      match: (item) => item.type === "Weapon" && item.rarity === "Exotic",
    },
    {
      key: "Crafting Materials",
      match: (item) => item.type === "CraftingMaterial",
    },
  ];

  // Handle label click: cycle 0 -> 1 -> -1 -> 0
  const handleLabelClick = (key) => {
    setLabelFilters((prev) => {
      const next = prev[key] === 0 ? 1 : prev[key] === 1 ? -1 : 0;
      return { ...prev, [key]: next };
    });
  };

  // Load items once on mount
  useEffect(() => {
    const dtos = allItems.map((obj) => new ItemDTO(obj));
    setItems(dtos);
  }, []);

  // Remove item completely
  const handleRemove = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Decrement item count (remove if 0)
  const handleDecrement = (id) => {
    setItems((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];
        if (item.count > 1) return [{ ...item, count: item.count - 1 }];
        return [];
      }),
    );
  };

    // Copy chat links for all items
  const handleCopyLinks = () => {
    const links = filteredItems.map(getBestItemLink).join("\n");
    navigator.clipboard.writeText(links);
    setPopup("All chat links copied!");
    setTimeout(() => setPopup(""), 1200);
  };

  // Refresh items (reload from source)
  const handleRefresh = () => {
    const dtos = allItems.map((obj) => new ItemDTO(obj));
    setItems(dtos);
    setPopup("Items refreshed!");
    setTimeout(() => setPopup(""), 1200);
  };

  // Increment item count
  const handleIncrement = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, count: item.count + 1 } : item,
      ),
    );
  };

  // Resolve the best link for an item (chat_link, alternative, or name)
  function getBestItemLink(item) {
    let link = item.chat_link;
    if (Object.prototype.hasOwnProperty.call(brokenChatLinks, item.chat_link)) {
      link = brokenChatLinks[item.chat_link] || item.name;
    }
    // TODO: chat links doesn't have built in counts ingame,
    // for now we just write count after chat link in parentheses if more than 1
    if (item.count > 1) {
      return `${link}(${item.count})`;
    }
    return (
      <div className="items-panel">
        {/* ...existing code... */}
        <div className="items-scroll-area">
          <div className="items-list" style={{ display: "flex", flexWrap: "wrap", gap: 12, minHeight: 120, overflow: "visible", position: "relative" }}>
            {filteredItems.map((item) => {
              const isHovered = hovered === item.id;
              const handleIconClick = (e) => {
                if (e.target.tagName === "IMG") {
                  navigator.clipboard.writeText(getBestItemLink(item));
                  setPopup("Chat link copied to clipboard!");
                  setTimeout(() => setPopup(""), 1200);
                }
              };
              return (
                <div
                  key={item.id}
                  style={{
                    position: "relative",
                    width: 56,
                    height: 56,
                    border: `3px solid ${rarityColors[item.rarity] || "#bbb"}`,
                    borderRadius: 8,
                    overflow: "visible",
                    background: "#222",
                    cursor: "pointer",
                    boxShadow: isHovered ? "0 0 8px #888" : undefined,
                    transition: "box-shadow 0.2s",
                    zIndex: isHovered ? 20 : 1,
                  }}
                  onMouseEnter={() => setHovered(item.id)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={handleIconClick}
                >
                  <img
                    src={item.icon}
                    alt={item.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                      opacity: item.count === 0 ? 0.3 : 1,
                      pointerEvents: "auto",
                    }}
                  />
                  {/* Hover action buttons - smaller, square, positioned */}
                  {isHovered && (
                    <>
                      {/* Minus button: top left */}
                      <button
                        title="Decrement"
                        onClick={(e) => { e.stopPropagation(); handleDecrement(item.id); }}
                        style={{ position: "absolute", top: 3, left: 3, width: 18, height: 18, background: "#43a047", color: "#fff", border: "none", borderRadius: 4, fontWeight: "bold", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 3px #0003", zIndex: 201, padding: 0 }}
                      >
                        -
                      </button>
                      {/* Plus button: top right */}
                      <button
                        title="Increment"
                        onClick={(e) => { e.stopPropagation(); handleIncrement(item.id); }}
                        style={{ position: "absolute", top: 3, right: 3, width: 18, height: 18, background: "#43a047", color: "#fff", border: "none", borderRadius: 4, fontWeight: "bold", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 3px #0003", zIndex: 201, padding: 0 }}
                      >
                        +
                      </button>
                      {/* Remove button: bottom left */}
                      <button
                        title="Remove item"
                        onClick={(e) => { e.stopPropagation(); handleRemove(item.id); }}
                        style={{ position: "absolute", bottom: 3, left: 3, width: 18, height: 18, background: "#e74c3c", color: "#fff", border: "none", borderRadius: 4, fontWeight: "bold", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 3px #0003", zIndex: 201, padding: 0 }}
                      >
                        ×
                      </button>
                    </>
                  )}
                  <span
                    style={{ position: "absolute", right: 4, bottom: 2, background: "rgba(0,0,0,0.7)", color: "#fff", fontWeight: "bold", fontSize: 16, padding: "0 6px", borderRadius: 6, pointerEvents: "none" }}
                  >
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="items-panel-actions" style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 24 }}>
          <button
            onClick={handleCopyLinks}
            style={{
              background: "#4fc3f7",
              color: "#fff",
              border: "none",
              borderRadius: 4,
              padding: "8px 16px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Copy Chat Links
          </button>
          <button
            onClick={handleRefresh}
            style={{
              background: "#bbb",
              color: "#222",
              border: "none",
              borderRadius: 4,
              padding: "8px 16px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Refresh
          </button>
        </div>
        {popup && (
          <div
            style={{
              position: "fixed",
              left: "50%",
              bottom: 32,
              transform: "translateX(-50%)",
              background: "#222",
              color: "#fff",
              padding: "10px 24px",
              borderRadius: 8,
              fontWeight: "bold",
              fontSize: 16,
              zIndex: 9999,
              boxShadow: "0 2px 8px #0008",
              pointerEvents: "none",
            }}
          >
            {popup}
          </div>
        )}
      </div>
    );
  };

  // Filtering logic based on labelFilters
  let filteredItems = items;
  const activeIncludes = Object.entries(labelFilters)
    .filter(([k, v]) => v === 1)
    .map(([k]) => k);
  const activeExcludes = Object.entries(labelFilters)
    .filter(([k, v]) => v === -1)
    .map(([k]) => k);
  if (activeIncludes.length > 0) {
    filteredItems = filteredItems.filter((item) =>
      activeIncludes.some((labelKey) => {
        const def = labelDefs.find((l) => l.key === labelKey);
        return def && def.match(item);
      }),
    );
  }
  if (activeExcludes.length > 0) {
    filteredItems = filteredItems.filter(
      (item) =>
        !activeExcludes.some((labelKey) => {
          const def = labelDefs.find((l) => l.key === labelKey);
          return def && def.match(item);
        }),
    );
  }

  const handleClearFilters = () => {
    const cleared = Object.keys(labelFilters).reduce((acc, key) => {
      acc[key] = 0;
      return acc;
    }, {});
    setLabelFilters(cleared);
  };

  const hasActiveFilters = Object.values(labelFilters).some((v) => v !== 0);

  return (
    <div className="items-panel">
      <h2>Items</h2>
      {/* Label filter bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          columnGap: 18,
          rowGap: 10,
          marginBottom: 18,
          alignItems: "center",
        }}
      >
        {labelDefs.map(({ key }) => {
          const state = labelFilters[key];
          let bg = "#f2f2f2",
            color = "#222",
            border = "1.5px solid #ddd";
          if (state === 1) {
            bg = "#43a047";
            color = "#fff";
            border = "1.5px solid #43a047"; // green checkmark
          } else if (state === -1) {
            bg = "#e74c3c";
            color = "#fff";
            border = "1.5px solid #e74c3c"; // red X
          }
          return (
            <button
              key={key}
              onClick={() => handleLabelClick(key)}
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                background: bg,
                color,
                border,
                borderRadius: 22,
                padding: "6px 18px",
                fontWeight: 600,
                fontSize: 16,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {state !== 0 && (
                <span
                  style={{
                    position: "absolute",
                    left: 8,
                    fontWeight: "bold",
                  }}
                >
                  {state === 1 ? "✓" : "✕"}
                </span>
              )}

              <span
                style={{
                  paddingLeft: state !== 0 ? 16 : 0,
                }}
              >
                {key}
              </span>
            </button>
          );
        })}
        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            style={{
              background: "#555",
              color: "#fff",
              border: "1.5px solid #555",
              borderRadius: 22,
              padding: "6px 18px",
              fontWeight: 600,
              fontSize: 16,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            Clear
          </button>
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          minHeight: 120,
          overflow: "visible",
          position: "relative",
        }}
      >
        {filteredItems.map((item) => {
          const isHovered = hovered === item.id;
          // Handler for clicking the icon
          const handleIconClick = (e) => {
            if (e.target.tagName === "IMG") {
              navigator.clipboard.writeText(getBestItemLink(item));
              setPopup("Chat link copied to clipboard!");
              setTimeout(() => setPopup(""), 1200);
            }
          };
          return (
            <div
              key={item.id}
              style={{
                position: "relative",
                width: 56,
                height: 56,
                border: `3px solid ${rarityColors[item.rarity] || "#bbb"}`,
                borderRadius: 8,
                overflow: "visible",
                background: "#222",
                cursor: "pointer",
                boxShadow: isHovered ? "0 0 8px #888" : undefined,
                transition: "box-shadow 0.2s",
                zIndex: isHovered ? 20 : 1,
              }}
              onMouseEnter={() => setHovered(item.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={handleIconClick}
            >
              <img
                src={item.icon}
                alt={item.name}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  opacity: item.count === 0 ? 0.3 : 1,
                  pointerEvents: "auto",
                }}
              />
              {/* Hover action buttons - smaller, square, positioned */}
              {isHovered && (
                <>
                  {/* Minus button: top left */}
                  <button
                    title="Decrement count"
                    onClick={() => handleDecrement(item.id)}
                    style={{
                      position: "absolute",
                      top: 3,
                      left: 3,
                      width: 18,
                      height: 18,
                      background: "#fbc02d",
                      color: "#222",
                      border: "none",
                      borderRadius: 4,
                      fontWeight: "bold",
                      fontSize: 13,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 1px 3px #0003",
                      zIndex: 201,
                      padding: 0,
                    }}
                  >
                    –
                  </button>
                  {/* Plus button: top right */}
                  <button
                    title="Increment count"
                    onClick={() => handleIncrement(item.id)}
                    style={{
                      position: "absolute",
                      top: 3,
                      right: 3,
                      width: 18,
                      height: 18,
                      background: "#43a047",
                      color: "#fff",
                      border: "none",
                      borderRadius: 4,
                      fontWeight: "bold",
                      fontSize: 13,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 1px 3px #0003",
                      zIndex: 201,
                      padding: 0,
                    }}
                  >
                    +
                  </button>
                  {/* Remove button: bottom left */}
                  <button
                    title="Remove item"
                    onClick={() => handleRemove(item.id)}
                    style={{
                      position: "absolute",
                      bottom: 3,
                      left: 3,
                      width: 18,
                      height: 18,
                      background: "#e74c3c",
                      color: "#fff",
                      border: "none",
                      borderRadius: 4,
                      fontWeight: "bold",
                      fontSize: 13,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 1px 3px #0003",
                      zIndex: 201,
                      padding: 0,
                    }}
                  >
                    ×
                  </button>
                </>
              )}
              <span
                style={{
                  position: "absolute",
                  right: 4,
                  bottom: 2,
                  background: "rgba(0,0,0,0.7)",
                  color: "#fff",
                  fontWeight: "bold",
                  fontSize: 16,
                  padding: "0 6px",
                  borderRadius: 6,
                  pointerEvents: "none",
                }}
              >
                {item.count}
              </span>
              {/* Hover info box - only image if present, compact if not */}
              {isHovered && (
                <div
                  style={{
                    position: "absolute",
                    left: 64,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 100,
                    background: "#fff",
                    border: "2px solid #bbb",
                    borderRadius: 8,
                    boxShadow: "0 2px 8px #aaa",
                    padding: 12,
                    minWidth: item.image_url ? 120 : "auto",
                    minHeight: "auto",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: item.image_url ? 8 : 0,
                  }}
                >
                  <div
                    style={{
                      fontWeight: "bold",
                      fontSize: 16,
                      marginBottom: item.image_url ? 4 : 0,
                    }}
                  >
                    {item.name}
                  </div>
                  {/* TODO: add colour displays for dyes in image_url? 
                  and gallery images for tonics or alt visual displays (infusions)*/}
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      style={{
                        width: 140,
                        height: 140,
                        objectFit: "contain",
                        borderRadius: 8,
                        border: `2px solid ${rarityColors[item.rarity] || "#bbb"}`,
                        background: "#fff",
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          marginTop: 24,
        }}
      >
        <button
          onClick={handleCopyLinks}
          style={{
            background: "#4fc3f7",
            color: "#fff",
            border: "none",
            borderRadius: 4,
            padding: "8px 16px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          Copy Chat Links
        </button>
        <button
          onClick={handleRefresh}
          style={{
            background: "#bbb",
            color: "#222",
            border: "none",
            borderRadius: 4,
            padding: "8px 16px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          Refresh
        </button>
      </div>
      {popup && (
        <div
          style={{
            position: "fixed",
            left: "50%",
            bottom: 32,
            transform: "translateX(-50%)",
            background: "#222",
            color: "#fff",
            padding: "10px 24px",
            borderRadius: 8,
            fontWeight: "bold",
            fontSize: 16,
            zIndex: 9999,
            boxShadow: "0 2px 8px #0008",
            pointerEvents: "none",
          }}
        >
          {popup}
        </div>
      )}
    </div>
  );
}

export default ItemsPanel;
