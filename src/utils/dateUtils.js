/**
 * Formats an ISO UTC date string into a user-friendly local date.
 */
export function formatUtcDate(isoString, options = {}) {
  if (!isoString) return "";

  const date = new Date(isoString);

  if (isNaN(date)) return "";

  const defaultOptions = {
    year: "numeric",
    month: "short",     // Jan, Feb, etc.
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };

  return date.toLocaleString(undefined, {
    ...defaultOptions,
    ...options,
  });
}
