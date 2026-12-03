import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe, useUpdateAccount } from "@/hooks/use-auth";

import { EmailChangeDialog } from "./email-change-dialog";
import { profileSchema, type ProfileValues } from "./schema";

export function ProfileForm() {
  const { data: me, isLoading, isError } = useMe();
  const { mutate: saveAccount, isPending: isSaving } = useUpdateAccount();
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "" },
  });

  useEffect(() => {
    if (me) {
      form.reset({ name: me.name });
    }
  }, [me, form]);

  function onSubmit(values: ProfileValues) {
    saveAccount(
      { name: values.name },
      {
        onSuccess: () => {
          toast.success("Profil akun berhasil diperbarui.");
        },
        onError: (err) => {
          toast.error(
            err instanceof Error
              ? err.message
              : "Gagal memperbarui profil akun.",
          );
        },
      },
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informasi Akun</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : isError || !me ? (
            <p className="text-sm text-destructive">
              Gagal memuat informasi akun.
            </p>
          ) : (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama</FormLabel>
                      <FormControl>
                        <Input disabled={isSaving} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-2">
                  <Label htmlFor="account-email">Email</Label>
                  <div className="flex gap-2">
                    <Input
                      id="account-email"
                      type="email"
                      value={me.email}
                      readOnly
                      disabled
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEmailDialogOpen(true)}
                    >
                      Ubah email
                    </Button>
                  </div>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Menyimpan..." : "Simpan"}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>

      {me && (
        <EmailChangeDialog
          open={emailDialogOpen}
          onOpenChange={setEmailDialogOpen}
          currentEmail={me.email}
        />
      )}
    </>
  );
}
