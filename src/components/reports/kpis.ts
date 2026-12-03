import type { ReportView } from "@/lib/data/queries";
import type { KpiKey } from "@/lib/data/report-store";
import { money, num, pct } from "@/lib/format";

// Indicadores del reporte, compartidos entre la vista en la app y el PDF.

export const kpiLabels: Record<KpiKey, string> = {
  spend: "Inversión",
  results: "Resultados",
  cpr: "Costo por resultado",
  roas: "ROAS",
  ctr: "CTR",
  impressions: "Impresiones",
};

export function kpiValues(v: ReportView) {
  const t = v.totals;
  const p = v.prevTotals;
  const cur = v.currency;
  const ratio = (a: number, b: number) => (b > 0 ? a / b : 0);
  const d = (a: number, b: number) => (b > 0 ? a / b - 1 : undefined);
  const cpr = ratio(t.spend, t.results);
  const pcpr = ratio(p.spend, p.results);
  const roas = ratio(t.revenue, t.spend);
  const ctr = ratio(t.clicks, t.impressions);
  const all: Record<KpiKey, { value: string; delta?: number; goodUp: boolean; show: boolean }> = {
    spend: { value: money(t.spend, cur), delta: d(t.spend, p.spend), goodUp: true, show: true },
    results: { value: num(t.results), delta: d(t.results, p.results), goodUp: true, show: true },
    cpr: { value: cpr > 0 ? money(cpr, cur) : "—", delta: cpr > 0 && pcpr > 0 ? cpr / pcpr - 1 : undefined, goodUp: false, show: true },
    roas: { value: num(roas, { decimals: 1 }), delta: d(roas, ratio(p.revenue, p.spend)), goodUp: true, show: roas > 0 },
    ctr: { value: pct(ctr, 2), delta: d(ctr, ratio(p.clicks, p.impressions)), goodUp: true, show: true },
    impressions: { value: num(t.impressions, { compact: true }), delta: d(t.impressions, p.impressions), goodUp: true, show: true },
  };
  return all;
}

