import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
// import styles from "../App.module.css";
import { useAuth } from "../context/AuthContext";
import ErrorBubble from "./ErrorBubble";
import facade from "../services/qwof/apiFacade";

function LoginForm({ onSuccess, onSwitchToRegister, title }) {
  const { isLoggedIn, username, login, logout } = useAuth();
  const [inputUser, setInputUser] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [hasAdminAccess, setHasAdminAccess] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage(""); // Reset before new attempt
    try {
      await login(inputUser, password);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      console.log("Login failed: " + err);
      setErrorMessage("Wrong username or password!");
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      const allowed = facade.hasAnyRole(["ADMIN", "LEADER", "OFFICER"]);
      setHasAdminAccess(allowed);
    } else {
      setHasAdminAccess(false);
    }
  }, [isLoggedIn]);

  return (
    <div className="login-panel">
      {title && <h2 className="register-title">{title}</h2>}
      <div>
        {errorMessage && (
          <ErrorBubble message={"Wrong username or passsword!"} />
        )}
        {!isLoggedIn ? (
          <form onSubmit={handleLogin}>
            <input
              type="text"
              placeholder="Username"
              value={inputUser}
              onChange={(e) => setInputUser(e.target.value)}
              className="login-input"
            />
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
              }}
            >
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-input"
                style={{ paddingRight: 32 }}
              />
              <span
                onMouseEnter={() => setShowPassword(true)}
                onMouseLeave={() => setShowPassword(false)}
                style={{
                  position: "absolute",
                  right: 10,
                  top: "48%",
                  transform: "translateY(-55%)",
                  cursor: "pointer",
                }}
                aria-label="Show password while hovering"
              >
                👁
              </span>
            </div>
            <div className="login-btn-row">
              <button type="submit" className="login-btn">
                Login
              </button>
            </div>
            <p className="login-help-text">
              Don't have an account?{" "}
              {onSwitchToRegister ? (
                <a
                  href="#register"
                  onClick={(e) => {
                    e.preventDefault();
                    onSwitchToRegister();
                  }}
                >
                  Register here!
                </a>
              ) : (
                <Link to="/register">Register here!</Link>
              )}
            </p>
          </form>
        ) : (
          <div>
            <div className="login-logged-row">
              <span>
                Logged in as{" "}
                <Link to={`/users/${username}`}>
                  <strong>{username}</strong>
                </Link>
              </span>
              <button onClick={logout} className="login-btn">
                Logout
              </button>
            </div>
            {hasAdminAccess && (
              <p className="login-help-text">
                <Link to="/admin">Admin Page</Link>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default LoginForm;
