import { Suspense } from "react";
import { TransactionsView } from "@/components/transactions/transactions-view";
import { Skeleton } from "@/components/ui/skeleton";
import { getMonthRange, parseYearMonthParams } from "@/lib/formatters";
import { requireUser } from "@/lib/queries/auth";
import type {
  Account,
  Category,
  TransactionWithRelations,
} from "@/types/database";

type RawSearchParams = Promise<{
  year?: string | string[];
  month?: string | string[];
  type?: string | string[];
  categoryId?: string | string[];
  accountId?: string | string[];
  status?: string | string[];
  q?: string | string[];
}>;

function firstParam(val?: string | string[]): string {
  if (!val) return "";
  return Array.isArray(val) ? (val[0] ?? "") : val;
}

async function TransactionsContent({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const params = await searchParams;
  const { year, month } = parseYearMonthParams(params.year, params.month);
  const { startDate, endDate } = getMonthRange(year, month);

  const typeFilter = firstParam(params.type);
  const categoryIdFilter = firstParam(params.categoryId);
  const accountIdFilter = firstParam(params.accountId);
  const statusFilter = firstParam(params.status);
  const qFilter = firstParam(params.q).trim();

  const { supabase, user } = await requireUser();

  let txQuery = supabase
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
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (
    typeFilter === "income" ||
    typeFilter === "expense" ||
    typeFilter === "transfer"
  ) {
    txQuery = txQuery.eq("type", typeFilter);
  }
  if (categoryIdFilter) {
    txQuery = txQuery.eq("category_id", categoryIdFilter);
  }
  if (accountIdFilter) {
    txQuery = txQuery.or(
      `account_id.eq.${accountIdFilter},destination_account_id.eq.${accountIdFilter}`
    );
  }
  if (statusFilter === "paid" || statusFilter === "pending") {
    txQuery = txQuery.eq("status", statusFilter);
  }
  if (qFilter) {
    txQuery = txQuery.ilike("description", `%${qFilter}%`);
  }

  const [
    { data: transactionsData },
    { data: accountsData },
    { data: categoriesData },
  ] = await Promise.all([
    txQuery,
    supabase
      .from("accounts")
      .select("*")
      .eq("user_id", user.id)
      .order("is_archived", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", user.id)
      .order("name", { ascending: true }),
  ]);

  return (
    <TransactionsView
      transactions={(transactionsData ?? []) as TransactionWithRelations[]}
      accounts={(accountsData ?? []) as Account[]}
      categories={(categoriesData ?? []) as Category[]}
      year={year}
      month={month}
      initialFilters={{
        type: typeFilter,
        categoryId: categoryIdFilter,
        accountId: accountIdFilter,
        status: statusFilter,
        q: qFilter,
      }}
    />
  );
}

export default function TransacoesPage({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-60" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <TransactionsContent searchParams={searchParams} />
    </Suspense>
  );
}
