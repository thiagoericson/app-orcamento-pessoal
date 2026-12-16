"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validations/profile";
import type { ActionResponse } from "./accounts";

export async function updateProfileAction(input: {
  fullName: string;
  themePreference: "light" | "dark" | "system";
}): Promise<ActionResponse> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  const { error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      full_name: parsed.data.fullName,
      theme_preference: parsed.data.themePreference,
    });

  if (error) {
    return { error: "Não foi possível salvar suas configurações." };
  }

  revalidatePath("/", "layout");
  revalidatePath("/configuracoes");
  return { success: "Configurações salvas com sucesso." };
}
