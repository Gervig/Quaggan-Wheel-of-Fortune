// Utility function to get image URL for a given GW2 item name
function getItemImageUrl(itemName) {
  // Convert item name to lowercase and replace spaces with underscores for wiki URL
  const formattedName = itemName.toLowerCase().replace(/ /g, '_');
  return `https://wiki.guildwars2.com/images/c/c3/${formattedName}.png`; // TODO: not sure what the c/c3/ is for??
}

module.exports = { getItemImageUrl };