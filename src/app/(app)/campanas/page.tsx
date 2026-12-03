import Link from "next/link";
import { AlertCircle, ArrowRight, Check, ChevronRight, Download, FileSpreadsheet, Link2, Pencil, Plus, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { draftName, getCampaignsView } from "@/lib/data/modules";
import { accounts } from "@/lib/data/seed";
import { getOverview, type Totals } from "@/lib/data/queries";
import { buildHierarchy } from "@/lib/data/adsets";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, money, num, pct, shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, PlatformBadge } from "@/components/dashboard/bits";
import { DraftForm } from "@/components/modules/draft-form";
import type { Currency, DraftStatus } from "@/lib/types";
import { changeDraftStatus, confirmImport, previewImport, removeDraft, saveDraft } from "./actions";
import { getPendingImport } from "@/lib/data/work-store";
import { SHEET_COLUMNS, type ImportRow } from "@/lib/sheet-import";
import { cn } from "@/lib/utils";

const STATUS: Record<DraftStatus, { label: string; variant: "outline" | "warning" | "success"; next?: DraftStatus; nextLabel?: string }> = {
  borrador: { label: "Borrador", variant: "outline", next: "lista", nextLabel: "Marcar lista" },
  lista: { label: "Lista para subir", variant: "warning", next: "creada", nextLabel: "Crear en pausa" },
  creada: { label: "Creada en pausa", variant: "success" },
};

