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
          <div className="App" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', minHeight: '100vh' }}>
            <div style={{ flex: 1 }}>
              <h1>Giveaway Wheel</h1>
              <Wheel names={names} />
            </div>
            <div className="names-panel" style={{ width: 320, marginLeft: 40, background: '#f7f7f7', borderRadius: 8, boxShadow: '0 2px 8px #ccc', padding: 24 }}>
              <h2>Names</h2>
              <form onSubmit={handleAddName} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Enter a name"
                  style={{ flex: 1 }}
                />
                <button type="submit">Add</button>
              </form>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {names.map((name, idx) => (
                  <NameItem
                    key={idx}
                    name={name}
                    onRemove={() => setNames(names.filter((_, i) => i !== idx))}
                    onEdit={newName => {
                      const updated = [...names];
                      updated[idx] = newName;
                      setNames(updated);
                    }}
                  />
                ))}
              </ul>
            </div>
          </div>
        }
      />
      {/* Future routes for register, account, etc. */}
    </Routes>
  );
}

function NameItem({ name, onRemove, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);
  return (
    <li style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
      {editing ? (
        <>
          <input
            type="text"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            style={{ flex: 1, marginRight: 8 }}
          />
          <button onClick={() => {
            if (editValue.trim()) {
              onEdit(editValue.trim());
              setEditing(false);
            }
          }}>Save</button>
          <button onClick={() => setEditing(false)} style={{ marginLeft: 4 }}>Cancel</button>
        </>
      ) : (
        <>
          <span style={{ flex: 1 }}>{name}</span>
          <button onClick={() => setEditing(true)} style={{ marginLeft: 8 }}>Edit</button>
          <button onClick={onRemove} style={{ marginLeft: 4 }}>Remove</button>
        </>
      )}
    </li>
  );
}

export default App;

