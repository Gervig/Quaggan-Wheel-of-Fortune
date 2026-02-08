// TODO: fetch data dyniamically or when first loading the app
// TODO: store data in backend and fetch from there instead of hitting the API every time
// testGw2Api.js
// Run with: node src/services/gw2/testGw2Api.js

import { fetchGW2Account, fetchGW2Guilds } from './gw2Service.js';

async function main() {
  try {
    // Test fetching account
    const user = await fetchGW2Account();
    console.log('Fetched GW2 Account:', user);
    
    // Test fetching guilds
    const guilds = await fetchGW2Guilds(user.guilds);
    console.log('Fetched GW2 Guilds:', guilds);

  } catch (err) {
    console.error('Error:', err);
  }
}

main();
