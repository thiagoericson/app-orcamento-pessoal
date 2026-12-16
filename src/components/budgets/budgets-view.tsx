"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Copy,
  Pencil,
  PieChart,
  Plus,
  Trash2,
} from "lucide-react";
import {
  copyPreviousMonthBudgetsAction,
  deleteBudgetAction,
} from "@/actions/budgets";
import { MonthSelector } from "@/components/layout/month-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { calculateBudgetProgress } from "@/lib/finance";
import { formatCurrencyCents } from "@/lib/formatters";
import { DynamicIcon } from "@/lib/icons";
import type { BudgetWithCategory, Category } from "@/types/database";
import { BudgetFormDialog } from "./budget-form-dialog";

interface BudgetsViewProps {
  year: number;
  month: number;
  budgets: BudgetWithCategory[];
  spentByCategory: Record<string, number>;
  expenseCategories: Category[];
}

export function BudgetsView({
  year,
  month,
  budgets,
  spentByCategory,
  expenseCategories,
}: BudgetsViewProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] =
    useState<BudgetWithCategory | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalLimitCents = budgets.reduce((sum, b) => sum + b.limit_cents, 0);
  const totalSpentCents = budgets.reduce(
    (sum, b) => sum + (spentByCategory[b.category_id] ?? 0),
    0
  );
  const overallProgress = calculateBudgetProgress(
    totalSpentCents,
    totalLimitCents
  );

  function handleCopyPrevious() {
    startTransition(async () => {
      const result = await copyPreviousMonthBudgetsAction(year, month);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success);
      }
    });
  }

  function handleDelete(budget: BudgetWithCategory) {
    const label = budget.category?.name ?? "esta categoria";
    if (!window.confirm(`Remover o orçamento de "${label}"?`)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteBudgetAction(budget.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Orçamentos Mensais
          </h1>
          <p className="text-sm text-muted-foreground">
            Defina tetos de gasto por categoria e acompanhe alertas em tempo
            real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MonthSelector />
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={handleCopyPrevious}
          >
            <Copy className="h-4 w-4" />
            Copiar mês anterior
          </Button>
          <Button
            type="button"
            disabled={expenseCategories.length === 0}
            onClick={() => {
              setEditingBudget(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Novo orçamento
          </Button>
        </div>
      </div>

      {budgets.length > 0 && (
        <Card>
          <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Total Orçado</p>
              <p className="text-xl font-bold">
                {formatCurrencyCents(totalLimitCents)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Total Gasto (nas categorias orçadas)
              </p>
              <p className="text-xl font-bold">
                {formatCurrencyCents(totalSpentCents)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                {overallProgress.remainingCents >= 0
                  ? "Disponível"
                  : "Excedido"}
              </p>
              <p
                className={`text-xl font-bold ${
                  overallProgress.remainingCents < 0
                    ? "text-destructive"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {formatCurrencyCents(Math.abs(overallProgress.remainingCents))}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {budgets.length === 0 ? (
        <EmptyState
          icon={<PieChart className="h-6 w-6" />}
          title="Nenhum orçamento definido para este mês"
          description="Crie limites mensais por categoria de despesa ou copie suas metas do mês anterior."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={handleCopyPrevious}
              >
                <Copy className="h-4 w-4" />
                Copiar mês anterior
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setEditingBudget(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Definir orçamento
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((budget) => {
            const spent = spentByCategory[budget.category_id] ?? 0;
            const progress = calculateBudgetProgress(spent, budget.limit_cents);

            const barColor =
              progress.status === "exceeded"
                ? "bg-destructive"
                : progress.status === "warning"
                  ? "bg-amber-500"
                  : "bg-emerald-500";

            return (
              <Card key={budget.id}>
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                      style={{
                        backgroundColor: budget.category?.color ?? "#64748b",
                      }}
                    >
                      <DynamicIcon
                        name={budget.category?.icon}
                        className="h-5 w-5"
                      />
                    </div>
                    <div>
                      <CardTitle className="text-base">
                        {budget.category?.name ?? "Categoria"}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {progress.percent}% utilizado
                      </p>
                    </div>
                  </div>

                  {progress.status === "exceeded" ? (
                    <Badge variant="destructive">
                      <AlertTriangle className="h-3 w-3" />
                      Excedido
                    </Badge>
                  ) : progress.status === "warning" ? (
                    <Badge variant="warning">Atenção</Badge>
                  ) : (
                    <Badge variant="success">Dentro</Badge>
                  )}
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${progress.clampedPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Gasto:{" "}
                      <strong className="text-foreground">
                        {formatCurrencyCents(progress.spentCents)}
                      </strong>
                    </span>
                    <span className="text-muted-foreground">
                      Limite:{" "}
                      <strong className="text-foreground">
                        {formatCurrencyCents(progress.limitCents)}
                      </strong>
                    </span>
                  </div>

                  <p
                    className={`text-xs font-medium ${
                      progress.remainingCents < 0
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}
                  >
                    {progress.remainingCents >= 0
                      ? `Restam ${formatCurrencyCents(progress.remainingCents)}`
                      : `Excedeu em ${formatCurrencyCents(Math.abs(progress.remainingCents))}`}
                  </p>

                  <div className="flex justify-end gap-1 border-t border-border pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingBudget(budget);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      disabled={isPending}
                      onClick={() => handleDelete(budget)}
                      aria-label="Excluir orçamento"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <BudgetFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        year={year}
        month={month}
        expenseCategories={expenseCategories}
        editingBudget={editingBudget}
      />
    </div>
  );
}
