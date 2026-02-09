// TODO: fetch data dyniamically or when first loading the app
// TODO: store data in backend and fetch from there instead of hitting the API every time
// testGw2Api.js
// Run with: node src/services/gw2/testGw2Api.js

import { fetchGW2Account, fetchGW2Guilds, fetchGW2GuildMembers } from './gw2Service.js';

async function getAccount() {
  try {
    // Test fetching account
    const user = await fetchGW2Account();
    console.log('Fetched GW2 Account:', user);

  } catch (err) {
    console.error('Error:', err);
  }
}

async function getGuild() {
  try {
    // Test fetching guilds
    const guildIds = ['DA835590-BFBA-4D4C-BF10-014905F32E00']; // Replace with actual guild IDs
    const guilds = await fetchGW2Guilds(guildIds);
    console.log('Fetched GW2 Guilds:', guilds);
  } catch (err) {
    console.error('Error:', err);
  }
}

async function getGuildMembers() {
  try {
    // Test fetching guild members
    const guildId = 'DA835590-BFBA-4D4C-BF10-014905F32E00'; // Replace with actual guild ID
    const members = await fetchGW2GuildMembers(guildId);
    console.log('Fetched GW2 Guild Members:', members);
  } catch (err) {
    console.error('Error:', err);
  }
}

// getAccount();
// getGuild();
// getGuildMembers(); // Won't work unless API key is owned by guild leader, and guild has members. Uncomment if you have a suitable API key and guild to test with.
