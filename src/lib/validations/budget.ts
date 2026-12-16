import { z } from "zod";
import { parseCurrencyInputToCents } from "@/lib/formatters";

export const budgetSchema = z.object({
  categoryId: z.string().uuid("Selecione uma categoria de despesa válida."),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  limitCents: z.string().transform((val, ctx) => {
    const cents = parseCurrencyInputToCents(val);
    if (cents === null || cents <= 0) {
      ctx.addIssue({
        code: "custom",
        message: "Informe um limite mensal maior que zero.",
      });
      return z.NEVER;
    }
    return cents;
  }),
});
