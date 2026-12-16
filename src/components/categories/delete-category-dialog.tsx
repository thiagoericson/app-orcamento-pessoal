"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { deleteCategoryAction } from "@/actions/categories";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { Category } from "@/types/database";

interface DeleteCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  alternatives: Category[];
  transactionCount: number;
}

function DeleteCategoryBody({
  category,
  alternatives,
  transactionCount,
  onClose,
}: {
  category: Category;
  alternatives: Category[];
  transactionCount: number;
  onClose: () => void;
}) {
  const [targetId, setTargetId] = useState(alternatives[0]?.id ?? "");
  const [isPending, startTransition] = useTransition();
  const needsReassignment = transactionCount > 0;

  function handleConfirm() {
    if (needsReassignment && !targetId) {
      toast.error(
        "Crie ou escolha outra categoria para reatribuir os lançamentos."
      );
      return;
    }

    startTransition(async () => {
      const result = await deleteCategoryAction(
        category.id,
        needsReassignment ? targetId : null
      );
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.success ?? "Categoria excluída.");
      onClose();
    });
  }

  return (
    <div className="space-y-4">
      {needsReassignment && (
        <div className="space-y-2">
          <Label htmlFor="reassign-target">Reatribuir lançamentos para</Label>
          {alternatives.length === 0 ? (
            <p className="text-sm text-destructive">
              Não há outra categoria do mesmo tipo disponível. Crie uma nova
              categoria antes de excluir esta.
            </p>
          ) : (
            <Select
              id="reassign-target"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
            >
              {alternatives.map((alt) => (
                <option key={alt.id} value={alt.id}>
                  {alt.name}
                </option>
              ))}
            </Select>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={
            isPending || (needsReassignment && alternatives.length === 0)
          }
          onClick={handleConfirm}
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Excluir categoria
        </Button>
      </div>
    </div>
  );
}

export function DeleteCategoryDialog({
  open,
  onOpenChange,
  category,
  alternatives,
  transactionCount,
}: DeleteCategoryDialogProps) {
  if (!category) return null;

  const needsReassignment = transactionCount > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Excluir "${category.name}"`}
      description={
        needsReassignment
          ? `Esta categoria possui ${transactionCount} lançamento(s) vinculado(s). Escolha para qual categoria deseja movê-los antes da exclusão.`
          : "Tem certeza que deseja excluir esta categoria? Esta ação não pode ser desfeita."
      }
    >
      {open && (
        <DeleteCategoryBody
          key={category.id}
          category={category}
          alternatives={alternatives}
          transactionCount={transactionCount}
          onClose={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
