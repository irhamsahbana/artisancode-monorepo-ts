import { useIsMobile } from "@/hooks/use-mobile";

import { DataTableDesktopView } from "./desktop-view";
import { DataTableMobileView } from "./mobile-view";
import { DataTableToolbar } from "./toolbar";

import type { Column, FilterOption } from "./types";

export type { Column, FilterOption } from "./types";

interface Props<T> {
  data: T[];
  loadedData?: T[];
  columns: Column<T>[];
  searchPlaceholder?: string;
  query?: string;
  onQueryChange?: (value: string) => void;
  filters?: FilterOption[];
  activeFilters?: Record<string, string>;
  onFilterChange?: (key: string, value: string) => void;
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  actions?: (row: T) => React.ReactNode;
  actionsClassName?: string;
  mobileSkeleton?: () => React.ReactNode;
  loading?: boolean;
  refreshing?: boolean;
  loadingMore?: boolean;
}

// Server-driven: `data`/`loadedData` are already the fetched page(s) — no
// client-side search/filter/slice happens here. Pair with useServerTable.
export function DataTable<T>({
  data,
  loadedData,
  columns,
  searchPlaceholder = "Cari...",
  query = "",
  onQueryChange,
  filters,
  activeFilters = {},
  onFilterChange,
  page,
  totalPages,
  totalCount,
  onPageChange,
  hasMore = false,
  onLoadMore,
  actions,
  actionsClassName,
  mobileSkeleton,
  loading,
  refreshing,
  loadingMore,
}: Props<T>) {
  const isMobile = useIsMobile();

  // Only pin the actions column when the table opted into a fixed layout
  // (some column has a width hint); otherwise keep the auto layout untouched.
  const fixedLayout = columns.some((c) => c.className);
  const allColumns = actions
    ? [
        ...columns,
        {
          key: "__actions",
          label: "",
          render: actions,
          className: fixedLayout ? (actionsClassName ?? "w-28") : undefined,
        },
      ]
    : columns;

  return (
    <div className="space-y-3">
      <DataTableToolbar
        searchPlaceholder={searchPlaceholder}
        showSearch={Boolean(onQueryChange)}
        query={query}
        onQueryChange={onQueryChange}
        filters={filters}
        activeFilters={activeFilters}
        onFilterChange={onFilterChange}
      />

      {isMobile ? (
        <DataTableMobileView
          columns={allColumns}
          rows={loadedData ?? data}
          mobileSkeleton={mobileSkeleton}
          loading={loading}
          refreshing={refreshing}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onLoadMore={onLoadMore}
        />
      ) : (
        <DataTableDesktopView
          columns={allColumns}
          rows={data}
          loading={loading}
          refreshing={refreshing}
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
