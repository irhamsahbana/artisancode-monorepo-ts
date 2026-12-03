import { AppError } from "@artisancode/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Skeleton } from "@/components/ui/skeleton";
import { useHasPermission, useMe } from "@/hooks/use-auth";
import {
  useSystemMailSettings,
  useTestSystemMail,
  useUpdateSystemMail,
} from "@/hooks/use-system-mail";

const emailCheck = z.string().email();

const schema = z
  .object({
    host: z.string().trim().min(1, "Host SMTP wajib diisi"),
    port: z.number().int().min(1, "Port tidak valid").max(65535),
    secure: z.boolean(),
    username: z.string().trim().min(1, "Username SMTP wajib diisi"),
    password: z.string(),
    fromAddress: z
      .string()
      .trim()
      .email("Alamat email pengirim tidak valid")
      .optional()
      .or(z.literal("")),
    fromName: z.string().trim().max(100).optional(),
    testTo: z
      .string()
      .trim()
      .email("Alamat email uji tidak valid")
      .optional()
      .or(z.literal("")),
  })
  .refine(
    (v) =>
      Boolean(v.fromAddress?.trim()) ||
      emailCheck.safeParse(v.username).success,
    {
      path: ["fromAddress"],
      message: "Email pengirim wajib diisi jika username bukan alamat email",
    },
  );

type FormValues = z.infer<typeof schema>;

function snapshotOf(v: Partial<FormValues>) {
  return JSON.stringify({
    host: v.host ?? "",
    port: v.port ?? 465,
    secure: v.secure ?? true,
    username: v.username ?? "",
    password: v.password ?? "",
    fromAddress: v.fromAddress ?? "",
    fromName: v.fromName ?? "",
  });
}

export function SystemMailSettingsPage() {
  const { data: settings, isLoading } = useSystemMailSettings();
  const { data: me } = useMe();
  const canUpdate = useHasPermission("system_mail.update");
  const { mutate: updateMail, isPending: isSaving } = useUpdateSystemMail();
  const { mutate: testMail, isPending: isTesting } = useTestSystemMail();
  const [testedSnapshot, setTestedSnapshot] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      username: "",
      password: "",
      fromAddress: "",
      fromName: "CRM Wika Beton",
      testTo: "",
    },
  });

  useEffect(() => {
    if (!settings) return;
    form.reset({
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      username: settings.username,
      password: "",
      fromAddress: settings.fromAddress,
      fromName: settings.fromName ?? "",
      testTo: form.getValues("testTo") || me?.email || "",
    });
  }, [settings, me?.email, form]);

  const watched = useWatch({ control: form.control });
  const currentSnapshot = snapshotOf(watched);
  const isTested = testedSnapshot === currentSnapshot;

  async function handleTest() {
    const valid = await form.trigger([
      "host",
      "port",
      "secure",
      "username",
      "fromAddress",
      "fromName",
      "testTo",
    ]);
    if (!valid) return;

    const values = form.getValues();
    if (!values.password && !settings?.hasPassword) {
      form.setError("password", { message: "Password SMTP wajib diisi" });
      return;
    }

    const snap = snapshotOf(values);
    testMail(
      {
        host: values.host,
        port: values.port,
        secure: values.secure,
        username: values.username,
        password: values.password || undefined,
        fromAddress: values.fromAddress || undefined,
        fromName: values.fromName || undefined,
        to: values.testTo || me?.email || undefined,
      },
      {
        onSuccess: () => {
          setTestedSnapshot(snap);
          toast.success("Email uji berhasil dikirim.");
        },
        onError: (err) => {
          setTestedSnapshot(null);
          toast.error(
            err instanceof AppError ? err.message : "Gagal mengirim email uji.",
          );
        },
      },
    );
  }

  function onSubmit(values: FormValues) {
    if (!isTested) {
      toast.error("Uji pengiriman email terlebih dahulu sebelum menyimpan.");
      return;
    }
    if (!values.password && !settings?.hasPassword) {
      form.setError("password", { message: "Password SMTP wajib diisi" });
      return;
    }

    updateMail(
      {
        host: values.host,
        port: values.port,
        secure: values.secure,
        username: values.username,
        password: values.password || undefined,
        fromAddress: values.fromAddress || undefined,
        fromName: values.fromName || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Pengaturan email sistem berhasil disimpan.");
          form.setValue("password", "");
          setTestedSnapshot(null);
        },
        onError: (err) => {
          toast.error(
            err instanceof AppError
              ? err.message
              : "Gagal menyimpan pengaturan email.",
          );
        },
      },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email Sistem"
        description="Konfigurasi SMTP untuk notifikasi email otomatis."
      />
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2"
              >
                <FormField
                  control={form.control}
                  name="host"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Host SMTP</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="smtp.gmail.com"
                          disabled={!canUpdate}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="port"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Port</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          disabled={!canUpdate}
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
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username SMTP</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="notifikasi@perusahaan.com"
                          disabled={!canUpdate}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password SMTP</FormLabel>
                      <FormControl>
                        <PasswordInput
                          placeholder={
                            settings?.hasPassword
                              ? "Kosongkan untuk mempertahankan password tersimpan"
                              : "Masukkan password SMTP / app password"
                          }
                          autoComplete="new-password"
                          disabled={!canUpdate}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fromAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Pengirim</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="noreply@perusahaan.com"
                          disabled={!canUpdate}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Opsional jika username sudah berupa alamat email.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fromName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Pengirim</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="CRM Wika Beton"
                          disabled={!canUpdate}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="secure"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-3 space-y-0 sm:col-span-2">
                      <FormControl>
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-primary"
                          checked={field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                          disabled={!canUpdate}
                        />
                      </FormControl>
                      <FormLabel className="cursor-pointer font-normal">
                        Gunakan SSL/TLS langsung (umumnya port 465)
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="testTo"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Tujuan Email Uji</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder={me?.email || "tujuan@perusahaan.com"}
                          disabled={!canUpdate}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {canUpdate && (
                  <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTest}
                      disabled={isTesting || isSaving}
                    >
                      <MailCheck className="mr-1.5 h-4 w-4" />
                      {isTesting ? "Mengirim Uji..." : "Kirim Email Uji"}
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSaving || isTesting || !isTested}
                    >
                      <Save className="mr-1.5 h-4 w-4" />
                      {isSaving ? "Menyimpan..." : "Simpan Pengaturan"}
                    </Button>
                  </div>
                )}
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
