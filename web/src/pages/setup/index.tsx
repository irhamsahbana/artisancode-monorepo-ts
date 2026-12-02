import { AppError } from "@artisancode/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { useCompleteSetup } from "@/hooks/use-setup";

import { emptyValues, schema, type FormValues } from "./schema";
import { SetupFields } from "./setup-fields";

export function Setup() {
  const navigate = useNavigate();
  const { mutate: doSetup, isPending } = useCompleteSetup();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues,
  });

  function onSubmit(values: FormValues) {
    doSetup(
      {
        token: values.token,
        name: values.name,
        username: values.username,
        email: values.email,
        password: values.password,
      },
      {
        onSuccess: () => {
          toast.success("Akun administrator berhasil dibuat.");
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
            Buat akun administrator pertama untuk CRM Wika
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid gap-4"
            >
              <SetupFields control={form.control} />
              <Button
                type="submit"
                className="mt-1 w-full"
                disabled={isPending}
              >
                {isPending ? "Menyimpan..." : "Buat Akun Admin"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
