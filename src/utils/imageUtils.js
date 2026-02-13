async function getWikiRenderImageUrl(itemName) {
  const formattedName = itemName.replace(/ /g, "_");
  const url = `https://wiki.guildwars2.com/wiki/${formattedName}`;

  try {
    const res = await fetch(url, {
      // I don't care if it's hacky, nothing else works!
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
                      "AppleWebKit/537.36 (KHTML, like Gecko) " +
                      "Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html",
      },
    });

    if (!res.ok) {
      console.error("Request failed:", res.status);
      return;
    }

    const html = await res.text();

    // Regex to find <meta property="og:image" content="...">
    const match = html.match(/<meta property="og:image" content="([^"]+)"/);
    if (match && match[1]) {
        return match[1];
    } else {
      console.log("OG image not found for item:", itemName);
    }
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

module.exports = { getWikiRenderImageUrl };