// TODO: fetch data dyniamically or when first loading the app
// TODO: store data in backend and fetch from there instead of hitting the API every time
// testGw2Api.js
// Run with: node src/services/gw2/testGw2Api.js

const { 
  fetchGW2Account, 
  fetchGW2Guilds, 
  fetchGW2GuildMembers, 
  fetchGW2UserCharacters, 
  fetchGW2GuildStash 
} = require('./gw2Service');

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
    const membersFetched = Boolean(members && members.length > 0);
    console.log(`Fetched GW2 Guild Members: ${membersFetched}`);
  } catch (err) {
    console.error('Error:', err);
  }
}

async function getAccountCharacters() {
  try {
    // Test fetching account characters
    const characters = await fetchGW2UserCharacters();
    const charactersFetched = Boolean(characters && characters.length > 0);
    console.log(`Fetched GW2 Account Characters: ${charactersFetched}`);
  } catch (err) {
    console.error('Error:', err);
  }
}

async function getGuildStash() {
  try {
    // Test fetching guild stash
    const guildId = 'DA835590-BFBA-4D4C-BF10-014905F32E00'; // Replace with actual guild ID
    const stash = await fetchGW2GuildStash(guildId);
    const stashFetched = Boolean(stash); //TODO: last call was a false positive, check if fixed!
    console.log(`Fetched GW2 Guild Stash: ${stashFetched}`);
  } catch (err) {
    console.error('Error:', err);
  }
}

// manual calls goes here!

// getAccount();
// getGuild();
// getGuildMembers();
// getAccountCharacters();
getGuildStash();
