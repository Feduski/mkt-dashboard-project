import Link from "next/link";
import { AlertCircle, ArrowRight, Check, Download, FileSpreadsheet, Pencil, Plus, Trash2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { draftName, getCampaignsView } from "@/lib/data/modules";
import { accounts } from "@/lib/data/seed";
import { getOverview } from "@/lib/data/queries";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, money, num, shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, PlatformBadge } from "@/components/dashboard/bits";
import { DraftForm } from "@/components/modules/draft-form";
import type { DraftStatus } from "@/lib/types";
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

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Plan de pauta activo</CardTitle>
            <CardDescription>Lo que está corriendo en noviembre, con la inversión del mes en {cur}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Campaña</th>
                <th className="px-3 py-2 font-medium">Canal</th>
                <th className="px-3 py-2 font-medium">Tipo</th>
                <th className="px-3 py-2 font-medium">Objetivo</th>
                <th className="px-3 py-2 text-right font-medium">Inversión</th>
                <th className="px-3 py-2 text-right font-medium">Resultados</th>
              </tr>
            </thead>
            <tbody>
              {o.campaignRows.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="px-5 py-2.5">
                    <div className="font-mono text-[13px]">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.brandName}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <PlatformBadge platform={c.platform} />
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    <Badge variant={c.type === "PF" ? "primary" : "default"}>{c.type === "PF" ? "Performance" : "Branding"}</Badge>{" "}
                    <span className="text-muted-foreground">{c.mode === "AON" ? "Always on" : "Táctica"}</span>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{c.objective}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{money(c.totals.spend, cur, { compact: true })}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.totals.results > 0 ? num(c.totals.results) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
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
