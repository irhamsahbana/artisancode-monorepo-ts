import { useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, Pencil, FileSpreadsheet } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";

import type { Column, FilterOption } from "@/components/shared/data-table";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useHasPermission } from "@/hooks/use-auth";
import { useContactSearch } from "@/hooks/use-contacts";
import { useCustomers } from "@/hooks/use-customers";
import { useQuotations } from "@/hooks/use-quotations";
import { useServerTable } from "@/hooks/use-server-table";
import { queryKeys } from "@/lib/query-keys";
import {
  quotationStatusLabel,
  quotationStatusVariant,
} from "@/pages/quotations/quotation-status";
import { projectService } from "@/services/project";

import { ProjectImportDialog } from "./project-import-dialog";
import {
  formatRupiah,
  projectStatusLabel,
  projectStatusVariant,
} from "./project-status";

import type { Project, QuotationRequest } from "@artisancode/api-types";

const filters: FilterOption[] = [
  {
    key: "status",
    label: "Status",
    options: [
      { label: "Prospek", value: "prospect" },
      { label: "Sedang Proses", value: "in_progress" },
      { label: "Berhasil", value: "won" },
      { label: "Gagal", value: "lost" },
    ],
  },
];

export function ProjectList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [importOpen, setImportOpen] = useState(false);
  const canCreate = useHasPermission("projects.create");
  const canEdit = useHasPermission("projects.update");
  const { data: customersData } = useCustomers({ per_page: 100 });
  const { data: contactResults } = useContactSearch("");
  const { data: quotationsData } = useQuotations();

  const customerName = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customersData?.items ?? []) map.set(c.id, c.name);
    return map;
  }, [customersData]);

  const contactName = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of contactResults ?? []) map.set(r.contact.id, r.contact.name);
    return map;
  }, [contactResults]);

  const quotationByProject = useMemo(() => {
    const map = new Map<string, QuotationRequest>();
    for (const q of quotationsData?.items ?? []) {
      if (q.projectId) map.set(q.projectId, q);
    }
    return map;
  }, [quotationsData]);

  const table = useServerTable<Project>({
    queryKey: (params) =>
      queryKeys.projects.list(params as Record<string, unknown>),
    fetcher: (params) => projectService.list(params),
    pageSize: 10,
    filterKeys: filters.map((f) => f.key),
  });

  const columns: Column<Project>[] = [
    {
      key: "projectNumber",
      label: "Nomor Proyek",
      className: "w-32",
      render: (p) => (
        <span className="font-mono text-xs text-muted-foreground">
          {p.projectNumber}
        </span>
      ),
    },
    {
      key: "name",
      label: "Nama Proyek",
      render: (p) => (
        <span className="block truncate font-medium" title={p.name}>
          {p.name}
        </span>
      ),
    },
    {
      key: "customer",
      label: "Pelanggan",
      className: "w-44",
      render: (p) => {
        const name = customerName.get(p.customerId) ?? "-";
        return (
          <span className="block truncate" title={name}>
            {name}
          </span>
        );
      },
    },
    {
      key: "contact",
      label: "PIC Pelanggan",
      className: "w-36",
      render: (p) => {
        const name = p.contactId ? (contactName.get(p.contactId) ?? "-") : "-";
        return (
          <span className="block truncate" title={name}>
            {name}
          </span>
        );
      },
    },
    {
      key: "location",
      label: "Lokasi",
      className: "w-32",
      render: (p) => (
        <span className="block truncate" title={p.location ?? undefined}>
          {p.location ?? "-"}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      className: "w-32",
      render: (p) => (
        <Badge variant={projectStatusVariant[p.status]}>
          {projectStatusLabel[p.status]}
        </Badge>
      ),
    },
    {
      key: "quotation",
      label: "Penawaran",
      className: "w-36",
      render: (p) => {
        const q = quotationByProject.get(p.id);
        if (!q) return <span className="text-sm text-muted-foreground">-</span>;
        return (
          <div className="flex min-w-0 flex-col gap-1">
            <span className="truncate text-sm" title={q.title || undefined}>
              {q.title || "-"}
            </span>
            <Badge
              variant={quotationStatusVariant[q.status]}
              className="h-4 w-fit px-1.5 py-0 text-[10px]"
            >
              {quotationStatusLabel[q.status]}
            </Badge>
          </div>
        );
      },
    },
    {
      key: "value",
      label: "Nilai Estimasi",
      className: "w-32",
      render: (p) => formatRupiah(p.estimatedValue),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Monitoring Proyek"
        description="Pantau proyek yang sedang di-follow up."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportOpen(true)}
              disabled={!canCreate}
              aria-label="Import Excel"
              title="Import Excel"
            >
              <FileSpreadsheet className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Import Excel</span>
            </Button>
            <Button
              size="sm"
              onClick={() => navigate("/projects/new")}
              disabled={!canCreate}
            >
              <Plus className="mr-1 h-4 w-4" />
              Tambah
            </Button>
          </div>
        }
      />
      <DataTable
        data={table.items}
        loadedData={table.loadedItems}
        columns={columns}
        searchPlaceholder="Cari nomor proyek / nama / lokasi..."
        query={table.query}
        onQueryChange={table.onQueryChange}
        filters={filters}
        activeFilters={table.activeFilters}
        onFilterChange={table.onFilterChange}
        page={table.page}
        totalPages={table.totalPages}
        totalCount={table.totalCount}
        onPageChange={table.onPageChange}
        hasMore={table.hasMore}
        onLoadMore={table.onLoadMore}
        loading={table.loading}
        refreshing={table.refreshing}
        loadingMore={table.loadingMore}
        actions={(p) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/projects/${p.id}`)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/projects/${p.id}/edit`)}
              disabled={!canEdit}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </div>
        )}
      />

      <ProjectImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
        }}
      />
    </div>
  );
}
