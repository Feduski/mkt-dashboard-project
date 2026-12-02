import "server-only";
import { accounts, brands, campaigns, clients } from "./data/seed";
import type { CampaignDraft } from "./types";

// Importación del plan de campañas desde Google Sheets. Acepta el link de una
// hoja compartida ("cualquier persona con el link") o el contenido pegado
// directamente desde la planilla. Cada fila se valida antes de crear nada.

export const SHEET_COLUMNS = [
  { key: "cliente", label: "Cliente", example: "Grupo Suplementos" },
  { key: "marca", label: "Marca", example: "Ultra" },
  { key: "canal", label: "Canal", example: "Meta" },
  { key: "tipo", label: "Tipo", example: "PF" },
  { key: "duracion", label: "Duración", example: "TC" },
  { key: "formato", label: "Formato", example: "DPA" },
  { key: "nombre", label: "Nombre", example: "Navidad" },
  { key: "objetivo", label: "Objetivo", example: "Ventas por catálogo" },
  { key: "diario", label: "Diario", example: "45000" },
  { key: "inicio", label: "Inicio", example: "10/12/2026" },
  { key: "fin", label: "Fin", example: "24/12/2026" },
  { key: "publico", label: "Público", example: "Advantage+ sin compradores 30 días" },
  { key: "creativos", label: "Creativos", example: "Catálogo + 2 placas" },
  { key: "notas", label: "Notas", example: "" },
] as const;

type Key = (typeof SHEET_COLUMNS)[number]["key"];

export type DraftInput = Omit<CampaignDraft, "id" | "updatedAt" | "updatedBy" | "status">;

