const ItemDTO = require("../dtos/ItemDTO");
const { saveJsonFile, readJsonFile } = require("../utils/jsonUtils");
const { getWikiRenderImageUrl } = require("../utils/imageUtils");

const fs = require("fs");
const path = require("path");

// Reads all JSON files in data/items and creates ItemDTOs
async function getAllItemDTOs() {
  const itemsDir = path.resolve(__dirname, "../../data/items");
  const files = fs.readdirSync(itemsDir).filter((f) => f.endsWith(".json"));
  const dtos = [];

  for (const file of files) {
    const id = file.replace(/\.json$/, "");
    const json = readJsonFile("items", id);

    if (json && json.id && json.name) {
      const imageUrl = await getWikiRenderImageUrl(json.name);

      dtos.push(
        new ItemDTO({
          id: json.id,
          count: null, // count is not available in item details, will be set later when mapping to inventory items
          name: json.name,
          type: json.type,
          rarity: json.rarity,
          vendor_value: json.vendor_value,
          chat_link: json.chat_link,
          icon: json.icon,
          image_url: imageUrl,
          details: json.details || null, // details can be null or an object with type and skin id
        }),
      );

      await new Promise(resolve => setTimeout(resolve, 200)); // 200ms pause
    }
  }

  // debug print the first few DTOs to verify structure
  console.log("First 5 item DTOs:", dtos.slice(0, 5));

  return dtos;
}

// Save all item DTOs to a single JSON file for easy access in the client
async function saveAllItemDTOs() {
  const dtos = await getAllItemDTOs();
  saveJsonFile("qwof/items", "all_item_dtos", dtos);
}


module.exports = { getAllItemDTOs, saveAllItemDTOs };
