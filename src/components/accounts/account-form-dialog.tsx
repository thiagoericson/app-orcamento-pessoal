"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  createAccountAction,
  updateAccountAction,
} from "@/actions/accounts";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { centsToInputString } from "@/lib/formatters";
import {
  ACCOUNT_TYPE_LABELS,
  COLOR_OPTIONS,
  DynamicIcon,
  ICON_OPTIONS,
} from "@/lib/icons";
import type { AccountWithBalance } from "@/types/database";

interface AccountFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account?: AccountWithBalance | null;
}

function AccountFormBody({
  account,
  onClose,
}: {
  account?: AccountWithBalance | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<string>(account?.type ?? "checking");
  const [initialBalance, setInitialBalance] = useState(
    account ? centsToInputString(account.initial_balance_cents) : "0,00"
  );
  const [color, setColor] = useState<string>(
    account?.color ?? COLOR_OPTIONS[0]
  );
  const [icon, setIcon] = useState(account?.icon ?? "landmark");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const payload = {
        name,
        type,
        initialBalanceCents: initialBalance,
        color,
        icon,
      };
      const result = account
        ? await updateAccountAction(account.id, payload)
        : await createAccountAction(payload);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(result.success ?? "Conta salva.");
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="account-name">Nome da conta</Label>
        <Input
          id="account-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Nubank, Conta Corrente, Carteira"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="account-type">Tipo</Label>
          <Select
            id="account-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="account-balance">Saldo inicial (R$)</Label>
          <Input
            id="account-balance"
            value={initialBalance}
            onChange={(e) => setInitialBalance(e.target.value)}
            placeholder="0,00"
            inputMode="decimal"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Ícone</Label>
        <div className="grid grid-cols-8 gap-2">
          {ICON_OPTIONS.slice(0, 8).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setIcon(opt.value)}
              title={opt.label}
              className={`flex h-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                icon === opt.value
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border hover:bg-accent"
              }`}
            >
              <DynamicIcon name={opt.value} className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Cor</Label>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setColor(hex)}
              className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                color === hex
                  ? "scale-110 border-foreground"
                  : "border-transparent"
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`Cor ${hex}`}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {account ? "Salvar alterações" : "Criar conta"}
        </Button>
      </div>
    </form>
  );
}

export function AccountFormDialog({
  open,
  onOpenChange,
  account,
}: AccountFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={account ? "Editar conta" : "Nova conta"}
      description="Defina o nome, tipo e saldo inicial para acompanhar seus saldos."
    >
      {open && (
        <AccountFormBody
          key={account?.id ?? "new-account"}
          account={account}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
