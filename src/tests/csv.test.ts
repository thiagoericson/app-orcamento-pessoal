import { describe, expect, it } from "vitest";
import { escapeCsvField, serializeTransactionsToCsv } from "@/lib/csv";
import type { TransactionWithRelations } from "@/types/database";

describe("csv export", () => {
  it("escapes quotes, delimiters, and formula prefixes", () => {
    expect(escapeCsvField('Café "Especial"')).toBe('"Café ""Especial"""');
    expect(escapeCsvField("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvField("Mercado;Padaria", ";")).toBe('"Mercado;Padaria"');
    expect(escapeCsvField("45,90", ",")).toBe('"45,90"');
    expect(escapeCsvField("45,90", ";")).toBe("45,90");
  });

  it("serializes transactions with UTF-8 BOM and pt-BR columns", () => {
    const tx: TransactionWithRelations = {
      id: "tx-1",
      user_id: "user-1",
      type: "expense",
      amount_cents: 4590,
      date: "2026-12-15",
      description: "Almoço",
      notes: "Com equipe",
      status: "paid",
      account_id: "acc-1",
      destination_account_id: null,
      category_id: "cat-1",
      created_at: "",
      updated_at: "",
      account: {
        id: "acc-1",
        name: "Carteira",
        type: "wallet",
        color: "#0f766e",
        icon: "wallet",
      },
      destination_account: null,
      category: {
        id: "cat-1",
        name: "Alimentação",
        type: "expense",
        color: "#ea580c",
        icon: "utensils",
      },
    };

    const csv = serializeTransactionsToCsv([tx], ";");
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe(
      "15/12/2026;Despesa;Almoço;Alimentação;Carteira;;Pago;45,90;Com equipe"
    );
  });
});
