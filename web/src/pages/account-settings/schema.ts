import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  email: z.email("Email tidak valid").min(1, "Email wajib diisi"),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export const profileInitial: ProfileValues = {
  name: "Admin",
  email: "admin@wika.co.id",
};
