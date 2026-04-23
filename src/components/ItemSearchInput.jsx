import React, { useEffect, useState } from "react";

/**
 * Debounced search input component for item searching
 * 
 * @param {Object} props
 * @param {string} props.value - The current search value
 * @param {Function} props.onChange - Callback when search value changes
 * @param {boolean} props.isLoading - Whether data is being fetched
 * @param {string} props.placeholder - Input placeholder text
 * @param {number} props.debounceDelay - Debounce delay in milliseconds
 * @returns {JSX.Element}
 */
export default function ItemSearchInput({
  value = "",
  onChange,
  isLoading = false,
  placeholder = "Search items (min 2 characters)...",
  debounceDelay = 300,
  style = {},
}) {
  const [localValue, setLocalValue] = useState(value);

  // Update local state when external value changes
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setLocalValue(newValue);

    // Don't debounce - let parent handle it if they want, or we can debounce here
    if (onChange) {
      onChange(newValue);
    }
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        ...style,
      }}
    >
      <input
        type="text"
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        style={{
          width: "100%",
          padding: "10px 36px 10px 12px",
          fontSize: "14px",
          borderRadius: "8px",
          border: "1px solid rgba(80, 180, 255, 0.38)",
          background: "rgba(4, 18, 38, 0.75)",
          color: "#d9f6ff",
          outline: "none",
          transition: "all 0.2s ease",
          boxSizing: "border-box",
        }}
        onFocus={(e) => {
          e.target.style.borderColor = "rgba(0, 150, 255, 0.6)";
          e.target.style.boxShadow = "0 0 12px rgba(0, 150, 255, 0.2)";
        }}
        onBlur={(e) => {
          e.target.style.borderColor = "rgba(80, 180, 255, 0.38)";
          e.target.style.boxShadow = "none";
        }}
      />
      
      {isLoading && (
        <div
          style={{
            position: "absolute",
            right: "10px",
            top: "50%",
            transform: "translateY(-50%)",
            width: "16px",
            height: "16px",
            border: "2px solid rgba(0, 150, 255, 0.3)",
            borderTop: "2px solid rgba(0, 150, 255, 0.8)",
            borderRadius: "50%",
            animation: "spin 0.6s linear infinite",
          }}
        />
      )}

      <style>{`
        @keyframes spin {
          to { transform: translateY(-50%) rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
