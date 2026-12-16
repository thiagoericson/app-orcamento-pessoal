import {
  ArrowDownCircle,
  ArrowUpCircle,
  Scale,
  Wallet,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { calculatePercentageDelta, type MonthlySummary } from "@/lib/finance";
import { formatCurrencyCents } from "@/lib/formatters";

interface SummaryCardsProps {
  totalBalanceCents: number;
  currentSummary: MonthlySummary;
  previousSummary: MonthlySummary;
}

function DeltaBadge({
  delta,
  invertColors = false,
}: {
  delta: number | null;
  invertColors?: boolean;
}) {
  if (delta === null) {
    return (
      <span className="text-xs text-muted-foreground">
        Sem base no mês anterior
      </span>
    );
  }

  const isPositive = delta > 0;
  const isNegative = delta < 0;
  const good = invertColors ? isNegative : isPositive;
  const bad = invertColors ? isPositive : isNegative;

  const colorClass = good
    ? "text-emerald-600 dark:text-emerald-400"
    : bad
      ? "text-rose-600 dark:text-rose-400"
      : "text-muted-foreground";

  const sign = delta > 0 ? "+" : "";

  return (
    <span className={`text-xs font-medium ${colorClass}`}>
      {sign}
      {delta}% vs. mês anterior
    </span>
  );
}

export function SummaryCards({
  totalBalanceCents,
  currentSummary,
  previousSummary,
}: SummaryCardsProps) {
  const incomeDelta = calculatePercentageDelta(
    currentSummary.incomeCents,
    previousSummary.incomeCents
  );
  const expenseDelta = calculatePercentageDelta(
    currentSummary.expenseCents,
    previousSummary.expenseCents
  );
  const balanceDelta = calculatePercentageDelta(
    currentSummary.balanceCents,
    previousSummary.balanceCents
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Saldo Consolidado
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-2 text-2xl font-bold tracking-tight ${
              totalBalanceCents < 0 ? "text-destructive" : "text-foreground"
            }`}
          >
            {formatCurrencyCents(totalBalanceCents)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Soma de todas as contas ativas
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Receitas do Mês
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <ArrowUpCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatCurrencyCents(currentSummary.incomeCents)}
          </p>
          <div className="mt-1 flex flex-col gap-0.5">
            <DeltaBadge delta={incomeDelta} />
            {currentSummary.pendingIncomeCents > 0 && (
              <span className="text-[11px] text-muted-foreground">
                + {formatCurrencyCents(currentSummary.pendingIncomeCents)} pendente
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Despesas do Mês
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
              <ArrowDownCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
            {formatCurrencyCents(currentSummary.expenseCents)}
          </p>
          <div className="mt-1 flex flex-col gap-0.5">
            <DeltaBadge delta={expenseDelta} invertColors />
            {currentSummary.pendingExpenseCents > 0 && (
              <span className="text-[11px] text-muted-foreground">
                + {formatCurrencyCents(currentSummary.pendingExpenseCents)} pendente
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Balanço do Mês
            </p>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <Scale className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-2 text-2xl font-bold tracking-tight ${
              currentSummary.balanceCents < 0
                ? "text-destructive"
                : "text-foreground"
            }`}
          >
            {formatCurrencyCents(currentSummary.balanceCents)}
          </p>
          <div className="mt-1">
            <DeltaBadge delta={balanceDelta} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
