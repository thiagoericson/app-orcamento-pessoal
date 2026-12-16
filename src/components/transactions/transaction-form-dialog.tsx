"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/actions/transactions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { centsToInputString, getTodayIsoDate } from "@/lib/formatters";
import type {
  Account,
  Category,
  TransactionStatus,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database";

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  categories: Category[];
  transaction?: TransactionWithRelations | null;
  defaultType?: TransactionType;
}

function TransactionFormBody({
  accounts,
  categories,
  transaction,
  defaultType,
  onClose,
}: {
  accounts: Account[];
  categories: Category[];
  transaction?: TransactionWithRelations | null;
  defaultType: TransactionType;
  onClose: () => void;
}) {
  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const selectableAccounts =
    activeAccounts.length > 0 ? activeAccounts : accounts;

  const initialType: TransactionType = transaction?.type ?? defaultType;
  const initialDefaultCats = categories.filter((c) => c.type === initialType);

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(
    transaction ? centsToInputString(transaction.amount_cents) : ""
  );
  const [date, setDate] = useState(transaction?.date ?? getTodayIsoDate());
  const [description, setDescription] = useState(
    transaction?.description ?? ""
  );
  const [accountId, setAccountId] = useState(
    transaction?.account_id ?? selectableAccounts[0]?.id ?? ""
  );
  const [destinationAccountId, setDestinationAccountId] = useState(
    transaction?.destination_account_id ?? selectableAccounts[1]?.id ?? ""
  );
  const [categoryId, setCategoryId] = useState(
    transaction?.category_id ?? initialDefaultCats[0]?.id ?? ""
  );
  const [status, setStatus] = useState<TransactionStatus>(
    transaction?.status ?? "paid"
  );
  const [notes, setNotes] = useState(transaction?.notes ?? "");
  const [isPending, startTransition] = useTransition();

  const filteredCategories = categories.filter((c) => c.type === type);

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    if (nextType === "transfer") {
      setCategoryId("");
      if (!destinationAccountId || destinationAccountId === accountId) {
        const alt = selectableAccounts.find((a) => a.id !== accountId);
        setDestinationAccountId(alt?.id ?? "");
      }
    } else {
      setDestinationAccountId("");
      const firstMatch = categories.find((c) => c.type === nextType);
      setCategoryId(firstMatch?.id ?? "");
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const payload = {
        type,
        amountCents: amount,
        date,
        description,
        notes: notes || null,
        status,
        accountId,
        destinationAccountId:
          type === "transfer" ? destinationAccountId : null,
        categoryId: type === "transfer" ? null : categoryId,
      };

      const result = transaction
        ? await updateTransactionAction(transaction.id, payload)
        : await createTransactionAction(payload);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(result.success ?? "Transação salva.");
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-muted/40 p-1">
        {(
          [
            { value: "expense", label: "Despesa" },
            { value: "income", label: "Receita" },
            { value: "transfer", label: "Transferência" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => handleTypeChange(tab.value)}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              type === tab.value
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tx-amount">Valor (R$)</Label>
          <Input
            id="tx-amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            inputMode="decimal"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tx-date">Data</Label>
          <Input
            id="tx-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tx-description">Descrição</Label>
        <Input
          id="tx-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={
            type === "transfer"
              ? "Ex.: Aplicação na poupança"
              : "Ex.: Supermercado, Aluguel, Salário"
          }
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tx-account">
            {type === "transfer" ? "Conta de origem" : "Conta"}
          </Label>
          <Select
            id="tx-account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            required
          >
            <option value="">Selecione...</option>
            {selectableAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </Select>
        </div>

        {type === "transfer" ? (
          <div className="space-y-2">
            <Label htmlFor="tx-dest-account">Conta de destino</Label>
            <Select
              id="tx-dest-account"
              value={destinationAccountId}
              onChange={(e) => setDestinationAccountId(e.target.value)}
              required
            >
              <option value="">Selecione...</option>
              {selectableAccounts
                .filter((acc) => acc.id !== accountId)
                .map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
            </Select>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="tx-category">Categoria</Label>
            <Select
              id="tx-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">Selecione...</option>
              {filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="tx-status">Status</Label>
        <Select
          id="tx-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as TransactionStatus)}
        >
          <option value="paid">Pago / Efetivado</option>
          <option value="pending">Pendente / Previsto</option>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tx-notes">Observações (opcional)</Label>
        <Textarea
          id="tx-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Detalhes adicionais sobre este lançamento..."
          rows={2}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {transaction ? "Salvar alterações" : "Registrar"}
        </Button>
      </div>
    </form>
  );
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  accounts,
  categories,
  transaction,
  defaultType = "expense",
}: TransactionFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={transaction ? "Editar transação" : "Nova transação"}
      description="Registre receitas, despesas ou transferências entre suas contas."
    >
      {open && (
        <TransactionFormBody
          key={transaction?.id ?? `new-${defaultType}`}
          accounts={accounts}
          categories={categories}
          transaction={transaction}
          defaultType={defaultType}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
