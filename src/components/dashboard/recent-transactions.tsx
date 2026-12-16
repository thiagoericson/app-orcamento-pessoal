import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrencyCents, formatDateBr } from "@/lib/formatters";
import type { TransactionWithRelations } from "@/types/database";

interface RecentTransactionsProps {
  transactions: TransactionWithRelations[];
  year: number;
  month: number;
}

export function RecentTransactions({
  transactions,
  year,
  month,
}: RecentTransactionsProps) {
  const recent = transactions.slice(0, 6);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Últimas Transações</CardTitle>
        <Link
          href={`/transacoes?year=${year}&month=${month}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Ver todas
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {recent.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nenhuma transação registrada neste mês.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {recent.map((tx) => {
              const amountColor =
                tx.type === "income"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : tx.type === "expense"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-sky-600 dark:text-sky-400";
              const prefix =
                tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {tx.description}
                      </p>
                      {tx.status === "pending" && (
                        <Badge variant="warning">Pendente</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDateBr(tx.date)} ·{" "}
                      {tx.type === "transfer"
                        ? `${tx.account?.name ?? "?"} → ${tx.destination_account?.name ?? "?"}`
                        : `${tx.category?.name ?? "Sem categoria"} · ${tx.account?.name ?? ""}`}
                    </p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold ${amountColor}`}>
                    {prefix}
                    {formatCurrencyCents(tx.amount_cents)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
