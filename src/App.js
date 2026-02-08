import React, { useState } from 'react';
import './App.css';
import Wheel from './components/Wheel.jsx';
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
          <div className="App">
            <h1>Giveaway Wheel</h1>
            <form onSubmit={handleAddName} style={{ marginBottom: 20 }}>
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Enter a name"
              />
              <button type="submit">Add Name</button>
            </form>
            <Wheel names={names} />
          </div>
        }
      />
      {/* Future routes for register, account, etc. */}
    </Routes>
  );
}

export default App;

