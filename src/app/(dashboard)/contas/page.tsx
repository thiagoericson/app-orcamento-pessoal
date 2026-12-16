import { AccountsView } from "@/components/accounts/accounts-view";
import { requireUser } from "@/lib/queries/auth";
import type { AccountWithBalance } from "@/types/database";

export default async function ContasPage() {
  const { supabase, user } = await requireUser();

  const { data } = await supabase
    .from("account_balances")
    .select("*")
    .eq("user_id", user.id)
    .order("is_archived", { ascending: true })
    .order("created_at", { ascending: true });

  const accounts = (data ?? []) as AccountWithBalance[];

  return <AccountsView accounts={accounts} />;
}
