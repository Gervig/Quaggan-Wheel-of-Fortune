import React from 'react';

function WinnerMenu({ winner, onClose, onSpinAgain, onRemoveAndSpin, visible }) {
  if (!visible) return null;
  return (
    <div style={{
      position: 'absolute',
      left: '50%',
      top: 100,
      transform: 'translateX(-50%)',
      background: '#fff',
      border: '2px solid #e74c3c',
      borderRadius: 16,
      boxShadow: '0 4px 16px #ccc',
      padding: 32,
      zIndex: 10,
      minWidth: 320,
      textAlign: 'center',
    }}>
      <h2>Winner!</h2>
      <div style={{ fontSize: 32, color: '#e74c3c', fontWeight: 'bold', margin: 16 }}>{winner}</div>
      <button onClick={onSpinAgain} style={{ margin: 8, fontSize: 18 }}>Spin again</button>
      <button onClick={onRemoveAndSpin} style={{ margin: 8, fontSize: 18 }}>Remove name and spin again</button>
      <button onClick={onClose} style={{ margin: 8, fontSize: 18 }}>Close</button>
    </div>
  );
}

export default WinnerMenu;