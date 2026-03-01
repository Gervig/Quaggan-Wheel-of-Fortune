import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import ItemDTO from "../dtos/ItemDTO";
import facade from "../services/qwof/apiFacade";
import { useAuth } from "../context/AuthContext";
import Spinner from "./Spinner.jsx";

const rarityColors = {
  Basic: "#fff",
  Fine: "#4fc3f7",
  Masterwork: "#43a047",
  Rare: "#fbc02d",
  Exotic: "#ff9800",
  Ascended: "#e040fb",
  Legendary: "#8e24aa",
};

const labelDefs = [
  { key: "Skins",             match: (item) => item.name && item.name.toLowerCase().includes("skin") },
  { key: "Tonics",            match: (item) => item.name && item.name.toLowerCase().includes("tonic") },
  { key: "Dyes",              match: (item) => item.name && item.name.toLowerCase().includes("dye") },
  { key: "Precursors",        match: (item) => item.type === "Weapon" && item.rarity === "Exotic" },
  { key: "Crafting Materials",match: (item) => item.type === "CraftingMaterial" },
];

function getBestItemLink(item) {
  const link = item.chat_link || item.name || "";
  if (item.count > 1 && link) {
    return `${link}(${item.count})`;
  }
  return link;
}

const DEFAULT_GUILD_ID = "DA835590-BFBA-4D4C-BF10-014905F32E00";
const DEFAULT_STASH_TAB_ID = 0;

const WIKI_API_BASE =
  "https://wiki.guildwars2.com/api.php?action=query&prop=pageimages&format=json&pithumbsize=500&origin=*";

const COMMON_WEAPON_NAMES = ["Rage", "Venom", "Spark", "Dragon's Claw"];

