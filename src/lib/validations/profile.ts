import { z } from "zod";

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Informe seu nome (mínimo 2 caracteres).")
    .max(80, "O nome pode ter no máximo 80 caracteres."),
  themePreference: z.enum(["light", "dark", "system"]),
});
