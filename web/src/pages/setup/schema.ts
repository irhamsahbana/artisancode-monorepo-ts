import { z } from "zod";

export const schema = z
  .object({
    token: z.string().trim().min(1, "Kode setup wajib diisi"),
    name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100),
    username: z.string().trim().min(3, "Username minimal 3 karakter").max(50),
    email: z.string().trim().email("Format email tidak valid"),
    password: z.string().min(6, "Password minimal 6 karakter").max(100),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak cocok",
  });

export type FormValues = z.infer<typeof schema>;

export const emptyValues: FormValues = {
  token: "",
  name: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
};
