// TODO: THIS DOESN'T WORK!!
async function getWikiRenderImageUrl(itemName) {
  try {
    if (typeof itemName !== "string") return null;

    const formattedName = itemName.replace(/ /g, "_");

    const pageRes = await fetch(
      `https://wiki.guildwars2.com/api.php?action=query&titles=${formattedName}&prop=images&format=json&origin=*`
    );

    if (!pageRes.ok) return null;

    const pageData = await pageRes.json();
    const pages = pageData?.query?.pages;
    if (!pages) return null;

    const page = Object.values(pages)[0];
    const images = page?.images;
    if (!images?.length) return null;

    const imageFile =
      images.find(img => img.title.endsWith(".jpg")) ||
      images.find(img => img.title.endsWith(".png"));

    if (!imageFile) return null;

    const fileRes = await fetch(
      `https://wiki.guildwars2.com/api.php?action=query&titles=${encodeURIComponent(imageFile.title)}&prop=imageinfo&iiprop=url&format=json&origin=*`
    );

    if (!fileRes.ok) return null;

    const fileData = await fileRes.json();
    const filePages = fileData?.query?.pages;
    const filePage = Object.values(filePages)[0];

    return filePage?.imageinfo?.[0]?.url ?? null;
  } catch (err) {
    console.error("Wiki image fetch failed:", err.message);
    return null;
  }
}

module.exports = { getWikiRenderImageUrl };