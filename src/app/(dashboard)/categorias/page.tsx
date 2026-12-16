import { CategoriesView } from "@/components/categories/categories-view";
import { requireUser } from "@/lib/queries/auth";
import type { Category } from "@/types/database";

export default async function CategoriasPage() {
  const { supabase, user } = await requireUser();

  const [{ data: categoriesData }, { data: txCategoriesData }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", user.id)
        .order("name", { ascending: true }),
      supabase
        .from("transactions")
        .select("category_id")
        .eq("user_id", user.id)
        .not("category_id", "is", null),
    ]);

  const usageCounts: Record<string, number> = {};
  for (const row of txCategoriesData ?? []) {
    if (row.category_id) {
      usageCounts[row.category_id] = (usageCounts[row.category_id] ?? 0) + 1;
    }
  }

  return (
    <CategoriesView
      categories={(categoriesData ?? []) as Category[]}
      usageCounts={usageCounts}
    />
  );
}
