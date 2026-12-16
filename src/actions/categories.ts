"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { categorySchema } from "@/lib/validations/category";
import type { ActionResponse } from "./accounts";

export async function createCategoryAction(input: {
  name: string;
  type: "income" | "expense";
  color: string;
  icon: string;
}): Promise<ActionResponse> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    name: parsed.data.name,
    type: parsed.data.type,
    color: parsed.data.color,
    icon: parsed.data.icon,
    is_default: false,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Já existe uma categoria com este nome e tipo." };
    }
    return { error: "Não foi possível criar a categoria." };
  }

  revalidatePath("/categorias");
  revalidatePath("/transacoes");
  revalidatePath("/orcamentos");
  revalidatePath("/");
  return { success: "Categoria criada com sucesso." };
}

export async function updateCategoryAction(
  categoryId: string,
  input: {
    name: string;
    type: "income" | "expense";
    color: string;
    icon: string;
  }
): Promise<ActionResponse> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
    .eq("id", categoryId)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Já existe uma categoria com este nome." };
    }
    return { error: "Não foi possível atualizar a categoria." };
  }

  revalidatePath("/categorias");
  revalidatePath("/transacoes");
  revalidatePath("/orcamentos");
  revalidatePath("/");
  return { success: "Categoria atualizada com sucesso." };
}

export async function deleteCategoryAction(
  categoryId: string,
  targetCategoryId?: string | null
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase.rpc("reassign_and_delete_category", {
    p_source_category_id: categoryId,
    p_target_category_id: targetCategoryId || null,
  });

  if (error) {
    return {
      error: error.message || "Não foi possível excluir a categoria.",
    };
  }

  revalidatePath("/categorias");
  revalidatePath("/transacoes");
  revalidatePath("/orcamentos");
  revalidatePath("/");
  return { success: "Categoria excluída com sucesso." };
}
