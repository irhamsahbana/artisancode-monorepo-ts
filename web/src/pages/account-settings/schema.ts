import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100),
});

export type ProfileValues = z.infer<typeof profileSchema>;
