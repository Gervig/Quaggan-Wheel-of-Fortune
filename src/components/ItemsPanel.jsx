import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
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
const MESSAGE_CHAR_LIMIT = 199;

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

// MediaWiki API base (CORS-enabled). We'll add action/props per request.
const WIKI_API_BASE =
  "https://wiki.guildwars2.com/api.php?format=json&origin=*";

// List of common weapon names that need disambiguation on the wiki
const COMMON_WEAPON_NAMES = [
  "Rage",
  "Venom",
  "Spark",
  "Dragon's Claw",
];

function ItemsPanel() {
  const { isLoggedIn, username } = useAuth();
  const [baseItems, setBaseItems] = useState([]);
  const [items, setItems] = useState([]);
  const [hovered, setHovered] = useState(null);
  const [hoveredRect, setHoveredRect] = useState(null);
  const [popup, setPopup] = useState("");
  const [chatLinkBatches, setChatLinkBatches] = useState(null);
  const [showBatchPopup, setShowBatchPopup] = useState(false);
  const [copyButtonRect, setCopyButtonRect] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [wikiThumbs, setWikiThumbs] = useState({}); // itemId -> wiki image URL
  const [inspectedItem, setInspectedItem] = useState(null);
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
        // Token expired / unauthorized -> logging in again will fix it
        setLoadError("Login to see Guild stash");
      } else if (err && err.status === 403) {
        // Use a special key so we can render a link in the UI
        setLoadError("missing_api_key");
      } else {
        let msg = err?.fullError ?? err?.message ?? "";

        // If backend sent a structured object, prefer its msg field
        if (msg && typeof msg === "object") {
          if (typeof msg.msg === "string") {
            msg = msg.msg;
          } else {
            msg = JSON.stringify(msg);
          }
        }

        // Map token verification errors to a friendly login prompt
        if (
          typeof msg === "string" &&
          msg.includes("Unauthorized. Could not verify token")
        ) {
          setLoadError("Login to see Guild stash");
        } else {
          setLoadError(msg || "Failed to load items");
        }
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

  // Avoid flashing spinner on very fast loads or immediate errors
  useEffect(() => {
    let timerId;
    if (loading && loadError !== "missing_api_key") {
      timerId = setTimeout(() => setShowSpinner(true), 250);
    } else {
      setShowSpinner(false);
    }
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [loading, loadError]);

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

  const handleCopyLinks = (event) => {
    const links = filteredItems.map(getBestItemLink).filter(Boolean);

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

  // Fetch GW2 wiki image for hovered item (client-side only, via MediaWiki JSON API)
  useEffect(() => {
    if (!hoveredItem || !hoveredItem.name) return;
    // If backend already provided a wiki image URL, no need to fetch
    if (hoveredItem.image_url) return;
    if (wikiThumbs[hoveredItem.id]) return;

    let cancelled = false;
    
    const normalizeBaseName = (name) => name.replace(/ Skin$/i, "").trim();

    const pickBestImageFromList = (images, baseName) => {
      if (!images || images.length === 0) return null;
      const normalizedBase = baseName ? baseName.replace(/\s+/g, "_").toLowerCase() : "";

      const score = (title) => {
        let s = 0;
        const lower = title.toLowerCase();
        if (/\.jpe?g$/.test(lower)) s += 3; // prefer renders
        if (normalizedBase && lower.includes(normalizedBase)) s += 4; // prefer matching weapon name
        return s;
      };

      const sorted = [...images].sort((a, b) => score(b.title) - score(a.title));
      return sorted[0] || null;
    };

    const fetchImageForTitle = async (pageTitle, baseNameForScoring) => {
      const encodedTitle = encodeURIComponent(pageTitle);
      const imagesUrl = `${WIKI_API_BASE}&action=query&prop=images&imlimit=max&titles=${encodedTitle}`;

      try {
        const res = await fetch(imagesUrl);
        if (!res.ok) {
          console.error("Wiki images request failed:", res.status, pageTitle);
          return null;
        }

        const data = await res.json();
        const pages = data?.query?.pages;
        if (!pages) return null;

        let allImages = [];
        for (const key in pages) {
          if (!Object.prototype.hasOwnProperty.call(pages, key)) continue;
          const imgs = pages[key]?.images;
          if (Array.isArray(imgs)) allImages = allImages.concat(imgs);
        }

        if (!allImages.length) return null;

        const best = pickBestImageFromList(allImages, baseNameForScoring);
        if (!best || !best.title) return null;

        const encodedFileTitle = encodeURIComponent(best.title);
        const infoUrl = `${WIKI_API_BASE}&action=query&prop=imageinfo&iiprop=url&iiurlwidth=300&titles=${encodedFileTitle}`;

        const infoRes = await fetch(infoUrl);
        if (!infoRes.ok) {
          console.error("Wiki imageinfo request failed:", infoRes.status, best.title);
          return null;
        }

        const infoData = await infoRes.json();
        const infoPages = infoData?.query?.pages;
        if (!infoPages) return null;

        for (const k in infoPages) {
          if (!Object.prototype.hasOwnProperty.call(infoPages, k)) continue;
          const ii = infoPages[k]?.imageinfo;
          if (Array.isArray(ii) && ii[0]) {
            // Prefer thumbnail url when available; fall back to full url
            return ii[0].thumburl || ii[0].url || null;
          }
        }

        return null;
      } catch (err) {
        console.error("Wiki API fetch failed:", pageTitle, err.message || err);
        return null;
      }
    };

    (async () => {
      const rawName = hoveredItem.name;
      const baseName = normalizeBaseName(rawName);

      const candidateTitles = [];

      // For short, ambiguous weapon names like "Rage", prefer the explicit weapon page
      const weaponBase = baseName || rawName;
      if (COMMON_WEAPON_NAMES.includes(weaponBase)) {
        candidateTitles.push(`${weaponBase} (weapon)`);
      }

      candidateTitles.push(rawName);
      if (baseName && baseName !== rawName) {
        candidateTitles.push(baseName);
      }

      const seen = new Set();
      const uniqueTitles = candidateTitles.filter((t) => {
        if (!t) return false;
        const key = t.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      let src = null;
      for (const title of uniqueTitles) {
        src = await fetchImageForTitle(title, baseName || rawName);
        if (src) break;
      }

      if (cancelled) return;
      if (src) {
        setWikiThumbs((prev) => ({ ...prev, [hoveredItem.id]: src }));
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
      <div className="items-panel" style={{ position: "relative", zIndex: 1002 }}>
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
              return (
                <div
                  key={`${item.id}-${idx}`}
                  style={{ position: "relative", width: 56, height: 56, border: `3px solid ${rarityColors[item.rarity] || "#bbb"}`, borderRadius: 8, overflow: "visible", background: "#222", cursor: "pointer", boxShadow: isHovered ? "0 0 8px #888" : undefined, transition: "box-shadow 0.2s", zIndex: isHovered ? 20 : 1 }}
                  onMouseEnter={(e) => handleItemMouseEnter(item.id, e)}
                  onMouseLeave={handleItemMouseLeave}
                  onClick={() => {
                    setInspectedItem(item);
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

        {/* Inspect modal for a single item (uses DTO image_url or wiki image) */}
        {inspectedItem &&
          createPortal(
            (() => {
              const wikiSrc = wikiThumbs[inspectedItem.id];
              const imageSrc =
                (inspectedItem.image_url && String(inspectedItem.image_url).trim()) ||
                (wikiSrc && String(wikiSrc).trim()) ||
                (inspectedItem.icon && String(inspectedItem.icon).trim()) ||
                null;

              const handleCloseInspect = () => setInspectedItem(null);

              return (
                <div>
                  {/* Dim background behind everything except items panel (via z-index) */}
                  <div
                    style={{
                      position: "fixed",
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: "rgba(2, 10, 30, 0.75)",
                      backdropFilter: "blur(4px)",
                      zIndex: 1001,
                    }}
                    onClick={handleCloseInspect}
                  />

                  {/* Modal container above overlay & items panel */}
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
                      pointerEvents: "none",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        border: "1px solid rgba(80, 180, 255, 0.4)",
                        borderRadius: 20,
                        boxShadow:
                          "0 0 40px rgba(0, 150, 255, 0.25), 0 8px 24px rgba(0, 0, 0, 0.7)",
                        padding: "24px 28px 24px 28px",
                        maxWidth: "90vw",
                        width: 420,
                        boxSizing: "border-box",
                        textAlign: "center",
                        background:
                          "linear-gradient(160deg, rgba(10, 35, 70, 0.97) 0%, rgba(5, 20, 50, 0.98) 100%)",
                        backdropFilter: "blur(16px)",
                        pointerEvents: "auto",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 16,
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {/* Close button */}
                      <button
                        onClick={handleCloseInspect}
                        style={{
                          position: "absolute",
                          top: 10,
                          right: 12,
                          width: 28,
                          height: 28,
                          borderRadius: "50%",
                          border: "1px solid rgba(144, 224, 239, 0.6)",
                          background:
                            "radial-gradient(circle at 30% 0%, #012a4a, #001219)",
                          color: "#e0f7fa",
                          fontWeight: "bold",
                          fontSize: 16,
                          cursor: "pointer",
                          boxShadow: "0 3px 9px rgba(0, 0, 0, 0.7)",
                        }}
                        aria-label="Close item preview"
                      >
                        ×
                      </button>

                      {/* Item name */}
                      <div
                        style={{
                          fontWeight: "800",
                          fontSize: 20,
                          marginBottom: 4,
                          color: "#40e8ff",
                          textShadow: "0 0 14px rgba(60, 200, 255, 0.8)",
                        }}
                      >
                        {inspectedItem.name}
                      </div>

                      {/* Image preview */}
                      {imageSrc && (
                        <img
                          src={imageSrc}
                          alt={inspectedItem.name}
                          style={{
                            width: 260,
                            height: 260,
                            maxWidth: "70vw",
                            maxHeight: "60vh",
                            objectFit: "contain",
                            borderRadius: 14,
                            border:
                              "2px solid " +
                              (rarityColors[inspectedItem.rarity] || "#234"),
                            background: "#182040",
                            boxShadow:
                              "0 0 24px rgba(0, 180, 255, 0.35), 0 6px 18px rgba(0, 0, 0, 0.85)",
                          }}
                        />
                      )}

                      {!imageSrc && (
                        <div
                          style={{
                            padding: "18px 12px",
                            color: "#cbe8ff",
                            fontSize: 14,
                          }}
                        >
                          No preview image available for this item.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })(),
            document.body
          )}

        {/* Hover tooltip — rendered at top right of hovered item, above all UI */}
        {hoveredItem && hoveredRect &&
          createPortal(
            (() => {
              const wikiSrc = wikiThumbs[hoveredItem.id];
              const imageSrc =
                (hoveredItem.image_url && String(hoveredItem.image_url).trim()) ||
                (wikiSrc && String(wikiSrc).trim()) ||
                null;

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
          justifyContent: "flex-start",
          alignItems: "center",
          gap: 16,
          marginTop: 28,
          marginLeft: 32,
          width: "100%",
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
