import { z } from "zod";
import { parseCurrencyInputToCents } from "@/lib/formatters";

export const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    amountCents: z.string().transform((val, ctx) => {
      const cents = parseCurrencyInputToCents(val);
      if (cents === null || cents <= 0) {
        ctx.addIssue({
          code: "custom",
          message: "Informe um valor maior que zero.",
        });
        return z.NEVER;
      }
      return cents;
    }),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida (AAAA-MM-DD)."),
    description: z
      .string()
      .trim()
      .min(1, "Informe a descrição da transação.")
      .max(160, "A descrição pode ter no máximo 160 caracteres."),
    notes: z
      .string()
      .trim()
      .max(500, "Observações podem ter no máximo 500 caracteres.")
      .optional()
      .nullable(),
    status: z.enum(["paid", "pending"]),
    accountId: z.string().uuid("Selecione uma conta válida."),
    destinationAccountId: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() ? v.trim() : null)),
    categoryId: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() ? v.trim() : null)),
  })
  .superRefine((data, ctx) => {
    if (data.type === "transfer") {
      if (!data.destinationAccountId) {
        ctx.addIssue({
          code: "custom",
          path: ["destinationAccountId"],
          message: "Selecione a conta de destino.",
        });
      } else if (data.destinationAccountId === data.accountId) {
        ctx.addIssue({
          code: "custom",
          path: ["destinationAccountId"],
          message: "A conta de destino deve ser diferente da conta de origem.",
        });
      }
    } else if (!data.categoryId) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryId"],
        message: "Selecione uma categoria.",
      });
    }
  });
