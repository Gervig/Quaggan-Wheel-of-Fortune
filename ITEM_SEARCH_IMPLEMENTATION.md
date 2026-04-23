# Item Search Implementation Guide

This document explains the new debounced search functionality with React Query caching.

## What's New

### 1. **React Query Added** (`@tanstack/react-query`)
   - Automatic caching based on query parameters
   - Prevents unnecessary refetches for repeated queries
   - Keeps previous data visible while loading new results (smooth UX)

### 2. **New API Endpoint Support**
   - `facade.searchItems(searchTerm, type, page, limit)`
   - Replaces old `facade.getItems()` for search functionality
   - Old `getItems()` still available for backward compatibility

### 3. **Custom Hook: `useItemSearch`**
   - Handles debouncing (300ms by default)
   - Returns cached data with loading states
   - Automatic query key generation based on parameters
   - Only fetches when: search is empty OR search length >= 2

### 4. **Reusable Components**
   - `ItemSearchInput`: Debounced search input with loading spinner
   - `SearchableItemsPanel`: Complete example with pagination and filtering

### 5. **QueryClientProvider Setup**
   - Added to `src/index.js` to provide React Query context
   - Ready to use in all components

---

## Quick Start: Three Ways to Use

### Option 1: Use the Complete Example (Easiest)

```jsx
import SearchableItemsPanel from "./components/SearchableItemsPanel";

function MyComponent() {
  const handleSelectItem = (item, quantity) => {
    console.log("Selected:", item, quantity);
  };

  return (
    <SearchableItemsPanel 
      onSelectItem={handleSelectItem}
      itemPageSize={60}
    />
  );
}
```

---

### Option 2: Use the Hook + Component (Flexible)

```jsx
import { useItemSearch } from "./hooks/useItemSearch";
import ItemSearchInput from "./components/ItemSearchInput";

function MyComponent() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  // Get search results with debouncing and caching
  const { items, isLoading, isFetching, totalCount } = useItemSearch({
    search,
    type: "",
    page,
    limit: 60,
  });

  return (
    <div>
      <ItemSearchInput 
        value={search}
        onChange={setSearch}
        isLoading={isFetching}
      />
      {/* Render items */}
    </div>
  );
}
```

---

### Option 3: Direct Hook Usage (Full Control)

```jsx
import { useItemSearch } from "./hooks/useItemSearch";

function MyComponent() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);

  const { 
    items, 
    totalCount, 
    isLoading, 
    isFetching, 
    isError, 
    error, 
    hasMore 
  } = useItemSearch({
    search,
    type,
    page,
    limit: 20,
  });

  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Error: {error.message}</div>;

  return (
    <div>
      {/* Your custom UI */}
      {items.map(item => (
        <div key={item.id}>{item.name}</div>
      ))}
      
      <div>
        Total: {totalCount}
        Can go to next: {hasMore}
        Is fetching: {isFetching}
      </div>
    </div>
  );
}
```

---

## API Reference

### `useItemSearch(options)`

**Parameters:**
```javascript
{
  search: "",        // Search term (debounced)
  type: "",          // Item type filter (debounced)
  page: 0,           // Page number (0-indexed)
  limit: 20,         // Items per page
}
```

**Returns:**
```javascript
{
  items: [],                    // Array of item objects
  totalCount: 0,                // Total items matching the search
  isLoading: false,             // True on first fetch
  isFetching: false,            // True whenever fetching (including refetch)
  isError: false,               // True if error occurred
  error: null,                  // Error object if error occurred
  hasMore: false,               // True if there are more items to fetch
}
```

**Behavior:**
- ✅ Debounces search and type filters by 300ms
- ✅ Only fetches when search is empty OR search.length >= 2
- ✅ Caches results for 5 minutes (stale time)
- ✅ Keeps previous data visible while fetching new results
- ✅ Cancels outdated requests when user types quickly

---

### `ItemSearchInput(props)`

**Props:**
```javascript
{
  value: "",                    // Current search value
  onChange: (value) => {},      // Called on input change
  isLoading: false,             // Shows spinner if true
  placeholder: "Search items...",
  debounceDelay: 300,           // Milliseconds to wait
  style: {},                    // Custom styles for wrapper div
}
```

---

## Caching Behavior

React Query automatically caches based on the **query key**:
```javascript
queryKey: ["items-search", search, type, page, limit]
```

**Examples:**
- Same search term = uses cache (no API call)
- Different page = new cache entry
- Switching between searches = separate caches
- Going back to previous search = instant from cache

**Cache Duration:**
- **Stale Time**: 5 minutes (data is considered fresh for 5 mins)
- **GC Time**: 10 minutes (cache is garbage collected after 10 mins)

---

## Integrating into ItemSelectWindow

To integrate this into the existing `ItemSelectWindow.jsx`:

```jsx
// Add at the top
import { useItemSearch } from "../hooks/useItemSearch";
import ItemSearchInput from "./ItemSearchInput";

// In your component
function ItemSelectWindow({ /* existing props */ }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);

  const { items, isLoading, isFetching } = useItemSearch({
    search,
    type,
    page,
    limit: 120, // Use existing DEFAULT_ITEM_PAGE_SIZE
  });

  // Replace old search handling with:
  return (
    <div>
      <ItemSearchInput 
        value={search}
        onChange={(value) => {
          setSearch(value);
          setPage(0); // Reset to first page on search change
        }}
        isLoading={isFetching}
      />
      
      {/* Use items from hook instead of state */}
      <ItemsGrid items={items} />
    </div>
  );
}
```

---

## Benefits

| Feature | Before | After |
|---------|--------|-------|
| **API Calls** | Every keystroke | Only after 300ms pause + only >= 2 chars |
| **Repeated Searches** | Always refetch | Instant from cache |
| **Pagination** | Fetch entire list | Server-side, only requested page |
| **UI Flicker** | Data disappears while loading | Old data stays visible |
| **Performance** | Loads all items upfront | Load on demand |
| **User Experience** | Laggy with many items | Smooth, responsive |

---

## Common Patterns

### Reset Search on Modal Close
```jsx
useEffect(() => {
  if (!visible) {
    setSearch("");
    setType("");
    setPage(0);
  }
}, [visible]);
```

### Show "No Results" vs "Type to Search"
```jsx
{items.length === 0 && (
  <div>
    {search.length > 0 && search.length < 2
      ? "Type at least 2 characters"
      : "No items found"}
  </div>
)}
```

### Disable Next Button When No More Results
```jsx
<button disabled={!hasMore}>
  Next Page
</button>
```

---

## Troubleshooting

**Problem**: Items are not showing up
- Check if search >= 2 characters (or empty for default list)
- Verify backend endpoint is returning proper `ItemResponseDTO` format

**Problem**: Not seeing loading indicator
- Check that `isFetching` is being passed to `ItemSearchInput`
- Note: `isLoading` is only true on first load, `isFetching` is true for all fetches

**Problem**: Cache not working
- Verify React Query provider is set up in `index.js`
- Check Network tab in DevTools to see if requests are being made

**Problem**: Search too slow
- Debounce delay is 300ms - adjust in `useItemSearch.js` if needed
- Ensure backend search endpoint is optimized

---

## Next Steps

1. Run `npm install` to install `@tanstack/react-query`
2. Test by using `SearchableItemsPanel` or one of the usage examples
3. Integrate into `ItemSelectWindow.jsx` when ready
4. Monitor backend performance if dealing with large item counts

