import { DEFAULT_COUNTRY_CODE } from "@artisancode/phone";
import { z } from "zod";

export const userSchema = z.object({
  name: z.string().min(3, "Nama minimal 3 karakter"),
  email: z.email("Email tidak valid"),
  phone: z.string().min(1, "Nomor telepon wajib diisi"),
  countryCode: z.string().min(1, "Kode negara wajib dipilih"),
  roleId: z.string().min(1, "Role wajib dipilih"),
  status: z.enum(["active", "inactive", "invited"]),
});

export type UserFormValues = z.infer<typeof userSchema>;

export const defaultUserValues: UserFormValues = {
  name: "",
  email: "",
  phone: "",
  countryCode: DEFAULT_COUNTRY_CODE,
  roleId: "",
  status: "active",
};