function ItemsPanel() {
  const { isLoggedIn } = useAuth();
  const [baseItems, setBaseItems] = useState([]);
  const [items, setItems] = useState([]);
  const [hovered, setHovered] = useState(null);
  const [hoveredRect, setHoveredRect] = useState(null);
  const [popup, setPopup] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [wikiThumbs, setWikiThumbs] = useState({}); // itemId -> wiki image URL
  const [labelFilters, setLabelFilters] = useState({
    Skins: 1,
    Tonics: 1,
    Dyes: 0,
    Precursors: 0,
    "Crafting Materials": 0,
  });

  const loadItems = useCallback(async () => {
    if (!isLoggedIn) {
      setBaseItems([]);
      setItems([]);
      setLoadError("Login to see Guild stash");
      setLoading(false);
      return;
    }

    setLoading(true);
    const loadStart = Date.now();
    setLoadError("");
    try {
      const res = await facade.getGuildStashTab(
        DEFAULT_GUILD_ID,
        DEFAULT_STASH_TAB_ID
      );

      // Backend now returns an array of stacks at the top level.
      const stacks = Array.isArray(res) ? res : Array.isArray(res?.stacks) ? res.stacks : [];

      const dtos = stacks.map((stack) => {
        const apiItem = stack.item || {};
        return new ItemDTO({
          id: apiItem.gw2ApiId ?? apiItem.id ?? stack.id,
          count: stack.count ?? 0,
          name: apiItem.name,
          type: apiItem.type,
          rarity: apiItem.rarity,
          vendor_value:
            apiItem.vendorValue ?? apiItem.vendor_value ?? 0,
          chat_link: apiItem.chatLink ?? apiItem.chat_link,
          icon: apiItem.icon ?? stack.icon ?? null,
          image_url:
            apiItem.imageUrl ??
            apiItem.image_url ??
            stack.imageUrl ??
            stack.image_url ??
            null,
          details: apiItem.details ?? null,
        });
      });
      setBaseItems(dtos);
      setItems(dtos);
    } catch (err) {
      if (err && err.status === 401) {
        setLoadError("Login to see Guild stash.");
      } else {
        const msg = err?.fullError || err?.message || "Failed to load items";
        setLoadError(msg);
      }
    } finally {
      const elapsed = Date.now() - loadStart;
      const minDuration = 1000; // ms
      if (elapsed < minDuration) {
        setTimeout(() => setLoading(false), minDuration - elapsed);
      } else {
        setLoading(false);
      }
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleLabelClick = (key) => {
    setLabelFilters((prev) => {
      const next = prev[key] === 0 ? 1 : prev[key] === 1 ? -1 : 0;
      return { ...prev, [key]: next };
    });
  };

  const handleClearFilters = () => {
    setLabelFilters(Object.keys(labelFilters).reduce((acc, key) => ({ ...acc, [key]: 0 }), {}));
  };

  const handleRemove = (id) => setItems((prev) => prev.filter((item) => item.id !== id));

  const handleDecrement = (id) => {
    setItems((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];
        if (item.count > 1) return [{ ...item, count: item.count - 1 }];
        return [];
      })
    );
  };

  const handleIncrement = (id) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, count: item.count + 1 } : item)));
  };

  // Filtering
  let filteredItems = items;
  const activeIncludes = Object.entries(labelFilters).filter(([, v]) => v === 1).map(([k]) => k);
  const activeExcludes = Object.entries(labelFilters).filter(([, v]) => v === -1).map(([k]) => k);
  if (activeIncludes.length > 0) {
    filteredItems = filteredItems.filter((item) =>
      activeIncludes.some((labelKey) => {
        const def = labelDefs.find((l) => l.key === labelKey);
        return def && def.match(item);
      })
    );
  }
  if (activeExcludes.length > 0) {
    filteredItems = filteredItems.filter((item) =>
      !activeExcludes.some((labelKey) => {
        const def = labelDefs.find((l) => l.key === labelKey);
        return def && def.match(item);
      })
    );
  }

  const hasActiveFilters = Object.values(labelFilters).some((v) => v !== 0);

  const handleCopyLinks = () => {
    const links = filteredItems.map(getBestItemLink).join("\n");
    navigator.clipboard.writeText(links);
    setPopup("All chat links copied!");
    setTimeout(() => setPopup(""), 1200);
  };

  const handleReset = () => {
    setItems(baseItems.map((item) => ({ ...item })));
    setPopup("Items reset!");
    setTimeout(() => setPopup(""), 1200);
  };

  const handleUpdate = async () => {
    await loadItems();
    setPopup("Items updated from server!");
    setTimeout(() => setPopup(""), 1200);
  };

  const hoveredItem = filteredItems.find((i) => i.id === hovered) || null;

  // Fetch GW2 wiki thumbnail for hovered item (client-side only)
  useEffect(() => {
    if (!hoveredItem || !hoveredItem.name) return;
    // If backend already provided a wiki image URL, no need to fetch
    if (hoveredItem.image_url) return;
    if (wikiThumbs[hoveredItem.id]) return;

    let cancelled = false;

    const fetchThumbnail = async (title) => {
      const encoded = encodeURIComponent(title).replace(/%20/g, "_");
      const url = `${WIKI_API_BASE}&titles=${encoded}`;

      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        const pages = data?.query?.pages;
        if (!pages) return null;
        for (const key in pages) {
          if (!Object.prototype.hasOwnProperty.call(pages, key)) continue;
          const thumb = pages[key]?.thumbnail;
          if (thumb && thumb.source) {
            return thumb.source;
          }
        }
        return null;
      } catch (err) {
        console.error("Wiki API failed for", title, err);
        return null;
      }
    };

    (async () => {
      const namesToTry = [hoveredItem.name];
      if (COMMON_WEAPON_NAMES.includes(hoveredItem.name)) {
        namesToTry.push(`${hoveredItem.name} (weapon)`);
      }

      for (const name of namesToTry) {
        const src = await fetchThumbnail(name);
        if (cancelled) return;
        if (src) {
          setWikiThumbs((prev) => ({ ...prev, [hoveredItem.id]: src }));
          return;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hoveredItem, wikiThumbs]);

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
      <div className="items-panel" style={{ width: 440, position: "relative" }}>
        <h2>Items</h2>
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
            {loadError}
          </div>
        )}

        {loading && (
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
              return (
                <div
                  key={`${item.id}-${idx}`}
                  style={{ position: "relative", width: 56, height: 56, border: `3px solid ${rarityColors[item.rarity] || "#bbb"}`, borderRadius: 8, overflow: "visible", background: "#222", cursor: "pointer", boxShadow: isHovered ? "0 0 8px #888" : undefined, transition: "box-shadow 0.2s", zIndex: isHovered ? 20 : 1 }}
                  onMouseEnter={(e) => handleItemMouseEnter(item.id, e)}
                  onMouseLeave={handleItemMouseLeave}
                  onClick={(e) => {
                    if (e.target.tagName === "IMG") {
                      navigator.clipboard.writeText(getBestItemLink(item));
                      setPopup("Chat link copied to clipboard!");
                      setTimeout(() => setPopup(""), 1200);
                    }
                  }}
                >
                  <img
                    src={item.icon}
                    alt={item.name}
                    style={{ width: "100%", height: "100%", objectFit: "contain", opacity: item.count === 0 ? 0.3 : 1, pointerEvents: "auto" }}
                  />

                  {isHovered && (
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

        {/* Hover tooltip — rendered at top right of hovered item, above all UI */}
        {hoveredItem && hoveredRect &&
          createPortal(
            (() => {
              const wikiSrc = wikiThumbs[hoveredItem.id];
              const imageSrc = hoveredItem.image_url || wikiSrc || null;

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
              {/* Prefer DTO image_url; fall back to client-side wiki thumbnail */}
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
            </div>
              );
            })(),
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
          justifyContent: "center",
          alignItems: "center",
          gap: 16,
          marginTop: 28,
          width: 440,
          position: "relative",
          zIndex: 1002,
        }}
      >
        <button
          onClick={handleCopyLinks}
          className="names-btn primary"
          style={{ fontSize: 16, padding: "10px 28px" }}
        >
          Copy Chat Links
        </button>
        <button
          onClick={handleReset}
          className="names-btn secondary"
          style={{ fontSize: 16, padding: "10px 28px" }}
        >
          Reset
        </button>
        {isLoggedIn && (
          <button
            onClick={handleUpdate}
            className="names-btn primary"
            style={{ fontSize: 16, padding: "10px 28px" }}
          >
            Update
          </button>
        )}
      </div>
    </>
  );
}

export default ItemsPanel;
