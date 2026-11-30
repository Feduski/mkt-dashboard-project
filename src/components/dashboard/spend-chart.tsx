"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, shortDate } from "@/lib/format";
import type { Currency } from "@/lib/types";

export function SpendChart({ data, currency }: { data: { date: string; meta: number; google: number }[]; currency: Currency }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="20%">
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="date"
            tickFormatter={(d: string) => String(Number(d.slice(8)))}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            stroke="var(--muted-foreground)"
            interval={2}
          />
          <YAxis
            tickFormatter={(v: number) => money(v, currency, { compact: true })}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            width={78}
            stroke="var(--muted-foreground)"
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 12 }}
            labelFormatter={(d) => shortDate(String(d))}
            formatter={(v, name) => [money(Number(v), currency), name === "meta" ? "Meta" : "Google"]}
          />
          <Bar dataKey="meta" stackId="s" fill="var(--chart-1)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="google" stackId="s" fill="var(--chart-3)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
