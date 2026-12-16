"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/actions/categories";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { COLOR_OPTIONS, DynamicIcon, ICON_OPTIONS } from "@/lib/icons";
import type { Category, CategoryType } from "@/types/database";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  defaultType: CategoryType;
}

function CategoryFormBody({
  category,
  defaultType,
  onClose,
}: {
  category?: Category | null;
  defaultType: CategoryType;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [type, setType] = useState<CategoryType>(category?.type ?? defaultType);
  const [color, setColor] = useState<string>(
    category?.color ?? (defaultType === "income" ? "#16a34a" : "#ea580c")
  );
  const [icon, setIcon] = useState(
    category?.icon ?? (defaultType === "income" ? "briefcase" : "tag")
  );
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const payload = { name, type, color, icon };
      const result = category
        ? await updateCategoryAction(category.id, payload)
        : await createCategoryAction(payload);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(result.success ?? "Categoria salva.");
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cat-name">Nome</Label>
          <Input
            id="cat-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Supermercado"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-type">Tipo</Label>
          <Select
            id="cat-type"
            value={type}
            disabled={Boolean(category)}
            onChange={(e) => setType(e.target.value as CategoryType)}
          >
            <option value="expense">Despesa</option>
            <option value="income">Receita</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Ícone</Label>
        <div className="grid grid-cols-8 gap-2">
          {ICON_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setIcon(opt.value)}
              title={opt.label}
              className={`flex h-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                icon === opt.value
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border hover:bg-accent"
              }`}
            >
              <DynamicIcon name={opt.value} className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Cor</Label>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setColor(hex)}
              className={`h-7 w-7 rounded-full border-2 transition-transform cursor-pointer ${
                color === hex
                  ? "scale-110 border-foreground"
                  : "border-transparent"
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`Cor ${hex}`}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {category ? "Salvar alterações" : "Criar categoria"}
        </Button>
      </div>
    </form>
  );
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  defaultType,
}: CategoryFormDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={category ? "Editar categoria" : "Nova categoria"}
      description="Organize suas receitas e despesas com cores e ícones."
    >
      {open && (
        <CategoryFormBody
          key={category?.id ?? `new-${defaultType}`}
          category={category}
          defaultType={defaultType}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
