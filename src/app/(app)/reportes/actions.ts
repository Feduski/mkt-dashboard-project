"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getClient, getReportView } from "@/lib/data/queries";
import { draftReportTexts } from "@/lib/ai";
import { money, num, pct } from "@/lib/format";
import { getEntry, KPI_KEYS, REPORT_SECTIONS, saveEdits, setStatus, type KpiOverride, type SectionId } from "@/lib/data/report-store";
import type { ReportStatus } from "@/lib/types";

async function authorize(id: string) {
  const user = await requireRole("admin", "equipo");
  const entry = getEntry(id);
  if (!entry || !getClient(user, entry.report.clientId)) redirect("/reportes");
  return user;
}

export async function saveReport(id: string, qs: string, formData: FormData) {
  const user = await authorize(id);
  const hidden = REPORT_SECTIONS.map((s) => s.id).filter((s) => formData.get(`show_${s}`) !== "on") as SectionId[];
  const overrides: Record<string, KpiOverride> = {};
  for (const k of KPI_KEYS) {
    const value = String(formData.get(`ov_${k}`) ?? "").trim();
    if (value) overrides[k] = { value, note: String(formData.get(`ovnote_${k}`) ?? "").trim() };
  }
  saveEdits(
    id,
    {
      intro: String(formData.get("intro") ?? "").replace(/\r\n/g, "\n").trim(),
      conclusions: String(formData.get("conclusions") ?? "").replace(/\r\n/g, "\n").trim(),
      hidden,
      overrides,
    },
    user.id,
  );
  revalidatePath("/", "layout");
  redirect(`/reportes/${id}${qs}`);
}

export async function changeStatus(id: string, status: ReportStatus) {
  const user = await authorize(id);
  setStatus(id, status, user.id);
  revalidatePath("/", "layout");
}

/** Redacta la bajada y las conclusiones con IA a partir de los datos del período. */
export async function draftWithAI(id: string, qs: string) {
  const user = await authorize(id);
  const v = await getReportView(user, id);
  const sep = qs ? `${qs}&` : "?";
  if (!v) redirect("/reportes");
  const t = v.totals;
  const p = v.prevTotals;
  const cur = v.currency;
  const delta = (a: number, b: number) => (b > 0 ? `${a / b - 1 >= 0 ? "+" : ""}${pct(a / b - 1)}` : "s/d");
  const lines = [
    `Cliente: ${v.client.name} (${v.client.industry}). Objetivo: ${v.client.objective}. Resultado principal: ${v.client.resultLabel}.`,
    `Reporte ${v.report.type} del ${v.report.periodStart} al ${v.report.periodEnd}. Período anterior de comparación: ${v.prevLabel}.`,
    `Inversión: ${money(t.spend, cur)} (${delta(t.spend, p.spend)} vs. anterior).`,
    `${v.client.resultLabel}: ${num(t.results)} (${delta(t.results, p.results)}).`,
    t.results > 0 ? `Costo por resultado: ${money(t.spend / t.results, cur)} (anterior ${p.results > 0 ? money(p.spend / p.results, cur) : "s/d"}).` : "",
    t.revenue > 0 ? `Ingresos atribuidos: ${money(t.revenue, cur)}; ROAS ${num(t.revenue / t.spend, { decimals: 1 })} (anterior ${p.spend > 0 ? num(p.revenue / p.spend, { decimals: 1 }) : "s/d"}).` : "",
    `Impresiones: ${num(t.impressions)}; CTR ${pct(t.impressions > 0 ? t.clicks / t.impressions : 0, 2)}.`,
    ...v.channels.map((c) => `Canal ${c.platform}: inversión ${money(c.native.spend, c.currency)}, ${num(c.native.results)} resultados.`),
    "Campañas (de mayor a menor inversión):",
    ...v.campaigns.slice(0, 8).map(
      (c) =>
        `- ${c.name} (${c.type === "BR" ? "branding" : "performance"}, ${c.objective}): ${money(c.totals.spend, cur)}, ${num(c.totals.results)} resultados${c.totals.revenue > 0 ? `, ROAS ${num(c.totals.revenue / c.totals.spend, { decimals: 1 })}` : ""}`,
    ),
  ].filter(Boolean);

  let status = "ok";
  try {
    const draft = await draftReportTexts(lines.join("\n"));
    if (draft) saveEdits(id, { ...v.edits, intro: draft.intro, conclusions: draft.conclusions }, user.id, "Textos redactados con IA");
    else {
      // Sin clave: se vuelve al texto sugerido armado con los datos
      saveEdits(id, { ...v.edits, ...v.suggested }, user.id, "Textos sugeridos a partir de los datos");
      status = "sin-clave";
    }
  } catch {
    status = "error";
  }
  revalidatePath("/", "layout");
  redirect(`/reportes/${id}${sep}editar=1&ia=${status}`);
}
