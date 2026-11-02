# Emoji Pool Refactoring - Migration Guide

### Backward Compatible (No Changes Needed)
Existing code will continue to work without changes:
- `SUCCESS_EMOJIS` - Still exports the success pool
- `FAILURE_EMOJIS` - Still exports the failure pool
- `OTHER_EMOJIS` - Still exports the other pool
- `pickQuagganEmoji()` - Function signature unchanged

### New Features Available
Use these new functions to make the code more flexible:

```javascript
import { getEmojiPool, getAvailableCategories, getAllPoolsMap, getEmojiByName } from './utils/quagganEmojiPool';

// Get any category dynamically
const customPool = getEmojiPool('mycustomcategory');

// See what categories are available
const categories = getAvailableCategories(); // ['success', 'failure', 'other']

// Get all pools as a map
const allPools = getAllPoolsMap(); // { success: [...], failure: [...], other: [...] }
const namedEmoji = getEmojiByName('QuagBootie'); // Returns the image source, or ""
```

## Adding New Emoji Categories

1. Create a new folder under `src/images/QuagganEmojis/` with a category name
2. Add the emoji images (.webp, .png, or .gif) to that folder
3. The new category is automatically available via `getEmojiPool('yourcategoryname')`

Example: Create `src/images/QuagganEmojis/celebration/` and add images → automatically available!
