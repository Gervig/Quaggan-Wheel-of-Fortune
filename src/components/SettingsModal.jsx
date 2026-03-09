import { useWheelSettings } from "../context/WheelSettingsContext";
import { BOUNDS, getMaxSpinSoundMuteDurationMs } from "../config/wheelConfig";
import WheelSettingsGraph from "./WheelSettingsGraph";

const SLIDER_FIELDS = [
  { key: "minSpins",        label: "Min Spins",        bounds: BOUNDS.spinCount,     unit: "" },
  { key: "maxSpins",        label: "Max Spins",        bounds: BOUNDS.spinCount,     unit: "" },
  { key: "minDurationMs",   label: "Min Duration",     bounds: BOUNDS.duration,      unit: "ms" },
  { key: "maxDurationMs",   label: "Max Duration",     bounds: BOUNDS.duration,      unit: "ms" },
  { key: "minCrawlDurationMs", label: "Min Crawl Duration", bounds: BOUNDS.crawlDuration, unit: "ms" },
  { key: "maxCrawlDurationMs", label: "Max Crawl Duration", bounds: BOUNDS.crawlDuration, unit: "ms" },
  {
    key: "decelerationCoefficient",
    label: "Deceleration Coefficient",
    bounds: BOUNDS.decelerationCoefficient,
    unit: "",
  },
  { key: "winnerDelayMs",   label: "Winner Delay",     bounds: BOUNDS.winnerDelay,   unit: "ms" },
  {
    key: "spinSoundMuteDurationMs",
    label: "Spin Sound Delay",
    unit: "ms",
    getBounds: (settings) => ({
      ...BOUNDS.spinSoundMuteDuration,
      max: getMaxSpinSoundMuteDurationMs(settings),
    }),
  },
];

export default function SettingsModal({ visible, onClose }) {
  const { settings, setSettings, resetSettings } = useWheelSettings();

  const handleSettingChange = (key) => (event) => {
    const nextValue = event.target.value;
    if (nextValue === "") return;
    setSettings({ [key]: Number(nextValue) });
  };

  if (!visible) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <span style={styles.title}>Wheel Settings</span>
          <button style={styles.closeBtn} onClick={onClose}>&times;</button>
        </div>

        <div style={styles.body}>
          <div style={styles.controlsColumn}>
            {SLIDER_FIELDS.map(({ key, label, bounds, unit, helperText, getBounds }) => {
              const resolvedBounds = getBounds ? getBounds(settings) : bounds;

              return (
                <div key={key} style={styles.row}>
                  <label style={styles.label}>
                    {label}
                    <span style={styles.value}>
                      {settings[key]}{unit && ` ${unit}`}
                    </span>
                  </label>
                  {helperText && <span style={styles.helperText}>{helperText}</span>}
                  <input
                    type="range"
                    min={resolvedBounds.min}
                    max={resolvedBounds.max}
                    step={resolvedBounds.step}
                    value={settings[key]}
                    onChange={handleSettingChange(key)}
                    style={styles.slider}
                  />
                  <div style={styles.boundsRow}>
                    <span style={styles.boundText}>{resolvedBounds.min}{unit && ` ${unit}`}</span>
                    <span style={styles.boundText}>{resolvedBounds.max}{unit && ` ${unit}`}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <WheelSettingsGraph settings={settings} />
        </div>

        <div style={styles.footer}>
          <button style={styles.resetBtn} onClick={resetSettings}>
            Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    top: 0, left: 0, right: 0, bottom: 0,
    background: "rgba(0,0,0,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
  },
  modal: {
    background: "#232a34",
    borderRadius: 14,
    padding: "24px 28px",
    minWidth: 320,
    maxWidth: 920,
    width: "90vw",
    boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
    color: "#e0e0e0",
    fontFamily: "inherit",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  title: {
    fontSize: 18,
    fontWeight: 700,
    color: "#fff",
  },
  closeBtn: {
    background: "none",
    border: "none",
    color: "#aaa",
    fontSize: 24,
    cursor: "pointer",
    padding: "0 4px",
    lineHeight: 1,
  },
  body: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: 20,
  },
  controlsColumn: {
    display: "flex",
    flexDirection: "column",
    gap: 14,
    minWidth: 260,
    flex: "1 1 280px",
  },
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  helperText: {
    fontSize: 11,
    color: "#7f93ad",
    marginBottom: 4,
  },
  label: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 13,
    fontWeight: 600,
    color: "#ccc",
  },
  value: {
    fontWeight: 400,
    color: "#8cb4ff",
  },
  slider: {
    width: "100%",
    accentColor: "#5a9cff",
    cursor: "pointer",
  },
  boundsRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 11,
    color: "#777",
  },
  boundText: {},
  footer: {
    marginTop: 18,
    display: "flex",
    justifyContent: "center",
  },
  resetBtn: {
    background: "#3a4555",
    color: "#ccc",
    border: "1px solid #555",
    borderRadius: 8,
    padding: "8px 20px",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
  },
};
