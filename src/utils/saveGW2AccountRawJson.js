// Utility to save GW2 account JSON to file (for Node.js or server-side)
// Not used in client-side React, but for completeness if you want to save to src/data/users

const fs = require('fs');
const path = require('path');

function saveGW2RawJson(folder, id, jsonData) {
  const filePath = path.join(__dirname, `../data/${folder}`, `${id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2));
}

module.exports = { saveGW2RawJson };
