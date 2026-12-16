"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CategoryExpenseSlice } from "@/lib/finance";
import { formatCurrencyCents } from "@/lib/formatters";
import { useIsClient } from "@/lib/use-is-client";

export function CategoryDonutChart({
  slices,
}: {
  slices: CategoryExpenseSlice[];
}) {
  const isClient = useIsClient();

  const chartData = slices.map((s) => ({
    name: s.name,
    value: s.amountCents / 100,
    color: s.color,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Despesas por Categoria</CardTitle>
      </CardHeader>
      <CardContent>
        {slices.length === 0 ? (
          <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
            Nenhuma despesa paga registrada neste mês.
          </div>
        ) : (
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-64 w-full">
              {!isClient ? (
                <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) =>
                        formatCurrencyCents(Math.round(Number(value ?? 0) * 100))
                      }
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "0.75rem",
                        color: "var(--card-foreground)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {slices.map((slice) => (
                <div
                  key={slice.categoryId}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate text-foreground">
                      {slice.name}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium text-foreground">
                      {formatCurrencyCents(slice.amountCents)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {slice.percentage}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
