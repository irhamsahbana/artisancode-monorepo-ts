import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { EmptyState } from "../empty-state";

import type { Column } from "./types";

const LABEL_WIDTHS = ["w-16", "w-20", "w-14", "w-24"];
const VALUE_WIDTHS = ["w-28", "w-24", "w-32", "w-20"];

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  mobileSkeleton?: () => React.ReactNode;
  loading?: boolean;
  refreshing?: boolean;
  loadingMore?: boolean;
  hasMore: boolean;
  onLoadMore?: () => void;
}

export function DataTableMobileView<T>({
  columns,
  rows,
  mobileSkeleton,
  loading,
  refreshing,
  loadingMore,
  hasMore,
  onLoadMore,
}: Props<T>) {
  const renderSkeleton = () =>
    mobileSkeleton ? mobileSkeleton() : <DefaultCardSkeleton columns={columns} />;

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        refreshing && "opacity-60 transition-opacity",
      )}
      aria-busy={loading || refreshing || loadingMore}
    >
      {loading ? (
        Array.from({ length: 3 }, (_, i) => (
          <Fragment key={i}>{renderSkeleton()}</Fragment>
        ))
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

      {loadingMore && renderSkeleton()}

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

function DefaultCardSkeleton<T>({ columns }: { columns: Column<T>[] }) {
  return (
    <Card className="gap-2 py-4">
      <CardContent className="space-y-1.5 px-4">
        {columns.map((c, ci) =>
          c.key === "__actions" ? (
            <div key={c.key} className="flex justify-end pt-1">
              <Skeleton className="size-9 rounded-md" />
            </div>
          ) : (
            <div
              key={c.key}
              className="flex items-center justify-between gap-3 text-sm"
            >
              {c.label && (
                <Skeleton
                  className={cn(
                    "h-4 shrink-0",
                    LABEL_WIDTHS[ci % LABEL_WIDTHS.length],
                  )}
                />
              )}
              <Skeleton
                className={cn(
                  "h-5",
                  !c.label && "ml-auto",
                  VALUE_WIDTHS[ci % VALUE_WIDTHS.length],
                )}
              />
            </div>
          ),
        )}
      </CardContent>
    </Card>
  );
}
