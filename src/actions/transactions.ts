"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { transactionSchema } from "@/lib/validations/transaction";
import type { TransactionStatus } from "@/types/database";
import type { ActionResponse } from "./accounts";

export interface TransactionFormInput {
  type: "income" | "expense" | "transfer";
  amountCents: string;
  date: string;
  description: string;
  notes?: string | null;
  status: TransactionStatus;
  accountId: string;
  destinationAccountId?: string | null;
  categoryId?: string | null;
}

function revalidateFinanceRoutes() {
  revalidatePath("/transacoes");
  revalidatePath("/contas");
  revalidatePath("/orcamentos");
  revalidatePath("/categorias");
  revalidatePath("/");
}

export async function createTransactionAction(
  input: TransactionFormInput
): Promise<ActionResponse> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const isTransfer = parsed.data.type === "transfer";

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: parsed.data.type,
    amount_cents: parsed.data.amountCents,
    date: parsed.data.date,
    description: parsed.data.description,
    notes: parsed.data.notes || null,
    status: parsed.data.status,
    account_id: parsed.data.accountId,
    destination_account_id: isTransfer ? parsed.data.destinationAccountId : null,
    category_id: isTransfer ? null : parsed.data.categoryId,
  });

  if (error) {
    return {
      error: error.message || "Não foi possível registrar a transação.",
    };
  }

  revalidateFinanceRoutes();
  return { success: "Transação registrada com sucesso." };
}

export async function updateTransactionAction(
  transactionId: string,
  input: TransactionFormInput
): Promise<ActionResponse> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const isTransfer = parsed.data.type === "transfer";

  const { error } = await supabase
    .from("transactions")
    .update({
      type: parsed.data.type,
      amount_cents: parsed.data.amountCents,
      date: parsed.data.date,
      description: parsed.data.description,
      notes: parsed.data.notes || null,
      status: parsed.data.status,
      account_id: parsed.data.accountId,
      destination_account_id: isTransfer
        ? parsed.data.destinationAccountId
        : null,
      category_id: isTransfer ? null : parsed.data.categoryId,
    })
    .eq("id", transactionId)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: error.message || "Não foi possível atualizar a transação.",
    };
  }

  revalidateFinanceRoutes();
  return { success: "Transação atualizada com sucesso." };
}

export async function toggleTransactionStatusAction(
  transactionId: string,
  nextStatus: TransactionStatus
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("transactions")
    .update({ status: nextStatus })
    .eq("id", transactionId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Não foi possível alterar o status da transação." };
  }

  revalidateFinanceRoutes();
  return {
    success:
      nextStatus === "paid"
        ? "Transação marcada como paga."
        : "Transação marcada como pendente.",
  };
}

export async function deleteTransactionAction(
  transactionId: string
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Não foi possível excluir a transação." };
  }

  revalidateFinanceRoutes();
  return { success: "Transação excluída com sucesso." };
}
