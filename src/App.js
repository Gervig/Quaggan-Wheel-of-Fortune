
import { useState } from 'react';
import './App.css';
import Wheel from './components/Wheel.jsx';
import NamesPanel from './components/NamesPanel.jsx';
import SpinButton from './components/SpinButton.jsx';
import WinnerMenu from './components/WinnerMenu.jsx';
import ItemsPanel from './components/ItemsPanel.jsx';
import MuteButton from './components/MuteButton.jsx';
import { Routes, Route } from 'react-router-dom';


function App() {
  const [names, setNames] = useState([]);
  const [input, setInput] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState(null);
  const [showWinnerMenu, setShowWinnerMenu] = useState(false);
  const [muted, setMuted] = useState(false);

  const handleAddName = (e) => {
    e.preventDefault();
    if (input.trim()) {
      setNames([...names, input.trim()]);
      setInput("");
    }
  };


  // Accepts spin options from SpinButton
  const handleSpin = ({ spins, direction }) => {
    setSpinning({ spins, direction });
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
      handleSpin({ spins: Math.floor(Math.random() * 4) + 5 });
    }, 200);
  };

  // Remove winner and spin again
  const handleRemoveAndSpin = () => {
    if (winnerIndex !== null && names.length > 0) {
      const newNames = names.filter((_, idx) => idx !== winnerIndex);
      setNames(newNames);
      setShowWinnerMenu(false);
      setTimeout(() => {
        handleSpin({ spins: Math.floor(Math.random() * 4) + 5 });
      }, 200);
    }
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          <div className="App" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', minHeight: '100vh' }}>
            {/* Left sidebar: ItemsPanel */}
            <ItemsPanel dataUrl="/data/qwof/items/all_item_dtos.json" />
            {/* Main content */}
            <div style={{ flex: 1, position: 'relative' }}>
              <h1>Giveaway Wheel</h1>
              <Wheel
                names={names}
                spinning={spinning}
                onSpinEnd={handleSpinEnd}
                winnerIndex={winnerIndex}
                setWinnerIndex={setWinnerIndex}
                showWinnerMenu={showWinnerMenu}
                muted={muted}
              />
              {/* Always render SpinButton, but disable if spinning, winner menu, or no names */}
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
                <SpinButton onSpin={handleSpin} disabled={!!spinning || showWinnerMenu || names.length === 0} />
              </div>
              <WinnerMenu
                winner={winnerIndex !== null ? names[winnerIndex] : ''}
                onClose={handleCloseWinnerMenu}
                onSpinAgain={handleSpinAgain}
                onRemoveAndSpin={handleRemoveAndSpin}
                visible={showWinnerMenu && winnerIndex !== null}
                muted={muted}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', marginLeft: 8 }}>
              <MuteButton muted={muted} setMuted={setMuted} style={{ marginTop: 24 }} />
              <NamesPanel
                names={names}
                setNames={setNames}
                input={input}
                setInput={setInput}
                handleAddName={handleAddName}
              />
            </div>
          </div>
        }
      />
      {/* Future routes for register, account, etc. */}
    </Routes>
  );
}

export default App;

