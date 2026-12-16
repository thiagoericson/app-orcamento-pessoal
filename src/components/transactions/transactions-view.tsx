"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteTransactionAction,
  toggleTransactionStatusAction,
} from "@/actions/transactions";
import { MonthSelector } from "@/components/layout/month-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { serializeTransactionsToCsv } from "@/lib/csv";
import { formatCurrencyCents, formatDateBr } from "@/lib/formatters";
import { DynamicIcon } from "@/lib/icons";
import type {
  Account,
  Category,
  TransactionWithRelations,
} from "@/types/database";
import { TransactionFormDialog } from "./transaction-form-dialog";

interface TransactionsViewProps {
  transactions: TransactionWithRelations[];
  accounts: Account[];
  categories: Category[];
  year: number;
  month: number;
  initialFilters: {
    type: string;
    categoryId: string;
    accountId: string;
    status: string;
    q: string;
  };
}

export function TransactionsView({
  transactions,
  accounts,
  categories,
  year,
  month,
  initialFilters,
}: TransactionsViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionWithRelations | null>(
    null
  );
  const [searchText, setSearchText] = useState(initialFilters.q);
  const [isPending, startTransition] = useTransition();

  function updateFilterParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  function clearFilters() {
    setSearchText("");
    const params = new URLSearchParams();
    params.set("year", String(year));
    params.set("month", String(month));
    router.push(`${pathname}?${params.toString()}`);
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    updateFilterParam("q", searchText.trim());
  }

  function handleExportCsv() {
    if (transactions.length === 0) {
      toast.error("Não há transações para exportar com os filtros atuais.");
      return;
    }
    const csv = serializeTransactionsToCsv(transactions, ";");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transacoes-${year}-${String(month).padStart(2, "0")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Arquivo CSV exportado.");
  }

  function handleToggleStatus(tx: TransactionWithRelations) {
    const nextStatus = tx.status === "paid" ? "pending" : "paid";
    startTransition(async () => {
      const result = await toggleTransactionStatusAction(tx.id, nextStatus);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success);
      }
    });
  }

  function handleDelete(tx: TransactionWithRelations) {
    if (!window.confirm(`Deseja excluir "${tx.description}"?`)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteTransactionAction(tx.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success);
      }
    });
  }

  const totalIncome = transactions
    .filter((t) => t.type === "income" && t.status === "paid")
    .reduce((sum, t) => sum + t.amount_cents, 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense" && t.status === "paid")
    .reduce((sum, t) => sum + t.amount_cents, 0);

  const hasActiveFilters = Boolean(
    initialFilters.type ||
      initialFilters.categoryId ||
      initialFilters.accountId ||
      initialFilters.status ||
      initialFilters.q
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transações</h1>
          <p className="text-sm text-muted-foreground">
            {transactions.length} lançamento(s) no período · Receitas pagas:{" "}
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {formatCurrencyCents(totalIncome)}
            </span>{" "}
            · Despesas pagas:{" "}
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              {formatCurrencyCents(totalExpense)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MonthSelector />
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            disabled={transactions.length === 0}
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
          <Button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setDialogOpen(true);
            }}
            disabled={accounts.length === 0}
          >
            <Plus className="h-4 w-4" />
            Nova transação
          </Button>
        </div>
      </div>

      {/* Barra de filtros */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <form onSubmit={handleSearchSubmit} className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar descrição..."
              className="pl-9"
            />
          </form>

          <Select
            aria-label="Filtrar por tipo"
            value={initialFilters.type}
            onChange={(e) => updateFilterParam("type", e.target.value)}
          >
            <option value="">Todos os tipos</option>
            <option value="expense">Despesas</option>
            <option value="income">Receitas</option>
            <option value="transfer">Transferências</option>
          </Select>

          <Select
            aria-label="Filtrar por categoria"
            value={initialFilters.categoryId}
            onChange={(e) => updateFilterParam("categoryId", e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filtrar por conta"
            value={initialFilters.accountId}
            onChange={(e) => updateFilterParam("accountId", e.target.value)}
          >
            <option value="">Todas as contas</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </Select>

          <div className="flex gap-2">
            <Select
              aria-label="Filtrar por status"
              value={initialFilters.status}
              onChange={(e) => updateFilterParam("status", e.target.value)}
            >
              <option value="">Todos status</option>
              <option value="paid">Pago</option>
              <option value="pending">Pendente</option>
            </Select>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={clearFilters}
                title="Limpar filtros"
                aria-label="Limpar filtros"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {transactions.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-6 w-6" />}
          title="Nenhuma transação encontrada"
          description={
            hasActiveFilters
              ? "Nenhum lançamento corresponde aos filtros selecionados neste mês."
              : "Comece registrando sua primeira receita, despesa ou transferência neste mês."
          }
          action={
            hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters}>
                Limpar filtros
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  setEditingTx(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Nova transação
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Tabela Desktop */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Data</th>
                    <th className="px-4 py-3 font-medium">Descrição</th>
                    <th className="px-4 py-3 font-medium">Categoria</th>
                    <th className="px-4 py-3 font-medium">Conta</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Valor</th>
                    <th className="px-4 py-3 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {transactions.map((tx) => {
                    const amountColor =
                      tx.type === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : tx.type === "expense"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-sky-600 dark:text-sky-400";
                    const prefix =
                      tx.type === "income"
                        ? "+"
                        : tx.type === "expense"
                          ? "-"
                          : "";

                    return (
                      <tr
                        key={tx.id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {formatDateBr(tx.date)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {tx.description}
                          </p>
                          {tx.notes && (
                            <p className="line-clamp-1 text-xs text-muted-foreground">
                              {tx.notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {tx.type === "transfer" ? (
                            <Badge variant="secondary">Transferência</Badge>
                          ) : tx.category ? (
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="flex h-6 w-6 items-center justify-center rounded-md text-white"
                                style={{ backgroundColor: tx.category.color }}
                              >
                                <DynamicIcon
                                  name={tx.category.icon}
                                  className="h-3.5 w-3.5"
                                />
                              </span>
                              <span>{tx.category.name}</span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {tx.type === "transfer"
                            ? `${tx.account?.name ?? "?"} → ${tx.destination_account?.name ?? "?"}`
                            : tx.account?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleToggleStatus(tx)}
                            className="cursor-pointer"
                            title="Clique para alternar status"
                          >
                            {tx.status === "paid" ? (
                              <Badge variant="success">
                                <CheckCircle2 className="h-3 w-3" />
                                Pago
                              </Badge>
                            ) : (
                              <Badge variant="warning">
                                <Clock className="h-3 w-3" />
                                Pendente
                              </Badge>
                            )}
                          </button>
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${amountColor}`}
                        >
                          {prefix}
                          {formatCurrencyCents(tx.amount_cents)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => {
                                setEditingTx(tx);
                                setDialogOpen(true);
                              }}
                              aria-label={`Editar ${tx.description}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              disabled={isPending}
                              onClick={() => handleDelete(tx)}
                              aria-label={`Excluir ${tx.description}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Cards Mobile */}
          <div className="space-y-3 md:hidden">
            {transactions.map((tx) => {
              const amountColor =
                tx.type === "income"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : tx.type === "expense"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-sky-600 dark:text-sky-400";
              const prefix =
                tx.type === "income" ? "+" : tx.type === "expense" ? "-" : "";

              return (
                <Card key={tx.id}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {tx.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateBr(tx.date)} ·{" "}
                          {tx.type === "transfer"
                            ? `${tx.account?.name ?? "?"} → ${tx.destination_account?.name ?? "?"}`
                            : `${tx.category?.name ?? "Sem categoria"} · ${tx.account?.name ?? ""}`}
                        </p>
                      </div>
                      <p className={`shrink-0 font-semibold ${amountColor}`}>
                        {prefix}
                        {formatCurrencyCents(tx.amount_cents)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleStatus(tx)}
                      >
                        {tx.status === "paid" ? (
                          <Badge variant="success">Pago</Badge>
                        ) : (
                          <Badge variant="warning">Pendente</Badge>
                        )}
                      </button>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingTx(tx);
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
                          className="h-8 w-8 text-destructive"
                          disabled={isPending}
                          onClick={() => handleDelete(tx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <TransactionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        accounts={accounts}
        categories={categories}
        transaction={editingTx}
      />
    </div>
  );
}
