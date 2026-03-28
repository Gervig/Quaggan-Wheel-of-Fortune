// Dynamically load all emoji images from QuagganEmojis folder structure
// Images are organized by category in subfolders
const emojiContext = require.context(
  "../images/QuagganEmojis",
  true,
  /\.(webp|png|gif)$/
);

// Build emoji pools by category (folder name)
const categoryPools = {};

emojiContext.keys().forEach((key) => {
  // Extract category from path: ./category/image.webp -> category
  const pathParts = key.split("/");
  const category = pathParts[1]; // Index 0 is ".", index 1 is category
  const imageModule = emojiContext(key);

  if (!categoryPools[category]) {
    categoryPools[category] = [];
  }

  categoryPools[category].push(imageModule.default || imageModule);
});

// Export traditional pools for backward compatibility
export const SUCCESS_EMOJIS = categoryPools.success || [];
export const FAILURE_EMOJIS = categoryPools.failure || [];
export const OTHER_EMOJIS = categoryPools.other || [];

const ALL_EMOJIS = Object.values(categoryPools).flat();

// Export dynamic pools - any category can be accessed
export const getEmojiPool = (categoryName) => {
  return categoryPools[categoryName] || [];
};

// Export all available categories
export const getAvailableCategories = () => {
  return Object.keys(categoryPools);
};

// Export all pools for flexibility
export const getAllPoolsMap = () => {
  return { ...categoryPools };
};

const hashString = (value) => {
  const text = String(value || "");
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
};

export const pickQuagganEmoji = ({ type = "failure", seed } = {}) => {
  const pool =
    type === "success"
      ? SUCCESS_EMOJIS
      : type === "all"
      ? ALL_EMOJIS
      : FAILURE_EMOJIS;

  if (pool.length === 0) {
    return "";
  }

  if (seed === undefined || seed === null || seed === "") {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const selectedIndex = hashString(seed) % pool.length;
  return pool[selectedIndex];
};
