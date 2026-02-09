// GuildDTO.js
// Data Transfer Object for GW2 Guild

class GuildDTO {
  constructor({
    level,
    motd,
    influence,
    aetherium,
    resonance,
    favor,
    id,
    name,
    tag,
    emblem
  }) {
    this.level = level;
    this.motd = motd;
    this.influence = influence;
    this.aetherium = aetherium;
    this.resonance = resonance;
    this.favor = favor;
    this.id = id;
    this.name = name;
    this.tag = tag;
    this.emblem = emblem;
  }
}

module.exports = GuildDTO;
