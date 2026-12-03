import { AppError, type RestResponse } from "@artisancode/types";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAddWhatsappDevice,
  useRemoveWhatsappDevice,
  useSetPrimaryWhatsappDevice,
  useWhatsappDevices,
  useWhatsappLogout,
  useWhatsappReconnect,
} from "@/hooks/use-whatsapp";
import { formatPhone } from "@/lib/utils";

import { WhatsappQrDialog } from "./qr-dialog";

import type { WhatsappDevice } from "@artisancode/api-types";

function formatWhatsappJid(jid?: string | null): string {
  if (!jid) return "Belum terhubung";
  const rawNumber = jid.split("@")[0]?.split(":")[0] ?? "";
  if (!rawNumber) return jid;

  if (rawNumber.startsWith("62")) {
    const formatted = formatPhone(rawNumber);
    return formatted ? `+62 ${formatted}` : rawNumber;
  }
  return `+${rawNumber}`;
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof AppError && (error.httpCode ?? 0) < 500) {
    const backendMessage = (error.data as RestResponse | undefined)?.message;
    return backendMessage || error.message;
  }
  return fallback;
}

function DeviceCard({
  device,
  logout,
  reconnect,
  setPrimary,
  remove,
  onConnect,
}: {
  device: WhatsappDevice;
  logout: ReturnType<typeof useWhatsappLogout>;
  reconnect: ReturnType<typeof useWhatsappReconnect>;
  setPrimary: ReturnType<typeof useSetPrimaryWhatsappDevice>;
  remove: ReturnType<typeof useRemoveWhatsappDevice>;
  onConnect: (deviceId: string) => void;
}) {
  async function handleLogout() {
    try {
      await logout.mutateAsync(device.id);
      toast.success("WhatsApp berhasil diputuskan.");
    } catch (error) {
      toast.error(errorMessage(error, "Gagal memutuskan WhatsApp."));
    }
  }

  async function handleReconnect() {
    try {
      await reconnect.mutateAsync(device.id);
      toast.success("Mencoba menyambungkan ulang...");
    } catch (error) {
      toast.error(errorMessage(error, "Gagal menyambungkan ulang WhatsApp."));
    }
  }

  async function handleSetPrimary() {
    try {
      await setPrimary.mutateAsync(device.id);
      toast.success("Device utama diperbarui.");
    } catch (error) {
      toast.error(errorMessage(error, "Gagal menjadikan device ini utama."));
    }
  }

  async function handleRemove() {
    if (!confirm("Hapus device WhatsApp ini?")) return;
    try {
      await remove.mutateAsync(device.id);
      toast.success("Device dihapus.");
    } catch (error) {
      toast.error(errorMessage(error, "Gagal menghapus device."));
    }
  }

  return (
    <Card className="min-w-0 overflow-hidden">
      <CardContent className="flex flex-col gap-4 p-5 min-w-0">
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold leading-snug">
              {formatWhatsappJid(device.jid)}
            </p>
            <p className="truncate text-xs text-muted-foreground font-mono mt-0.5">
              ID: {device.id}
            </p>
          </div>
          {device.isPrimary && (
            <Badge
              variant="outline"
              className="shrink-0 bg-primary/10 text-primary border-primary/20"
            >
              Utama
            </Badge>
          )}
        </div>

        <div>
          <Badge
            variant={device.isLoggedIn ? "default" : "secondary"}
            className="w-fit"
          >
            {device.isLoggedIn ? "Terhubung" : "Belum Terhubung"}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t">
          {!device.isLoggedIn && (
            <Button size="sm" onClick={() => onConnect(device.id)}>
              Hubungkan
            </Button>
          )}
          {device.isLoggedIn && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReconnect}
              disabled={reconnect.isPending}
            >
              Sambungkan Ulang
            </Button>
          )}
          {device.isLoggedIn && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleLogout}
              disabled={logout.isPending}
            >
              Putuskan
            </Button>
          )}
          {!device.isPrimary && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSetPrimary}
              disabled={setPrimary.isPending}
            >
              Jadikan Utama
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            disabled={remove.isPending}
          >
            Hapus
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function WhatsappConnection() {
  const { data: devices, isLoading } = useWhatsappDevices();
  const addDevice = useAddWhatsappDevice();
  const logout = useWhatsappLogout();
  const reconnect = useWhatsappReconnect();
  const setPrimary = useSetPrimaryWhatsappDevice();
  const remove = useRemoveWhatsappDevice();

  const [qrDeviceId, setQrDeviceId] = useState<string | null>(null);
  // Set only for a device just created via "Tambah" — hidden from the grid
  // until it's actually paired, so an abandoned QR scan never leaves a
  // dangling empty row behind (cleaned up on dialog close instead).
  const [pendingNewDeviceId, setPendingNewDeviceId] = useState<string | null>(
    null,
  );

  async function handleAddDevice() {
    try {
      const device = await addDevice.mutateAsync();
      setPendingNewDeviceId(device.id);
      setQrDeviceId(device.id);
    } catch (error) {
      toast.error(errorMessage(error, "Gagal menambah device."));
    }
  }

  const activeDevice = devices?.find((d) => d.id === qrDeviceId);
  const visibleDevices = devices?.filter((d) => d.id !== pendingNewDeviceId);

  function handleCloseQr() {
    const wasAbandonedNewDevice =
      qrDeviceId &&
      qrDeviceId === pendingNewDeviceId &&
      !activeDevice?.isLoggedIn;

    if (wasAbandonedNewDevice) {
      remove.mutate(qrDeviceId);
    }
    if (qrDeviceId === pendingNewDeviceId) {
      setPendingNewDeviceId(null);
    }
    setQrDeviceId(null);
  }

  return (
    <div>
      <PageHeader
        title="Koneksi WhatsApp"
        description="Kelola nomor-nomor WhatsApp yang terhubung. Satu nomor ditandai sebagai utama untuk mengirim pesan otomatis (login, broadcast, dll)."
        action={
          <Button
            size="sm"
            onClick={handleAddDevice}
            disabled={addDevice.isPending}
          >
            <Plus className="mr-1 h-4 w-4" />
            Tambah
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i} className="min-w-0 overflow-hidden">
              <CardContent className="flex min-w-0 flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-3.5 w-48" />
                  </div>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="h-5 w-24 rounded-full" />
                <div className="flex items-center gap-2 border-t pt-3">
                  <Skeleton className="h-8 w-24 rounded-md" />
                  <Skeleton className="h-8 w-16 rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : visibleDevices && visibleDevices.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleDevices.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              logout={logout}
              reconnect={reconnect}
              setPrimary={setPrimary}
              remove={remove}
              onConnect={setQrDeviceId}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Belum ada device WhatsApp.
        </p>
      )}

      <WhatsappQrDialog
        deviceId={qrDeviceId}
        isLoggedIn={activeDevice?.isLoggedIn ?? false}
        onClose={handleCloseQr}
      />
    </div>
  );
}
