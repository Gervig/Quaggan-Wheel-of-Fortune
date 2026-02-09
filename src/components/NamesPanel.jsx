import React, { useState } from 'react';

function NamesPanel({ names, setNames, input, setInput, handleAddName }) {
  const [editingIdx, setEditingIdx] = useState(null);
  const [undoList, setUndoList] = useState(null);
  const [undoVisible, setUndoVisible] = useState(false);

  const handleClearOrUndo = () => {
    if (undoVisible && undoList) {
      setNames(undoList);
      setUndoList(null);
      setUndoVisible(false);
    } else if (names.length > 0) {
      setUndoList(names);
      setNames([]);
      setUndoVisible(true);
    }
  };

  // Reset undo state when names are changed (added/removed) except by undo
  React.useEffect(() => {
    if (!undoVisible) return;
    // If names changed and it's not the undoList, reset undo
    if (undoVisible && undoList && names.length > 0 && names !== undoList) {
      setUndoList(null);
      setUndoVisible(false);
    }
    // If names are changed to empty by other means, also reset
    if (undoVisible && names.length === 0 && !undoList) {
      setUndoVisible(false);
    }
  }, [names, undoList, undoVisible]);

  return (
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
            isEditing={editingIdx === idx}
            onEdit={newName => {
              const updated = [...names];
              updated[idx] = newName;
              setNames(updated);
              setEditingIdx(null);
            }}
            onRemove={() => setNames(names.filter((_, i) => i !== idx))}
            onStartEdit={() => setEditingIdx(idx)}
            onCancel={() => setEditingIdx(null)}
          />
        ))}
      </ul>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 24 }}>
        <button
          onClick={handleClearOrUndo}
          disabled={(!undoVisible && names.length === 0) || (undoVisible && !undoList)}
          style={{ background: '#eee', border: '1px solid #bbb', borderRadius: 4, padding: '6px 16px', cursor: ((!undoVisible && names.length === 0) || (undoVisible && !undoList)) ? 'not-allowed' : 'pointer', display: (!undoVisible && names.length === 0 && !undoList) ? 'none' : 'inline-block' }}
        >
          {undoVisible ? 'Undo' : 'Clear All'}
        </button>
      </div>
    </div>
  );
}

function NameItem({ name, isEditing, onEdit, onRemove, onStartEdit, onCancel }) {
  const [editValue, setEditValue] = useState(name);
  const inputRef = React.useRef(null);
  const rowRef = React.useRef(null);
  // Reset edit value if name changes or edit mode toggles
  React.useEffect(() => {
    setEditValue(name);
  }, [name, isEditing]);

  // Click-away detection
  React.useEffect(() => {
    if (!isEditing) return;
    function handleClick(e) {
      if (rowRef.current && !rowRef.current.contains(e.target)) {
        onCancel();
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isEditing, onCancel]);

  return (
    <li ref={rowRef} style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
      {isEditing ? (
        <>
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            style={{ flex: 1, marginRight: 8 }}
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (editValue.trim()) {
                  onEdit(editValue.trim());
                }
              }
            }}
          />
          <button onClick={() => {
            if (editValue.trim()) {
              onEdit(editValue.trim());
            }
          }}>Save</button>
          <button onClick={onCancel} style={{ marginLeft: 4 }}>Cancel</button>
        </>
      ) : (
        <>
          <span style={{ flex: 1 }}>{name}</span>
          <button onClick={onStartEdit} style={{ marginLeft: 8 }}>Edit</button>
          <button onClick={onRemove} style={{ marginLeft: 4 }}>Remove</button>
        </>
      )}
    </li>
  );
}

export default NamesPanel;