export default async function CampanasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const qs = withFilters(f);
  const href = (extra?: string) => `/campanas${qs}${extra ? `${qs ? "&" : "?"}${extra}` : ""}`;
  const back = href();
  const { drafts, options } = getCampaignsView(user, f);
  const o = await getOverview(user, f);
  const editId = typeof sp.editar === "string" ? sp.editar : undefined;
  const editing = editId ? drafts.find((d) => d.id === editId) : undefined;
  const creating = sp.nueva === "1";
  const importParam = typeof sp.importar === "string" ? sp.importar : undefined;
  const pendingImport = importParam && importParam !== "1" ? getPendingImport<ImportRow>(importParam, user.id) : null;
  const importError = typeof sp.error === "string" ? sp.error : undefined;
  const imported = typeof sp.importadas === "string" ? Number(sp.importadas) : null;
  const cur = o.currency;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Campañas" description="Plan de pauta activo y campañas nuevas armadas con la plantilla de la agencia.">
        {!creating && !editing && (
          <div className="flex gap-2">
          <Link href={href("importar=1")} className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-card px-3 text-sm font-medium shadow-xs hover:bg-muted">
            <FileSpreadsheet className="size-4" /> Importar desde Sheet
          </Link>
          <Link href={href("nueva=1")} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <Plus className="size-4" /> Nueva campaña
          </Link>
          </div>
        )}
      </PageHeader>

      {imported !== null && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm">
          <Check className="size-4 text-success" /> Se crearon {imported} {imported === 1 ? "campaña" : "campañas"} en borrador desde la planilla. Revisalas y marcalas como listas.
        </div>
      )}

      {importParam === "1" && <ImportForm back={back} error={importError} />}
      {importParam && importParam !== "1" && (pendingImport ? <ImportPreview p={pendingImport} back={back} retry={href("importar=1")} /> : <ImportForm back={back} error="expirada" />)}

      {(creating || editing) && (
        <div className="mb-4">
          <DraftForm key={editing?.id ?? "nueva"} options={options} draft={editing} action={saveDraft.bind(null, back)} cancelHref={back} />
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Campañas nuevas</CardTitle>
            <CardDescription>
              Borrador → lista para subir → creada en pausa. En la versión con integración, &quot;Crear en pausa&quot; la sube a Meta por API para que nadie la cargue a mano.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          {drafts.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">No hay campañas nuevas para este filtro.</p>
          ) : (
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Campaña</th>
                  <th className="px-3 py-2 font-medium">Cuenta</th>
                  <th className="px-3 py-2 text-right font-medium">Diario</th>
                  <th className="px-3 py-2 font-medium">Fechas</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                  <th className="w-80" />
                </tr>
              </thead>
              <tbody>
                {drafts.map((d) => {
                  const s = STATUS[d.status];
                  return (
                    <tr key={d.id} className="border-b align-top last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-mono text-[13px] font-medium">{d.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {d.clientName} · {d.objective}
                        </div>
                        {(d.audience || d.creatives) && (
                          <div className="mt-1 max-w-md text-xs text-muted-foreground">
                            {d.audience && <div>Público: {d.audience}</div>}
                            {d.creatives && <div>Creativos: {d.creatives}</div>}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <PlatformBadge platform={d.platform} />
                        <div className="text-xs text-muted-foreground">{d.accountName}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{d.dailyBudget > 0 ? money(d.dailyBudget, d.currency) : "—"}</td>
                      <td className="px-3 py-3 text-xs">
                        {shortDate(d.start)} {d.end ? `al ${shortDate(d.end)}` : "· always on"}
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant={s.variant}>{s.label}</Badge>
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          {d.authorName} · {dateTime(d.updatedAt)}
                        </div>
                      </td>
                      <td className="pr-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {s.next && (
                            <form action={changeDraftStatus.bind(null, d.id, s.next, back)}>
                              <button className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md border bg-card px-2.5 text-xs font-medium hover:bg-muted">
                                <ArrowRight className="size-3.5" /> {s.nextLabel}
                              </button>
                            </form>
                          )}
                          {d.status !== "borrador" && (
                            <form action={changeDraftStatus.bind(null, d.id, "borrador", back)}>
                              <button className="h-8 whitespace-nowrap rounded-md px-2 text-xs text-muted-foreground hover:bg-muted">Volver a borrador</button>
                            </form>
                          )}
                          <Link href={href(`editar=${d.id}`)} aria-label="Editar" title="Editar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                            <Pencil className="size-4" />
                          </Link>
                          <form action={removeDraft.bind(null, d.id, back)}>
                            <button aria-label="Borrar" title="Borrar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                              <Trash2 className="size-4" />
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Drilldown sp={sp} qs={qs} f={f} rows={o.campaignRows} currency={cur} />
    </div>
  );
}

const importErrors: Record<string, string> = {
  link: "Ese link no parece de Google Sheets. Copiá el link de la hoja desde el navegador.",
  acceso: "No pude leer la hoja. Compartila como \"Cualquier persona con el link puede ver\" o pegá el contenido abajo.",
  vacio: "La planilla está vacía o no tiene filas debajo de los encabezados.",
  columnas: "No encuentro las columnas Marca y Nombre en la primera fila. Usá los encabezados de la plantilla.",
  expirada: "La vista previa ya no está disponible. Volvé a cargar la planilla.",
};

function ImportForm({ back, error }: { back: string; error?: string }) {
  return (
    <form action={previewImport.bind(null, back)} className="mb-4 rounded-xl border-2 border-primary/30 bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <FileSpreadsheet className="size-4" /> Importar campañas desde Google Sheets
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            Cada fila de la planilla se vuelve una campaña en borrador con el nombre armado según la nomenclatura. Antes de crear nada te muestro qué filas están bien y cuáles hay que corregir.
          </p>
        </div>
        <a href="/plantilla-campanas.csv" download className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted">
          <Download className="size-3.5" /> Descargar plantilla
        </a>
      </div>
      {error && (
        <p className="mt-3 flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="size-3.5" /> {importErrors[error] ?? "No se pudo leer la planilla."}
        </p>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium">Link de la hoja</span>
          <input name="url" placeholder="https://docs.google.com/spreadsheets/d/…" className="mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
          <span className="mt-1 block text-[11px] text-muted-foreground">Tiene que estar compartida como &quot;Cualquier persona con el link puede ver&quot;. Se lee la pestaña que tengas abierta en el link.</span>
        </label>
        <label className="block">
          <span className="text-xs font-medium">O pegá las filas copiadas de la planilla (con encabezados)</span>
          <textarea name="pasted" rows={4} className="mt-1 w-full rounded-md border bg-background p-2 font-mono text-xs outline-none focus:ring-2 focus:ring-ring" placeholder={SHEET_COLUMNS.map((c) => c.label).join("\t")} />
        </label>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Columnas: {SHEET_COLUMNS.map((c) => c.label).join(", ")}. Obligatorias: Marca y Nombre. Fechas como 10/12/2026, montos como 45000 o 45.000.
      </p>
      <div className="mt-4 flex justify-end gap-2">
        <Link href={back} className="h-9 rounded-md px-4 text-sm leading-9 hover:bg-muted">
          Cancelar
        </Link>
        <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Ver vista previa</button>
      </div>
    </form>
  );
}

function ImportPreview({ p, back, retry }: { p: { id: string; source: string; rows: ImportRow[]; missing: string[] }; back: string; retry: string }) {
  const ok = p.rows.filter((r) => r.draft);
  const bad = p.rows.length - ok.length;
  return (
    <div className="mb-4 rounded-xl border-2 border-primary/30 bg-card shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <FileSpreadsheet className="size-4" /> Vista previa de la importación
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {p.source} · {p.rows.length} filas · <span className="text-success">{ok.length} listas para crear</span>
            {bad > 0 && <span className="text-destructive"> · {bad} con errores (no se crean)</span>}
          </p>
          {p.missing.length > 0 && <p className="mt-1 text-xs text-destructive">Faltan columnas: {p.missing.join(", ")}</p>}
        </div>
        <div className="flex gap-2">
          <Link href={retry} className="h-9 rounded-md px-3 text-sm leading-9 hover:bg-muted">
            Cargar otra
          </Link>
          {ok.length > 0 && (
            <form action={confirmImport.bind(null, p.id, back)}>
              <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                Crear {ok.length} {ok.length === 1 ? "borrador" : "borradores"}
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="mt-3 overflow-x-auto pb-2">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="px-5 py-2 font-medium">Fila</th>
              <th className="px-3 py-2 font-medium">Campaña que se crea</th>
              <th className="px-3 py-2 font-medium">Cuenta</th>
              <th className="px-3 py-2 text-right font-medium">Diario</th>
              <th className="px-3 py-2 font-medium">Fechas</th>
              <th className="px-3 py-2 font-medium">Revisión</th>
            </tr>
          </thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.line} className={cn("border-b align-top last:border-0", !r.draft && "bg-destructive/5")}>
                <td className="px-5 py-2.5 text-xs text-muted-foreground tabular-nums">{r.line}</td>
                <td className="px-3 py-2.5">
                  {r.draft ? <div className="font-mono text-[13px] font-medium">{draftName(r.draft)}</div> : <div className="text-muted-foreground">{[r.raw.marca, r.raw.nombre].filter(Boolean).join(" · ") || "—"}</div>}
                  <div className="text-xs text-muted-foreground">{r.raw.cliente ?? ""} {r.draft?.objective ? `· ${r.draft.objective}` : ""}</div>
                </td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.draft ? accountLabel(r.draft.accountId) : r.raw.canal || "—"}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{r.draft?.dailyBudget ? money(r.draft.dailyBudget, accountCurrency(r.draft.accountId)) : "—"}</td>
                <td className="px-3 py-2.5 text-xs">{r.draft ? `${shortDate(r.draft.start)}${r.draft.end ? ` al ${shortDate(r.draft.end)}` : " · always on"}` : "—"}</td>
                <td className="px-3 py-2.5 text-xs">
                  {r.errors.map((e) => (
                    <div key={e} className="flex items-start gap-1 text-destructive">
                      <AlertCircle className="mt-0.5 size-3 shrink-0" /> {e}
                    </div>
                  ))}
                  {r.warnings.map((w) => (
                    <div key={w} className="text-[oklch(0.5_0.12_70)]">{w}</div>
                  ))}
                  {r.draft && r.warnings.length === 0 && <span className="inline-flex items-center gap-1 text-success"><Check className="size-3" /> OK</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function accountLabel(id: string) {
  const a = accounts.find((x) => x.id === id);
  return a ? `${a.platform === "meta" ? "Meta" : "Google"} · ${a.name}` : "";
}

function accountCurrency(id: string) {
  return accounts.find((x) => x.id === id)?.currency ?? "ARS";
}

// ---------------------------------------------------------------------------
// Campañas > Conjuntos > Anuncios

type Level = "campanas" | "conjuntos" | "anuncios";
type ColId = "estado" | "objetivo" | "inversion" | "impresiones" | "clics" | "ctr" | "cpc" | "cpm" | "resultados" | "cpr" | "ingresos" | "roas";

const COLS: { id: ColId; label: string; numeric?: boolean }[] = [
  { id: "estado", label: "Estado" },
  { id: "objetivo", label: "Objetivo" },
  { id: "inversion", label: "Inversión", numeric: true },
  { id: "impresiones", label: "Impresiones", numeric: true },
  { id: "clics", label: "Clics", numeric: true },
  { id: "ctr", label: "CTR", numeric: true },
  { id: "cpc", label: "CPC", numeric: true },
  { id: "cpm", label: "CPM", numeric: true },
  { id: "resultados", label: "Resultados", numeric: true },
  { id: "cpr", label: "Costo por resultado", numeric: true },
  { id: "ingresos", label: "Ingresos", numeric: true },
  { id: "roas", label: "ROAS", numeric: true },
];
const DEFAULT_COLS: ColId[] = ["estado", "objetivo", "inversion", "ctr", "resultados", "cpr", "roas"];

interface DrillRow {
  id: string;
  name: string;
  sub: string;
  status: "activa" | "pausada";
  objective: string;
  totals: Totals;
  href?: string;
}

function metric(col: ColId, t: Totals, cur: Currency) {
  const dash = <span className="text-muted-foreground">—</span>;
  switch (col) {
    case "inversion":
      return t.spend > 0 ? money(t.spend, cur, { compact: true }) : dash;
    case "impresiones":
      return t.impressions > 0 ? num(t.impressions, { compact: true }) : dash;
    case "clics":
      return t.clicks > 0 ? num(t.clicks) : dash;
    case "ctr":
      return t.impressions > 0 ? pct(t.clicks / t.impressions, 2) : dash;
    case "cpc":
      return t.clicks > 0 ? money(t.spend / t.clicks, cur) : dash;
    case "cpm":
      return t.impressions > 0 ? money((t.spend / t.impressions) * 1000, cur) : dash;
    case "resultados":
      return t.results > 0 ? num(t.results) : dash;
    case "cpr":
      return t.results > 0 ? money(t.spend / t.results, cur) : dash;
    case "ingresos":
      return t.revenue > 0 ? money(t.revenue, cur, { compact: true }) : dash;
    case "roas":
      return t.revenue > 0 && t.spend > 0 ? num(t.revenue / t.spend, { decimals: 1 }) : dash;
    default:
      return dash;
  }
}

function sumOf(rows: { totals: Totals }[]): Totals {
  return rows.reduce(
    (s, r) => ({
      spend: s.spend + r.totals.spend,
      impressions: s.impressions + r.totals.impressions,
      clicks: s.clicks + r.totals.clicks,
      results: s.results + r.totals.results,
      revenue: s.revenue + r.totals.revenue,
    }),
    { spend: 0, impressions: 0, clicks: 0, results: 0, revenue: 0 },
  );
}

function Drilldown({
  sp,
  qs,
  f,
  rows,
  currency,
}: {
  sp: Record<string, string | string[] | undefined>;
  qs: string;
  f: ReturnType<typeof parseFilters>;
  rows: Awaited<ReturnType<typeof getOverview>>["campaignRows"];
  currency: Currency;
}) {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const level: Level = one("nivel") === "conjuntos" || one("nivel") === "anuncios" ? (one("nivel") as Level) : "campanas";
  const campId = one("campana");
  const setId = one("conjunto");
  const q = (one("q") ?? "").trim();
  // "col" llega repetido desde el formulario de columnas; en los links se guarda como "cols=a,b"
  const colParam = one("cols") ?? (sp.col ? [sp.col].flat().filter(Boolean).join(",") : undefined) ?? undefined;
  const cols: ColId[] = colParam ? COLS.map((c) => c.id).filter((id) => colParam.split(",").includes(id)) : DEFAULT_COLS;

  const { adSets, ads } = buildHierarchy(rows);
  const camp = campId ? rows.find((c) => c.id === campId) : undefined;
  const set = setId ? adSets.find((s) => s.id === setId) : undefined;

  const link = (changes: Record<string, string | undefined>) => {
    const p = new URLSearchParams(qs.slice(1));
    const cur: Record<string, string | undefined> = { nivel: level === "campanas" ? undefined : level, campana: campId, conjunto: setId, cols: colParam, q: q || undefined, ...changes };
    for (const [k, v] of Object.entries(cur)) if (v) p.set(k, v);
    const s = p.toString();
    return `/campanas${s ? `?${s}` : ""}#jerarquia`;
  };

  const match = (name: string) => !q || name.toLowerCase().includes(q.toLowerCase());
  const visibleSets = adSets.filter((s) => (!camp || s.campaignId === camp.id) && (level !== "anuncios" || !set || s.id === set.id));
  const visibleAds = ads.filter((a) => (!camp || a.campaignId === camp.id) && (!set || a.adSetId === set.id));

  let list: DrillRow[];
  if (level === "campanas") {
    list = rows.map((c) => ({
      id: c.id,
      name: c.name,
      sub: `${c.brandName} · ${c.platform === "meta" ? "Meta" : "Google"} · ${c.type === "PF" ? "Performance" : "Branding"} ${c.mode === "AON" ? "always on" : "táctica"}`,
      status: "activa",
      objective: c.objective,
      totals: c.totals,
      href: link({ nivel: "conjuntos", campana: c.id, conjunto: undefined, q: undefined }),
    }));
  } else if (level === "conjuntos") {
    list = visibleSets.map((s) => ({
      id: s.id,
      name: s.name,
      sub: s.campaignName,
      status: s.status,
      objective: rows.find((c) => c.id === s.campaignId)?.objective ?? "",
      totals: s.totals,
      href: link({ nivel: "anuncios", campana: s.campaignId, conjunto: s.id, q: undefined }),
    }));
  } else {
    list = visibleAds.map((a) => ({
      id: a.id,
      name: a.name,
      sub: `${a.format} · ${a.adSetName}`,
      status: a.status,
      objective: rows.find((c) => c.id === a.campaignId)?.objective ?? "",
      totals: a.totals,
    }));
  }
  list = list.filter((r) => match(r.name) || match(r.sub));
  const total = sumOf(list);
  const counts = {
    campanas: rows.length,
    conjuntos: camp ? adSets.filter((s) => s.campaignId === camp.id).length : adSets.length,
    anuncios: set ? ads.filter((a) => a.adSetId === set.id).length : camp ? ads.filter((a) => a.campaignId === camp.id).length : ads.length,
  };
  const noSpend = sumOf(rows).spend === 0;
  const hidden = new Set(cols);

  const crumbs: { id: Level; label: string; href: string }[] = [
    { id: "campanas", label: "Campañas", href: link({ nivel: undefined, campana: undefined, conjunto: undefined, q: undefined }) },
    { id: "conjuntos", label: camp ? `Conjuntos de ${camp.name}` : "Conjuntos", href: link({ nivel: "conjuntos", conjunto: undefined, q: undefined }) },
    { id: "anuncios", label: set ? `Anuncios de ${set.name}` : "Anuncios", href: link({ nivel: "anuncios", q: undefined }) },
  ];
  const keep = (omit: string[]) =>
    Object.entries({ ...Object.fromEntries(new URLSearchParams(qs.slice(1))), nivel: level === "campanas" ? undefined : level, campana: campId, conjunto: setId, cols: colParam, q: q || undefined })
      .filter(([k, v]) => v && !omit.includes(k))
      .map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);

  return (
    <Card className="mt-4" id="jerarquia">
      <CardHeader>
        <div>
          <CardTitle>Campañas, conjuntos y anuncios</CardTitle>
          <CardDescription>Inversión y métricas de noviembre en {currency}. Tocá una fila para bajar al nivel siguiente.</CardDescription>
        </div>
      </CardHeader>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 pb-3">
        <nav className="flex flex-wrap items-center gap-1 text-sm">
          <span className="mr-1 text-xs text-muted-foreground">Jerarquía:</span>
          {crumbs.map((c, i) => (
            <span key={c.id} className="inline-flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground" />}
              <Link href={c.href} className={cn("inline-flex max-w-72 items-center gap-1.5 truncate rounded-md px-2 py-1", level === c.id ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted")}>
                <span className="truncate">{c.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{counts[c.id]}</span>
              </Link>
            </span>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <details className="relative">
            <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium shadow-xs hover:bg-muted">
              <SlidersHorizontal className="size-3.5" /> Personalizar columnas
            </summary>
            <form action="/campanas#jerarquia" className="absolute right-0 z-20 mt-1 w-64 rounded-lg border bg-popover p-3 shadow-lg">
              {keep(["cols"])}
              <p className="mb-2 text-xs text-muted-foreground">Elegí qué métricas ver. Se guardan en el link, así podés compartir la vista.</p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                {COLS.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-xs">
                    <input type="checkbox" name="col" value={c.id} defaultChecked={hidden.has(c.id)} className="size-3.5 accent-[var(--primary)]" />
                    {c.label}
                  </label>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Link href={link({ cols: undefined })} className="text-xs text-muted-foreground hover:underline">
                  Restablecer
                </Link>
                <button className="h-7 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">Aplicar</button>
              </div>
            </form>
          </details>
          <form action="/campanas#jerarquia" className="relative">
            {keep(["q"])}
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} placeholder="Buscar…" className="h-8 w-44 rounded-md border bg-background pl-8 pr-2 text-xs outline-none focus:ring-2 focus:ring-ring" />
          </form>
        </div>
      </div>
      <CardContent className="overflow-x-auto px-0 pb-2">
        {noSpend ? (
          <div className="flex flex-col items-center px-5 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted">
              <Link2 className="size-5 text-muted-foreground" />
            </div>
            <div className="mt-3 text-sm font-medium">Sin inversión registrada en noviembre para este filtro</div>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Puede que el cliente no tenga campañas activas en este canal o que la cuenta publicitaria no esté sincronizando. Revisá sus conexiones o cambiá los filtros.
            </p>
            <div className="mt-4 flex gap-2">
              <Link href={`/configuracion/conexiones${withFilters(f, { canal: undefined, tipo: undefined, marca: undefined, moneda: undefined })}`} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                <Link2 className="size-3.5" /> Ver conexiones
              </Link>
              <Link href={`/campanas${withFilters(f, { canal: undefined, tipo: undefined })}`} className="inline-flex h-8 items-center rounded-md border px-3 text-xs font-medium hover:bg-muted">
                Quitar filtros de canal y tipo
              </Link>
            </div>
          </div>
        ) : (
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">{level === "campanas" ? "Campaña" : level === "conjuntos" ? "Conjunto" : "Anuncio"}</th>
                {COLS.filter((c) => hidden.has(c.id)).map((c) => (
                  <th key={c.id} className={cn("px-3 py-2 font-medium whitespace-nowrap", c.numeric && "text-right")}>
                    {c.label}
                  </th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && (
                <tr>
                  <td colSpan={cols.length + 2} className="px-5 py-6 text-center text-sm text-muted-foreground">
                    No hay {level === "campanas" ? "campañas" : level} que coincidan con &quot;{q}&quot;.
                  </td>
                </tr>
              )}
              {list.map((r) => (
                <tr key={r.id} className={cn("group border-b last:border-0", r.href && "hover:bg-muted/50")}>
                  <td className="px-5 py-2.5">
                    {r.href ? (
                      <Link href={r.href} className={cn("text-[13px] font-medium hover:text-primary", level === "campanas" && "font-mono")}>
                        {r.name}
                      </Link>
                    ) : (
                      <div className="text-[13px] font-medium">{r.name}</div>
                    )}
                    <div className="text-xs text-muted-foreground">{r.sub}</div>
                  </td>
                  {COLS.filter((c) => hidden.has(c.id)).map((c) => (
                    <td key={c.id} className={cn("px-3 py-2.5 whitespace-nowrap", c.numeric && "text-right tabular-nums")}>
                      {c.id === "estado" ? (
                        <Badge variant={r.status === "activa" ? "success" : "outline"}>
                          <span className="size-1.5 rounded-full bg-current" /> {r.status === "activa" ? "Activa" : "Pausada"}
                        </Badge>
                      ) : c.id === "objetivo" ? (
                        <span className="text-xs text-muted-foreground">{r.objective}</span>
                      ) : (
                        metric(c.id, r.totals, currency)
                      )}
                    </td>
                  ))}
                  <td className="pr-4">{r.href && <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground" />}</td>
                </tr>
              ))}
            </tbody>
            {list.length > 1 && (
              <tfoot>
                <tr className="border-t bg-muted/40 text-xs font-medium">
                  <td className="px-5 py-2">Total · {list.length} {level === "campanas" ? "campañas" : level}</td>
                  {COLS.filter((c) => hidden.has(c.id)).map((c) => (
                    <td key={c.id} className={cn("px-3 py-2 whitespace-nowrap", c.numeric && "text-right tabular-nums")}>
                      {c.numeric ? metric(c.id, total, currency) : ""}
                    </td>
                  ))}
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        )}
      </CardContent>
    </Card>
  );
}
