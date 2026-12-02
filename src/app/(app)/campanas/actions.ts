"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getClient } from "@/lib/data/queries";
import { draftInScope } from "@/lib/data/modules";
import { accounts } from "@/lib/data/seed";
import { deleteDraft, dropPendingImport, getPendingImport, savePendingImport, setDraftStatus, upsertDraft } from "@/lib/data/work-store";
import { visibleClientIds } from "@/lib/data/queries";
import { mapRows, parseTable, sheetCsvUrl, type ImportRow } from "@/lib/sheet-import";
import type { DraftStatus } from "@/lib/types";

function done(back: string): never {
  revalidatePath("/campanas");
  redirect(back);
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function saveDraft(back: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const account = accounts.find((a) => a.id === str(formData, "accountId"));
  if (!account || !getClient(user, account.clientId)) done(back);
  const id = str(formData, "id");
  const existing = id ? draftInScope(user, id) : null;
  const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  const start = str(formData, "start");
  const end = str(formData, "end");
  const daily = Number(str(formData, "dailyBudget").replace(",", "."));
  upsertDraft({
    id: existing?.id,
    clientId: account.clientId,
    brandId: account.brandId,
    accountId: account.id,
    type: str(formData, "type") === "BR" ? "BR" : "PF",
    mode: str(formData, "mode") === "TC" ? "TC" : "AON",
    format: str(formData, "format").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "PRO",
    label: str(formData, "label").replace(/[^\p{L}\p{N} ]/gu, "").slice(0, 40) || "Nueva",
    objective: str(formData, "objective") || "Ventas",
    dailyBudget: Number.isFinite(daily) && daily > 0 ? daily : 0,
    start: isDate(start) ? start : "2026-12-01",
    end: isDate(end) ? end : undefined,
    audience: str(formData, "audience"),
    creatives: str(formData, "creatives"),
    notes: str(formData, "notes"),
    status: existing?.status ?? "borrador",
    updatedBy: user.id,
  });
  done(back);
}

export async function changeDraftStatus(id: string, status: DraftStatus, back: string) {
  const user = await requireRole("admin", "equipo");
  if (draftInScope(user, id)) setDraftStatus(id, status, user.id);
  done(back);
}

export async function removeDraft(id: string, back: string) {
  const user = await requireRole("admin", "equipo");
  if (draftInScope(user, id)) deleteDraft(id);
  done(back);
}

/** Lee la planilla (link o contenido pegado), valida cada fila y muestra la vista previa. */
export async function previewImport(back: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const url = str(formData, "url");
  const pasted = String(formData.get("pasted") ?? "");
  const sep = back.includes("?") ? "&" : "?";
  let text = pasted;
  let source = "Contenido pegado";
  if (url) {
    const csvUrl = sheetCsvUrl(url);
    if (!csvUrl) redirect(`${back}${sep}importar=1&error=link`);
    try {
      const res = await fetch(csvUrl, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(8000) });
      const body = await res.text();
      // Si la hoja no es pública, Google devuelve la página de login en HTML
      if (!res.ok || /<html/i.test(body.slice(0, 500))) throw new Error("privada");
      text = body;
      source = "Google Sheets";
    } catch {
      redirect(`${back}${sep}importar=1&error=acceso`);
    }
  }
  if (!text.trim()) redirect(`${back}${sep}importar=1&error=vacio`);
  const { rows, missing } = mapRows(parseTable(text), visibleClientIds(user));
  // Sin Marca ni Nombre en los encabezados, todas las filas fallarían igual
  if (missing.length > 0) redirect(`${back}${sep}importar=1&error=columnas`);
  if (rows.length === 0) redirect(`${back}${sep}importar=1&error=vacio`);
  const id = savePendingImport<ImportRow>({ by: user.id, source, rows, missing });
  redirect(`${back}${sep}importar=${id}`);
}

export async function confirmImport(importId: string, back: string) {
  const user = await requireRole("admin", "equipo");
  const p = getPendingImport<ImportRow>(importId, user.id);
  if (!p) done(back);
  const allowed = new Set(visibleClientIds(user));
  let n = 0;
  for (const r of p.rows) {
    if (!r.draft || !allowed.has(r.draft.clientId)) continue;
    upsertDraft({ ...r.draft, status: "borrador", updatedBy: user.id });
    n++;
  }
  dropPendingImport(importId);
  revalidatePath("/", "layout");
  redirect(`${back}${back.includes("?") ? "&" : "?"}importadas=${n}`);
}
