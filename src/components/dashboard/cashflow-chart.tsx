"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { MonthlyCashflowPoint } from "@/lib/finance";
import { formatCurrencyCents } from "@/lib/formatters";
import { useIsClient } from "@/lib/use-is-client";

export function CashflowChart({ data }: { data: MonthlyCashflowPoint[] }) {
  const isClient = useIsClient();

  const chartData = data.map((point) => ({
    label: point.label,
    Receitas: point.incomeCents / 100,
    Despesas: point.expenseCents / 100,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Receitas vs. Despesas (Últimos 6 meses)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          {!isClient ? (
            <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) =>
                    value >= 1000 ? `R$ ${(value / 1000).toFixed(0)}k` : `R$ ${value}`
                  }
                />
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
                <Legend />
                <Bar
                  dataKey="Receitas"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Despesas"
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