export interface ImportRow {
  line: number;
  raw: Partial<Record<Key, string>>;
  draft: DraftInput | null;
  errors: string[];
  warnings: string[];
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const aliases: Record<string, Key> = {
  cliente: "cliente",
  marca: "marca",
  canal: "canal",
  plataforma: "canal",
  tipo: "tipo",
  duracion: "duracion",
  modo: "duracion",
  formato: "formato",
  nombre: "nombre",
  nombrecorto: "nombre",
  campana: "nombre",
  objetivo: "objetivo",
  diario: "diario",
  presupuestodiario: "diario",
  inicio: "inicio",
  desde: "inicio",
  fin: "fin",
  hasta: "fin",
  publico: "publico",
  audiencia: "publico",
  creativos: "creativos",
  notas: "notas",
};

/** CSV o TSV (lo que se copia de una planilla), con comillas. */
export function parseTable(text: string): string[][] {
  const clean = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").trim();
  const first = clean.split("\n")[0] ?? "";
  const delim = first.includes("\t") ? "\t" : (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delim) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** Link de Google Sheets → URL de exportación CSV de esa pestaña. */
export function sheetCsvUrl(url: string): string | null {
  const m = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!m) return null;
  const gid = url.match(/[#&?]gid=(\d+)/)?.[1] ?? "0";
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
}

function parseDate(s: string): string | null {
  const v = s.trim();
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m = iso ? null : v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
  if (!iso && !m) return null;
  const [y, mo, d] = iso ? [+iso[1], +iso[2], +iso[3]] : [m![3].length === 2 ? 2000 + +m![3] : +m![3], +m![2], +m![1]];
  // Descarta fechas que no existen, como 31/02
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseAmount(s: string): number | null {
  let v = s.replace(/[^\d.,-]/g, "");
  if (!v) return null;
  // 45.000 o 45.000,50 (formato argentino) vs. 45000.5
  if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, "").replace(",", ".");
  else if (/\.\d{3}(\.|$)/.test(v)) v = v.replace(/\./g, "");
  else v = v.replace(/,/g, "");
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function mapRows(table: string[][], allowedClientIds: string[]): { rows: ImportRow[]; missing: string[] } {
  const [header, ...body] = table;
  const cols = (header ?? []).map((h) => aliases[norm(h)] ?? null);
  const missing = (["marca", "nombre"] as Key[]).filter((k) => !cols.includes(k)).map((k) => SHEET_COLUMNS.find((c) => c.key === k)!.label);
  const allowed = new Set(allowedClientIds);
  const prefixOf = (brandId: string) => campaigns.find((c) => c.brandId === brandId)?.name.split("_")[0] ?? "";

  const rows = body.map((cells, i): ImportRow => {
    const raw: Partial<Record<Key, string>> = {};
    cols.forEach((k, j) => {
      if (k) raw[k] = (cells[j] ?? "").trim();
    });
    const errors: string[] = [];
    const warnings: string[] = [];

    const client = raw.cliente ? clients.find((c) => norm(c.name) === norm(raw.cliente!) || c.id === raw.cliente) : undefined;
    if (raw.cliente && !client) errors.push(`No encuentro el cliente "${raw.cliente}"`);
    if (client && !allowed.has(client.id)) errors.push(`No tenés acceso a ${client.name}`);
    const candidates = brands.filter((b) => allowed.has(b.clientId) && (!client || b.clientId === client.id));
    const brand = raw.marca ? candidates.find((b) => norm(b.name) === norm(raw.marca!) || norm(prefixOf(b.id)) === norm(raw.marca!)) : undefined;
    if (!raw.marca) errors.push("Falta la marca");
    else if (!brand && !errors.length) errors.push(`No encuentro la marca "${raw.marca}"`);

    const canal = norm(raw.canal ?? "");
    const platform = canal.startsWith("goo") || canal === "gg" ? "google" : canal === "" || canal.startsWith("meta") || canal.startsWith("face") || canal.startsWith("insta") ? "meta" : null;
    if (!platform) errors.push(`Canal "${raw.canal}" desconocido (usá Meta o Google)`);
    const account = brand && platform ? accounts.find((a) => a.brandId === brand.id && a.platform === platform) : undefined;
    if (brand && platform && !account) errors.push(`${brand.name} no tiene cuenta de ${platform === "meta" ? "Meta" : "Google"}`);

    const tipo = norm(raw.tipo ?? "");
    const type = tipo === "br" || tipo.startsWith("brand") ? "BR" : "PF";
    if (tipo && !["br", "pf"].includes(tipo) && !tipo.startsWith("brand") && !tipo.startsWith("perf")) warnings.push(`Tipo "${raw.tipo}" tomado como Performance`);
    const dur = norm(raw.duracion ?? "");
    const mode = dur === "tc" || dur.startsWith("tact") ? "TC" : "AON";

    const label = (raw.nombre ?? "").replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 40);
    if (!label) errors.push("Falta el nombre");
    const daily = raw.diario ? parseAmount(raw.diario) : null;
    if (raw.diario && daily === null) errors.push(`Diario "${raw.diario}" no es un número`);
    if (!raw.diario) warnings.push("Sin presupuesto diario");
    // La cuenta factura en dólares: un diario alto suele ser un monto en pesos
    if (account?.currency === "USD" && daily !== null && daily > 1000) warnings.push(`La cuenta factura en US$: ¿el diario de ${raw.diario} está en dólares?`);
    const start = raw.inicio ? parseDate(raw.inicio) : "2026-12-01";
    if (!start) errors.push(`Fecha de inicio "${raw.inicio}" no válida`);
    const end = raw.fin ? parseDate(raw.fin) : undefined;
    if (raw.fin && !end) errors.push(`Fecha de fin "${raw.fin}" no válida`);
    if (start && end && end < start) errors.push("La fecha de fin es anterior al inicio");
    if (mode === "TC" && !raw.fin) warnings.push("Táctica sin fecha de fin");

    const draft: DraftInput | null =
      errors.length === 0 && brand && account
        ? {
            clientId: brand.clientId,
            brandId: brand.id,
            accountId: account.id,
            type,
            mode,
            format: (raw.formato ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "PRO",
            label,
            objective: raw.objetivo || (type === "BR" ? "Alcance" : "Ventas"),
            dailyBudget: daily ?? 0,
            start: start!,
            end: end ?? undefined,
            audience: raw.publico ?? "",
            creatives: raw.creativos ?? "",
            notes: [raw.notas, "Importada desde Google Sheets"].filter(Boolean).join(" · "),
          }
        : null;
    return { line: i + 2, raw, draft, errors, warnings };
  });
  return { rows, missing };
}
