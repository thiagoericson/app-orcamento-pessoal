import { formatDateBr } from "@/lib/formatters";
import type { TransactionWithRelations } from "@/types/database";

const TYPE_LABELS: Record<string, string> = {
  income: "Receita",
  expense: "Despesa",
  transfer: "Transferência",
};

const STATUS_LABELS: Record<string, string> = {
  paid: "Pago",
  pending: "Pendente",
};

export function escapeCsvField(value: string, delimiter = ","): string {
  const sanitized = /^[=+\-@]/.test(value) ? `'${value}` : value;
  const needsQuotes =
    sanitized.includes('"') ||
    sanitized.includes("\r") ||
    sanitized.includes("\n") ||
    sanitized.includes(delimiter);

  if (needsQuotes) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function serializeTransactionsToCsv(
  transactions: TransactionWithRelations[],
  delimiter = ";"
): string {
  const headers = [
    "Data",
    "Tipo",
    "Descrição",
    "Categoria",
    "Conta",
    "Conta Destino",
    "Status",
    "Valor (R$)",
    "Observações",
  ];

  const rows = transactions.map((tx) => {
    const amountFormatted = (tx.amount_cents / 100)
      .toFixed(2)
      .replace(".", ",");

    return [
      formatDateBr(tx.date),
      TYPE_LABELS[tx.type] ?? tx.type,
      tx.description,
      tx.category?.name ?? (tx.type === "transfer" ? "Transferência" : ""),
      tx.account?.name ?? "",
      tx.destination_account?.name ?? "",
      STATUS_LABELS[tx.status] ?? tx.status,
      amountFormatted,
      tx.notes ?? "",
    ]
      .map((field) => escapeCsvField(String(field), delimiter))
      .join(delimiter);
  });

  const headerLine = headers
    .map((h) => escapeCsvField(h, delimiter))
    .join(delimiter);
  return `\uFEFF${[headerLine, ...rows].join("\r\n")}`;
}
