const ItemDTO = require("../dtos/ItemDTO");
const { saveJsonFile, readJsonFile } = require("../utils/jsonUtils");
const { getWikiRenderImageUrl } = require("../utils/imageUtils");

const fs = require("fs");
const path = require("path");

async function getAllItemDTOs(guildId = "DA835590-BFBA-4D4C-BF10-014905F32E00") {
  const itemsDir = path.resolve(__dirname, "../../data/items");
  const files = fs.readdirSync(itemsDir).filter(f => f.endsWith(".json"));
  const dtos = [];

  // Read the stash file for the guild
  const stashData = readJsonFile("guilds", `${guildId}_stash`);
  const stashInventory = stashData && Array.isArray(stashData) && stashData[0] && Array.isArray(stashData[0].inventory)
    ? stashData[0].inventory
    : [];

  for (const file of files) {
    const id = file.replace(/\.json$/, "");
    const json = readJsonFile("items", id);

    if (json && json.id && json.name) {
      // fetch wiki render
      // TODO: don't try to get images for items that wouldn't have any
      // If json.name includes "dye", "tonic" or type is 'CraftingMaterial' skip imageUrl 
      const imageUrl = json.name.toLowerCase().includes("dye") || json.name.toLowerCase().includes("tonic") || json.type.toLowerCase().includes("craftingmaterial")
        ? null
        : await getWikiRenderImageUrl(json.name) || json.icon;
      // get count from guild stash if available
      const count = getItemCountFromStash(stashInventory, json.id);

      dtos.push(new ItemDTO({
        id: json.id,
        count: count,
        name: json.name,
        type: json.type,
        rarity: json.rarity,
        vendor_value: json.vendor_value,
        chat_link: json.chat_link,
        icon: json.icon,
        image_url: imageUrl,
        details: json.details || null,
      }));

      await new Promise(r => setTimeout(r, 200)); // 200ms pause
    }
  }

  return dtos;
}

// Helper to get item count from first stash inventory
function getItemCountFromStash(stashInventory, itemId) {
  if (!Array.isArray(stashInventory)) return null;
  const found = stashInventory.find(
    (entry) => entry && entry.id === itemId
  );
  return found ? found.count : null;
}

async function saveAllItemDTOs() {
  const dtos = await getAllItemDTOs();
  saveJsonFile("qwof/items", "all_item_dtos", dtos);
}

module.exports = { getAllItemDTOs, saveAllItemDTOs };
