import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import facade from "../services/qwof/apiFacade";

function UserPage() {
  const { username: loggedInUsername, isLoggedIn } = useAuth();
  const { username: routeUsername } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [nickname, setNickname] = useState("");
  const [apiKey, setApiKey] = useState("");

  // Guard: must be logged in and only view your own page
  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/");
      return;
    }
    if (routeUsername && loggedInUsername && routeUsername !== loggedInUsername) {
      navigate("/");
    }
  }, [isLoggedIn, loggedInUsername, routeUsername, navigate]);

  useEffect(() => {
    if (!isLoggedIn || !loggedInUsername || routeUsername !== loggedInUsername) return;

    const loadUser = async () => {
      setLoading(true);
      setError("");
      setMessage("");
      try {
        const data = await facade.getUser(loggedInUsername);
        if (data && data.nickname) {
          setNickname(data.nickname);
        }
      } catch (err) {
        console.error("Failed to load user", err);
        setError("Failed to load user profile.");
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [isLoggedIn, loggedInUsername, routeUsername]);

  const handleSaveNickname = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await facade.setNickname(loggedInUsername, nickname);
      setMessage("Nickname updated.");
    } catch (err) {
      console.error("Failed to set nickname", err);
      setError("Failed to update nickname.");
    }
  };

  const handleSaveApiKey = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await facade.setApiKey(loggedInUsername, apiKey);
      setMessage("GW2 API key saved.");
      setApiKey("");
    } catch (err) {
      console.error("Failed to set API key", err);
      setError("Failed to save GW2 API key.");
    }
  };

  const handleDeleteApiKey = async () => {
    setError("");
    setMessage("");
    try {
      await facade.deleteApiKey(loggedInUsername);
      setMessage("GW2 API key deleted.");
    } catch (err) {
      console.error("Failed to delete API key", err);
      setError("Failed to delete GW2 API key.");
    }
  };

  if (!isLoggedIn) {
    return null;
  }

  return (
    <div className="register-route">
      <div className="register-route-inner">
        <div className="register-panel">
          <h2 className="register-title">User: {loggedInUsername}</h2>

          {loading && <p className="login-help-text">Loading profile...</p>}
          {error && <p className="register-error">{error}</p>}
          {message && !error && <p className="login-help-text">{message}</p>}

          {!loading && (
            <>
              <section style={{ marginTop: 16 }}>
                <h3 style={{ marginBottom: 8 }}>Nickname</h3>
                <form onSubmit={handleSaveNickname}>
                  <input
                    type="text"
                    className="login-input"
                    placeholder="Nickname"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    style={{ marginBottom: 8 }}
                  />
                  <button type="submit" className="login-btn">
                    Save nickname
                  </button>
                </form>
              </section>

              <section style={{ marginTop: 24 }}>
                <h3 style={{ marginBottom: 8 }}>Guild Wars 2 API key</h3>
                <form onSubmit={handleSaveApiKey}>
                  <input
                    type="text"
                    className="login-input"
                    placeholder="Paste GW2 API key"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    style={{ marginBottom: 8 }}
                  />
                  <button type="submit" className="login-btn">
                    Save API key
                  </button>
                </form>
                <button
                  type="button"
                  className="login-btn"
                  style={{ marginTop: 8 }}
                  onClick={handleDeleteApiKey}
                >
                  Delete API key
                </button>
                <p className="login-help-text" style={{ marginTop: 8 }}>
                  Your key is stored server-side. It is not shown here, so
                  paste a new key to update it.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserPage;
