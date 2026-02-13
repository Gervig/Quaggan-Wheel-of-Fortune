const ItemDTO = require("../dtos/ItemDTO");
const { saveJsonFile, readJsonFile } = require("../utils/jsonUtils");
const { getWikiRenderImageUrl } = require("../utils/imageUtils");

const fs = require("fs");
const path = require("path");

async function getAllItemDTOs() {
  const itemsDir = path.resolve(__dirname, "../../data/items");
  const files = fs.readdirSync(itemsDir).filter(f => f.endsWith(".json"));
  const dtos = [];

  for (const file of files) {
    const id = file.replace(/\.json$/, "");
    const json = readJsonFile("items", id);

    if (json && json.id && json.name) {
      // fetch wiki render
      const imageUrl = await getWikiRenderImageUrl(json.name) || json.icon;

      dtos.push(new ItemDTO({
        id: json.id,
        count: null,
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

  console.log("First 5 item DTOs:", dtos.slice(0, 5));
  return dtos;
}

async function saveAllItemDTOs() {
  const dtos = await getAllItemDTOs();
  saveJsonFile("qwof/items", "all_item_dtos", dtos);
}

module.exports = { getAllItemDTOs, saveAllItemDTOs };
