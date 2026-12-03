import { z } from "zod";

export const step1Fields = [
  "token",
  "name",
  "email",
  "password",
  "confirmPassword",
] as const;

export const step2Fields = [
  "smtpHost",
  "smtpPort",
  "smtpSecure",
  "smtpUsername",
  "smtpPassword",
  "smtpFromEmail",
  "smtpFromName",
] as const;

/** Mails go out From the sender email, else the username, which then must itself be an address. */
export function hasSenderAddress(
  fromEmail: string | undefined,
  username: string,
): boolean {
  return (
    Boolean(fromEmail?.trim()) ||
    z.string().email().safeParse(username.trim()).success
  );
}

export const schema = z
  .object({
    token: z.string().trim().min(1, "Kode setup wajib diisi"),
    name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100),
    email: z.string().trim().email("Format email tidak valid"),
    password: z.string().min(6, "Password minimal 6 karakter").max(100),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
    smtpHost: z.string().trim().min(1, "Host SMTP wajib diisi"),
    smtpPort: z.number().int().min(1, "Port tidak valid").max(65535),
    smtpSecure: z.boolean(),
    smtpUsername: z.string().trim().min(1, "Username SMTP wajib diisi"),
    smtpPassword: z.string().min(1, "Password SMTP wajib diisi"),
    smtpFromEmail: z
      .string()
      .trim()
      .email("Alamat email pengirim tidak valid")
      .optional()
      .or(z.literal("")),
    smtpFromName: z.string().trim().max(100).optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak cocok",
  })
  .refine((v) => hasSenderAddress(v.smtpFromEmail, v.smtpUsername), {
    path: ["smtpFromEmail"],
    message: "Email pengirim wajib diisi jika username bukan alamat email",
  });

export type FormValues = z.infer<typeof schema>;

export const emptyValues: FormValues = {
  token: "",
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  smtpHost: "smtp.gmail.com",
  smtpPort: 465,
  smtpSecure: true,
  smtpUsername: "",
  smtpPassword: "",
  smtpFromEmail: "",
  smtpFromName: "",
};
