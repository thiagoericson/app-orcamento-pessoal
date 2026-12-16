import type { TransactionStatus, TransactionType } from "@/types/database";
import { getLastNMonths } from "./formatters";

export interface FinanceTransactionInput {
  type: TransactionType;
  amount_cents: number;
  status: TransactionStatus;
  date: string;
  category_id: string | null;
  categoryName?: string | null;
  categoryColor?: string | null;
}

export interface MonthlySummary {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  pendingIncomeCents: number;
  pendingExpenseCents: number;
}

export function calculateMonthlySummary(
  transactions: FinanceTransactionInput[]
): MonthlySummary {
  let incomeCents = 0;
  let expenseCents = 0;
  let pendingIncomeCents = 0;
  let pendingExpenseCents = 0;

  for (const tx of transactions) {
    if (tx.type === "income") {
      if (tx.status === "paid") {
        incomeCents += tx.amount_cents;
      } else {
        pendingIncomeCents += tx.amount_cents;
      }
    } else if (tx.type === "expense") {
      if (tx.status === "paid") {
        expenseCents += tx.amount_cents;
      } else {
        pendingExpenseCents += tx.amount_cents;
      }
    }
  }

  return {
    incomeCents,
    expenseCents,
    balanceCents: incomeCents - expenseCents,
    pendingIncomeCents,
    pendingExpenseCents,
  };
}

export function calculatePercentageDelta(
  current: number,
  previous: number
): number | null {
  if (previous === 0) {
    if (current === 0) return 0;
    return null;
  }
  return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(1));
}

export type BudgetAlertStatus = "normal" | "warning" | "exceeded";

export interface BudgetProgress {
  spentCents: number;
  limitCents: number;
  remainingCents: number;
  percent: number;
  clampedPercent: number;
  status: BudgetAlertStatus;
}

export function calculateBudgetProgress(
  spentCents: number,
  limitCents: number
): BudgetProgress {
  if (limitCents <= 0) {
    return {
      spentCents,
      limitCents,
      remainingCents: -spentCents,
      percent: spentCents > 0 ? 100 : 0,
      clampedPercent: spentCents > 0 ? 100 : 0,
      status: spentCents > 0 ? "exceeded" : "normal",
    };
  }

  const percent = Number(((spentCents / limitCents) * 100).toFixed(1));
  const clampedPercent = Math.min(100, Math.max(0, percent));

  let status: BudgetAlertStatus = "normal";
  if (percent >= 100) {
    status = "exceeded";
  } else if (percent >= 75) {
    status = "warning";
  }

  return {
    spentCents,
    limitCents,
    remainingCents: limitCents - spentCents,
    percent,
    clampedPercent,
    status,
  };
}

export interface CategoryExpenseSlice {
  categoryId: string;
  name: string;
  color: string;
  amountCents: number;
  percentage: number;
}

export function aggregateExpensesByCategory(
  transactions: FinanceTransactionInput[]
): CategoryExpenseSlice[] {
  const map = new Map<
    string,
    { categoryId: string; name: string; color: string; amountCents: number }
  >();
  let totalExpenseCents = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense" || tx.status !== "paid") continue;
    const categoryId = tx.category_id ?? "uncategorized";
    totalExpenseCents += tx.amount_cents;

    const existing = map.get(categoryId);
    if (existing) {
      existing.amountCents += tx.amount_cents;
    } else {
      map.set(categoryId, {
        categoryId,
        name: tx.categoryName || "Sem categoria",
        color: tx.categoryColor || "#64748b",
        amountCents: tx.amount_cents,
      });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.amountCents - a.amountCents)
    .map((item) => ({
      ...item,
      percentage:
        totalExpenseCents > 0
          ? Number(((item.amountCents / totalExpenseCents) * 100).toFixed(1))
          : 0,
    }));
}

export interface MonthlyCashflowPoint {
  key: string;
  label: string;
  incomeCents: number;
  expenseCents: number;
}

export function buildSixMonthCashflow(
  transactions: FinanceTransactionInput[],
  endYear: number,
  endMonth: number
): MonthlyCashflowPoint[] {
  const months = getLastNMonths(endYear, endMonth, 6);
  const byMonth = new Map<string, { incomeCents: number; expenseCents: number }>();

  for (const m of months) {
    byMonth.set(m.key, { incomeCents: 0, expenseCents: 0 });
  }

  for (const tx of transactions) {
    if (tx.status !== "paid") continue;
    if (tx.type !== "income" && tx.type !== "expense") continue;
    const key = tx.date.slice(0, 7);
    const bucket = byMonth.get(key);
    if (!bucket) continue;

    if (tx.type === "income") {
      bucket.incomeCents += tx.amount_cents;
    } else {
      bucket.expenseCents += tx.amount_cents;
    }
  }

  return months.map((m) => {
    const totals = byMonth.get(m.key) ?? { incomeCents: 0, expenseCents: 0 };
    return {
      key: m.key,
      label: m.shortLabel,
      incomeCents: totals.incomeCents,
      expenseCents: totals.expenseCents,
    };
  });
}
