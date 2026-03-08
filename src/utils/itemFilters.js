export const labelDefs = [
  { key: "Skins", match: (item) => item.name && item.name.toLowerCase().includes("skin") },
  { key: "Tonics", match: (item) => item.name && item.name.toLowerCase().includes("tonic") },
  { key: "Dyes", match: (item) => item.name && item.name.toLowerCase().includes("dye") },
  { key: "Precursors", match: (item) => item.type === "Weapon" && item.rarity === "Exotic" },
  { key: "Crafting Materials", match: (item) => item.type === "CraftingMaterial" },
];

export function filterItemsByLabels(items, labelFilters) {
  let filteredItems = items;

  const activeIncludes = Object.entries(labelFilters)
    .filter(([, value]) => value === 1)
    .map(([key]) => key);
  const activeExcludes = Object.entries(labelFilters)
    .filter(([, value]) => value === -1)
    .map(([key]) => key);

  if (activeIncludes.length > 0) {
    filteredItems = filteredItems.filter((item) =>
      activeIncludes.some((labelKey) => {
        const def = labelDefs.find((label) => label.key === labelKey);
        return def && def.match(item);
      }),
    );
  }

  if (activeExcludes.length > 0) {
    filteredItems = filteredItems.filter(
      (item) =>
        !activeExcludes.some((labelKey) => {
          const def = labelDefs.find((label) => label.key === labelKey);
          return def && def.match(item);
        }),
    );
  }

  return filteredItems;
}