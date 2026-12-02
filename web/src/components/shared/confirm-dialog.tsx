import { SheetBase } from "@/components/shared/sheet-base";
import { Button } from "@/components/ui/button";

import type { ReactNode } from "react";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Rincian dampak aksi (daftar poin, ringkasan angka) di bawah deskripsi. */
  children?: ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  /** "destructive" (merah) untuk hapus/batal, "default" untuk aksi permanen yang bukan hapus. */
  variant?: "destructive" | "default";
  onConfirm: () => void;
  isConfirming?: boolean;
  confirmDisabled?: boolean;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = "Hapus",
  pendingLabel = "Memproses...",
  variant = "destructive",
  onConfirm,
  isConfirming,
  confirmDisabled,
}: ConfirmDialogProps) {
  return (
    <SheetBase
      open={open}
      onOpenChange={onOpenChange}
      dialogClassName="sm:max-w-sm"
      title={title}
      description={description}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isConfirming}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant={variant}
            onClick={onConfirm}
            disabled={isConfirming || confirmDisabled}
          >
            {isConfirming ? pendingLabel : confirmLabel}
          </Button>
        </>
      }
    >
      {children && <div className="space-y-2 py-2 text-sm">{children}</div>}
    </SheetBase>
  );
}
