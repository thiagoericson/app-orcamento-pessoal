import { Suspense } from "react";
import { BudgetOverview } from "@/components/dashboard/budget-overview";
import { CashflowChart } from "@/components/dashboard/cashflow-chart";
import { CategoryDonutChart } from "@/components/dashboard/category-donut-chart";
import { QuickTransactionButton } from "@/components/dashboard/quick-transaction-button";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { MonthSelector } from "@/components/layout/month-selector";
import { Skeleton } from "@/components/ui/skeleton";
import {
  aggregateExpensesByCategory,
  buildSixMonthCashflow,
  calculateMonthlySummary,
  type FinanceTransactionInput,
} from "@/lib/finance";
import {
  getLastNMonths,
  getMonthRange,
  getPreviousYearMonth,
  parseYearMonthParams,
} from "@/lib/formatters";
import { requireUser } from "@/lib/queries/auth";
import type {
  AccountWithBalance,
  BudgetWithCategory,
  Category,
  TransactionWithRelations,
} from "@/types/database";

type RawSearchParams = Promise<{
  year?: string | string[];
  month?: string | string[];
}>;

async function DashboardContent({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const params = await searchParams;
  const { year, month } = parseYearMonthParams(params.year, params.month);
  const prev = getPreviousYearMonth(year, month);

  const sixMonths = getLastNMonths(year, month, 6);
  const firstMonth = sixMonths[0];
  const { startDate: rangeStart } = getMonthRange(
    firstMonth.year,
    firstMonth.month
  );
  const { endDate: rangeEnd } = getMonthRange(year, month);

  const currentKey = `${year}-${String(month).padStart(2, "0")}`;
  const prevKey = `${prev.year}-${String(prev.month).padStart(2, "0")}`;

  const { supabase, user } = await requireUser();

  const [
    { data: accountsData },
    { data: categoriesData },
    { data: transactionsData },
    { data: budgetsData },
  ] = await Promise.all([
    supabase
      .from("account_balances")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
    supabase
      .from("transactions")
      .select(
        `
        *,
        account:accounts!transactions_account_id_fkey(id, name, type, color, icon),
        destination_account:accounts!transactions_destination_account_id_fkey(id, name, type, color, icon),
        category:categories(id, name, type, color, icon)
      `
      )
      .eq("user_id", user.id)
      .gte("date", rangeStart)
      .lte("date", rangeEnd)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("budgets")
      .select("*, category:categories(id, name, type, color, icon)")
      .eq("user_id", user.id)
      .eq("year", year)
      .eq("month", month),
  ]);

  const accounts = (accountsData ?? []) as AccountWithBalance[];
  const categories = (categoriesData ?? []) as Category[];
  const allTransactions = (transactionsData ??
    []) as TransactionWithRelations[];
  const budgets = (budgetsData ?? []) as BudgetWithCategory[];

  const totalBalanceCents = accounts.reduce(
    (sum, acc) => sum + Number(acc.current_balance_cents),
    0
  );

  const toFinanceInput = (
    tx: TransactionWithRelations
  ): FinanceTransactionInput => ({
    type: tx.type,
    amount_cents: Number(tx.amount_cents),
    status: tx.status,
    date: tx.date,
    category_id: tx.category_id,
    categoryName: tx.category?.name ?? null,
    categoryColor: tx.category?.color ?? null,
  });

  const currentTransactions = allTransactions.filter((t) =>
    t.date.startsWith(currentKey)
  );
  const previousTransactions = allTransactions.filter((t) =>
    t.date.startsWith(prevKey)
  );

  const currentInputs = currentTransactions.map(toFinanceInput);
  const previousInputs = previousTransactions.map(toFinanceInput);
  const allInputs = allTransactions.map(toFinanceInput);

  const currentSummary = calculateMonthlySummary(currentInputs);
  const previousSummary = calculateMonthlySummary(previousInputs);
  const cashflowData = buildSixMonthCashflow(allInputs, year, month);
  const categorySlices = aggregateExpensesByCategory(currentInputs);

  const spentByCategory: Record<string, number> = {};
  for (const slice of categorySlices) {
    spentByCategory[slice.categoryId] = slice.amountCents;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Visão geral das suas contas, fluxo de caixa e metas do mês.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthSelector />
          <QuickTransactionButton accounts={accounts} categories={categories} />
        </div>
      </div>

      <SummaryCards
        totalBalanceCents={totalBalanceCents}
        currentSummary={currentSummary}
        previousSummary={previousSummary}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <CashflowChart data={cashflowData} />
        <CategoryDonutChart slices={categorySlices} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BudgetOverview
          budgets={budgets}
          spentByCategory={spentByCategory}
          year={year}
          month={month}
        />
        <RecentTransactions
          transactions={currentTransactions}
          year={year}
          month={month}
        />
      </div>
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
