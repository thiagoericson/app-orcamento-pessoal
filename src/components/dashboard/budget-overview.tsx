import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateBudgetProgress } from "@/lib/finance";
import { formatCurrencyCents } from "@/lib/formatters";
import type { BudgetWithCategory } from "@/types/database";

interface BudgetOverviewProps {
  budgets: BudgetWithCategory[];
  spentByCategory: Record<string, number>;
  year: number;
  month: number;
}

export function BudgetOverview({
  budgets,
  spentByCategory,
  year,
  month,
}: BudgetOverviewProps) {
  const items = budgets
    .map((budget) => {
      const spent = spentByCategory[budget.category_id] ?? 0;
      const progress = calculateBudgetProgress(spent, budget.limit_cents);
      return { budget, progress };
    })
    .sort((a, b) => b.progress.percent - a.progress.percent)
    .slice(0, 5);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Progresso dos Orçamentos</CardTitle>
        <Link
          href={`/orcamentos?year=${year}&month=${month}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Ver todos
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nenhum orçamento configurado para este mês.{" "}
            <Link
              href={`/orcamentos?year=${year}&month=${month}`}
              className="font-medium text-primary hover:underline"
            >
              Definir metas
            </Link>
          </p>
        ) : (
          <div className="space-y-4">
            {items.map(({ budget, progress }) => {
              const barColor =
                progress.status === "exceeded"
                  ? "bg-destructive"
                  : progress.status === "warning"
                    ? "bg-amber-500"
                    : "bg-emerald-500";

              return (
                <div key={budget.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium">
                      {budget.category?.name ?? "Categoria"}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatCurrencyCents(progress.spentCents)} /{" "}
                        {formatCurrencyCents(progress.limitCents)}
                      </span>
                      <Badge
                        variant={
                          progress.status === "exceeded"
                            ? "destructive"
                            : progress.status === "warning"
                              ? "warning"
                              : "success"
                        }
                      >
                        {progress.percent}%
                      </Badge>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${progress.clampedPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
