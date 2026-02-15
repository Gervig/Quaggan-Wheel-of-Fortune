
// UserDTO.js
// Data Transfer Object for Website User

/**
 * UserDTO represents a website user account
 * @param {Object} params
 * @param {string} params.id - Unique user id
 * @param {string} params.username - Username
 * @param {string} params.email - Email address
 * @param {string} [params.displayName] - Display name
 * @param {Array} [params.guildMemberships] - Array of guild membership ids
 * @param {string} [params.created] - Account creation date
 */
class UserDTO {
  constructor({ id, username, displayName, guildMemberships = [], created }) {
    this.id = id;
    this.username = username;
    this.displayName = displayName;
    this.guildMemberships = guildMemberships;
    this.created = created;
  }
}

module.exports = UserDTO;
