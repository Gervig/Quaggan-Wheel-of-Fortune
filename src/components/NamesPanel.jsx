import React, { useState } from 'react';
import QuagganEmoji from './QuagganEmoji.jsx';
import { useWheelSettings } from '../context/WheelSettingsContext';

function NamesPanel({
  names,
  setNames,
  getNameEmojiSeed,
  getNameIconSrc,
  onRerollNameEmoji,
  input,
  setInput,
  handleAddName,
  disabled,
}) {
  const { settings } = useWheelSettings();
  const [editingIdx, setEditingIdx] = useState(null);
  const [undoList, setUndoList] = useState(null);
  const [undoVisible, setUndoVisible] = useState(false);

  const handlePaste = (e) => {
    const text = e.clipboardData?.getData('text');
    if (!text) return;

    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    // If there's only a single non-empty line, fall back to normal paste behavior
    if (lines.length <= 1) {
      return;
    }

    // Prevent the raw text from being inserted into the input
    e.preventDefault();

    // Append all pasted names as separate entries
    setNames([...names, ...lines]);
    setInput("");
  };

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
    <div className="names-panel">
      <h2>Names</h2>
      <form onSubmit={handleAddName} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="text"
          value={input}
          onChange={e => !disabled && setInput(e.target.value)}
          onPaste={disabled ? undefined : handlePaste}
          placeholder="Enter a name"
          className="login-input"
          style={{ flex: 1 }}
          disabled={disabled}
        />
        <button type="submit" className="names-btn primary" disabled={disabled}>Add</button>
      </form>
      <div className="names-scroll-area">
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {names.map((name, idx) => (
            <NameItem
              key={idx}
              name={name}
              disabled={disabled}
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
              showQuagganEmojis={Boolean(settings?.showQuagganEmojis)}
              emojiSeed={getNameEmojiSeed ? getNameEmojiSeed(name, idx) : `${name}-${idx}`}
              nameIconSrc={getNameIconSrc ? getNameIconSrc(name, idx) : ""}
              onRerollEmoji={() => onRerollNameEmoji?.(name, idx)}
            />
          ))}
        </ul>
      </div>
      <div className="names-panel-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 24 }}>
        <button
          onClick={handleClearOrUndo}
          disabled={disabled || (!undoVisible && names.length === 0) || (undoVisible && !undoList)}
          className={`names-btn secondary ${disabled || (!undoVisible && names.length === 0) || (undoVisible && !undoList) ? 'disabled' : ''}`}
          style={{ display: (!undoVisible && names.length === 0 && !undoList) ? 'none' : 'inline-block' }}
        >
          {undoVisible ? 'Undo' : 'Clear All'}
        </button>
      </div>
    </div>
  );
}

function NameItem({
  name,
  isEditing,
  onEdit,
  onRemove,
  onStartEdit,
  onCancel,
  disabled,
  showQuagganEmojis,
  emojiSeed,
  nameIconSrc,
  onRerollEmoji,
}) {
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

  const shouldShowQuagganEmoji = showQuagganEmojis || !nameIconSrc;

  return (
    <li ref={rowRef} style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
      {isEditing ? (
        <>
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            className="login-input"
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
            disabled={disabled}
          />
          <button className="names-btn primary" disabled={disabled} onClick={() => {
            if (editValue.trim()) {
              onEdit(editValue.trim());
            }
          }}>Save</button>
          <button className="names-btn secondary" disabled={disabled} onClick={onCancel} style={{ marginLeft: 4 }}>Cancel</button>
        </>
      ) : (
        <>
          <span className="name-item-text">
            {shouldShowQuagganEmoji ? (
              <button
                type="button"
                className="name-item-emoji-btn"
                onClick={onRerollEmoji}
                disabled={disabled}
                title="Set a new random quaggan"
              >
                <QuagganEmoji
                  type="all"
                  seed={emojiSeed}
                  inline
                  size={22}
                  className="name-item-emoji"
                  style={{ marginRight: 8 }}
                />
              </button>
            ) : nameIconSrc ? (
              <img src={nameIconSrc} alt={`${name} icon`} className="name-item-custom-icon" />
            ) : null}
            <span className="name-item-value">{name}</span>
          </span>
          <div className="name-item-actions">
            <button className="names-btn secondary" onClick={onStartEdit} disabled={disabled}>Edit</button>
            <button className="names-btn secondary" onClick={onRemove} disabled={disabled}>Remove</button>
          </div>
        </>
      )}
    </li>
  );
}

export default NamesPanel;
