import { AppError } from "@artisancode/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { useCompleteSetup, useTestSetupMail } from "@/hooks/use-setup";

import {
  emptyValues,
  schema,
  step1Fields,
  step2Fields,
  type FormValues,
} from "./schema";
import { SetupFields } from "./setup-fields";
import { SetupMailFields } from "./setup-mail-fields";

export function Setup() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [testedSnapshot, setTestedSnapshot] = useState<string | null>(null);

  const { mutate: doSetup, isPending: isCompleting } = useCompleteSetup();
  const { mutateAsync: doTestMail, isPending: isTesting } = useTestSetupMail();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  const [
    adminEmail,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUsername,
    smtpPassword,
    smtpFromEmail,
    smtpFromName,
  ] = useWatch({
    control: form.control,
    name: [
      "email",
      "smtpHost",
      "smtpPort",
      "smtpSecure",
      "smtpUsername",
      "smtpPassword",
      "smtpFromEmail",
      "smtpFromName",
    ],
  });

  const currentSmtpKey = JSON.stringify({
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUsername,
    smtpPassword,
    smtpFromEmail: smtpFromEmail || "",
    smtpFromName: smtpFromName || "",
  });

  const isTested = testedSnapshot !== null && testedSnapshot === currentSmtpKey;

  async function handleNextStep() {
    const valid = await form.trigger(
      step1Fields as unknown as (keyof FormValues)[],
    );
    if (form.getValues("password") !== form.getValues("confirmPassword")) {
      form.setError("confirmPassword", {
        message: "Konfirmasi password tidak cocok",
      });
      return;
    }
    if (valid) {
      setStep(2);
    }
  }

  async function handleTestMail() {
    const valid = await form.trigger(
      step2Fields as unknown as (keyof FormValues)[],
    );
    if (!valid) return;

    const values = form.getValues();
    try {
      await doTestMail({
        token: values.token,
        email: values.email,
        smtpHost: values.smtpHost,
        smtpPort: values.smtpPort,
        smtpSecure: values.smtpSecure,
        smtpUsername: values.smtpUsername,
        smtpPassword: values.smtpPassword,
        smtpFromEmail: values.smtpFromEmail || undefined,
        smtpFromName: values.smtpFromName || undefined,
      });
      setTestedSnapshot(currentSmtpKey);
      toast.success("Email uji berhasil dikirim.");
    } catch (error) {
      setTestedSnapshot(null);
      toast.error(
        error instanceof Error ? error.message : "Gagal mengirim email uji.",
      );
    }
  }

  function onSubmit(values: FormValues) {
    if (!isTested) {
      toast.error("Kirim email uji terlebih dahulu sebelum menyelesaikan setup.");
      return;
    }

    doSetup(
      {
        token: values.token,
        name: values.name,
        email: values.email,
        password: values.password,
        smtpHost: values.smtpHost,
        smtpPort: values.smtpPort,
        smtpSecure: values.smtpSecure,
        smtpUsername: values.smtpUsername,
        smtpPassword: values.smtpPassword,
        smtpFromEmail: values.smtpFromEmail || undefined,
        smtpFromName: values.smtpFromName || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Pengaturan awal selesai.");
          navigate("/dashboard", { replace: true });
        },
        onError: (error) => {
          if (error instanceof AppError) {
            if (error.httpCode === 401) {
              toast.error("Kode setup tidak valid.");
            } else if (error.httpCode === 409) {
              toast.error("Setup sudah pernah diselesaikan.");
              navigate("/login", { replace: true });
            } else {
              toast.error(error.message || "Gagal menyelesaikan setup.");
            }
          } else {
            toast.error(
              error instanceof Error
                ? error.message
                : "Gagal menyelesaikan setup.",
            );
          }
        },
      },
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Pengaturan Awal</CardTitle>
          <CardDescription>
            {step === 1
              ? "Buat akun administrator pertama untuk CRM Wika"
              : "Konfigurasi Email Sistem (SMTP) sebelum menggunakan aplikasi"}
          </CardDescription>
          <div className="flex justify-center gap-2 pt-2">
            <span
              className={`h-2 w-8 rounded-full transition-colors ${
                step === 1 ? "bg-primary" : "bg-primary/40"
              }`}
            />
            <span
              className={`h-2 w-8 rounded-full transition-colors ${
                step === 2 ? "bg-primary" : "bg-muted"
              }`}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
              {step === 1 ? (
                <>
                  <SetupFields control={form.control} />
                  <Button
                    type="button"
                    className="mt-1 w-full"
                    onClick={handleNextStep}
                  >
                    Lanjut
                  </Button>
                </>
              ) : (
                <>
                  <SetupMailFields
                    control={form.control}
                    adminEmail={adminEmail}
                    isTesting={isTesting}
                    isTested={isTested}
                    onTest={handleTestMail}
                  />
                  <div className="flex gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      disabled={isCompleting || isTesting}
                      onClick={() => setStep(1)}
                    >
                      Kembali
                    </Button>
                    <Button
                      type="submit"
                      className="flex-[2]"
                      disabled={!isTested || isCompleting || isTesting}
                    >
                      {isCompleting ? "Menyimpan..." : "Selesai"}
                    </Button>
                  </div>
                </>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
