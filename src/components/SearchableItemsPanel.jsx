import React, { useState, useMemo } from "react";
import { useItemSearch } from "../hooks/useItemSearch";
import ItemSearchInput from "./ItemSearchInput";
import ItemsGrid from "./ItemsGrid";
import Spinner from "./Spinner";

/**
 * Example component showing how to use useItemSearch hook with pagination and debouncing
 * This demonstrates the recommended pattern for integrating search functionality
 */
export default function SearchableItemsPanel({
  onSelectItem,
  itemPageSize = 60,
}) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);
  const limit = itemPageSize;

  // Use the custom hook for searching with debouncing and caching
  const {
    items,
    totalCount,
    isLoading,
    isFetching,
    isError,
    error,
    hasMore,
  } = useItemSearch({
    search,
    type,
    page,
    limit,
  });

  // Calculate total pages
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalCount / limit)),
    [totalCount, limit]
  );

  // Reset to page 0 when search/type changes
  const handleSearchChange = (newSearch) => {
    setSearch(newSearch);
    setPage(0);
  };

  const handleTypeChange = (newType) => {
    setType(newType);
    setPage(0);
  };

  const handlePreviousPage = () => {
    setPage((prev) => Math.max(0, prev - 1));
  };

  const handleNextPage = () => {
    if (hasMore) {
      setPage((prev) => prev + 1);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        width: "100%",
      }}
    >
      {/* Search Input */}
      <ItemSearchInput
        value={search}
        onChange={handleSearchChange}
        isLoading={isFetching}
        placeholder="Search items (min 2 characters)..."
      />

      {/* Type Filter (optional) */}
      <select
        value={type}
        onChange={(e) => handleTypeChange(e.target.value)}
        style={{
          padding: "8px 12px",
          borderRadius: "6px",
          border: "1px solid rgba(80, 180, 255, 0.38)",
          background: "rgba(4, 18, 38, 0.75)",
          color: "#d9f6ff",
          cursor: "pointer",
        }}
      >
        <option value="">All Types</option>
        <option value="Weapon">Weapon</option>
        <option value="Armor">Armor</option>
        <option value="Trinket">Trinket</option>
        <option value="Container">Container</option>
        <option value="CraftingMaterial">Crafting Material</option>
      </select>

      {/* Loading State */}
      {isLoading && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "300px",
          }}
        >
          <Spinner />
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div
          style={{
            padding: "16px",
            borderRadius: "8px",
            background: "rgba(255, 100, 100, 0.1)",
            border: "1px solid rgba(255, 100, 100, 0.3)",
            color: "#ff6b6b",
          }}
        >
          Error loading items: {error?.message || "Unknown error"}
        </div>
      )}

      {/* No Results State */}
      {!isLoading && items.length === 0 && (
        <div
          style={{
            padding: "16px",
            textAlign: "center",
            color: "rgba(224, 247, 250, 0.6)",
          }}
        >
          {search.length > 0 && search.length < 2
            ? "Type at least 2 characters to search"
            : "No items found"}
        </div>
      )}

      {/* Items Grid */}
      {items.length > 0 && (
        <>
          <ItemsGrid
            items={items}
            onSelectItem={onSelectItem}
            isLoading={isFetching}
          />

          {/* Pagination Info & Controls */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px",
              borderRadius: "6px",
              background: "rgba(4, 18, 38, 0.5)",
              fontSize: "12px",
              color: "rgba(224, 247, 250, 0.7)",
            }}
          >
            <span>
              Page {page + 1} of {totalPages} • Showing{" "}
              {items.length} of {totalCount} items
            </span>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={handlePreviousPage}
                disabled={page === 0}
                style={{
                  padding: "6px 12px",
                  borderRadius: "4px",
                  border: "1px solid rgba(80, 180, 255, 0.38)",
                  background:
                    page === 0
                      ? "rgba(80, 180, 255, 0.1)"
                      : "rgba(0, 150, 255, 0.2)",
                  color: page === 0 ? "rgba(224, 247, 250, 0.3)" : "#d9f6ff",
                  cursor: page === 0 ? "not-allowed" : "pointer",
                }}
              >
                Previous
              </button>

              <button
                onClick={handleNextPage}
                disabled={!hasMore}
                style={{
                  padding: "6px 12px",
                  borderRadius: "4px",
                  border: "1px solid rgba(80, 180, 255, 0.38)",
                  background:
                    !hasMore
                      ? "rgba(80, 180, 255, 0.1)"
                      : "rgba(0, 150, 255, 0.2)",
                  color: !hasMore ? "rgba(224, 247, 250, 0.3)" : "#d9f6ff",
                  cursor: !hasMore ? "not-allowed" : "pointer",
                }}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
