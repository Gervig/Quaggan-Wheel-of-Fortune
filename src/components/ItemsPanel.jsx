import React, { useEffect, useState } from "react";
import allItems from '../mockdata/all_item_dtos.json';
import ItemDTO from "../dtos/ItemDTO";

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
  const [onlySkins, setOnlySkins] = useState(true);

  // Load items once on mount
  useEffect(() => {
    const dtos = allItems.map(obj => new ItemDTO(obj));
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
      })
    );
  };

  // Increment item count
  const handleIncrement = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, count: item.count + 1 } : item
      )
    );
  };

  // Copy all chat links
  const handleCopyLinks = () => {
    const links = items.map((i) => i.chat_link).join(" ");
    navigator.clipboard.writeText(links);
    setPopup("Chat links copied to clipboard!");
    setTimeout(() => setPopup(""), 1500);
  };

  // Refresh items (just reload from imported JSON)
  const handleRefresh = () => {
    const dtos = allItems.map(obj => new ItemDTO(obj));
    setItems(dtos);
    setPopup("Items refreshed!");
    setTimeout(() => setPopup(""), 1000);
  };

  // Filtered items based on onlySkins
  const filteredItems = onlySkins
    ? items.filter(item => item.name && item.name.toLowerCase().includes('skin'))
    : items;

  return (
    <div style={{ width: 320, marginRight: 40, background: "#f7f7f7", borderRadius: 8, boxShadow: "0 2px 8px #ccc", padding: 24, position: "relative" }}>
      <h2>Items</h2>
      <label style={{ display: 'block', marginBottom: 12, userSelect: 'none', cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={onlySkins}
          onChange={e => setOnlySkins(e.target.checked)}
          style={{ marginRight: 8 }}
        />
        Only skins
      </label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, minHeight: 120, overflow: "visible", position: "relative" }}>
        {filteredItems.map((item) => {
          const isHovered = hovered === item.id;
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
            >
              <img
                src={item.icon}
                alt={item.name}
                style={{ width: "100%", height: "100%", objectFit: "contain", opacity: item.count === 0 ? 0.3 : 1 }}
              />
              {/* Hover action buttons - smaller, square, positioned */}
              {isHovered && (
                <>
                  {/* Minus button: top left */}
                  <button
                    title="Decrement count"
                    onClick={() => handleDecrement(item.id)}
                    style={{
                      position: 'absolute',
                      top: 3,
                      left: 3,
                      width: 18,
                      height: 18,
                      background: '#fbc02d',
                      color: '#222',
                      border: 'none',
                      borderRadius: 4,
                      fontWeight: 'bold',
                      fontSize: 13,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 1px 3px #0003',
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
                      position: 'absolute',
                      top: 3,
                      right: 3,
                      width: 18,
                      height: 18,
                      background: '#43a047',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      fontWeight: 'bold',
                      fontSize: 13,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 1px 3px #0003',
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
                      position: 'absolute',
                      bottom: 3,
                      left: 3,
                      width: 18,
                      height: 18,
                      background: '#e74c3c',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      fontWeight: 'bold',
                      fontSize: 13,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 1px 3px #0003',
                      zIndex: 201,
                      padding: 0,
                    }}
                  >
                    ×
                  </button>
                </>
              )}
              <span style={{ position: "absolute", right: 4, bottom: 2, background: "rgba(0,0,0,0.7)", color: "#fff", fontWeight: "bold", fontSize: 16, padding: "0 6px", borderRadius: 6, pointerEvents: "none" }}>
                {item.count}
              </span>
              {/* Hover info box */}
              {isHovered && (
                <div
                  style={{
                    position: "absolute",
                    left: 64,
                    top: 0,
                    zIndex: 100,
                    background: "#fff",
                    border: "2px solid #bbb",
                    borderRadius: 8,
                    boxShadow: "0 2px 8px #aaa",
                    padding: 12,
                    minWidth: 220,
                    minHeight: 80,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <div style={{ fontWeight: "bold", fontSize: 16, marginBottom: 4 }}>{item.name}</div>
                  {item.image_url && (
                    <>
                      <img src={item.image_url} alt={item.name} style={{ width: 80, height: 80, objectFit: "contain", borderRadius: 6, border: `2px solid ${rarityColors[item.rarity] || "#bbb"}` }} />
                      <div style={{ fontSize: 12, color: "#888", marginBottom: 4 }}>{item.image_url}</div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 24 }}>
        <button onClick={handleCopyLinks} style={{ background: "#4fc3f7", color: "#fff", border: "none", borderRadius: 4, padding: "8px 16px", fontWeight: "bold", cursor: "pointer" }}>Copy Chat Links</button>
        <button onClick={handleRefresh} style={{ background: "#bbb", color: "#222", border: "none", borderRadius: 4, padding: "8px 16px", fontWeight: "bold", cursor: "pointer" }}>Refresh</button>
      </div>
      {popup && (
        <div style={{ position: "absolute", left: "50%", bottom: 16, transform: "translateX(-50%)", background: "#222", color: "#fff", padding: "10px 24px", borderRadius: 8, fontWeight: "bold", fontSize: 16, zIndex: 100, boxShadow: "0 2px 8px #0008" }}>
          {popup}
        </div>
      )}
    </div>
  );
}

export default ItemsPanel;
