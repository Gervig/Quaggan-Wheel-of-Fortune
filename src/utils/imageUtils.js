const { saveHtmlToFile } = require("../utils/htmlUtils");

// List of common weapon names that need disambiguation on the wiki
const COMMON_WEAPON_NAMES = [
  "Rage",
  "Venom",
  "Spark",
  "Dragon's Claw"
]

async function getWikiRenderImageUrl(itemName) {
  // If the item name is in the common names list, postfix itemName with " (weapon)"

  const formattedName = COMMON_WEAPON_NAMES.includes(itemName)
    ? `${itemName} (weapon)`
    : itemName.replace(/ /g, "_");

  const url = `https://wiki.guildwars2.com/wiki/${formattedName}`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
                      "AppleWebKit/537.36 (KHTML, like Gecko) " +
                      "Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html",
      },
    });

    if (!res.ok) {
      console.error("Wiki request failed:", res.status, itemName);
      return null;
    }

    const html = await res.text();

    // Gallery image regex
    const match = html.match(
      /<td>\s*<a href="\/wiki\/File:[^"]+\.jpg" class="image">\s*<img[^>]+src="\/images\/thumb\/([^"]+\.jpg)\//i
    );

    if (!match || !match[1]) {
      // Save HTML ONLY when we fail
      console.warn("No gallery image found for:", itemName);
      saveHtmlToFile(`wiki_render_missing_${formattedName}`, html);
      return null;
    }

    // match[1] = "c/c3/Reflective_Koi_Mace.jpg"
    return `https://wiki.guildwars2.com/images/${match[1]}`;
  } catch (err) {
    console.error("Wiki fetch failed:", itemName, err.message);
    return null;
  }
}

module.exports = { getWikiRenderImageUrl };
