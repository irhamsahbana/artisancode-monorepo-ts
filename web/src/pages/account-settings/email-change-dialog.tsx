import { AppError } from "@artisancode/types";
import { Loader2, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { SheetBase } from "@/components/shared/sheet-base";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";
import { useRequestEmailChange, useVerifyEmailChange } from "@/hooks/use-auth";

interface EmailChangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentEmail: string;
}

const emailCheck = z.string().trim().email("Format email tidak valid");

function getCooldownSeconds(error: unknown): number | null {
  if (!(error instanceof AppError) || error.httpCode !== 429) return null;
  const raw = (error as { data?: { retry_after_seconds?: unknown } }).data
    ?.retry_after_seconds;
  return typeof raw === "number" && raw > 0 ? raw : null;
}

export function EmailChangeDialog({
  open,
  onOpenChange,
  currentEmail,
}: EmailChangeDialogProps) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [newEmail, setNewEmail] = useState("");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { mutateAsync: requestCode, isPending: isRequesting } =
    useRequestEmailChange();
  const { mutateAsync: verifyCode, isPending: isVerifying } =
    useVerifyEmailChange();

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setStep("email");
      setNewEmail("");
      setCode("");
      setCooldown(0);
      setErrorMessage(null);
    }
    onOpenChange(nextOpen);
  }

  useEffect(() => {
    if (!open || cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [open, cooldown]);

  async function handleRequestCode() {
    const parsed = emailCheck.safeParse(newEmail);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || "Format email tidak valid");
      return;
    }
    const clean = parsed.data.toLowerCase();
    if (clean === currentEmail.trim().toLowerCase()) {
      setErrorMessage("Email baru harus berbeda dari email saat ini.");
      return;
    }

    setErrorMessage(null);
    try {
      const res = await requestCode({ new_email: clean });
      setNewEmail(clean);
      setCode("");
      setCooldown(res.retryAfterSeconds || 60);
      setStep("code");
    } catch (error) {
      const wait = getCooldownSeconds(error);
      if (wait) {
        setNewEmail(clean);
        setCode("");
        setCooldown(wait);
        setStep("code");
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : "Gagal mengirim kode verifikasi.",
        );
      }
    }
  }

  async function handleVerify(codeToVerify: string) {
    if (codeToVerify.length !== 6 || isVerifying) return;
    setErrorMessage(null);
    try {
      await verifyCode({ new_email: newEmail, code: codeToVerify });
      toast.success("Email berhasil diperbarui.");
      handleOpenChange(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Kode verifikasi tidak valid atau kedaluwarsa.",
      );
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isRequesting) return;
    setErrorMessage(null);
    try {
      const res = await requestCode({ new_email: newEmail });
      setCode("");
      setCooldown(res.retryAfterSeconds || 60);
      toast.success("Kode verifikasi baru telah dikirim.");
    } catch (error) {
      const wait = getCooldownSeconds(error);
      if (wait) {
        setCooldown(wait);
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : "Gagal mengirim ulang kode.",
        );
      }
    }
  }

  return (
    <SheetBase
      open={open}
      onOpenChange={handleOpenChange}
      title="Ubah Email"
      description={
        step === "email"
          ? "Masukkan alamat email baru untuk menerima kode verifikasi."
          : "Masukkan 6 digit kode verifikasi yang dikirim ke email baru Anda."
      }
      preventAutoFocus={false}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isRequesting || isVerifying}
          >
            Batal
          </Button>
          {step === "email" ? (
            <Button
              type="button"
              onClick={handleRequestCode}
              disabled={isRequesting}
            >
              {isRequesting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Kirim Kode
                </>
              )}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => handleVerify(code)}
              disabled={code.length !== 6 || isVerifying}
            >
              {isVerifying ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                "Verifikasi Email"
              )}
            </Button>
          )}
        </>
      }
    >
      {step === "email" ? (
        <div className="space-y-3 py-2">
          <div className="space-y-2">
            <Label htmlFor="new-email">Email Baru</Label>
            <Input
              id="new-email"
              type="email"
              placeholder="nama@email.com"
              autoComplete="email"
              autoFocus
              value={newEmail}
              onChange={(e) => {
                setNewEmail(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
            />
          </div>
          {errorMessage && (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4 py-2">
          <div className="text-center text-sm text-muted-foreground">
            Kode dikirim ke{" "}
            <span className="font-semibold text-foreground">{newEmail}</span>
          </div>

          <div className="flex flex-col items-center gap-3">
            <OtpInput
              value={code}
              onChange={(val) => {
                setCode(val);
                if (errorMessage) setErrorMessage(null);
              }}
              onComplete={handleVerify}
              disabled={isVerifying}
              autoFocus
            />
            {errorMessage && (
              <p className="text-center text-sm text-destructive" role="alert">
                {errorMessage}
              </p>
            )}
          </div>

          <div className="flex justify-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResend}
              disabled={cooldown > 0 || isRequesting}
              className="h-auto p-0 text-xs text-primary hover:bg-transparent hover:underline disabled:text-muted-foreground disabled:no-underline"
            >
              {cooldown > 0
                ? `Kirim ulang kode (${cooldown}d)`
                : "Kirim ulang kode"}
            </Button>
          </div>
        </div>
      )}
    </SheetBase>
  );
}
