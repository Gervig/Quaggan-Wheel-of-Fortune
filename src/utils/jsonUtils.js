// Utilities for handling JSON data, such as saving GW2 account data to files (for server-side use)
const fs = require('fs');
const path = require('path');

// Utility to save JSON to file (for Node.js or server-side)
// Not used in client-side React, but for completeness if you want to save to src/data/users
function saveJsonFile(folder, id, jsonData) {
  // Always save to the root-level data folder
  const rootDir = path.resolve(__dirname, '../../data');
  const filePath = path.join(rootDir, folder, `${id}.json`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(jsonData, null, 2));
}

function getCachedItem(itemId) {
  const filePath = path.resolve(__dirname, '../../data/items', `${itemId}.json`);
  if (fs.existsSync(filePath)) {
    try {      const rawData = fs.readFileSync(filePath);
      return JSON.parse(rawData);
    } catch (e) {
      console.error('Error reading cached item JSON:', e);
      return null;
    }
  }
  return null;
}

function readJsonFile(folder, id) {
  // Always add .json extension, and fix path
  const filePath = path.resolve(__dirname, '../../data', folder, `${id}.json`);
  if (fs.existsSync(filePath)) {
    try {
      const rawData = fs.readFileSync(filePath);
      return JSON.parse(rawData);
    } catch (e) {
      console.error('Error reading JSON file:', e);
      return null;
    }
  }
  return null;
}

// exports goes here!
module.exports = { saveJsonFile, getCachedItem, readJsonFile };