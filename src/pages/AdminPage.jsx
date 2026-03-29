import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import facade from "../services/qwof/apiFacade";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner.jsx";
import NavigationRow from "../components/NavigationRow.jsx";
import DeleteConfirmationWindow from "../components/DeleteConfirmationWindow.jsx";
import QuagganEmoji from "../components/QuagganEmoji.jsx";
import ParticipantWindow from "../components/ParticipantWindow.jsx";
import GoldCoin from "../images/Gold_coin.png";
import SilverCoin from "../images/Silver_coin.png";
import CopperCoin from "../images/Copper_coin.png";

const rarityColors = {
  Basic: "#dce7ef",
  Fine: "#62d0ff",
  Masterwork: "#62d98d",
  Rare: "#ffd45b",
  Exotic: "#ffb14f",
  Ascended: "#ff7cf0",
  Legendary: "#bb7dff",
};

function getGameId(game) {
  const candidates = [game?.id, game?.gameId, game?.ID];
  const resolved = candidates.find((candidate) => candidate !== undefined && candidate !== null && candidate !== "");
  return resolved === undefined ? "" : String(resolved);
}

function TabButton({ active, children, onClick }) {
  return (
    <button
      className={`names-btn ${active ? "primary" : "secondary"}`}
      onClick={onClick}
      style={{ minWidth: 110 }}
    >
      {children}
    </button>
  );
}

function PrizeCard({ result, index }) {
  const item = result.item;
  const accent = rarityColors[item?.rarity] || "#90e0ef";

  return (
    <div
      key={`${result.participantName}-${item?.id || "item"}-${index}`}
      style={{
        display: "grid",
        gridTemplateColumns: "56px minmax(0, 1fr)",
        gap: 12,
        alignItems: "center",
        padding: 10,
        borderRadius: 14,
        background: "rgba(8, 24, 50, 0.72)",
        border: `1px solid ${accent}55`,
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.03)",
      }}
    >
      <div
        style={{
          position: "relative",
          width: 56,
          height: 56,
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
            style={{ width: 42, height: 42, objectFit: "contain" }}
          />
        ) : null}
        <span
          style={{
            position: "absolute",
            right: 4,
            bottom: 3,
            background: "rgba(0, 0, 0, 0.74)",
            color: "#fff",
            fontWeight: 700,
            fontSize: 12,
            lineHeight: 1,
            padding: "2px 5px",
            borderRadius: 6,
          }}
        >
          {result.quantity}
        </span>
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
        <div style={{ color: "#e7f7ff", fontSize: 13, marginTop: 4 }}>
          Won by <strong>{result.participantName}</strong>
        </div>
        <div style={{ color: "rgba(214,232,255,0.7)", fontSize: 12, marginTop: 2 }}>
          {item?.type || "Unknown type"}
          {item?.rarity ? ` · ${item.rarity}` : ""}
        </div>
      </div>
    </div>
  );
}

