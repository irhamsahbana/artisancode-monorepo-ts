import { DEFAULT_COUNTRY_CODE, localPhoneDigits } from "@artisancode/phone";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useHasPermission } from "@/hooks/use-auth";
import { useRoles } from "@/hooks/use-roles";
import { useCreateUser, useUpdateUser } from "@/hooks/use-users";

import {
  defaultUserValues,
  type UserFormValues,
  userSchema,
} from "./user-schema";

import type { UserAccount } from "@artisancode/api-types";

export function useUserForm(
  open: boolean,
  editing: UserAccount | null,
  onSuccess: () => void,
) {
  const { data: rolesData } = useRoles();
  const roles = rolesData?.items ?? [];
  const { mutate: create, isPending: isCreating } = useCreateUser();
  const { mutate: update, isPending: isUpdating } = useUpdateUser();
  const isEditing = !!editing;
  const canSubmit = useHasPermission(
    isEditing ? "users.update" : "users.create",
  );

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: defaultUserValues,
  });

  useEffect(() => {
    if (open) {
      form.reset(
        editing
          ? {
              name: editing.name,
              email: editing.email,
              phone: editing.phone,
              countryCode: editing.countryCode || DEFAULT_COUNTRY_CODE,
              roleId: editing.roleId,
              status: editing.status,
            }
          : defaultUserValues,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  function onSubmit(values: UserFormValues) {
    if (editing) {
      update(
        {
          id: editing.id,
          name: values.name,
          email: values.email,
          phone: localPhoneDigits(values.phone),
          country_code: values.countryCode,
          role_id: values.roleId,
          ...(values.status !== "invited" ? { status: values.status } : {}),
        },
        {
          onSuccess: () => {
            toast.success("Pengguna diperbarui.");
            onSuccess();
          },
          onError: (err) => toast.error(err.message),
        },
      );
      return;
    }

    create(
      {
        name: values.name,
        email: values.email,
        phone: localPhoneDigits(values.phone),
        country_code: values.countryCode,
        role_id: values.roleId,
      },
      {
        onSuccess: (res) => {
          if (res.inviteSent === false) {
            toast.warning("Undangan gagal dikirim, kirim ulang");
          } else {
            toast.success("Pengguna diundang. Email undangan telah dikirim.");
          }
          onSuccess();
        },
        onError: (err) => toast.error(err.message),
      },
    );
  }

  return {
    form,
    roles,
    isEditing,
    canSubmit,
    isSaving: isCreating || isUpdating,
    onSubmit: form.handleSubmit(onSubmit),
  };
}
