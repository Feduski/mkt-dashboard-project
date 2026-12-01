import Link from "next/link";
import { notFound } from "next/navigation";
import { History, Pencil, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { agencyName, getReportView, userName, type ReportView } from "@/lib/data/queries";
import { allAgencies } from "@/lib/data/work-store";
import { KPI_KEYS, REPORT_SECTIONS, type KpiKey } from "@/lib/data/report-store";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, money, num, pct, shortDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Delta, PlatformBadge, ReportStatusBadge } from "@/components/dashboard/bits";
import { PrintButton, ReportChart } from "@/components/reports/report-chart";
import { BenchmarkView } from "@/components/reports/benchmark-view";
import { changeStatus, draftWithAI, saveReport } from "../actions";
import { aiEnabled } from "@/lib/ai";
import { cn } from "@/lib/utils";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const v = await getReportView(user, id);
  if (!v) notFound();
  const f = parseFilters(sp);
  const qs = withFilters(f);
  const editing = v.canEdit && sp.editar === "1";
  const r = v.report;
  const isBenchmark = r.type === "benchmark";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={user.role === "cliente" ? `/inicio${qs}` : `/reportes${qs}`} className="text-sm text-primary hover:underline">
          ← {user.role === "cliente" ? "Volver al inicio" : "Todos los reportes"}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {v.canEdit && (
            <>
              <ReportStatusBadge status={r.status} />
              <span className="text-xs text-muted-foreground">v{r.version}</span>
              {!editing && !isBenchmark && (
                <Link href={`/reportes/${id}${qs ? `${qs}&` : "?"}editar=1`} className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium shadow-xs hover:bg-muted">
                  <Pencil className="size-3.5" /> Editar
                </Link>
              )}
              {r.status === "borrador" && (
                <form action={changeStatus.bind(null, id, "revisado")}>
                  <button className="h-8 rounded-md border bg-card px-3 text-xs font-medium shadow-xs hover:bg-muted">Marcar revisado</button>
                </form>
              )}
              {r.status !== "publicado" ? (
                <form action={changeStatus.bind(null, id, "publicado")}>
                  <button className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs hover:bg-primary/90">Publicar al cliente</button>
                </form>
              ) : (
                <form action={changeStatus.bind(null, id, "borrador")}>
                  <button className="h-8 rounded-md border bg-card px-3 text-xs font-medium shadow-xs hover:bg-muted">Despublicar</button>
                </form>
              )}
            </>
          )}
          <PrintButton />
        </div>
      </div>

      <div className={cn("grid gap-6", v.canEdit && "xl:grid-cols-[1fr_260px]")}>
        <div className="min-w-0">
          {v.canEdit && !isBenchmark && <ConsistencyWarnings v={v} />}
          {editing && <Editor v={v} qs={qs} ia={typeof sp.ia === "string" ? sp.ia : undefined} />}
          {isBenchmark ? <BenchmarkView client={v.client.name} /> : <ReportBody v={v} />}
        </div>
        {v.canEdit && (
          <aside className="space-y-4 print:hidden">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="size-4" /> Historial
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {v.history.map((h) => (
                    <li key={h.version} className="text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">Versión {h.version}</span>
                        <ReportStatusBadge status={h.status} />
                      </div>
                      <div className="mt-0.5 text-muted-foreground">
                        {h.note} · {userName(h.by)} · {dateTime(h.at)}
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
            <p className="px-1 text-xs text-muted-foreground">
              {r.status === "publicado"
                ? "El cliente ve esta versión. Si lo editás, vuelve a revisado hasta que lo republiques."
                : "El cliente todavía no ve este reporte."}
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}

const kpiLabels: Record<KpiKey, string> = {
  spend: "Inversión",
  results: "Resultados",
  cpr: "Costo por resultado",
  roas: "ROAS",
  ctr: "CTR",
  impressions: "Impresiones",
};

function kpiValues(v: ReportView) {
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

function ReportBody({ v }: { v: ReportView }) {
  const r = v.report;
  const cur = v.currency;
  const hidden = new Set(v.edits.hidden);
  const kpis = kpiValues(v);
  const label = v.client.resultLabel;
  const brandName = agencyName(v.client.agencyId);
  const brandColor = allAgencies().find((a) => a.id === v.client.agencyId)?.color;

  return (
    <article className="space-y-5">
      <header className="rounded-xl bg-sidebar p-6 text-sidebar-foreground print:rounded-none">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs tracking-wide text-sidebar-muted uppercase">
              Reporte {r.type} · {shortDate(r.periodStart)} al {shortDate(r.periodEnd)}
            </div>
            <h1 className="mt-1 text-2xl font-semibold text-white">{v.client.name}</h1>
          </div>
          <div className="flex items-center gap-2 text-sm text-white">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-bold" style={{ background: brandColor }}>{brandName[0]}</span>
            {brandName}
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-lg leading-snug text-white">{v.edits.intro}</p>
      </header>

      {!hidden.has("resumen") && (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Resumen</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {KPI_KEYS.filter((k) => kpis[k].show).map((k) => {
              const ov = v.edits.overrides[k];
              const lbl = k === "results" ? label : k === "cpr" ? `Costo por ${label.toLowerCase().replace(/s$/, "")}` : kpiLabels[k];
              return (
                <div key={k} className="rounded-xl border bg-card p-4">
                  <div className="text-xs text-muted-foreground">{lbl}</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">{ov ? ov.value : kpis[k].value}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {ov ? (
                      <Badge variant="warning" title={ov.note}>
                        Ajustado a mano{ov.note ? `: ${ov.note}` : ""}
                      </Badge>
                    ) : kpis[k].delta !== undefined ? (
                      <span className="flex items-center gap-1.5">
                        <Delta value={kpis[k].delta!} goodWhenUp={kpis[k].goodUp} /> vs. {v.prevLabel}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!hidden.has("canales") && v.channels.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold">
            {v.channels.length > 1 ? `${num(v.totals.results)} ${label.toLowerCase()} entre Meta y Google` : "Por canal"}
          </h2>
          {v.edits.overrides.results && (
            <p className="-mt-1 mb-2 text-xs text-muted-foreground">
              El total del resumen ({v.edits.overrides.results.value}) está ajustado a mano
              {v.edits.overrides.results.note ? `: ${v.edits.overrides.results.note}` : ""}. Acá se muestra lo que informan las plataformas.
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {v.channels.map((c) => {
              const n = c.native;
              return (
                <div key={c.platform} className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <PlatformBadge platform={c.platform} />
                    <span className="text-xs text-muted-foreground">Factura en {c.currency}</span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Inversión</dt>
                      <dd className="font-semibold tabular-nums">{money(n.spend, c.currency)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="font-semibold tabular-nums">{num(n.results)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Clics · CTR</dt>
                      <dd className="tabular-nums">
                        {num(n.clicks)} · {pct(n.impressions > 0 ? n.clicks / n.impressions : 0, 2)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Costo por resultado</dt>
                      <dd className="tabular-nums">{n.results > 0 ? money(n.spend / n.results, c.currency) : "—"}</dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
          {v.channels.some((c) => c.currency !== cur) && (
            <p className="mt-2 text-xs text-muted-foreground">
              Cada canal se muestra en su moneda. Para los totales se usó US$ 1 = $ {num(v.fx.usdArs, { decimals: 2 })} ({v.fx.source}).
            </p>
          )}
        </section>
      )}

      {!hidden.has("evolucion") && (
        <Card>
          <CardHeader>
            <CardTitle>Evolución diaria</CardTitle>
            <span className="text-xs text-muted-foreground">Barras: inversión · línea: {label.toLowerCase()}</span>
          </CardHeader>
          <CardContent>
            <ReportChart data={v.daily} currency={cur} resultLabel={label} />
          </CardContent>
        </Card>
      )}

      {!hidden.has("campanas") && (
        <Card>
          <CardHeader>
            <CardTitle>Campaña por campaña</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0 pb-2">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Campaña</th>
                  <th className="px-3 py-2 text-right font-medium">Inversión</th>
                  <th className="px-3 py-2 text-right font-medium">CTR</th>
                  <th className="px-3 py-2 text-right font-medium">{label}</th>
                  <th className="px-5 py-2 text-right font-medium">Costo / ROAS</th>
                </tr>
              </thead>
              <tbody>
                {v.campaigns.map((c) => {
                  const t = c.totals;
                  return (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="px-5 py-2.5">
                        <div className="font-medium">{c.name}</div>
                        <div className="flex gap-2 text-xs text-muted-foreground">
                          <PlatformBadge platform={c.platform} /> {c.objective}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">{money(t.spend, cur)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{pct(t.impressions > 0 ? t.clicks / t.impressions : 0, 2)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.type === "BR" ? "—" : num(t.results)}</td>
                      <td className="px-5 py-2.5 text-right whitespace-nowrap tabular-nums">
                        {t.revenue > 0 ? `ROAS ${num(t.revenue / t.spend, { decimals: 1 })}` : t.results >= 1 ? money(t.spend / t.results, cur) : c.type === "BR" ? `CPM ${money((t.spend / Math.max(1, t.impressions)) * 1000, cur)}` : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {!hidden.has("conclusiones") && v.edits.conclusions && (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold">Conclusiones</h2>
          <div className="space-y-3 text-sm leading-relaxed">
            {v.edits.conclusions.split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

function Editor({ v, qs, ia }: { v: ReportView; qs: string; ia?: string }) {
  const ai = aiEnabled();
  const kpis = kpiValues(v);
  const hidden = new Set(v.edits.hidden);
  const id = v.report.id;
  return (
    <form action={saveReport.bind(null, id, qs)} className="mb-6 rounded-xl border-2 border-primary/30 bg-card p-5 print:hidden">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Pencil className="size-4" /> Editar reporte
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{ai ? "La IA redacta a partir de los números del período" : "Los textos arrancan con una sugerencia armada a partir de los datos"}</span>
          <button
            formAction={draftWithAI.bind(null, id, qs)}
            formNoValidate
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-primary/40 bg-accent px-3 text-xs font-medium text-accent-foreground hover:bg-accent/70"
          >
            <Sparkles className="size-3.5" /> {ai ? "Redactar con IA" : "Volver a la sugerencia"}
          </button>
        </div>
      </div>
      {ia && (
        <p className={cn("mb-4 rounded-md px-3 py-2 text-xs", ia === "error" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground")}>
          {ia === "ok"
            ? "Textos redactados con IA. Revisalos antes de publicar: quedan como una versión nueva y se pueden editar."
            : ia === "sin-clave"
              ? "La redacción con IA se activa cuando se carga la clave de Anthropic (ANTHROPIC_API_KEY). Mientras tanto se cargó el texto sugerido armado con los datos."
              : "No se pudo redactar con IA en este momento. Los textos quedaron como estaban."}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium">Bajada principal</span>
          <textarea name="intro" defaultValue={v.edits.intro} rows={3} className="mt-1 w-full rounded-md border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
        </label>
        <fieldset>
          <legend className="text-xs font-medium">Secciones visibles</legend>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {REPORT_SECTIONS.map((s) => (
              <label key={s.id} className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm">
                <input type="checkbox" name={`show_${s.id}`} defaultChecked={!hidden.has(s.id)} className="accent-[var(--primary)]" />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block lg:col-span-2">
          <span className="text-xs font-medium">Conclusiones (un párrafo por bloque, separados por una línea en blanco)</span>
          <textarea name="conclusions" defaultValue={v.edits.conclusions} rows={7} className="mt-1 w-full rounded-md border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
        </label>
        <fieldset className="lg:col-span-2">
          <legend className="text-xs font-medium">Ajustar números a mano (opcional; quedan marcados como ajustados en el reporte)</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {KPI_KEYS.filter((k) => kpis[k].show).map((k) => (
              <div key={k} className="rounded-md border p-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{kpiLabels[k]}</span>
                  <span className="text-muted-foreground">dato: {kpis[k].value}</span>
                </div>
                <input name={`ov_${k}`} defaultValue={v.edits.overrides[k]?.value ?? ""} placeholder="Dejar vacío para usar el dato" className="mt-1 w-full rounded border bg-background px-2 py-1 text-sm" />
                <input name={`ovnote_${k}`} defaultValue={v.edits.overrides[k]?.note ?? ""} placeholder="Motivo (opcional)" className="mt-1 w-full rounded border bg-background px-2 py-1 text-xs" />
              </div>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-4 flex items-center justify-end gap-2">
        <Link href={`/reportes/${id}${qs}`} className="h-9 rounded-md px-4 text-sm leading-9 hover:bg-muted">
          Cancelar
        </Link>
        <button type="submit" className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Guardar cambios
        </button>
      </div>
    </form>
  );
}

// Chequeos de coherencia entre los textos, los números ajustados y los datos.
// Solo los ve el equipo: sirven para no publicar un reporte que se contradiga.
function parseNumber(raw: string) {
  const clean = raw.replace(/[^0-9,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(clean);
  return clean && Number.isFinite(n) ? n : null;
}

function consistencyIssues(v: ReportView): string[] {
  const issues: string[] = [];
  const label = v.client.resultLabel.toLowerCase();
  const the = /(as|ones)$/.test(label) ? "las" : "los";
  const text = `${v.edits.intro}\n${v.edits.conclusions}`.toLowerCase();
  const t = v.totals;
  const p = v.prevTotals;
  const up = /(subi|crec|aument|mejor|récord|record)/;
  const down = /(baj|cay|disminu|empeor)/;
  const subject = new RegExp(`(${label}|resultados|ventas)[^.\\n]{0,25}?(subieron|crecieron|aumentaron|bajaron|cayeron|disminuyeron)`, "g");

  if (p.results > 0) {
    const d = t.results / p.results - 1;
    const real = Math.abs(d) < 0.005 ? null : d > 0 ? "up" : "down";
    const said = new Set<string>();
    for (const m of text.matchAll(subject)) said.add(up.test(m[2]) ? "up" : down.test(m[2]) ? "down" : "");
    if (said.has("up") && said.has("down")) {
      issues.push(`Los textos se contradicen: en un lugar dicen que ${the} ${label} subieron y en otro que bajaron.`);
    }
    if (real && said.size > 0 && !said.has(real)) {
      issues.push(`Los textos dicen que ${the} ${label} ${real === "up" ? "bajaron" : "subieron"}, pero los datos muestran que ${real === "up" ? "subieron" : "bajaron"} ${Math.abs(Math.round(d * 100))}%.`);
    } else if (real && said.size === 2) {
      issues.push(`Según los datos, ${the} ${label} ${real === "up" ? "subieron" : "bajaron"} ${Math.abs(Math.round(d * 100))}%.`);
    }
  }

  const ov = v.edits.overrides.results;
  if (ov) {
    const n = parseNumber(ov.value);
    if (n !== null && Math.abs(n - t.results) >= 1) {
      issues.push(
        `El total de ${label} está ajustado a ${ov.value}, pero Meta y Google suman ${num(t.results)}. ${ov.note ? "El motivo se muestra en el reporte." : "Agregá el motivo para que el cliente entienda la diferencia."}`,
      );
    }
  }
  return issues;
}

function ConsistencyWarnings({ v }: { v: ReportView }) {
  const issues = consistencyIssues(v);
  if (issues.length === 0) return null;
  return (
    <div className="mb-4 rounded-xl border border-warning/60 bg-warning/10 p-4 text-sm print:hidden">
      <div className="font-medium">Revisá antes de publicar</div>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">
        {issues.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