function HistoryTab({
  historyGames,
  historyLoading,
  historyError,
  onRefresh,
  canManageGames,
  onDeleteGameRequest,
  onUpdateGame,
}) {
  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 14,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h3 style={{ margin: 0, color: "#40e8ff" }}>Giveaway History</h3>
          <p className="login-help-text" style={{ margin: "6px 0 0" }}>
            Review finished giveaway games and their winners.
          </p>
        </div>

        <button className="names-btn primary" onClick={onRefresh} disabled={historyLoading}>
          Refresh history
        </button>
      </div>

      {historyLoading ? (
        <>
          <Spinner />
          <p className="login-help-text" style={{ textAlign: "center", marginTop: -8 }}>
            Loading giveaway history
          </p>
        </>
      ) : null}

      {historyError ? (
        <>
          <pre
            className="register-error"
            style={{
              whiteSpace: "pre-wrap",
              marginTop: 8,
              background: "rgba(120, 20, 20, 0.5)",
              padding: 10,
              borderRadius: 10,
            }}
          >
            {historyError}
          </pre>
          <QuagganEmoji type="failure" />
        </>
      ) : null}

      {!historyLoading && !historyError && historyGames.length === 0 ? (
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
          No giveaway history yet.
        </div>
      ) : null}

      {!historyLoading && !historyError && historyGames.length > 0 ? (
        <div
          className="admin-history-list"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
            paddingBottom: 12,
          }}
        >
          {historyGames.map((game, index) => (
            <section
              key={`${getGameId(game) || game.title}-${game.createdByUsername}-${index}`}
              style={{
                borderRadius: 18,
                padding: 16,
                background: "linear-gradient(180deg, rgba(8, 24, 50, 0.92), rgba(5, 16, 34, 0.88))",
                border: "1px solid rgba(80, 180, 255, 0.24)",
                boxShadow: "0 10px 24px rgba(0, 0, 0, 0.22)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 12,
                  flexWrap: "wrap",
                  marginBottom: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "#b9f1ff" }}>
                    {game.title}
                  </div>
                  <div style={{ marginTop: 6, color: "rgba(214,232,255,0.74)", fontSize: 13 }}>
                    Created by <strong>{game.createdByUsername}</strong>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                  }}
                >
                  <span
                    style={{
                      padding: "6px 10px",
                      borderRadius: 999,
                      background: "rgba(15, 60, 110, 0.7)",
                      color: "#dff8ff",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {game.participants?.length || 0} participants
                  </span>
                  <span
                    style={{
                      padding: "6px 10px",
                      borderRadius: 999,
                      background: "rgba(90, 70, 10, 0.55)",
                      color: "#ffea9a",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {game.results?.length || 0} prizes
                  </span>
                  {canManageGames && getGameId(game) ? (
                    <button
                      className="names-btn secondary"
                      onClick={() => onUpdateGame(game)}
                    >
                      Edit
                    </button>
                  ) : null}
                  {canManageGames && getGameId(game) ? (
                    <button
                      className="names-btn"
                      onClick={() => onDeleteGameRequest(game)}
                      style={{
                        borderColor: "rgba(255, 120, 120, 0.72)",
                        background: "radial-gradient(circle at 20% 0%, rgba(170, 30, 60, 0.95), rgba(70, 5, 20, 0.95))",
                      }}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ fontWeight: 700, color: "#90e0ef", marginBottom: 8 }}>
                  Participants
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {(game.participants || []).map((participant) => (
                    <span
                      key={`${game.title}-${participant.id}-${participant.displayName}`}
                      style={{
                        padding: "7px 10px",
                        borderRadius: 999,
                        background: "rgba(10, 28, 55, 0.78)",
                        border: "1px solid rgba(144,224,239,0.16)",
                        color: "#eefbff",
                        fontSize: 13,
                      }}
                    >
                      {participant.displayName}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontWeight: 700, color: "#90e0ef", marginBottom: 10 }}>
                  Results
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
                  {(game.results || []).map((result, resultIndex) => (
                    <PrizeCard
                      key={`${game.title}-${result.participantName}-${result.item?.id || resultIndex}`}
                      result={result}
                      index={resultIndex}
                    />
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </>
  );
}

function SyncTab({
  guildId,
  setGuildId,
  busyAction,
  setBusyAction,
  result,
  setResult,
  error,
  setError,
}) {
  return (
    <>
      <h3 style={{ marginTop: 0 }}>Guild sync tools</h3>
      <p className="login-help-text">
        Enter a Guild ID and choose what to sync from the GW2 API.
      </p>

      <div style={{ marginTop: 8, marginBottom: 12 }}>
        <input
          type="text"
          className="login-input"
          placeholder="Guild ID (e.g. 0560C98B-...)"
          value={guildId}
          onChange={(e) => setGuildId(e.target.value)}
        />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <button
          className="names-btn primary"
          disabled={!guildId || !!busyAction}
          onClick={async () => {
            if (!guildId) return;
            setBusyAction("guild");
            setResult("");
            setError("");
            try {
              const res = await facade.syncGuild(guildId.trim());
              setResult(typeof res === "string" ? res : JSON.stringify(res, null, 2));
            } catch (err) {
              const msg = err?.fullError || err?.message || "Unknown error";
              setError(`Sync guild failed: ${msg}`);
            } finally {
              setBusyAction(null);
            }
          }}
        >
          Sync guild
        </button>

        <button
          className="names-btn primary"
          disabled={!guildId || !!busyAction}
          onClick={async () => {
            if (!guildId) return;
            setBusyAction("members");
            setResult("");
            setError("");
            try {
              const res = await facade.syncGuildMembers(guildId.trim());
              setResult(typeof res === "string" ? res : JSON.stringify(res, null, 2));
            } catch (err) {
              const msg = err?.fullError || err?.message || "Unknown error";
              setError(`Sync members failed: ${msg}`);
            } finally {
              setBusyAction(null);
            }
          }}
        >
          Sync members
        </button>

        <button
          className="names-btn primary"
          disabled={!guildId || !!busyAction}
          onClick={async () => {
            if (!guildId) return;
            setBusyAction("stash");
            setResult("");
            setError("");
            try {
              const res = await facade.syncGuildStash(guildId.trim());
              setResult(typeof res === "string" ? res : JSON.stringify(res, null, 2));
            } catch (err) {
              const msg = err?.fullError || err?.message || "Unknown error";
              setError(`Sync stash failed: ${msg}`);
            } finally {
              setBusyAction(null);
            }
          }}
        >
          Sync stash
        </button>
      </div>

      {busyAction && (
        <>
          <Spinner />
          <p className="login-help-text" style={{ textAlign: "center", marginTop: -8 }}>
            {busyAction === "guild" && "Syncing guild..."}
            {busyAction === "members" && "Syncing members..."}
            {busyAction === "stash" && "Syncing stash..."}
          </p>
        </>
      )}

      {error && (
        <>
          <pre
            className="register-error"
            style={{
              whiteSpace: "pre-wrap",
              marginTop: 8,
              background: "rgba(120, 20, 20, 0.5)",
              padding: 8,
              borderRadius: 6,
            }}
          >
            {error}
          </pre>
          <QuagganEmoji type="failure" />
        </>
      )}

      {result && !error && (
        <>
          <pre
            className="login-help-text"
            style={{
              whiteSpace: "pre-wrap",
              marginTop: 8,
              background: "rgba(0, 40, 80, 0.6)",
              padding: 8,
              borderRadius: 6,
              maxHeight: 260,
              overflowY: "auto",
              fontSize: 13,
            }}
          >
            {result}
          </pre>
          <QuagganEmoji type="success" />
        </>
      )}
    </>
  );
}

function StatisticsTab({ historyGames, historyLoading, historyError, onRefresh }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "wins", direction: "desc" });
  const [selectedParticipantKey, setSelectedParticipantKey] = useState("");
  const [podiumSeedNonce, setPodiumSeedNonce] = useState(() => `${Date.now()}-${Math.random()}`);

  const statsRows = useMemo(() => {
    const participantMap = new Map();
    const getNormalizedName = (value) => (value || "").trim().toLowerCase();

    const resolveParticipantKey = ({ displayName, participantId }) => {
      const normalizedName = getNormalizedName(displayName);
      if (normalizedName) return `name:${normalizedName}`;
      if (participantId) return `id:${participantId}`;
      return "name:unknown participant";
    };

    const ensureParticipant = (participantKey, displayName) => {
      if (!participantMap.has(participantKey)) {
        participantMap.set(participantKey, {
          key: participantKey,
          name: displayName,
          gamesParticipated: 0,
          wins: 0,
          gamesSet: new Set(),
          prizes: [],
        });
      }
      return participantMap.get(participantKey);
    };

    (historyGames || []).forEach((game) => {
      const participants = Array.isArray(game?.participants) ? game.participants : [];
      const results = Array.isArray(game?.results) ? game.results : [];
      const gameSeen = new Set();
      const nameToKey = new Map();

      participants.forEach((participant) => {
        const displayName = (participant?.displayName || participant?.name || "").trim();
        const participantKey = resolveParticipantKey({
          displayName,
          participantId: participant?.id,
        });
        const entry = ensureParticipant(participantKey, displayName || "Unknown participant");
        const gameTitle = game?.title || `Game ${getGameId(game) || "unknown"}`;
        const normalizedName = getNormalizedName(displayName);

        if (!gameSeen.has(participantKey)) {
          entry.gamesParticipated += 1;
          gameSeen.add(participantKey);
        }
        entry.gamesSet.add(gameTitle);

        if (normalizedName && !nameToKey.has(normalizedName)) {
          nameToKey.set(normalizedName, participantKey);
        }
      });

      results.forEach((result) => {
        const winnerName = (result?.participantName || "").trim();
        if (!winnerName) return;

        const normalizedWinnerName = getNormalizedName(winnerName);
        const participantKey =
          nameToKey.get(normalizedWinnerName) ||
          resolveParticipantKey({ displayName: winnerName });
        const entry = ensureParticipant(participantKey, winnerName);
        const gameTitle = game?.title || `Game ${getGameId(game) || "unknown"}`;

        if (!nameToKey.has(normalizedWinnerName)) {
          nameToKey.set(normalizedWinnerName, participantKey);
        }

        entry.wins += 1;
        entry.prizes.push({
          itemId: result?.item?.id,
          itemName: result?.item?.name || "Unknown item",
          icon: result?.item?.icon || "",
          quantity: result?.quantity || 1,
          gameTitle,
        });
        entry.gamesSet.add(gameTitle);

        if (!gameSeen.has(participantKey)) {
          entry.gamesParticipated += 1;
          gameSeen.add(participantKey);
        }
      });
    });

    const totalGames = (historyGames || []).length;

    const ranked = Array.from(participantMap.values())
      .map((row) => {
        const attendance = totalGames > 0 ? (row.gamesParticipated / totalGames) * 100 : 0;
        const winRate = row.gamesParticipated > 0 ? (row.wins / row.gamesParticipated) * 100 : 0;
        return {
          ...row,
          attendance,
          winRate,
          games: Array.from(row.gamesSet),
        };
      })
      .sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (a.gamesParticipated !== b.gamesParticipated) return a.gamesParticipated - b.gamesParticipated;
        return a.name.localeCompare(b.name);
      })
      .map((row, index) => ({ ...row, rank: index + 1 }));

    return {
      totalGames,
      ranked,
      podium: ranked.slice(0, 3),
    };
  }, [historyGames]);

  const visibleRows = useMemo(() => {
    const filtered = statsRows.ranked.filter((row) =>
      row.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
    );

    const sorted = [...filtered].sort((a, b) => {
      const { key, direction } = sortConfig;
      const multiplier = direction === "asc" ? 1 : -1;

      if (key === "name") {
        return a.name.localeCompare(b.name) * multiplier;
      }

      return ((a[key] || 0) - (b[key] || 0)) * multiplier;
    });

    return sorted;
  }, [searchTerm, sortConfig, statsRows.ranked]);

  const selectedParticipant = useMemo(
    () => statsRows.ranked.find((row) => row.key === selectedParticipantKey) || null,
    [selectedParticipantKey, statsRows.ranked],
  );

  const podiumRows = useMemo(() => {
    const first = statsRows.podium.find((row) => row.rank === 1);
    const second = statsRows.podium.find((row) => row.rank === 2);
    const third = statsRows.podium.find((row) => row.rank === 3);
    return [second, first, third].filter(Boolean);
  }, [statsRows.podium]);

  const handleRefreshStatistics = async () => {
    setPodiumSeedNonce(`${Date.now()}-${Math.random()}`);
    await onRefresh();
  };

  const handleSort = (key) => {
    setSortConfig((current) => {
      if (current.key === key) {
        return {
          key,
          direction: current.direction === "asc" ? "desc" : "asc",
        };
      }
      return { key, direction: key === "name" ? "asc" : "desc" };
    });
  };

  const formatPercent = (value) => `${value.toFixed(1)}%`;

  const renderSortLabel = (label, key) => {
    const isActive = sortConfig.key === key;
    const arrow = isActive ? (sortConfig.direction === "asc" ? " ↑" : " ↓") : "";
    return `${label}${arrow}`;
  };

  const coinByRank = {
    1: GoldCoin,
    2: SilverCoin,
    3: CopperCoin,
  };

  const podiumStyleByRank = {
    1: {
      pedestalHeight: 126,
      pedestalColor: "linear-gradient(180deg, rgba(240,190,70,0.92), rgba(144,104,12,0.95))",
      border: "1px solid rgba(255, 221, 140, 0.65)",
    },
    2: {
      pedestalHeight: 98,
      pedestalColor: "linear-gradient(180deg, rgba(192,208,224,0.9), rgba(90,108,128,0.95))",
      border: "1px solid rgba(216, 230, 255, 0.6)",
    },
    3: {
      pedestalHeight: 80,
      pedestalColor: "linear-gradient(180deg, rgba(198,126,84,0.9), rgba(110,60,28,0.96))",
      border: "1px solid rgba(230, 170, 130, 0.55)",
    },
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 14,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h3 style={{ margin: 0, color: "#40e8ff" }}>Participant Statistics</h3>
          <p className="login-help-text" style={{ margin: "6px 0 0" }}>
            Stats across {statsRows.totalGames} total giveaway games.
          </p>
        </div>

        <button className="names-btn primary" onClick={handleRefreshStatistics} disabled={historyLoading}>
          Refresh statistics
        </button>
      </div>

      {historyLoading ? (
        <>
          <Spinner />
          <p className="login-help-text" style={{ textAlign: "center", marginTop: -8 }}>
            Loading participant statistics
          </p>
        </>
      ) : null}

      {historyError ? (
        <>
          <pre
            className="register-error"
            style={{
              whiteSpace: "pre-wrap",
              marginTop: 8,
              background: "rgba(120, 20, 20, 0.5)",
              padding: 10,
              borderRadius: 10,
            }}
          >
            {historyError}
          </pre>
          <QuagganEmoji type="failure" />
        </>
      ) : null}

      {!historyLoading && !historyError && statsRows.ranked.length === 0 ? (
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
          No participant data available yet.
        </div>
      ) : null}

      {!historyLoading && !historyError && statsRows.ranked.length > 0 ? (
        <>
          <div
            style={{
              marginBottom: 16,
              borderRadius: 18,
              padding: 14,
              background: "linear-gradient(180deg, rgba(8, 24, 50, 0.92), rgba(5, 16, 34, 0.88))",
              border: "1px solid rgba(80, 180, 255, 0.24)",
            }}
          >
            <div style={{ fontWeight: 700, color: "#90e0ef", marginBottom: 10 }}>Top Winners Podium</div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(160px, 1fr))",
                alignItems: "end",
                gap: 10,
              }}
            >
              {podiumRows.map((row) => {
                const rankStyles = podiumStyleByRank[row.rank] || podiumStyleByRank[3];
                return (
                  <div key={row.key} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div style={{ position: "relative", marginBottom: 6 }}>
                      <QuagganEmoji type="success" seed={`podium-${row.key}-${podiumSeedNonce}`} size={86} />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        fontSize: 18,
                        fontWeight: 800,
                        color: "#e8f8ff",
                        textAlign: "center",
                        lineHeight: 1.2,
                        maxWidth: "100%",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={row.name}
                    >
                      {coinByRank[row.rank] ? (
                        <img
                          src={coinByRank[row.rank]}
                          alt=""
                          style={{ width: 22, height: 22, objectFit: "contain", flexShrink: 0 }}
                        />
                      ) : null}
                      {row.name}
                    </div>
                    <div
                      style={{
                        marginTop: 8,
                        width: "100%",
                        maxWidth: 220,
                        height: rankStyles.pedestalHeight,
                        borderRadius: "12px 12px 0 0",
                        background: rankStyles.pedestalColor,
                        border: rankStyles.border,
                        borderBottom: "none",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                        boxShadow: "0 10px 18px rgba(0, 0, 0, 0.28)",
                      }}
                    >
                      <div style={{ fontSize: 36, fontWeight: 900, color: "rgba(255,255,255,0.85)", lineHeight: 1 }}>
                        {row.rank}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.95)" }}>
                        {row.wins} total wins
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <input
              type="text"
              className="login-input"
              placeholder="Search participants by name"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div
            style={{
              borderRadius: 14,
              border: "1px solid rgba(144,224,239,0.24)",
              overflowX: "auto",
              background: "rgba(6, 18, 38, 0.75)",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
              <thead>
                <tr style={{ background: "rgba(14, 44, 78, 0.75)" }}>
                  <th style={{ padding: 10, textAlign: "left" }}>
                    <button className="names-btn secondary" onClick={() => handleSort("rank")}>
                      {renderSortLabel("Ranking", "rank")}
                    </button>
                  </th>
                  <th style={{ padding: 10, textAlign: "left" }}>
                    <button className="names-btn secondary" onClick={() => handleSort("name")}>
                      {renderSortLabel("Name", "name")}
                    </button>
                  </th>
                  <th style={{ padding: 10, textAlign: "right" }}>
                    <button className="names-btn secondary" onClick={() => handleSort("gamesParticipated")}>
                      {renderSortLabel("Games", "gamesParticipated")}
                    </button>
                  </th>
                  <th style={{ padding: 10, textAlign: "right" }}>
                    <button className="names-btn secondary" onClick={() => handleSort("attendance")}>
                      {renderSortLabel("Attendance", "attendance")}
                    </button>
                  </th>
                  <th style={{ padding: 10, textAlign: "right" }}>
                    <button className="names-btn secondary" onClick={() => handleSort("winRate")}>
                      {renderSortLabel("Win Rate", "winRate")}
                    </button>
                  </th>
                  <th style={{ padding: 10, textAlign: "right" }}>
                    <button className="names-btn secondary" onClick={() => handleSort("wins")}>
                      {renderSortLabel("Total Wins", "wins")}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => setSelectedParticipantKey(row.key)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedParticipantKey(row.key);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    title="Open participant details"
                    style={{
                      borderTop: "1px solid rgba(144,224,239,0.12)",
                      cursor: "pointer",
                    }}
                  >
                    <td style={{ padding: 10, color: "#dff8ff", fontWeight: 700 }}>#{row.rank}</td>
                    <td style={{ padding: 10, color: "#eefbff", fontWeight: 700 }}>{row.name}</td>
                    <td style={{ padding: 10, textAlign: "right", color: "#eefbff" }}>{row.gamesParticipated}</td>
                    <td style={{ padding: 10, textAlign: "right", color: "#eefbff" }}>{formatPercent(row.attendance)}</td>
                    <td style={{ padding: 10, textAlign: "right", color: "#eefbff" }}>{formatPercent(row.winRate)}</td>
                    <td style={{ padding: 10, textAlign: "right", color: "#ffea9a", fontWeight: 700 }}>{row.wins}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ParticipantWindow
            visible={!!selectedParticipant}
            participant={selectedParticipant}
            onClose={() => setSelectedParticipantKey("")}
          />
        </>
      ) : null}
    </>
  );
}

function AdminPage() {
  const { isLoggedIn, username } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [hasAccess, setHasAccess] = useState(false);
  const [guildId, setGuildId] = useState("DA835590-BFBA-4D4C-BF10-014905F32E00");
  const [busyAction, setBusyAction] = useState(null); // "guild" | "members" | "stash" | null
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [historyGames, setHistoryGames] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [deleteTargetGame, setDeleteTargetGame] = useState(null);
  const [deleteSucceeded, setDeleteSucceeded] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteProcessing, setDeleteProcessing] = useState(false);
  const activeTab = location.pathname.endsWith("/sync")
    ? "sync"
    : location.pathname.endsWith("/statistics")
    ? "statistics"
    : "history";
  const canManageGames = facade.hasAnyRole(["ADMIN", "LEADER"]);

  useEffect(() => {
    const { documentElement, body } = document;
    const previousHtmlOverflowX = documentElement.style.overflowX;
    const previousHtmlOverflowY = documentElement.style.overflowY;
    const previousHtmlHeight = documentElement.style.height;
    const previousBodyOverflowX = body.style.overflowX;
    const previousBodyOverflowY = body.style.overflowY;
    const previousBodyHeight = body.style.height;

    documentElement.style.overflowX = "hidden";
    documentElement.style.overflowY = "auto";
    documentElement.style.height = "auto";
    body.style.overflowX = "hidden";
    body.style.overflowY = "auto";
    body.style.height = "auto";

    return () => {
      documentElement.style.overflowX = previousHtmlOverflowX;
      documentElement.style.overflowY = previousHtmlOverflowY;
      documentElement.style.height = previousHtmlHeight;
      body.style.overflowX = previousBodyOverflowX;
      body.style.overflowY = previousBodyOverflowY;
      body.style.height = previousBodyHeight;
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/");
      return;
    }
    const allowed = facade.hasAnyRole(["ADMIN", "LEADER", "OFFICER"]);
    if (!allowed) {
      navigate("/");
    } else {
      setHasAccess(true);
    }
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    if (!hasAccess) return;

    const normalizedPath = location.pathname.replace(/\/+$/, "");

    if (normalizedPath === "/admin" || normalizedPath === "/admin/") {
      navigate("/admin/history", { replace: true });
      return;
    }

    if (
      normalizedPath !== "/admin/history" &&
      normalizedPath !== "/admin/statistics" &&
      normalizedPath !== "/admin/sync"
    ) {
      navigate("/admin/history", { replace: true });
    }
  }, [hasAccess, location.pathname, navigate]);

  const loadHistory = async () => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const games = await facade.getGames();
      setHistoryGames(Array.isArray(games) ? games : []);
    } catch (err) {
      const msg = err?.fullError || err?.message || "Unknown error";
      setHistoryError(`Failed to load giveaway history: ${msg}`);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (!hasAccess || (activeTab !== "history" && activeTab !== "statistics")) return;
    loadHistory();
  }, [hasAccess, activeTab]);

  const handleUpdateGame = (game) => {
    const gameId = getGameId(game);
    if (!gameId) return;
    navigate(`/game/${gameId}`, { state: { game } });
  };

  const handleDeleteGame = async () => {
    const gameId = getGameId(deleteTargetGame);
    if (!gameId) return;

    setDeleteProcessing(true);
    setDeleteError("");

    try {
      await facade.deleteGame(gameId);
      await loadHistory();
      setDeleteSucceeded(true);
    } catch (err) {
      const message = err?.fullError || err?.message || "Unknown error";
      setDeleteError(`Failed to delete game: ${message}`);
    } finally {
      setDeleteProcessing(false);
    }
  };

  if (!hasAccess) {
    return null;
  }

  return (
    <div className="admin-route">
      <NavigationRow className="admin-nav-row" />
      <div className="admin-route-inner">
        <div className="admin-panel">
          <h2 className="register-title">Admin Page</h2>
          <p className="login-help-text">
            Welcome {username}, you have admin access.
          </p>

          <hr style={{ margin: "16px 0", borderColor: "rgba(144,224,239,0.3)" }} />

          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            <TabButton
              active={activeTab === "history"}
              onClick={() => navigate("/admin/history")}
            >
              History
            </TabButton>
            <TabButton
              active={activeTab === "statistics"}
              onClick={() => navigate("/admin/statistics")}
            >
              Statistics
            </TabButton>
            <TabButton active={activeTab === "sync"} onClick={() => navigate("/admin/sync")}>
              Sync
            </TabButton>
          </div>

          {activeTab === "history" ? (
            <HistoryTab
              historyGames={historyGames}
              historyLoading={historyLoading}
              historyError={historyError}
              onRefresh={loadHistory}
              canManageGames={canManageGames}
              onDeleteGameRequest={(game) => {
                setDeleteError("");
                setDeleteTargetGame(game);
              }}
              onUpdateGame={handleUpdateGame}
            />
          ) : activeTab === "statistics" ? (
            <StatisticsTab
              historyGames={historyGames}
              historyLoading={historyLoading}
              historyError={historyError}
              onRefresh={loadHistory}
            />
          ) : (
            <SyncTab
              guildId={guildId}
              setGuildId={setGuildId}
              busyAction={busyAction}
              setBusyAction={setBusyAction}
              result={result}
              setResult={setResult}
              error={error}
              setError={setError}
            />
          )}
        </div>
      </div>

      <DeleteConfirmationWindow
        visible={!!deleteTargetGame}
        title={deleteTargetGame?.title || ""}
        processing={deleteProcessing}
        error={deleteError}
        succeeded={deleteSucceeded}
        onCancel={() => {
          if (deleteProcessing) return;
          setDeleteError("");
          setDeleteTargetGame(null);
        }}
        onConfirm={handleDeleteGame}
        onSuccessClose={() => {
          setDeleteSucceeded(false);
          setDeleteTargetGame(null);
          setDeleteError("");
        }}
      />
    </div>
  );
}

export default AdminPage;
