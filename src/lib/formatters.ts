const BRL_FORMATTER = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const SHORT_MONTH_NAMES = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function formatCurrencyCents(cents: number): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return BRL_FORMATTER.format(safeCents / 100);
}

export function centsToInputString(cents: number): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return (safeCents / 100).toFixed(2).replace(".", ",");
}

/**
 * Converte entradas monetárias em pt-BR ("1.234,56") ou formato numérico ("1234.56")
 * para centavos inteiros. Retorna null quando inválido.
 */
export function parseCurrencyInputToCents(raw: string): number | null {
  const trimmed = raw.trim().replace(/R\$\s?/gi, "");
  if (!trimmed) return null;

  const isNegative = trimmed.startsWith("-");
  const unsigned = trimmed.replace(/^[+-]/, "").replace(/\s+/g, "");

  if (!/^[\d.,]+$/.test(unsigned)) {
    return null;
  }

  let normalized = unsigned;
  const lastComma = unsigned.lastIndexOf(",");
  const lastDot = unsigned.lastIndexOf(".");

  if (lastComma !== -1 && lastDot !== -1) {
    // O último separador indica a casa decimal
    if (lastComma > lastDot) {
      normalized = unsigned.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = unsigned.replace(/,/g, "");
    }
  } else if (lastComma !== -1) {
    normalized = unsigned.replace(/\./g, "").replace(",", ".");
  } else if (lastDot !== -1) {
    const parts = unsigned.split(".");
    // Se há múltiplos pontos ou exatamente 3 dígitos após o ponto (ex.: 1.000), trata como milhar
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      normalized = unsigned.replace(/\./g, "");
    }
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  const cents = Math.round(parsed * 100);
  return isNegative ? -cents : cents;
}

/**
 * Formata YYYY-MM-DD para DD/MM/YYYY sem conversão de fuso horário.
 */
export function formatDateBr(dateIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  if (!match) return dateIso;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
}

export function parseYearMonthParams(
  yearParam?: string | string[] | null,
  monthParam?: string | string[] | null
): { year: number; month: number } {
  const fallback = getCurrentYearMonth();
  const rawYear = Array.isArray(yearParam) ? yearParam[0] : yearParam;
  const rawMonth = Array.isArray(monthParam) ? monthParam[0] : monthParam;

  const year = Number(rawYear);
  const month = Number(rawMonth);

  if (
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= 2100 &&
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12
  ) {
    return { year, month };
  }

  return fallback;
}

export function getMonthRange(
  year: number,
  month: number
): { startDate: string; endDate: string } {
  const paddedMonth = String(month).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    startDate: `${year}-${paddedMonth}-01`,
    endDate: `${year}-${paddedMonth}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getPreviousYearMonth(
  year: number,
  month: number
): { year: number; month: number } {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

export function getNextYearMonth(
  year: number,
  month: number
): { year: number; month: number } {
  if (month === 12) {
    return { year: year + 1, month: 1 };
  }
  return { year, month: month + 1 };
}

export function getLastNMonths(
  endYear: number,
  endMonth: number,
  count: number
): Array<{ year: number; month: number; key: string; shortLabel: string }> {
  const result: Array<{
    year: number;
    month: number;
    key: string;
    shortLabel: string;
  }> = [];

  let cursorYear = endYear;
  let cursorMonth = endMonth;

  for (let i = 0; i < count; i++) {
    const paddedMonth = String(cursorMonth).padStart(2, "0");
    result.unshift({
      year: cursorYear,
      month: cursorMonth,
      key: `${cursorYear}-${paddedMonth}`,
      shortLabel: `${SHORT_MONTH_NAMES[cursorMonth - 1]}/${String(cursorYear).slice(-2)}`,
    });
    const prev = getPreviousYearMonth(cursorYear, cursorMonth);
    cursorYear = prev.year;
    cursorMonth = prev.month;
  }

  return result;
}

export function formatMonthLabel(year: number, month: number): string {
  const name = MONTH_NAMES[month - 1] ?? "Mês";
  return `${name} ${year}`;
}
