import { describe, expect, it } from "vitest";
import { accountSchema } from "@/lib/validations/account";
import { budgetSchema } from "@/lib/validations/budget";
import { transactionSchema } from "@/lib/validations/transaction";

const ACC_1 = "11111111-1111-4111-8111-111111111111";
const ACC_2 = "22222222-2222-4222-8222-222222222222";
const CAT_1 = "33333333-3333-4333-8333-333333333333";

describe("zod validations", () => {
  it("validates account initial balance in BRL", () => {
    const ok = accountSchema.safeParse({
      name: "Nubank",
      type: "checking",
      initialBalanceCents: "1.500,25",
      color: "#7c3aed",
      icon: "landmark",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.initialBalanceCents).toBe(150025);
    }
  });

  it("enforces transfer rules on transactions", () => {
    const sameAccount = transactionSchema.safeParse({
      type: "transfer",
      amountCents: "100,00",
      date: "2026-12-15",
      description: "Transferência",
      status: "paid",
      accountId: ACC_1,
      destinationAccountId: ACC_1,
      categoryId: null,
    });
    expect(sameAccount.success).toBe(false);

    const validTransfer = transactionSchema.safeParse({
      type: "transfer",
      amountCents: "250,00",
      date: "2026-12-15",
      description: "Reserva",
      status: "paid",
      accountId: ACC_1,
      destinationAccountId: ACC_2,
      categoryId: null,
    });
    expect(validTransfer.success).toBe(true);
  });

  it("requires category on expense and income transactions", () => {
    const missingCategory = transactionSchema.safeParse({
      type: "expense",
      amountCents: "50,00",
      date: "2026-12-15",
      description: "Café",
      status: "paid",
      accountId: ACC_1,
      categoryId: null,
    });
    expect(missingCategory.success).toBe(false);

    const validExpense = transactionSchema.safeParse({
      type: "expense",
      amountCents: "50,00",
      date: "2026-12-15",
      description: "Café",
      status: "paid",
      accountId: ACC_1,
      categoryId: CAT_1,
    });
    expect(validExpense.success).toBe(true);
  });

  it("validates positive budget limits", () => {
    const zeroBudget = budgetSchema.safeParse({
      categoryId: CAT_1,
      year: 2026,
      month: 12,
      limitCents: "0,00",
    });
    expect(zeroBudget.success).toBe(false);

    const okBudget = budgetSchema.safeParse({
      categoryId: CAT_1,
      year: 2026,
      month: 12,
      limitCents: "800,00",
    });
    expect(okBudget.success).toBe(true);
    if (okBudget.success) {
      expect(okBudget.data.limitCents).toBe(80000);
    }
  });
});
