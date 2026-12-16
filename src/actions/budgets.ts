"use server";

import { revalidatePath } from "next/cache";
import { getPreviousYearMonth } from "@/lib/formatters";
import { createClient } from "@/lib/supabase/server";
import { budgetSchema } from "@/lib/validations/budget";
import type { ActionResponse } from "./accounts";

export async function upsertBudgetAction(input: {
  categoryId: string;
  year: number;
  month: number;
  limitCents: string;
}): Promise<ActionResponse> {
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase.from("budgets").upsert(
    {
      user_id: user.id,
      category_id: parsed.data.categoryId,
      year: parsed.data.year,
      month: parsed.data.month,
      limit_cents: parsed.data.limitCents,
    },
    { onConflict: "user_id,category_id,year,month" }
  );

  if (error) {
    return {
      error: error.message || "Não foi possível salvar o orçamento.",
    };
  }

  revalidatePath("/orcamentos");
  revalidatePath("/");
  return { success: "Orçamento salvo com sucesso." };
}

export async function deleteBudgetAction(
  budgetId: string
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", budgetId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Não foi possível remover o orçamento." };
  }

  revalidatePath("/orcamentos");
  revalidatePath("/");
  return { success: "Orçamento removido com sucesso." };
}

export async function copyPreviousMonthBudgetsAction(
  targetYear: number,
  targetMonth: number
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const prev = getPreviousYearMonth(targetYear, targetMonth);

  const [{ data: prevBudgets }, { data: currentBudgets }] = await Promise.all([
    supabase
      .from("budgets")
      .select("category_id, limit_cents")
      .eq("user_id", user.id)
      .eq("year", prev.year)
      .eq("month", prev.month),
    supabase
      .from("budgets")
      .select("category_id")
      .eq("user_id", user.id)
      .eq("year", targetYear)
      .eq("month", targetMonth),
  ]);

  if (!prevBudgets || prevBudgets.length === 0) {
    return { error: "Não há orçamentos cadastrados no mês anterior." };
  }

  const existingIds = new Set(
    (currentBudgets ?? []).map((b) => b.category_id)
  );
  const toInsert = prevBudgets
    .filter((b) => !existingIds.has(b.category_id))
    .map((b) => ({
      user_id: user.id,
      category_id: b.category_id,
      year: targetYear,
      month: targetMonth,
      limit_cents: b.limit_cents,
    }));

  if (toInsert.length === 0) {
    return {
      error: "Todas as categorias do mês anterior já possuem orçamento definido neste mês.",
    };
  }

  const { error } = await supabase.from("budgets").insert(toInsert);
  if (error) {
    return { error: "Não foi possível copiar os orçamentos." };
  }

  revalidatePath("/orcamentos");
  revalidatePath("/");
  return {
    success: `${toInsert.length} orçamento(s) copiado(s) do mês anterior.`,
  };
}
