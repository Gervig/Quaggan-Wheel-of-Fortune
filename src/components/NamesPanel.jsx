import React, { useMemo, useState } from 'react';
import QuagganEmoji from './QuagganEmoji.jsx';
import { useWheelSettings } from '../context/WheelSettingsContext';

const normalizeName = (value) => String(value || '').trim().toLowerCase();

const buildNameRows = (names, clusterNames) => {
  if (!clusterNames) {
    return names.map((name, idx) => ({
      key: `row-${idx}-${normalizeName(name)}`,
      name,
      count: 1,
      indexes: [idx],
      firstIndex: idx,
    }));
  }

  const groupedByName = new Map();

  names.forEach((name, idx) => {
    const normalized = normalizeName(name);
    const existing = groupedByName.get(normalized);

    if (!existing) {
      groupedByName.set(normalized, {
        key: `cluster-${idx}-${normalized}`,
        name,
        count: 1,
        indexes: [idx],
        firstIndex: idx,
      });
      return;
    }

    existing.count += 1;
    existing.indexes.push(idx);
  });

  return Array.from(groupedByName.values());
};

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
  const [editingKey, setEditingKey] = useState(null);
  const [undoList, setUndoList] = useState(null);
  const [undoVisible, setUndoVisible] = useState(false);
  const clusterNames = Boolean(settings?.clusterNames);
  const showClusterCountControls = Boolean(settings?.showClusterCountControls);

  const nameRows = useMemo(
    () => buildNameRows(names, clusterNames),
    [names, clusterNames],
  );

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

  const handleRemoveName = (nameToRemove) => {
    const normalizedTarget = normalizeName(nameToRemove);
    setNames((previous) =>
      previous.filter((entry) => normalizeName(entry) !== normalizedTarget),
    );
  };

  const handleRenameRow = (row, nextName) => {
    const normalizedTarget = normalizeName(row.name);
    setNames((previous) =>
      previous.map((entry) =>
        normalizeName(entry) === normalizedTarget ? nextName : entry,
      ),
    );
    setEditingKey(null);
  };

  const handleSetRowCount = (row, nextCount) => {
    const targetCount = Math.max(1, Number(nextCount) || 1);
    const normalizedTarget = normalizeName(row.name);

    setNames((previous) => {
      const matchingIndexes = [];
      previous.forEach((entry, idx) => {
        if (normalizeName(entry) === normalizedTarget) {
          matchingIndexes.push(idx);
        }
      });

      const currentCount = matchingIndexes.length;
      if (currentCount === 0 || currentCount === targetCount) {
        return previous;
      }

      if (targetCount > currentCount) {
        return [...previous, ...Array.from({ length: targetCount - currentCount }, () => row.name)];
      }

      let removalsLeft = currentCount - targetCount;
      const next = [...previous];
      for (let idx = next.length - 1; idx >= 0 && removalsLeft > 0; idx -= 1) {
        if (normalizeName(next[idx]) !== normalizedTarget) continue;
        next.splice(idx, 1);
        removalsLeft -= 1;
      }
      return next;
    });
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
          {nameRows.map((row) => (
            <NameItem
              key={row.key}
              name={row.name}
              count={row.count}
              disabled={disabled}
              isEditing={editingKey === row.key}
              onEdit={(newName) => handleRenameRow(row, newName)}
              onRemove={() => handleRemoveName(row.name)}
              onStartEdit={() => setEditingKey(row.key)}
              onCancel={() => setEditingKey(null)}
              showCountControls={clusterNames && showClusterCountControls}
              onIncreaseCount={() => handleSetRowCount(row, row.count + 1)}
              onDecreaseCount={() => handleSetRowCount(row, row.count - 1)}
              onSetCount={(nextCount) => handleSetRowCount(row, nextCount)}
              showQuagganEmojis={Boolean(settings?.showQuagganEmojis)}
              emojiSeed={getNameEmojiSeed ? getNameEmojiSeed(row.name, row.firstIndex) : `${row.name}-${row.firstIndex}`}
              nameIconSrc={getNameIconSrc ? getNameIconSrc(row.name, row.firstIndex) : ""}
              onRerollEmoji={() => onRerollNameEmoji?.(row.name, row.firstIndex)}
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
  count,
  isEditing,
  onEdit,
  onRemove,
  onStartEdit,
  onCancel,
  disabled,
  showCountControls,
  onIncreaseCount,
  onDecreaseCount,
  onSetCount,
  showQuagganEmojis,
  emojiSeed,
  nameIconSrc,
  onRerollEmoji,
}) {
  const [editValue, setEditValue] = useState(name);
  const [countInput, setCountInput] = useState(String(count || 1));
  const inputRef = React.useRef(null);
  const rowRef = React.useRef(null);
  // Reset edit value if name changes or edit mode toggles
  React.useEffect(() => {
    setEditValue(name);
  }, [name, isEditing]);

  React.useEffect(() => {
    setCountInput(String(count || 1));
  }, [count]);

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

  const shouldShowQuagganEmoji = showQuagganEmojis && !nameIconSrc;
  const displayName = count > 1 ? `${name} (${count})` : name;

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
            {nameIconSrc ? (
              <img src={nameIconSrc} alt={`${name} icon`} className="name-item-custom-icon" />
            ) : shouldShowQuagganEmoji ? (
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
            ) : null}
            <span className="name-item-value">{displayName}</span>
          </span>
          <div className="name-item-actions">
            {showCountControls ? (
              <>
                <button
                  type="button"
                  className="names-btn secondary"
                  onClick={onDecreaseCount}
                  disabled={disabled || count <= 1}
                  title="Decrease entries"
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  value={countInput}
                  onChange={(event) => setCountInput(event.target.value)}
                  onBlur={() => {
                    const nextCount = Math.max(1, Number(countInput) || 1);
                    onSetCount(nextCount);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    const nextCount = Math.max(1, Number(countInput) || 1);
                    onSetCount(nextCount);
                  }}
                  className="login-input"
                  style={{ width: 76, minWidth: 76, padding: '6px 8px' }}
                  disabled={disabled}
                  title="Set number of entries"
                />
                <button
                  type="button"
                  className="names-btn secondary"
                  onClick={onIncreaseCount}
                  disabled={disabled}
                  title="Increase entries"
                >
                  +
                </button>
              </>
            ) : null}
            <button className="names-btn secondary" onClick={onStartEdit} disabled={disabled}>Edit</button>
            <button className="names-btn secondary" onClick={onRemove} disabled={disabled}>Remove</button>
          </div>
        </>
      )}
    </li>
  );
}

export default NamesPanel;
