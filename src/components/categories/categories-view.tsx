"use client";

import { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { DynamicIcon } from "@/lib/icons";
import type { Category, CategoryType } from "@/types/database";
import { CategoryFormDialog } from "./category-form-dialog";
import { DeleteCategoryDialog } from "./delete-category-dialog";

interface CategoriesViewProps {
  categories: Category[];
  usageCounts: Record<string, number>;
}

export function CategoriesView({
  categories,
  usageCounts,
}: CategoriesViewProps) {
  const [activeTab, setActiveTab] = useState<CategoryType>("expense");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );

  const filtered = categories.filter((c) => c.type === activeTab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categorias</h1>
          <p className="text-sm text-muted-foreground">
            Personalize suas categorias de receitas e despesas.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingCategory(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Nova categoria
        </Button>
      </div>

      <div className="inline-flex rounded-xl border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => setActiveTab("expense")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "expense"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Despesas ({categories.filter((c) => c.type === "expense").length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("income")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "income"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Receitas ({categories.filter((c) => c.type === "income").length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-6 w-6" />}
          title="Nenhuma categoria encontrada"
          description="Crie uma categoria para classificar seus lançamentos financeiros."
          action={
            <Button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Criar categoria
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const count = usageCounts[cat.id] ?? 0;
            return (
              <Card key={cat.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <DynamicIcon name={cat.icon} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {cat.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">
                          {count} lançamento(s)
                        </span>
                        {cat.is_default && (
                          <Badge variant="secondary">Padrão</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setEditingCategory(cat);
                        setFormOpen(true);
                      }}
                      aria-label={`Editar ${cat.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeletingCategory(cat)}
                      aria-label={`Excluir ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editingCategory}
        defaultType={activeTab}
      />

      <DeleteCategoryDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        category={deletingCategory}
        alternatives={
          deletingCategory
            ? categories.filter(
                (c) =>
                  c.type === deletingCategory.type &&
                  c.id !== deletingCategory.id
              )
            : []
        }
        transactionCount={
          deletingCategory ? (usageCounts[deletingCategory.id] ?? 0) : 0
        }
      />
    </div>
  );
}
