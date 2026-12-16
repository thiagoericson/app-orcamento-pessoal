import { Suspense } from "react";
import { BudgetsView } from "@/components/budgets/budgets-view";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthRange, parseYearMonthParams } from "@/lib/formatters";
import { requireUser } from "@/lib/queries/auth";
import type { BudgetWithCategory, Category } from "@/types/database";

type RawSearchParams = Promise<{
  year?: string | string[];
  month?: string | string[];
}>;

async function BudgetsContent({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const params = await searchParams;
  const { year, month } = parseYearMonthParams(params.year, params.month);
  const { startDate, endDate } = getMonthRange(year, month);

  const { supabase, user } = await requireUser();

  const [{ data: budgetsData }, { data: txData }, { data: categoriesData }] =
    await Promise.all([
      supabase
        .from("budgets")
        .select("*, category:categories(id, name, type, color, icon)")
        .eq("user_id", user.id)
        .eq("year", year)
        .eq("month", month)
        .order("created_at", { ascending: true }),
      supabase
        .from("transactions")
        .select("category_id, amount_cents")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .eq("status", "paid")
        .gte("date", startDate)
        .lte("date", endDate),
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .order("name", { ascending: true }),
    ]);

  const spentByCategory: Record<string, number> = {};
  for (const row of txData ?? []) {
    if (row.category_id) {
      spentByCategory[row.category_id] =
        (spentByCategory[row.category_id] ?? 0) + Number(row.amount_cents);
    }
  }

  return (
    <BudgetsView
      year={year}
      month={month}
      budgets={(budgetsData ?? []) as BudgetWithCategory[]}
      spentByCategory={spentByCategory}
      expenseCategories={(categoriesData ?? []) as Category[]}
    />
  );
}

export default function OrcamentosPage({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-60" />
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        </div>
      }
    >
      <BudgetsContent searchParams={searchParams} />
    </Suspense>
  );
}
