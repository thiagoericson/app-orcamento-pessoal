import { SettingsForm } from "@/components/settings/settings-form";
import { requireUser } from "@/lib/queries/auth";
import type { ThemePreference } from "@/types/database";

export default async function ConfiguracoesPage() {
  const { supabase, user } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, theme_preference")
    .eq("id", user.id)
    .maybeSingle();

  const initialName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "") ||
    "";

  const initialTheme = (profile?.theme_preference ?? "system") as ThemePreference;

  return (
    <SettingsForm
      initialName={initialName}
      email={user.email ?? ""}
      initialTheme={initialTheme}
    />
  );
}
