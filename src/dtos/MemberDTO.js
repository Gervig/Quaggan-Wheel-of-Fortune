// MemberDTO.js
// Data Transfer Object for GW2 Guild Member

/**
 * MemberDTO represents a guild member and their guild-specific info
 * @param {Object} params
 * @param {string} params.name - The member's name
 * @param {string} [params.id] - The member's id
 * @param {number} [params.age]
 * @param {number} [params.world]
 * @param {Array} [params.guilds]
 * @param {boolean} [params.guild_leader]
 * @param {string} [params.created]
 * @param {Array} [params.access]
 * @param {boolean} [params.commander]
 * @param {number} [params.fractal_level]
 * @param {number} [params.daily_ap]
 * @param {number} [params.monthly_ap]
 * @param {number} [params.wvw_rank]
 * @param {string} [params.guild_rank]
 * @param {Object} [params.guildInfo] - Map of guildId to guild-specific info
 */
class MemberDTO {
  constructor({
    id,
    name,
    age,
    world,
    guilds,
    guild_leader,
    created,
    access,
    commander,
    fractal_level,
    daily_ap,
    monthly_ap,
    wvw_rank,
    guild_rank,
    guildInfo = {}
  }) {
    this.id = id;
    this.name = name;
    this.age = age;
    this.world = world;
    this.guilds = guilds;
    this.guild_leader = guild_leader;
    this.created = created;
    this.access = access;
    this.commander = commander;
    this.fractal_level = fractal_level;
    this.daily_ap = daily_ap;
    this.monthly_ap = monthly_ap;
    this.wvw_rank = wvw_rank;
    this.guild_rank = guild_rank;
    // Map of guildId (or guildName) to { rank, joined, wvw_member }
    this.guildInfo = guildInfo;
  }

  /**
   * Set guild-specific info for this member
   * @param {string} guildId
   * @param {Object} info
   * @param {string} info.rank
   * @param {string} info.joined
   * @param {boolean} info.wvw_member
   */
  setGuildInfo(guildId, info) {
    this.guildInfo[guildId] = info;
  }

  /**
   * Get guild-specific info for this member
   * @param {string} guildId
   * @returns {Object|undefined}
   */
  getGuildInfo(guildId) {
    return this.guildInfo[guildId];
  }
}

module.exports = MemberDTO;
