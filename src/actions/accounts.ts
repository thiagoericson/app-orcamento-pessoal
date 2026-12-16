"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { accountSchema } from "@/lib/validations/account";

export interface ActionResponse {
  error?: string;
  success?: string;
}

export async function createAccountAction(input: {
  name: string;
  type: string;
  initialBalanceCents: string;
  color: string;
  icon: string;
}): Promise<ActionResponse> {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase.from("accounts").insert({
    user_id: user.id,
    name: parsed.data.name,
    type: parsed.data.type,
    initial_balance_cents: parsed.data.initialBalanceCents,
    color: parsed.data.color,
    icon: parsed.data.icon,
  });

  if (error) {
    return { error: "Não foi possível criar a conta." };
  }

  revalidatePath("/contas");
  revalidatePath("/transacoes");
  revalidatePath("/");
  return { success: "Conta criada com sucesso." };
}

export async function updateAccountAction(
  accountId: string,
  input: {
    name: string;
    type: string;
    initialBalanceCents: string;
    color: string;
    icon: string;
  }
): Promise<ActionResponse> {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("accounts")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      initial_balance_cents: parsed.data.initialBalanceCents,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
    .eq("id", accountId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Não foi possível atualizar a conta." };
  }

  revalidatePath("/contas");
  revalidatePath("/transacoes");
  revalidatePath("/");
  return { success: "Conta atualizada com sucesso." };
}

export async function toggleArchiveAccountAction(
  accountId: string,
  isArchived: boolean
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("accounts")
    .update({ is_archived: isArchived })
    .eq("id", accountId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Não foi possível alterar o status da conta." };
  }

  revalidatePath("/contas");
  revalidatePath("/transacoes");
  revalidatePath("/");
  return {
    success: isArchived
      ? "Conta arquivada com sucesso."
      : "Conta reativada com sucesso.",
  };
}

export async function deleteAccountAction(
  accountId: string
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .or(`account_id.eq.${accountId},destination_account_id.eq.${accountId}`);

  if (count && count > 0) {
    return {
      error:
        "Esta conta possui transações vinculadas. Arquive a conta em vez de excluí-la.",
    };
  }

  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", accountId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Não foi possível excluir a conta." };
  }

  revalidatePath("/contas");
  revalidatePath("/transacoes");
  revalidatePath("/");
  return { success: "Conta excluída com sucesso." };
}
