const { saveAllItemDTOs } = require('./itemFactory');

// Run this script to generate all_item_dtos.json in data/qwof/items
saveAllItemDTOs().catch(console.error);
