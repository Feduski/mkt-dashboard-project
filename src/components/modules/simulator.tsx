"use client";

import { useMemo, useState } from "react";
import { Area, ComposedChart, CartesianGrid, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Save } from "lucide-react";
import { simulate } from "@/lib/sim";
import { money, num } from "@/lib/format";
import type { SimBrand } from "@/lib/data/modules";
import { cn } from "@/lib/utils";

interface Props {
  brands: SimBrand[];
  initial: { id?: string; brandId: string; amount?: number; days: number; name: string };
  action: (formData: FormData) => void;
}

const inputCls = "h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring";

export function Simulator({ brands, initial, action }: Props) {
  const [brandId, setBrandId] = useState(initial.brandId);
  const brand = brands.find((b) => b.brandId === brandId) ?? brands[0];
  const monthly = brand.baseline.days > 0 ? brand.baseline.spend / brand.baseline.days : 0;
  const [days, setDays] = useState(initial.days);
  const [amount, setAmount] = useState<number>(initial.amount ?? Math.round(monthly * initial.days));
  const [name, setName] = useState(initial.name);
  const cur = brand.currency;
  const label = brand.resultLabel.toLowerCase();
  const ecommerce = brand.baseline.revenue > 0;
  const sim = useMemo(() => simulate(brand.baseline, amount, days), [brand, amount, days]);
  const current = Math.round(monthly * days);
  const roundTo = cur === "USD" ? 10 : 50000;
  const round = (n: number) => Math.max(roundTo, Math.round(n / roundTo) * roundTo);

  const curve = useMemo(() => {
    const max = Math.max(current * 2.5, amount * 1.2);
    return Array.from({ length: 26 }, (_, i) => {
      const x = (max / 25) * i;
      const s = simulate(brand.baseline, x, days);
      return { x, expected: s.results.expected, range: [s.results.low, s.results.high] as [number, number] };
    });
  }, [brand, current, amount, days]);

  const changeBrand = (id: string) => {
    const b = brands.find((x) => x.brandId === id)!;
    setBrandId(id);
    setAmount(Math.round((b.baseline.spend / (b.baseline.days || 30)) * days));
  };

  const presets = [
    { label: "−20%", value: round(current * 0.8) },
    { label: "Igual que hoy", value: round(current) },
    { label: "+20%", value: round(current * 1.2) },
    { label: "+50%", value: round(current * 1.5) },
    ...(brand.nextBudget > 0 && days === 31 ? [{ label: "Presupuesto dic.", value: brand.nextBudget }] : []),
  ];

  const range = (r: { low: number; high: number }, fmt: (n: number) => string) => `${fmt(r.low)} a ${fmt(r.high)}`;
  const m = (n: number) => money(n, cur, { compact: true });

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
      <form action={action} className="space-y-4 rounded-xl border bg-card p-5 shadow-xs">
        <input type="hidden" name="id" value={initial.id ?? ""} />
        <input type="hidden" name="currency" value={cur} />
        <label className="block">
          <span className="text-xs font-medium">Marca</span>
          <select name="brandId" value={brandId} onChange={(e) => changeBrand(e.target.value)} className={cn(inputCls, "mt-1")}>
            {brands.map((b) => (
              <option key={b.brandId} value={b.brandId}>
                {b.brandName === b.clientName ? b.brandName : `${b.brandName} · ${b.clientName}`}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium">Si invierto ({cur === "USD" ? "US$" : "$"})</span>
          <input
            type="number"
            name="amount"
            min={0}
            step="any"
            value={Number.isFinite(amount) ? amount : 0}
            onChange={(e) => setAmount(Number(e.target.value))}
            className={cn(inputCls, "mt-1 text-lg font-semibold tabular-nums")}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              type="button"
              key={p.label}
              onClick={() => setAmount(p.value)}
              className={cn("h-7 rounded-full border px-2.5 text-xs hover:bg-muted", Math.abs(amount - p.value) < 1 && "border-primary bg-accent text-accent-foreground")}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="text-xs font-medium">En cuántos días</span>
          <select name="days" value={days} onChange={(e) => setDays(Number(e.target.value))} className={cn(inputCls, "mt-1")}>
            <option value={7}>7 días (una semana)</option>
            <option value={15}>15 días</option>
            <option value={30}>30 días</option>
            <option value={31}>31 días (diciembre)</option>
          </select>
        </label>
        <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          Base: últimos 30 días de {brand.brandName}. Se invirtieron {money(brand.baseline.spend, cur)}
          {brand.baseline.results > 0 && (
            <>
              {" "}
              con {num(brand.baseline.results)} {label} ({money(brand.baseline.spend / brand.baseline.results, cur)} c/u)
            </>
          )}
          . Ritmo actual para {days} días: {money(current, cur)}.
        </p>
        <div className="border-t pt-4">
          <label className="block">
            <span className="text-xs font-medium">Nombre del escenario</span>
            <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={`${brand.brandName} diciembre`} className={cn(inputCls, "mt-1")} />
          </label>
          <div className="mt-3 flex gap-2">
            <button className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Save className="size-4" /> {initial.id ? "Guardar" : "Guardar escenario"}
            </button>
            {initial.id && (
              <button name="asNew" value="1" className="h-9 rounded-md border bg-card px-3 text-sm hover:bg-muted">
                Guardar como nuevo
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="min-w-0 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label={`Proyección de ${label}`} value={brand.baseline.results > 0 ? num(sim.results.expected) : "—"} sub={brand.baseline.results > 0 ? `rango ${range(sim.results, (n) => num(n))}` : "La marca no tiene campañas de resultados"} highlight />
          <Stat label={`Costo por ${label.replace(/s$/, "")}`} value={sim.cpr.expected > 0 ? money(sim.cpr.expected, cur) : "—"} sub={sim.cpr.expected > 0 ? `entre ${range(sim.cpr, (n) => money(n, cur))}` : undefined} />
          {ecommerce ? (
            <Stat label="Ingresos y ROAS" value={m(sim.revenue.expected)} sub={`ROAS ${num(sim.roas.expected, { decimals: 1 })} (${range(sim.roas, (n) => num(n, { decimals: 1 }))})`} />
          ) : (
            <Stat label="Clics" value={num(sim.clicks, { compact: true })} sub="estimados" />
          )}
          <Stat label="Impresiones" value={num(sim.impressions, { compact: true })} sub={`${sim.scale > 0 ? num(sim.scale, { decimals: 2 }) : 0} veces el ritmo actual`} />
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="text-sm font-semibold">Cuánto rinde cada peso extra</div>
          <p className="text-xs text-muted-foreground">
            {brand.resultLabel} esperados según la inversión, con el rango bajo y alto. La curva se aplana: duplicar la inversión no duplica los resultados.
          </p>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={curve} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="x" type="number" domain={[0, "dataMax"]} tickFormatter={(v: number) => (v === 0 ? "0" : m(v))} tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis tickFormatter={(v: number) => num(v, { compact: true })} tickLine={false} axisLine={false} fontSize={11} width={48} stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 12 }}
                  labelFormatter={(v) => `Inversión ${money(Number(v), cur)}`}
                  formatter={(v, n) => (n === "range" && Array.isArray(v) ? [`${num(Number(v[0]))} a ${num(Number(v[1]))}`, "Rango"] : [num(Number(v)), "Esperado"])}
                />
                <Area dataKey="range" stroke="none" fill="var(--chart-1)" fillOpacity={0.12} isAnimationActive={false} />
                <Line dataKey="expected" stroke="var(--chart-1)" strokeWidth={2} dot={false} isAnimationActive={false} />
                <ReferenceLine x={current} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "Hoy", fontSize: 11, fill: "var(--muted-foreground)", position: "insideTopLeft" }} />
                <ReferenceLine x={amount} stroke="var(--chart-4)" strokeWidth={2} label={{ value: "Simulado", fontSize: 11, fill: "var(--chart-4)", position: "insideTopRight" }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-xl border bg-card p-4 shadow-xs", highlight && "border-primary/40 bg-accent/30")}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
