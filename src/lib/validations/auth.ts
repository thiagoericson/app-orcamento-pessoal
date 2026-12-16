import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
  password: z
    .string()
    .min(6, "A senha deve ter pelo menos 6 caracteres.")
    .max(128, "A senha é muito longa."),
});

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Informe seu nome (mínimo 2 caracteres).")
      .max(80, "O nome pode ter no máximo 80 caracteres."),
    email: z.string().trim().email("Informe um e-mail válido."),
    password: z
      .string()
      .min(6, "A senha deve ter pelo menos 6 caracteres.")
      .max(128, "A senha é muito longa."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
});

export const updatePasswordSchema = z
  .object({
    password: z
      .string()
      .min(6, "A nova senha deve ter pelo menos 6 caracteres.")
      .max(128, "A senha é muito longa."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });
