"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  Landmark,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  deleteAccountAction,
  toggleArchiveAccountAction,
} from "@/actions/accounts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrencyCents } from "@/lib/formatters";
import { ACCOUNT_TYPE_LABELS, DynamicIcon } from "@/lib/icons";
import type { AccountWithBalance } from "@/types/database";
import { AccountFormDialog } from "./account-form-dialog";

export function AccountsView({
  accounts,
}: {
  accounts: AccountWithBalance[];
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] =
    useState<AccountWithBalance | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [isPending, startTransition] = useTransition();

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const archivedAccounts = accounts.filter((a) => a.is_archived);
  const displayedAccounts = showArchived ? accounts : activeAccounts;

  const totalBalanceCents = activeAccounts.reduce(
    (sum, acc) => sum + acc.current_balance_cents,
    0
  );

  function handleArchiveToggle(account: AccountWithBalance) {
    startTransition(async () => {
      const result = await toggleArchiveAccountAction(
        account.id,
        !account.is_archived
      );
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success);
      }
    });
  }

  function handleDelete(account: AccountWithBalance) {
    if (!window.confirm(`Deseja excluir a conta "${account.name}"?`)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteAccountAction(account.id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(result.success);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Contas e Carteiras
          </h1>
          <p className="text-sm text-muted-foreground">
            Saldo total consolidado (contas ativas):{" "}
            <span className="font-semibold text-foreground">
              {formatCurrencyCents(totalBalanceCents)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {archivedAccounts.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowArchived((prev) => !prev)}
            >
              {showArchived
                ? "Ocultar arquivadas"
                : `Ver arquivadas (${archivedAccounts.length})`}
            </Button>
          )}
          <Button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Nova conta
          </Button>
        </div>
      </div>

      {displayedAccounts.length === 0 ? (
        <EmptyState
          icon={<Landmark className="h-6 w-6" />}
          title="Nenhuma conta cadastrada"
          description="Adicione sua conta corrente, carteira ou cartão para começar a lançar suas transações."
          action={
            <Button
              type="button"
              onClick={() => {
                setEditingAccount(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Criar primeira conta
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayedAccounts.map((account) => (
            <Card
              key={account.id}
              className={account.is_archived ? "opacity-70" : undefined}
            >
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: account.color }}
                  >
                    <DynamicIcon name={account.icon} className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{account.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {ACCOUNT_TYPE_LABELS[account.type] ?? account.type}
                    </p>
                  </div>
                </div>
                {account.is_archived && (
                  <Badge variant="secondary">Arquivada</Badge>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground">Saldo atual</p>
                  <p
                    className={`text-2xl font-bold tracking-tight ${
                      account.current_balance_cents < 0
                        ? "text-destructive"
                        : "text-foreground"
                    }`}
                  >
                    {formatCurrencyCents(account.current_balance_cents)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Saldo inicial:{" "}
                    {formatCurrencyCents(account.initial_balance_cents)}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-1 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isPending}
                    onClick={() => {
                      setEditingAccount(account);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleArchiveToggle(account)}
                  >
                    {account.is_archived ? (
                      <>
                        <ArchiveRestore className="h-3.5 w-3.5" />
                        Reativar
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" />
                        Arquivar
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={isPending}
                    onClick={() => handleDelete(account)}
                    aria-label={`Excluir ${account.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AccountFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        account={editingAccount}
      />
    </div>
  );
}
