import { AppError } from "@artisancode/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/ui/otp-input";
import { useRequestLoginCode, useVerifyLoginCode } from "@/hooks/use-auth";

const emailSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
});

type EmailFormValues = z.infer<typeof emailSchema>;

function getCooldownSeconds(error: unknown): number | null {
  if (!(error instanceof AppError) || error.httpCode !== 429) return null;
  const raw = (error as { data?: { retry_after_seconds?: unknown } }).data
    ?.retry_after_seconds;
  return typeof raw === "number" && raw > 0 ? raw : null;
}

export function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const { mutateAsync: doRequestCode, isPending: isRequesting } =
    useRequestLoginCode();
  const { mutateAsync: doVerifyCode, isPending: isVerifying } =
    useVerifyLoginCode();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const form = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: initialEmail },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  async function onRequestCode(values: EmailFormValues) {
    try {
      const res = await doRequestCode({ email: values.email });
      setEmail(values.email);
      setCode("");
      setCooldown(res.retryAfterSeconds || 60);
      setStep("code");
    } catch (error) {
      const wait = getCooldownSeconds(error);
      if (wait) {
        setEmail(values.email);
        setCode("");
        setCooldown(wait);
        setStep("code");
      } else if (error instanceof AppError && error.httpCode === 429) {
        toast.error("Terlalu banyak percobaan. Coba lagi sebentar.");
      } else {
        toast.error(
          error instanceof Error ? error.message : "Gagal mengirim kode masuk.",
        );
      }
    }
  }

  async function handleVerify(codeToVerify: string) {
    if (codeToVerify.length !== 6 || isVerifying) return;
    try {
      await doVerifyCode({ email, code: codeToVerify });
      navigate("/dashboard");
    } catch (error) {
      if (error instanceof AppError) {
        if (error.httpCode === 429) {
          toast.error("Terlalu banyak percobaan. Coba lagi sebentar.");
        } else {
          toast.error(
            error.message || "Kode verifikasi tidak valid atau kedaluwarsa.",
          );
        }
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : "Kode verifikasi tidak valid atau kedaluwarsa.",
        );
      }
    }
  }

  async function handleResend() {
    if (cooldown > 0 || isRequesting) return;
    try {
      const res = await doRequestCode({ email });
      setCooldown(res.retryAfterSeconds || 60);
      toast.success("Kode masuk baru telah dikirim.");
    } catch (error) {
      if (error instanceof AppError && error.httpCode === 429) {
        toast.error(
          error.message || "Tunggu sebentar sebelum meminta kode baru.",
        );
      } else {
        toast.error(
          error instanceof Error ? error.message : "Gagal mengirim ulang kode.",
        );
      }
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-muted/40 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">CRM Wika Beton</CardTitle>
          <CardDescription>
            {step === "email"
              ? "Masukkan email Anda untuk menerima kode masuk"
              : "Masukkan 6 digit kode verifikasi yang dikirim ke email Anda"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === "email" ? (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onRequestCode)}
                className="grid gap-4"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="nama@email.com"
                          autoComplete="email"
                          autoFocus
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="mt-1 w-full"
                  disabled={isRequesting}
                >
                  {isRequesting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Mengirim kode...
                    </>
                  ) : (
                    <>
                      <Mail className="mr-2 h-4 w-4" />
                      Kirim kode masuk
                    </>
                  )}
                </Button>
              </form>
            </Form>
          ) : (
            <div className="space-y-5">
              <div className="text-center text-sm text-muted-foreground">
                Kode dikirim ke{" "}
                <span className="font-semibold text-foreground">{email}</span>
              </div>

              <OtpInput
                value={code}
                onChange={setCode}
                onComplete={handleVerify}
                disabled={isVerifying}
                autoFocus
              />

              <Button
                type="button"
                className="w-full"
                onClick={() => handleVerify(code)}
                disabled={code.length !== 6 || isVerifying}
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Memverifikasi...
                  </>
                ) : (
                  "Verifikasi & Masuk"
                )}
              </Button>

              <div className="flex flex-col items-center gap-2 pt-1 text-center text-xs">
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

                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => {
                    setStep("email");
                    setCode("");
                  }}
                  className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="mr-1 h-3 w-3" />
                  Ganti email
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
