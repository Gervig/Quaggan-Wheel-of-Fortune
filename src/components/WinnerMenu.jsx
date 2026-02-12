import { fitText } from '../utils/textFitUtils';
function WinnerMenu({ winner, onClose, onSpinAgain, onRemoveAndSpin, visible }) {
  if (!visible) return null;
  const { display, fontSize } = fitText({
    text: winner,
    maxFontSize: 32,
    minFontSize: 14,
    maxWidth: 240,
    maxLength: 18,
    fontScale: 0.6,
  });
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
      <div style={{ fontSize, color: '#e74c3c', fontWeight: 'bold', margin: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{display}</div>
      <button onClick={onSpinAgain} style={{ margin: 8, fontSize: 18 }}>Spin again</button>
      <button onClick={onRemoveAndSpin} style={{ margin: 8, fontSize: 18 }}>Remove name and spin again</button>
      <button onClick={onClose} style={{ margin: 8, fontSize: 18 }}>Close</button>
    </div>
  );
}

export default WinnerMenu;