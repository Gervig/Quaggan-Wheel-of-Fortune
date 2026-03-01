import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import facade from "../services/qwof/apiFacade";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner.jsx";
import NavigationRow from "../components/NavigationRow.jsx";

function AdminPage() {
  const { isLoggedIn, username } = useAuth();
  const navigate = useNavigate();
  const [hasAccess, setHasAccess] = useState(false);
  const [guildId, setGuildId] = useState("DA835590-BFBA-4D4C-BF10-014905F32E00");
  const [busyAction, setBusyAction] = useState(null); // "guild" | "members" | "stash" | null
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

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

  if (!hasAccess) {
    return null;
  }

  return (
    <div className="register-route">
      <NavigationRow />
      <div className="register-route-inner">
        <div className="register-panel">
          <h2 className="register-title">Admin Page</h2>
          <p className="login-help-text">
            Welcome {username}, you have admin access.
          </p>

          <hr style={{ margin: "16px 0", borderColor: "rgba(144,224,239,0.3)" }} />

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
                  setResult(
                    typeof res === "string"
                      ? res
                      : JSON.stringify(res, null, 2)
                  );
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
                  setResult(
                    typeof res === "string"
                      ? res
                      : JSON.stringify(res, null, 2)
                  );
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
                  setResult(
                    typeof res === "string"
                      ? res
                      : JSON.stringify(res, null, 2)
                  );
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
              <p
                className="login-help-text"
                style={{ textAlign: "center", marginTop: -8 }}
              >
                {busyAction === "guild" && "Syncing guild..."}
                {busyAction === "members" && "Syncing members..."}
                {busyAction === "stash" && "Syncing stash..."}
              </p>
            </>
          )}

          {error && (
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
          )}

          {result && !error && (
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
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminPage;
