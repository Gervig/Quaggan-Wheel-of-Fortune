import { useDeferredValue, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import facade from "../services/qwof/apiFacade";
import Spinner from "./Spinner.jsx";
import AssignmentAmountModal from "./AssignmentAmountModal.jsx";
import QuagganEmoji from "./QuagganEmoji.jsx";
import {
  clearLabelFilters,
  createDefaultLabelFilters,
  filterItems,
  labelDefs,
  toggleTriStateLabelFilter,
} from "../utils/itemFilters";

const DEFAULT_LABEL_FILTERS = createDefaultLabelFilters();

const rarityColors = {
  Basic: "#dce7ef",
  Fine: "#62d0ff",
  Masterwork: "#62d98d",
  Rare: "#ffd45b",
  Exotic: "#ffb14f",
  Ascended: "#ff7cf0",
  Legendary: "#bb7dff",
};

const ITEM_TYPES_WITH_AMOUNT_PICKER = new Set(["Container", "CraftingMaterial"]);

function mergeItems(existingItems, incomingItems) {
  const merged = new Map();

  existingItems.forEach((item) => {
    if (!item || item.id == null) return;
    merged.set(String(item.id), item);
  });

  incomingItems.forEach((item) => {
    if (!item || item.id == null) return;
    const key = String(item.id);
    const previous = merged.get(key) || {};
    merged.set(key, { ...previous, ...item });
  });

  return Array.from(merged.values()).sort((left, right) =>
    String(left?.name || "").localeCompare(String(right?.name || "")),
  );
}

function FilterChip({ label, value, onClick }) {
  const palette = value === 1
    ? {
        background: "radial-gradient(circle at 20% 0%, rgba(0, 150, 199, 0.95), rgba(3, 4, 94, 0.95))",
        borderColor: "rgba(0, 180, 216, 0.9)",
      }
    : value === -1
      ? {
          background: "radial-gradient(circle at 20% 0%, rgba(130, 25, 60, 0.9), rgba(55, 8, 25, 0.95))",
          borderColor: "rgba(255, 120, 140, 0.72)",
        }
      : {
          background: "radial-gradient(circle at 20% 0%, rgba(1, 42, 74, 0.95), rgba(0, 18, 25, 0.95))",
          borderColor: "rgba(148, 210, 189, 0.7)",
        };

  return (
    <button
      type="button"
      className="names-btn"
      onClick={onClick}
      style={{
        background: palette.background,
        borderColor: palette.borderColor,
      }}
    >
      {label}
      {value === -1 ? " -" : value === 1 ? " +" : ""}
    </button>
  );
}

export default function ItemSelectWindow({
  visible,
  isLoggedIn = false,
  mode,
  participants,
  selectedParticipantId,
  selectedItemId,
  onClose,
  onSelectParticipant,
  onSelectItem,
}) {
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [gw2Loading, setGw2Loading] = useState(false);
  const [gw2Message, setGw2Message] = useState("");
  const [labelFilters, setLabelFilters] = useState(DEFAULT_LABEL_FILTERS);
  const [pendingQuantityItem, setPendingQuantityItem] = useState(null);
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    if (!visible) return;

    setError("");
    setGw2Message("");
    setSearch("");
    setLabelFilters(DEFAULT_LABEL_FILTERS);
    setPendingQuantityItem(null);
  }, [visible, mode]);

  useEffect(() => {
    if (!visible || mode !== "item" || itemsLoaded) return;

    let cancelled = false;

    const loadItems = async () => {
      setItemsLoading(true);
      setError("");

      try {
        const result = await facade.getItems();
        if (cancelled) return;
        setItems(Array.isArray(result) ? mergeItems([], result) : []);
        setItemsLoaded(true);
      } catch (err) {
        if (cancelled) return;
        const message = err?.fullError || err?.message || "Unknown error";
        setError(`Failed to load items: ${message}`);
      } finally {
        if (!cancelled) {
          setItemsLoading(false);
        }
      }
    };

    loadItems();

    return () => {
      cancelled = true;
    };
  }, [visible, mode, itemsLoaded]);

  if (!visible) return null;

  const normalizedSearch = deferredSearch.trim().toLowerCase();
  const remainingCharacters = Math.max(0, 4 - search.trim().length);

  const filteredParticipants = participants.filter((participant) =>
    String(participant.displayName || "")
      .toLowerCase()
      .includes(normalizedSearch),
  );

  const filteredItems = filterItems(items, { labelFilters, searchTerm: normalizedSearch });

  const handleToggleFilter = (key) => {
    setLabelFilters((previous) => toggleTriStateLabelFilter(previous, key));
  };

  const handleClearFilters = () => {
    setLabelFilters(clearLabelFilters());
  };

  const handleSearchGw2 = async () => {
    const trimmedSearch = search.trim();
    if (trimmedSearch.length < 4 || gw2Loading) return;

    setGw2Loading(true);
    setError("");
    setGw2Message("");

    try {
      const result = await facade.searchGw2Items(trimmedSearch);
      const incomingItems = Array.isArray(result) ? result : [];
      setItems((previous) => mergeItems(previous, incomingItems));
      setItemsLoaded(true);
      setGw2Message(`${incomingItems.length} new items found`);
    } catch (err) {
      const message = err?.fullError || err?.message || "Unknown error";
      setError(`Failed to search GW2 items: ${message}`);
    } finally {
      setGw2Loading(false);
    }
  };

  const handleItemPick = (item) => {
    const itemType = String(item?.type || "").trim();

    if (ITEM_TYPES_WITH_AMOUNT_PICKER.has(itemType)) {
      setPendingQuantityItem(item);
      return;
    }

    onSelectItem(item, 1);
  };

  return createPortal(
    <>
      <AssignmentAmountModal
        visible={!!pendingQuantityItem}
        itemName={pendingQuantityItem?.name || "this item"}
        maxQuantity={250}
        defaultQuantity={250}
        zIndexBase={1450}
        onCancel={() => setPendingQuantityItem(null)}
        onConfirm={(quantity) => {
          if (!pendingQuantityItem) return;
          onSelectItem(pendingQuantityItem, quantity);
          setPendingQuantityItem(null);
        }}
      />
      <div>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(2, 10, 30, 0.82)",
          backdropFilter: "blur(6px)",
          zIndex: 1350,
        }}
      />

      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1351,
          pointerEvents: "none",
        }}
      >
        <div
          onClick={(event) => event.stopPropagation()}
          style={{
            width: "min(1120px, calc(100vw - 32px))",
            maxHeight: "min(86vh, 920px)",
            overflow: "hidden",
            borderRadius: 22,
            background: "linear-gradient(160deg, rgba(10, 35, 70, 0.98) 0%, rgba(3, 16, 42, 0.99) 100%)",
            border: "1px solid rgba(80, 180, 255, 0.38)",
            boxShadow: "0 0 40px rgba(0, 150, 255, 0.18), 0 8px 28px rgba(0, 0, 0, 0.72)",
            color: "#e0f7fa",
            pointerEvents: "auto",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              padding: "22px 22px 12px",
              borderBottom: "1px solid rgba(144, 224, 239, 0.12)",
            }}
          >
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#40e8ff" }}>
                {mode === "participant" ? "Select Winner" : "Select Item"}
              </div>
              <p className="login-help-text" style={{ marginTop: 6 }}>
                {mode === "participant"
                  ? "Choose which participant should receive the result."
                  : isLoggedIn
                    ? "Search your local QWOF item database or fetch matching GW2 items."
                    : "Search your local QWOF item database."}
              </p>
            </div>

            <button type="button" className="names-btn secondary" onClick={onClose}>
              Close
            </button>
          </div>

          <div style={{ padding: "18px 22px 12px" }}>
            <input
              type="text"
              className="login-input"
              placeholder={mode === "participant" ? "Search participant" : "Search item name"}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{ marginBottom: mode === "item" ? 12 : 0 }}
            />

            {mode === "item" ? (
              <>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                  {labelDefs.map((label) => (
                    <FilterChip
                      key={label.key}
                      label={label.key}
                      value={labelFilters[label.key]}
                      onClick={() => handleToggleFilter(label.key)}
                    />
                  ))}
                  <button type="button" className="names-btn secondary" onClick={handleClearFilters}>
                    Clear
                  </button>
                </div>

                {isLoggedIn ? (
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                    <button
                      type="button"
                      className="names-btn primary"
                      onClick={handleSearchGw2}
                      disabled={remainingCharacters > 0 || gw2Loading}
                    >
                      Search GW2
                    </button>
                    {remainingCharacters > 0 ? (
                      <span className="login-help-text" style={{ marginTop: 0 }}>
                        please type {remainingCharacters} characters more before searching GW2
                      </span>
                    ) : null}
                    {gw2Message ? (
                      <span className="login-help-text" style={{ marginTop: 0, color: "#9be7ff" }}>
                        {gw2Message}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : null}

            {error ? (
              <>
                <div
                  className="register-error"
                  style={{
                    marginTop: 12,
                    padding: 10,
                    borderRadius: 10,
                    background: "rgba(120, 20, 20, 0.38)",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {error}
                </div>
                <QuagganEmoji type="failure" />
              </>
            ) : null}
          </div>

          <div
            style={{
              padding: "0 22px 22px",
              overflowY: "auto",
              minHeight: 240,
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(64, 200, 255, 0.82) rgba(2, 10, 26, 0.92)",
            }}
          >
            {itemsLoading || gw2Loading ? (
              <div style={{ paddingTop: 8 }}>
                <Spinner size={86} />
                <p className="login-help-text" style={{ textAlign: "center", marginTop: -6 }}>
                  {itemsLoading ? "Loading items" : "Searching GW2"}
                </p>
              </div>
            ) : null}

            {mode === "participant" ? (
              filteredParticipants.length > 0 ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                  {filteredParticipants.map((participant) => {
                    const selected = participant.localId === selectedParticipantId;

                    return (
                      <button
                        key={participant.localId}
                        type="button"
                        className="names-btn"
                        onClick={() => onSelectParticipant(participant)}
                        style={{
                          padding: "14px 16px",
                          borderRadius: 14,
                          textAlign: "left",
                          background: selected
                            ? "linear-gradient(180deg, rgba(0, 150, 199, 0.28), rgba(2, 16, 42, 0.94))"
                            : "linear-gradient(180deg, rgba(8, 24, 50, 0.92), rgba(5, 16, 34, 0.88))",
                          borderColor: selected ? "rgba(80, 180, 255, 0.55)" : "rgba(80, 180, 255, 0.24)",
                        }}
                      >
                        <div style={{ fontWeight: 800, color: selected ? "#b9f1ff" : "#eafcff" }}>
                          {participant.displayName || "Unnamed participant"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div
                  style={{
                    borderRadius: 16,
                    border: "1px dashed rgba(144,224,239,0.35)",
                    background: "rgba(8, 24, 50, 0.55)",
                    padding: 22,
                    textAlign: "center",
                    color: "rgba(224,247,250,0.78)",
                  }}
                >
                  No participants match the current search.
                </div>
              )
            ) : filteredItems.length > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                {filteredItems.map((item) => {
                  const accent = rarityColors[item?.rarity] || "#90e0ef";
                  const selected = item?.id === selectedItemId;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="names-btn"
                      onClick={() => handleItemPick(item)}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "52px minmax(0, 1fr)",
                        gap: 12,
                        alignItems: "center",
                        padding: 12,
                        borderRadius: 14,
                        borderColor: selected ? `${accent}` : `${accent}66`,
                        background: selected
                          ? "linear-gradient(180deg, rgba(17, 62, 96, 0.72), rgba(5, 16, 34, 0.94))"
                          : "linear-gradient(180deg, rgba(8, 24, 50, 0.92), rgba(5, 16, 34, 0.88))",
                        textAlign: "left",
                      }}
                    >
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 12,
                          border: `2px solid ${accent}`,
                          background: "rgba(10, 16, 30, 0.92)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                        }}
                      >
                        {item?.icon ? (
                          <img
                            src={item.icon}
                            alt={item.name}
                            style={{ width: 38, height: 38, objectFit: "contain" }}
                          />
                        ) : null}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 800,
                            color: accent,
                            fontSize: 14,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={item?.name || "Unknown item"}
                        >
                          {item?.name || "Unknown item"}
                        </div>
                        <div style={{ color: "rgba(214,232,255,0.76)", fontSize: 12, marginTop: 4 }}>
                          {item?.type || "Unknown type"}
                          {item?.rarity ? ` · ${item.rarity}` : ""}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  borderRadius: 16,
                  border: "1px dashed rgba(144,224,239,0.35)",
                  background: "rgba(8, 24, 50, 0.55)",
                  padding: 22,
                  textAlign: "center",
                  color: "rgba(224,247,250,0.78)",
                }}
              >
                No items match the current search.
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </>,
    document.body,
  );
}