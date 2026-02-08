import { useState } from 'react';
import './App.css';
import Wheel from './components/Wheel.jsx';
import NamesPanel from './components/NamesPanel.jsx';
import { Routes, Route } from 'react-router-dom';

function App() {
  const [names, setNames] = useState([]);
  const [input, setInput] = useState("");

  const handleAddName = (e) => {
    e.preventDefault();
    if (input.trim()) {
      setNames([...names, input.trim()]);
      setInput("");
    }
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          <div className="App" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', minHeight: '100vh' }}>
            <div style={{ flex: 1 }}>
              <h1>Giveaway Wheel</h1>
              <Wheel names={names} />
            </div>
            <NamesPanel
              names={names}
              setNames={setNames}
              input={input}
              setInput={setInput}
              handleAddName={handleAddName}
            />
          </div>
        }
      />
      {/* Future routes for register, account, etc. */}
	</Routes>
  );
}

export default App;

