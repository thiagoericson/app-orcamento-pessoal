"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatMonthLabel,
  getNextYearMonth,
  getPreviousYearMonth,
  parseYearMonthParams,
} from "@/lib/formatters";

export function MonthSelector() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { year, month } = parseYearMonthParams(
    searchParams.get("year"),
    searchParams.get("month")
  );

  function navigateToPeriod(targetYear: number, targetMonth: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", String(targetYear));
    params.set("month", String(targetMonth));
    router.push(`${pathname}?${params.toString()}`);
  }

  const prev = getPreviousYearMonth(year, month);
  const next = getNextYearMonth(year, month);

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-2xs">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => navigateToPeriod(prev.year, prev.month)}
        aria-label="Mês anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="flex min-w-[145px] items-center justify-center gap-1.5 px-2 text-sm font-semibold">
        <Calendar className="h-3.5 w-3.5 text-primary" />
        <span>{formatMonthLabel(year, month)}</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => navigateToPeriod(next.year, next.month)}
        aria-label="Próximo mês"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
