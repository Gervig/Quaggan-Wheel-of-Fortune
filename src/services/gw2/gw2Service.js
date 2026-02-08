// GW2 API Service
// This service handles all interactions with the Guild Wars 2 API

import UserDTO from '../../dtos/UserDTO.js';
import GuildDTO from '../../dtos/GuildDTO.js';
import { saveGW2RawJson } from '../../utils/saveGW2AccountRawJson.js';
import 'dotenv/config'; // Load environment variables from .env file

const apiKey = process.env.GW2_API_KEY;
const url = 'https://api.guildwars2.com/v2';

function checkApiKey() {
  if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
    throw new Error('GW2 API key is missing or invalid. Please set GW2_API_KEY in your .env file.');
  }
}

export async function fetchGW2Account() {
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
  
export async function fetchGW2Guilds(guildIds) {
  if (!Array.isArray(guildIds)) throw new Error('guildIds must be an array');
  const guilds = [];
  for (const id of guildIds) {
    const guild = await fetchGW2GuildSingular(id);
    guilds.push(guild);
  }
  return guilds;
}