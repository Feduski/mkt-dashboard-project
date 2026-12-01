"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, num, shortDate } from "@/lib/format";
import type { Currency } from "@/lib/types";

export function ReportChart({ data, currency, resultLabel }: { data: { date: string; spend: number; results: number }[]; currency: Currency; resultLabel: string }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="date" tickFormatter={(d: string) => String(Number(d.slice(8)))} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
          <YAxis yAxisId="s" tickFormatter={(v: number) => money(v, currency, { compact: true })} tickLine={false} axisLine={false} fontSize={11} width={74} stroke="var(--muted-foreground)" />
          <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} fontSize={11} width={32} stroke="var(--muted-foreground)" allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 12 }}
            labelFormatter={(d) => shortDate(String(d))}
            formatter={(v, name) => (name === "spend" ? [money(Number(v), currency), "Inversión"] : [num(Number(v), { decimals: 1 }), resultLabel])}
          />
          <Bar yAxisId="s" dataKey="spend" fill="var(--chart-1)" fillOpacity={0.25} radius={[3, 3, 0, 0]} isAnimationActive={false} />
          <Line yAxisId="r" dataKey="results" stroke="var(--chart-1)" strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium shadow-xs hover:bg-muted"
    >
      Descargar PDF
    </button>
  );
}
