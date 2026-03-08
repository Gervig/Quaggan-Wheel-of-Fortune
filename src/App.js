import { useState, useEffect } from "react";
import "./App.css";
import Wheel from "./components/Wheel.jsx";
import NamesPanel from "./components/NamesPanel.jsx";
import SpinButton from "./components/SpinButton.jsx";
import WinnerMenu from "./components/WinnerMenu.jsx";
import ItemsPanel from "./components/ItemsPanel.jsx";
import MuteButton from "./components/MuteButton.jsx";
import TitleBanner from "./components/TitleBanner.jsx";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import LoginForm from "./components/LoginForm.jsx";
import { AuthProvider } from "./context/AuthContext";
import RegisterForm from "./components/RegisterForm.jsx";
import UnderwaterBackground from "./components/UnderwaterBackground";
import NavigationRow from "./components/NavigationRow.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import UserPage from "./pages/UserPage.jsx";
import SettingsButton from "./components/SettingsButton.jsx";
import SettingsModal from "./components/SettingsModal.jsx";
import { WheelSettingsProvider } from "./context/WheelSettingsContext";

function App() {
  const [names, setNames] = useState([]);
  const [input, setInput] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState(null);
  const [showWinnerMenu, setShowWinnerMenu] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showRegisterLogin, setShowRegisterLogin] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // When navigating to /register, default to showing the register form
  useEffect(() => {
    if (location.pathname === "/register") {
      setShowRegisterLogin(false);
    }
  }, [location.pathname]);

  const handleAddName = (e) => {
    e.preventDefault();
    if (input.trim()) {
      setNames([...names, input.trim()]);
      setInput("");
    }
  };

  // Accepts spin options from SpinButton
  const handleSpin = ({ spins, duration }) => {
    setSpinning({ spins, duration });
    setWinnerIndex(null);
    setShowWinnerMenu(false);
  };

  const handleSpinEnd = (winner) => {
    setWinnerIndex(winner);
    setShowWinnerMenu(true);
    setSpinning(false);
  };

  const handleCloseWinnerMenu = () => {
    setShowWinnerMenu(false);
    setWinnerIndex(null);
  };

  // Spin again from winner menu
  const handleSpinAgain = () => {
    setShowWinnerMenu(false);
    setTimeout(() => {
      // Pass empty object — Wheel will use settings context for defaults
      handleSpin({});
    }, 200);
  };

  // Remove winner and spin again
  const handleRemoveAndSpin = () => {
    if (winnerIndex !== null && names.length > 0) {
      const newNames = names.filter((_, idx) => idx !== winnerIndex);
      setNames(newNames);
      setShowWinnerMenu(false);
      setTimeout(() => {
        handleSpin({});
      }, 200);
    }
  };

  return (
    <AuthProvider>
      <WheelSettingsProvider>
      <div className="app-container">
        <UnderwaterBackground />
        <Routes>
          <Route
            path="/"
            element={
              <>
                <div className="main-layout">
                  <div className="side-panel left-panel">
                    <ItemsPanel />
                  </div>
                  <div className="center-panel">
                    <TitleBanner title="Quaggan Wheel" subtitle="Fortune" />
                    <div className="wheel-wrapper">
                      <Wheel
                        names={names}
                        spinning={spinning}
                        onSpinEnd={handleSpinEnd}
                        winnerIndex={winnerIndex}
                        setWinnerIndex={setWinnerIndex}
                        showWinnerMenu={showWinnerMenu}
                        muted={muted}
                      />
                    </div>
                    <div className="spin-btn-row">
                      <SpinButton
                        onSpin={handleSpin}
                        disabled={!!spinning || showWinnerMenu || names.length === 0}
                      />
                    </div>
                    <WinnerMenu
                      winner={winnerIndex !== null ? names[winnerIndex] : ""}
                      onClose={handleCloseWinnerMenu}
                      onSpinAgain={handleSpinAgain}
                      onRemoveAndSpin={handleRemoveAndSpin}
                      visible={showWinnerMenu && winnerIndex !== null}
                      muted={muted}
                    />
                  </div>
                  <div className="side-panel right-panel">
                    <div className="login-header-row">
                      <SettingsButton onClick={() => setShowSettings(true)} />
                      <MuteButton muted={muted} setMuted={setMuted} />
                      <LoginForm />
                    </div>
                    <NamesPanel
                      names={names}
                      setNames={setNames}
                      input={input}
                      setInput={setInput}
                      handleAddName={handleAddName}
                      disabled={!!spinning}
                    />
                  </div>
                </div>
              </>
            }
          />
          <Route
            path="/register"
            element={
              <div className="register-route">
                <NavigationRow />
                <div className="register-route-inner">
                  {showRegisterLogin ? (
                    <LoginForm
                      title="Login to your account"
                      onSuccess={() => navigate("/")}
                      onSwitchToRegister={() => setShowRegisterLogin(false)}
                    />
                  ) : (
                    <RegisterForm onSwitchToLogin={() => setShowRegisterLogin(true)} />
                  )}
                </div>
              </div>
            }
          />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/users/:username" element={<UserPage />} />
          {/* Future routes for account, etc. */}
        </Routes>
        <SettingsModal visible={showSettings} onClose={() => setShowSettings(false)} />
      </div>
      </WheelSettingsProvider>
    </AuthProvider>
  );
}

export default App;
