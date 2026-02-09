// Utility to save GW2 account JSON to file (for Node.js or server-side)
// Not used in client-side React, but for completeness if you want to save to src/data/users
import fs from 'fs';
import path from 'path';

export function saveGW2RawJson(folder, id, jsonData) {
  const filePath = path.join(
    path.dirname(new URL(import.meta.url).pathname),
    `../data/${folder}`,
    `${id}.json`
  );
  fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2));
}
