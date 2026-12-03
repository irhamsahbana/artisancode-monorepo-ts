import { Lock, Mail, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import type { Column } from "@/components/shared/data-table";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useHasPermission, useMe } from "@/hooks/use-auth";
import { useRoles } from "@/hooks/use-roles";
import { useServerTable } from "@/hooks/use-server-table";
import { useDeleteUser, useResendInvite } from "@/hooks/use-users";
import { queryKeys } from "@/lib/query-keys";
import { userService } from "@/services/user";

import { UserDialog } from "./user-dialog";

import type { UserAccount } from "@artisancode/api-types";

export function UserList() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const { data: rolesData } = useRoles();
  const roles = rolesData?.items ?? [];
  const { data: me } = useMe();
  const { mutate: deleteUser } = useDeleteUser();
  const { mutate: doResendInvite, isPending: isResending } = useResendInvite();
  const canCreate = useHasPermission("users.create");
  const canUpdate = useHasPermission("users.update");
  const canDelete = useHasPermission("users.delete");

  function handleResendInvite(user: UserAccount) {
    doResendInvite(user.id, {
      onSuccess: () => toast.success("Email undangan berhasil dikirim ulang."),
      onError: (err) => toast.error(err.message || "Gagal mengirim ulang undangan."),
    });
  }

  const table = useServerTable<UserAccount>({
    queryKey: (params) => queryKeys.users.list(params),
    fetcher: (params) => userService.list(params),
    pageSize: 10,
  });

  function roleName(roleId: string) {
    return roles.find((r) => r.id === roleId)?.name ?? "-";
  }

  function openAdd() {
    setEditing(null);
    setOpen(true);
  }

  function openEdit(user: UserAccount) {
    setEditing(user);
    setOpen(true);
  }

  function handleDelete(user: UserAccount) {
    if (!confirm(`Hapus pengguna "${user.name}"?`)) return;
    deleteUser(user.id, {
      onSuccess: () => toast.success("Pengguna berhasil dihapus."),
      onError: () => toast.error("Gagal menghapus pengguna."),
    });
  }

  const columns: Column<UserAccount>[] = [
    {
      key: "name",
      label: "Nama",
      render: (u) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium" title={u.name}>
              {u.name}
            </span>
            {u.isProtected && (
              <Badge variant="outline" className="shrink-0 gap-1 text-[10px]">
                <Lock className="h-3 w-3" />
                Terlindungi
              </Badge>
            )}
          </div>
          <p className="truncate text-sm text-muted-foreground" title={u.email}>
            {u.email}
          </p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      className: "w-36",
      render: (u) => <Badge variant="outline">{roleName(u.roleId)}</Badge>,
    },
    {
      key: "status",
      label: "Status",
      className: "w-44",
      render: (u) => {
        if (u.status === "invited") {
          const expiresAt = u.inviteExpiresAt;
          const isExpired = expiresAt
            ? new Date(expiresAt).getTime() <= Date.now()
            : false;
          const tooltip = expiresAt
            ? new Date(expiresAt).toLocaleString("id-ID")
            : undefined;

          if (isExpired) {
            return (
              <Badge variant="destructive" title={tooltip}>
                Diundang (kedaluwarsa)
              </Badge>
            );
          }
          return (
            <Badge variant="secondary" title={tooltip}>
              Diundang
            </Badge>
          );
        }
        return (
          <Badge variant={u.status === "active" ? "default" : "outline"}>
            {u.status === "active" ? "Aktif" : "Nonaktif"}
          </Badge>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Pengguna"
        description="Kelola pengguna yang dapat mengakses sistem."
        action={
          <Button size="sm" disabled={!canCreate} onClick={openAdd}>
            <Plus className="mr-1 h-4 w-4" />
            Tambah Pengguna
          </Button>
        }
      />
      <DataTable
        data={table.items}
        loadedData={table.loadedItems}
        columns={columns}
        loading={table.loading}
        refreshing={table.refreshing}
        loadingMore={table.loadingMore}
        searchPlaceholder="Cari pengguna..."
        query={table.query}
        onQueryChange={table.onQueryChange}
        page={table.page}
        totalPages={table.totalPages}
        totalCount={table.totalCount}
        onPageChange={table.onPageChange}
        hasMore={table.hasMore}
        onLoadMore={table.onLoadMore}
        actionsClassName="w-36"
        actions={(user) => (
          <div className="flex items-center gap-1">
            {user.status === "invited" && (
              <Button
                variant="ghost"
                size="icon"
                title="Kirim ulang undangan"
                disabled={!canUpdate || isResending}
                onClick={() => handleResendInvite(user)}
              >
                <Mail className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              disabled={!canUpdate}
              onClick={() => openEdit(user)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={user.isProtected || user.id === me?.id || !canDelete}
              onClick={() => handleDelete(user)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      />

      <UserDialog open={open} onOpenChange={setOpen} editing={editing} />
    </div>
  );
}
