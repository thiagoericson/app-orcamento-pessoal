"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { upsertBudgetAction } from "@/actions/budgets";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { centsToInputString, formatMonthLabel } from "@/lib/formatters";
import type { BudgetWithCategory, Category } from "@/types/database";

interface BudgetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: number;
  month: number;
  expenseCategories: Category[];
  editingBudget?: BudgetWithCategory | null;
}

function BudgetFormBody({
  year,
  month,
  expenseCategories,
  editingBudget,
  onClose,
}: {
  year: number;
  month: number;
  expenseCategories: Category[];
  editingBudget?: BudgetWithCategory | null;
  onClose: () => void;
}) {
  const [categoryId, setCategoryId] = useState(
    editingBudget?.category_id ?? expenseCategories[0]?.id ?? ""
  );
  const [limit, setLimit] = useState(
    editingBudget ? centsToInputString(editingBudget.limit_cents) : ""
  );
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await upsertBudgetAction({
        categoryId,
        year,
        month,
        limitCents: limit,
      });

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(result.success ?? "Orçamento salvo.");
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="budget-category">Categoria de despesa</Label>
        <Select
          id="budget-category"
          value={categoryId}
          disabled={Boolean(editingBudget)}
          onChange={(e) => setCategoryId(e.target.value)}
          required
        >
          <option value="">Selecione...</option>
          {expenseCategories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="budget-limit">Limite mensal (R$)</Label>
        <Input
          id="budget-limit"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          placeholder="0,00"
          inputMode="decimal"
          required
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Salvar orçamento
        </Button>
      </div>
    </form>
  );
}

export function BudgetFormDialog({
  open,
  onOpenChange,
  year,
  month,
  expenseCategories,
  editingBudget,
}: BudgetFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingBudget ? "Editar orçamento" : "Definir orçamento mensal"}
      description={`Limite de gastos para ${formatMonthLabel(year, month)}.`}
    >
      {open && (
        <BudgetFormBody
          key={editingBudget?.id ?? `new-${year}-${month}`}
          year={year}
          month={month}
          expenseCategories={expenseCategories}
          editingBudget={editingBudget}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
