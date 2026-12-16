import { describe, expect, it } from "vitest";
import {
  aggregateExpensesByCategory,
  buildSixMonthCashflow,
  calculateBudgetProgress,
  calculateMonthlySummary,
  calculatePercentageDelta,
  type FinanceTransactionInput,
} from "@/lib/finance";

const sampleTransactions: FinanceTransactionInput[] = [
  {
    type: "income",
    amount_cents: 500000,
    status: "paid",
    date: "2026-12-05",
    category_id: "cat-salary",
    categoryName: "Salário",
    categoryColor: "#16a34a",
  },
  {
    type: "expense",
    amount_cents: 120000,
    status: "paid",
    date: "2026-12-10",
    category_id: "cat-home",
    categoryName: "Moradia",
    categoryColor: "#7c3aed",
  },
  {
    type: "expense",
    amount_cents: 30000,
    status: "paid",
    date: "2026-12-11",
    category_id: "cat-food",
    categoryName: "Alimentação",
    categoryColor: "#ea580c",
  },
  {
    type: "expense",
    amount_cents: 50000,
    status: "pending",
    date: "2026-12-20",
    category_id: "cat-food",
    categoryName: "Alimentação",
    categoryColor: "#ea580c",
  },
  {
    type: "transfer",
    amount_cents: 100000,
    status: "paid",
    date: "2026-12-12",
    category_id: null,
  },
];

describe("finance rules", () => {
  it("calculates realized vs pending monthly summary ignoring transfers", () => {
    const summary = calculateMonthlySummary(sampleTransactions);
    expect(summary.incomeCents).toBe(500000);
    expect(summary.expenseCents).toBe(150000);
    expect(summary.balanceCents).toBe(350000);
    expect(summary.pendingExpenseCents).toBe(50000);
    expect(summary.pendingIncomeCents).toBe(0);
  });

  it("calculates percentage deltas safely", () => {
    expect(calculatePercentageDelta(150, 100)).toBe(50);
    expect(calculatePercentageDelta(75, 100)).toBe(-25);
    expect(calculatePercentageDelta(0, 0)).toBe(0);
    expect(calculatePercentageDelta(100, 0)).toBeNull();
  });

  it("evaluates budget progress thresholds (<75%, 75-99%, >=100%)", () => {
    const ok = calculateBudgetProgress(50000, 100000);
    expect(ok.status).toBe("normal");
    expect(ok.percent).toBe(50);

    const warn = calculateBudgetProgress(75000, 100000);
    expect(warn.status).toBe("warning");
    expect(warn.percent).toBe(75);

    const over = calculateBudgetProgress(120000, 100000);
    expect(over.status).toBe("exceeded");
    expect(over.clampedPercent).toBe(100);
    expect(over.remainingCents).toBe(-20000);
  });

  it("aggregates paid expenses by category sorted descending", () => {
    const slices = aggregateExpensesByCategory(sampleTransactions);
    expect(slices).toHaveLength(2);
    expect(slices[0].categoryId).toBe("cat-home");
    expect(slices[0].amountCents).toBe(120000);
    expect(slices[0].percentage).toBe(80);
    expect(slices[1].categoryId).toBe("cat-food");
    expect(slices[1].amountCents).toBe(30000);
    expect(slices[1].percentage).toBe(20);
  });

  it("builds 6-month cashflow series", () => {
    const series = buildSixMonthCashflow(sampleTransactions, 2026, 12);
    expect(series).toHaveLength(6);
    expect(series[5]).toEqual({
      key: "2026-12",
      label: "Dez/26",
      incomeCents: 500000,
      expenseCents: 150000,
    });
  });
});
