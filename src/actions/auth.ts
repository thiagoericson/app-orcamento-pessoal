"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, hasSupabaseEnv } from "@/lib/supabase/env";
import {
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
  updatePasswordSchema,
} from "@/lib/validations/auth";

export interface AuthActionResult {
  error?: string;
  success?: string;
}

export async function signInAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Supabase não configurado. Preencha o arquivo .env.local conforme o README.md.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      error:
        error.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos."
          : error.message === "Email not confirmed"
            ? "Confirme seu e-mail antes de fazer login."
            : "Não foi possível entrar. Tente novamente.",
    };
  }

  const redirectTo = String(formData.get("redirectTo") || "/");
  const safeRedirect = redirectTo.startsWith("/") ? redirectTo : "/";
  revalidatePath("/", "layout");
  redirect(safeRedirect);
}

export async function signUpAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Supabase não configurado. Preencha o arquivo .env.local conforme o README.md.",
    };
  }

  const parsed = signUpSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
    },
  });

  if (error) {
    return {
      error: error.message.includes("already registered")
        ? "Este e-mail já está cadastrado."
        : "Não foi possível concluir o cadastro. Verifique os dados informados.",
    };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    success:
      "Cadastro realizado! Verifique seu e-mail para confirmar a conta e acessar o sistema.",
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Supabase não configurado. Preencha o arquivo .env.local conforme o README.md.",
    };
  }

  const parsed = resetPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "E-mail inválido." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${getSiteUrl()}/auth/confirm?next=/atualizar-senha`,
    }
  );

  if (error) {
    return {
      error: "Não foi possível enviar o e-mail de recuperação. Tente novamente.",
    };
  }

  return {
    success:
      "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.",
  };
}

export async function updatePasswordAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Supabase não configurado. Preencha o arquivo .env.local conforme o README.md.",
    };
  }

  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      error: "Não foi possível atualizar a senha. Solicite um novo link.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOutAction(): Promise<void> {
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
