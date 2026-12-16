import { z } from "zod";
import { parseCurrencyInputToCents } from "@/lib/formatters";

export const accountTypeSchema = z.enum([
  "checking",
  "wallet",
  "savings",
  "credit_card",
  "other",
]);

export const accountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome da conta.")
    .max(80, "O nome pode ter no máximo 80 caracteres."),
  type: accountTypeSchema,
  initialBalanceCents: z
    .string()
    .transform((val, ctx) => {
      const cents = parseCurrencyInputToCents(val);
      if (cents === null) {
        ctx.addIssue({
          code: "custom",
          message: "Informe um saldo inicial válido (ex.: 0,00).",
        });
        return z.NEVER;
      }
      return cents;
    }),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.")
    .default("#0f766e"),
  icon: z.string().trim().min(1).max(40).default("wallet"),
});
