// GuildStashDTO.js
// Data Transfer Object for GW2 Guild Stash

class GuildStashDTO {
    constructor({
        guildName,
        size,
        coins,
        items // this is the inventory
    }) {
        this.guildName = guildName;
        this.size = size;
        this.coins = coins;
        this.items = items; // Array of ItemDTOs
    }
}

/**
 * Maps raw API data to GuildStashDTO
 * @param {string} guildName - Name of the guild
 * @param {Array} data - Array of stash objects from API
 * @returns {GuildStashDTO|null} - Returns DTO for the first stash, or null if data empty
 */
function mapGuildStashToDTO(guildName, data) {
  if (!Array.isArray(data) || data.length === 0) return null;

  const firstStash = data[0];

  const dto = new GuildStashDTO({
    guildName,
    size: firstStash.size,
    coins: firstStash.coins,
    items: Array.isArray(firstStash.inventory)
      ? firstStash.inventory.map(item => ({
          id: item.id,
          count: item.count,
        }))
      : [],
  });

  return dto;
}

module.exports = { GuildStashDTO, mapGuildStashToDTO };