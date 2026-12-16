import { describe, expect, it } from "vitest";
import {
  centsToInputString,
  formatCurrencyCents,
  formatDateBr,
  getLastNMonths,
  getMonthRange,
  getPreviousYearMonth,
  parseCurrencyInputToCents,
  parseYearMonthParams,
} from "@/lib/formatters";

describe("formatters", () => {
  it("formats cents in BRL", () => {
    expect(formatCurrencyCents(12550)).toContain("125,50");
    expect(formatCurrencyCents(0)).toContain("0,00");
    expect(formatCurrencyCents(-5000)).toContain("50,00");
  });

  it("parses pt-BR and dot-decimal inputs into integer cents", () => {
    expect(parseCurrencyInputToCents("125,50")).toBe(12550);
    expect(parseCurrencyInputToCents("1.234,56")).toBe(123456);
    expect(parseCurrencyInputToCents("R$ 99,90")).toBe(9990);
    expect(parseCurrencyInputToCents("1234.56")).toBe(123456);
    expect(parseCurrencyInputToCents("1.000")).toBe(100000);
    expect(parseCurrencyInputToCents("-45,25")).toBe(-4525);
    expect(parseCurrencyInputToCents("abc")).toBeNull();
    expect(parseCurrencyInputToCents("")).toBeNull();
  });

  it("converts cents back to pt-BR input string", () => {
    expect(centsToInputString(12550)).toBe("125,50");
    expect(centsToInputString(0)).toBe("0,00");
  });

  it("formats YYYY-MM-DD dates without timezone shift", () => {
    expect(formatDateBr("2026-12-01")).toBe("01/12/2026");
    expect(formatDateBr("2026-01-31")).toBe("31/01/2026");
  });

  it("computes month boundaries and previous/last N months accurately", () => {
    expect(getMonthRange(2024, 2)).toEqual({
      startDate: "2024-02-01",
      endDate: "2024-02-29",
    });
    expect(getPreviousYearMonth(2026, 1)).toEqual({ year: 2025, month: 12 });
    const months = getLastNMonths(2026, 2, 3);
    expect(months.map((m) => m.key)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });

  it("validates year and month search params", () => {
    expect(parseYearMonthParams("2026", "5")).toEqual({ year: 2026, month: 5 });
    const fallback = parseYearMonthParams("1900", "13");
    expect(fallback.month).toBeGreaterThanOrEqual(1);
    expect(fallback.month).toBeLessThanOrEqual(12);
  });
});
