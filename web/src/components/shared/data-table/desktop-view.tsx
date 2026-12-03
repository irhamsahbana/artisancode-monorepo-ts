import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { EmptyState } from "../empty-state";

import type { Column } from "./types";

const SKELETON_ROWS = 5;
const SKELETON_WIDTHS = ["w-32", "w-24", "w-40", "w-20", "w-28"];

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  refreshing?: boolean;
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
}

export function DataTableDesktopView<T>({
  columns,
  rows,
  loading,
  refreshing,
  page,
  totalPages,
  totalCount,
  onPageChange,
}: Props<T>) {
  const isFixed = columns.some((c) => c.className);

  return (
    <>
      <div className="rounded-md border">
        <Table className={isFixed ? "table-fixed" : undefined}>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.key} className={c.className}>
                  {c.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody
            aria-busy={loading || refreshing}
            className={cn(refreshing && "opacity-60 transition-opacity")}
          >
            {loading ? (
              Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {columns.map((c, ci) => (
                    <TableCell
                      key={c.key}
                      className={cn(c.className, isFixed && "overflow-hidden")}
                    >
                      <Skeleton
                        className={
                          c.key === "__actions"
                            ? "ml-auto size-9"
                            : cn(
                                "h-5",
                                SKELETON_WIDTHS[ci % SKELETON_WIDTHS.length],
                              )
                        }
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <EmptyState />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((c) => (
                    <TableCell
                      key={c.key}
                      className={cn(c.className, isFixed && "overflow-hidden")}
                    >
                      {c.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{totalCount} data</span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => onPageChange(page - 1)}
            >
              ‹
            </Button>
            <span className="px-2">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              ›
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
