// GW2 API Service
// This service handles all interactions with the Guild Wars 2 API
// Docs: https://wiki.guildwars2.com/wiki/API:Main

const UserDTO = require('../../dtos/UserDTO');
const GuildDTO = require('../../dtos/GuildDTO');
const { saveGW2RawJson } = require('../../utils/saveGW2AccountRawJson');
require('dotenv').config(); // Load environment variables from .env file

const apiKey = process.env.GW2_API_KEY;
const apiKeyLeader = process.env.GW2_API_KEY_LEADER;
const url = 'https://api.guildwars2.com/v2';

function checkApiKey() {
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
    throw new Error('GW2 API key is missing or invalid. Please set GW2_API_KEY in your .env file.');
  }
}

function checkApiKeyLeader() {
  if (!apiKeyLeader || typeof apiKeyLeader !== 'string' || apiKeyLeader.trim() === '') {
    throw new Error('GW2 API leader key is missing or invalid. Please set GW2_API_KEY_LEADER in your .env file.');
  }
}

async function fetchGW2Account() {
  checkApiKey();

  const response = await fetch(url + '/account', {
    headers: {
      'Authorization': `Bearer ${apiKey}`
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  // Save raw JSON to file in data/users
  try {
    saveGW2RawJson('users', data.id, data);
  } catch (e) {
    // Handle file save error
    console.error('Error saving GW2 account JSON:', e);
  }

  // Map to DTO
  return new UserDTO(data);
}

async function fetchGW2GuildSingular(guildId) {
  checkApiKey();

  const response = await fetch(url + '/guild/' + guildId, {
    headers: {
      'Authorization': `Bearer ${apiKey}`
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
 
  // Save raw JSON to file in data/guilds
  try {
    saveGW2RawJson('guilds', data.id, data);
  } catch (e) {
    // Handle file save error
    console.error('Error saving GW2 guild JSON:', e);
  }

  // Map to DTO
  return new GuildDTO(data);
}
  
async function fetchGW2Guilds(guildIds) {
  if (!Array.isArray(guildIds) && typeof guildIds !== 'string') throw new Error('guildIds must be an array or a single string');
  const guilds = [];
  for (const id of guildIds) {
    const guild = await fetchGW2GuildSingular(id);
    guilds.push(guild);
  }
  return guilds;
}

async function fetchGW2GuildMembers(guildId) {
  checkApiKeyLeader();

  const response = await fetch(url + `/guild/${guildId}/members`, {
    headers: {
      'Authorization': `Bearer ${apiKeyLeader}`
    }
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('Forbidden. Only API keys owned by guild leader may access information for guild members');
    }
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  // Save raw JSON to file in data/guilds
  try {
    saveGW2RawJson('guilds', guildId + '_members', data);
  } catch (e) {
    // Handle file save error
    console.error('Error saving GW2 guild members JSON:', e);
  }

  // Only return UserDTOs with name and guildInfo for this guild
  const users = data.map(member => {
    return new UserDTO({
      name: member.name,
      guildInfo: {
        [guildId]: {
          rank: member.rank,
          joined: member.joined,
          wvw_member: member.wvw_member
        }
      }
    });
  });
  return users;
}

async function fetchGW2UserCharacters() {
  checkApiKey();
  const response = await fetch(url + '/characters?ids=all', {
    headers: {
      'Authorization': `Bearer ${apiKey}`
    }
  }); 

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  const data = await response.json();
  // Save raw JSON to file in data/users
  try {
    saveGW2RawJson('users', 'D4740ADA-E6CB-EC11-81BB-02DE0BB68F60_characters', data); // TODO: hardcoded user ID for now
  } catch (e) {
    // Handle file save error
    console.error('Error saving GW2 characters JSON:', e);
  }
  return data; // Return raw character data for now, can map to DTO if needed
}

module.exports = {
  fetchGW2Account,
  fetchGW2Guilds,
  fetchGW2GuildMembers,
  fetchGW2UserCharacters
};