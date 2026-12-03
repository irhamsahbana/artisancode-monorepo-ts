import { CheckCircle2, Info, Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

import type { FormValues } from "./schema";
import type { Control } from "react-hook-form";

export function SetupMailFields({
  control,
  adminEmail,
  isTesting,
  isTested,
  onTest,
}: {
  control: Control<FormValues>;
  adminEmail: string;
  isTesting: boolean;
  isTested: boolean;
  onTest: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
        <Info className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p className="leading-relaxed">
          Untuk Gmail, gunakan App Password (16 karakter) dengan host{" "}
          <code>smtp.gmail.com</code> port <code>465</code> (SSL/TLS aktif).
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <FormField
            control={control}
            name="smtpHost"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Host SMTP</FormLabel>
                <FormControl>
                  <Input placeholder="smtp.gmail.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div>
          <FormField
            control={control}
            name="smtpPort"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Port</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    max={65535}
                    value={field.value}
                    onChange={(e) =>
                      field.onChange(Number(e.target.value) || 0)
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      <FormField
        control={control}
        name="smtpSecure"
        render={({ field }) => (
          <FormItem className="flex items-center gap-3 space-y-0 rounded-lg border p-3">
            <FormControl>
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            </FormControl>
            <FormLabel className="cursor-pointer font-normal">
              Gunakan SSL/TLS langsung (umumnya port 465)
            </FormLabel>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="smtpUsername"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Username SMTP</FormLabel>
            <FormControl>
              <Input
                placeholder="notifikasi@perusahaan.com"
                autoComplete="username"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="smtpPassword"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Password SMTP</FormLabel>
            <FormControl>
              <PasswordInput
                placeholder="Masukkan password SMTP / app password"
                autoComplete="new-password"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="smtpFromEmail"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email Pengirim (Opsional)</FormLabel>
            <FormControl>
              <Input
                type="email"
                placeholder="Kosongkan untuk pakai Username SMTP"
                autoComplete="email"
                value={field.value ?? ""}
                onChange={field.onChange}
              />
            </FormControl>
            <FormDescription className="text-xs">
              Default menggunakan Username SMTP jika dikosongkan.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="smtpFromName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Nama Pengirim (Opsional)</FormLabel>
            <FormControl>
              <Input
                placeholder="CRM Wika Beton"
                value={field.value ?? ""}
                onChange={field.onChange}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onTest}
          disabled={isTesting}
          className="w-full"
        >
          {isTesting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : isTested ? (
            <CheckCircle2 className="mr-2 h-4 w-4 text-green-600 dark:text-green-400" />
          ) : (
            <Send className="mr-2 h-4 w-4" />
          )}
          {isTesting
            ? "Mengirim email uji..."
            : isTested
              ? "Email uji berhasil dikirim"
              : "Kirim email uji"}
        </Button>
        <p className="mt-1.5 text-center text-xs text-muted-foreground">
          {isTested
            ? `Terkirim ke ${adminEmail || "email admin"}.`
            : `Email uji akan dikirim ke ${adminEmail || "email admin"}.`}
        </p>
      </div>
    </div>
  );
}
