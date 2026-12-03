import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { SheetBase } from "@/components/shared/sheet-base";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDashboardStats } from "@/hooks/use-dashboard";

type BreakdownTab = "area" | "segmentation" | "potential";

interface BreakdownRow {
  id: string;
  label: string;
  count: number;
  href: string;
}

const potentialLabel: Record<string, string> = {
  high: "Tinggi",
  medium: "Sedang",
  low: "Rendah",
};

const TAB_CONFIG: Record<
  BreakdownTab,
  { label: string; noun: string; emptyText: string }
> = {
  area: {
    label: "Area",
    noun: "area",
    emptyText: "Belum ada data pelanggan per area.",
  },
  segmentation: {
    label: "Segmentasi",
    noun: "segmentasi",
    emptyText: "Belum ada data pelanggan per segmentasi.",
  },
  potential: {
    label: "Potensi",
    noun: "potensi",
    emptyText: "Belum ada data pelanggan per potensi.",
  },
};

function parseBreakdownTab(raw: string | null): BreakdownTab {
  if (raw === "segmentation" || raw === "potential") return raw;
  return "area";
}

function BreakdownRowBar({
  label,
  count,
  max,
  onClick,
  muted = false,
}: {
  label: string;
  count: number;
  max: number;
  onClick?: () => void;
  muted?: boolean;
}) {
  const widthPct = Math.min(100, (count / Math.max(1, max)) * 100);
  const content = (
    <>
      <span
        className="w-28 shrink-0 truncate text-left text-muted-foreground sm:w-36"
        title={label}
      >
        {label}
      </span>
      <div className="h-2 flex-1 rounded-full bg-muted">
        <div
          className={
            muted
              ? "h-2 rounded-full bg-muted-foreground/40"
              : "h-2 rounded-full bg-primary"
          }
          style={{ width: `${widthPct}%` }}
        />
      </div>
      <span className="w-12 shrink-0 text-right font-medium tabular-nums">
        {count}
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3 rounded-md px-1.5 py-1 text-sm transition-colors hover:bg-muted/60"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 px-1.5 py-1 text-sm">
      {content}
    </div>
  );
}

function BreakdownTabPanel({
  rows,
  noun,
  emptyText,
  loading,
  onSelect,
}: {
  rows: BreakdownRow[];
  noun: string;
  emptyText: string;
  loading?: boolean;
  onSelect: (href: string) => void;
}) {
  if (loading) {
    return (
      <div className="space-y-1.5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-1.5 py-1">
            <Skeleton className="h-4 w-28 shrink-0 sm:w-36" />
            <Skeleton className="h-2 flex-1 rounded-full" />
            <Skeleton className="h-4 w-8 shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {emptyText}
      </p>
    );
  }

  const topRows = rows.slice(0, 10);
  const restRows = rows.slice(10);
  const restCount = restRows.reduce((sum, r) => sum + r.count, 0);
  const max = Math.max(1, rows[0]?.count ?? 0);

  return (
    <div className="space-y-1.5">
      {topRows.map((row) => (
        <BreakdownRowBar
          key={row.id}
          label={row.label}
          count={row.count}
          max={max}
          onClick={() => onSelect(row.href)}
        />
      ))}
      {restRows.length > 0 && (
        <BreakdownRowBar
          label={`Lainnya (${restRows.length} ${noun})`}
          count={restCount}
          max={max}
          muted
        />
      )}
    </div>
  );
}

export function CustomerBreakdown() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: metrics, isLoading } = useDashboardStats();
  const [allOpen, setAllOpen] = useState(false);
  const [search, setSearch] = useState("");

  const activeTab = parseBreakdownTab(searchParams.get("breakdown"));

  function switchTab(nextTab: string) {
    const parsed = parseBreakdownTab(nextTab);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (parsed === "area") next.delete("breakdown");
        else next.set("breakdown", parsed);
        return next;
      },
      { replace: true },
    );
  }

  const rowsByTab: Record<BreakdownTab, BreakdownRow[]> = {
    area: (metrics?.byArea ?? []).map((a) => ({
      id: a.areaId,
      label: a.name || "-",
      count: a.count,
      href: `/customers?area_id=${encodeURIComponent(a.areaId)}`,
    })),
    segmentation: (metrics?.bySegmentation ?? []).map((s) => ({
      id: s.segmentationId,
      label: s.name || "-",
      count: s.count,
      href: `/customers?segmentation_id=${encodeURIComponent(s.segmentationId)}`,
    })),
    potential: (metrics?.byPotential ?? []).map((p) => ({
      id: p.potential,
      label: potentialLabel[p.potential] ?? p.potential,
      count: p.count,
      href: `/customers?potential=${encodeURIComponent(p.potential)}`,
    })),
  };

  const activeRows = rowsByTab[activeTab];
  const activeConfig = TAB_CONFIG[activeTab];
  const filteredRows = search.trim()
    ? activeRows.filter((r) =>
        r.label.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : activeRows;
  const maxAll = Math.max(1, activeRows[0]?.count ?? 0);

  return (
    <div>
      <Card>
        <Tabs value={activeTab} onValueChange={switchTab}>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Sebaran Pelanggan</CardTitle>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TabsList>
                <TabsTrigger value="area">Area</TabsTrigger>
                <TabsTrigger value="segmentation">Segmentasi</TabsTrigger>
                <TabsTrigger value="potential">Potensi</TabsTrigger>
              </TabsList>
              {activeRows.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setAllOpen(true);
                  }}
                >
                  Lihat semua
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent>
            <TabsContent value="area">
              <BreakdownTabPanel
                rows={rowsByTab.area}
                noun={TAB_CONFIG.area.noun}
                emptyText={TAB_CONFIG.area.emptyText}
                loading={isLoading}
                onSelect={(href) => navigate(href)}
              />
            </TabsContent>
            <TabsContent value="segmentation">
              <BreakdownTabPanel
                rows={rowsByTab.segmentation}
                noun={TAB_CONFIG.segmentation.noun}
                emptyText={TAB_CONFIG.segmentation.emptyText}
                loading={isLoading}
                onSelect={(href) => navigate(href)}
              />
            </TabsContent>
            <TabsContent value="potential">
              <BreakdownTabPanel
                rows={rowsByTab.potential}
                noun={TAB_CONFIG.potential.noun}
                emptyText={TAB_CONFIG.potential.emptyText}
                loading={isLoading}
                onSelect={(href) => navigate(href)}
              />
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      <SheetBase
        open={allOpen}
        onOpenChange={setAllOpen}
        title={`Sebaran Pelanggan — ${activeConfig.label}`}
        description={`Menampilkan ${activeRows.length} ${activeConfig.noun} diurutkan berdasarkan jumlah pelanggan.`}
        dialogClassName="sm:max-w-lg"
        scrollable
      >
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={`Cari ${activeConfig.noun}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {filteredRows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Tidak ada data yang cocok.
            </p>
          ) : (
            <div className="space-y-1.5">
              {filteredRows.map((row) => (
                <BreakdownRowBar
                  key={row.id}
                  label={row.label}
                  count={row.count}
                  max={maxAll}
                  onClick={() => {
                    setAllOpen(false);
                    navigate(row.href);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </SheetBase>
    </div>
  );
}
