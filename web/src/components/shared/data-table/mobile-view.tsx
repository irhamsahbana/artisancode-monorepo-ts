import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { EmptyState } from "../empty-state";

import type { Column } from "./types";

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  refreshing?: boolean;
  loadingMore?: boolean;
  hasMore: boolean;
  onLoadMore?: () => void;
}

export function DataTableMobileView<T>({
  columns,
  rows,
  loading,
  refreshing,
  loadingMore,
  hasMore,
  onLoadMore,
}: Props<T>) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        refreshing && "opacity-60 transition-opacity",
      )}
      aria-busy={loading || refreshing || loadingMore}
    >
      {loading ? (
        Array.from({ length: 3 }, (_, i) => <CardSkeleton key={i} />)
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : (
        rows.map((row, i) => (
          <Card key={i} className="gap-2 py-4">
            <CardContent className="space-y-1.5 px-4">
              {columns.map((c) =>
                c.key === "__actions" ? (
                  <div key={c.key} className="flex justify-end pt-1">
                    {c.render(row)}
                  </div>
                ) : (
                  <div
                    key={c.key}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    {c.label && (
                      <span className="shrink-0 text-muted-foreground">
                        {c.label}
                      </span>
                    )}
                    <span className="min-w-0 text-right">{c.render(row)}</span>
                  </div>
                ),
              )}
            </CardContent>
          </Card>
        ))
      )}

      {loadingMore && <CardSkeleton />}

      {hasMore && !loadingMore && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => onLoadMore?.()}
        >
          Muat lebih banyak
        </Button>
      )}
    </div>
  );
}

function CardSkeleton() {
  return (
    <Card className="gap-2 py-4">
      <CardContent className="space-y-2 px-4">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </CardContent>
    </Card>
  );
}
