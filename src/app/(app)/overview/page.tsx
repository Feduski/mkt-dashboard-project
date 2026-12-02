import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronRight, FileText, ListChecks, Wallet } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getOverview, userName } from "@/lib/data/queries";
import { getTaskBoard } from "@/lib/data/modules";
import { parseFilters, withFilters } from "@/lib/filters";
import { money, num, pct, dateTime, shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  HealthDot,
  KpiCard,
  PaceBadge,
  PageHeader,
  PlatformBadge,
  ProgressBar,
  ReportStatusBadge,
} from "@/components/dashboard/bits";
import { SpendChart } from "@/components/dashboard/spend-chart";

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const f = parseFilters(await searchParams);
  const o = await getOverview(user, f);
  const cur = o.currency;
  const qs = withFilters(f);

  const single = f.cliente ? o.clientRows[0] : undefined;
  const spentForBudget = o.paces.reduce((s, p) => s + p.spent, 0);
  const consumption = o.budgetTotal > 0 ? spentForBudget / o.budgetTotal : 0;
  const expectedShare = o.elapsedDays / o.daysInMonth;
  const delta = o.prevTotals.spend > 0 ? o.totals.spend / o.prevTotals.spend - 1 : undefined;
  const cpr = o.totals.results > 0 ? o.totals.spend / o.totals.results : 0;
  const roas = o.totals.revenue > 0 && o.totals.spend > 0 ? o.totals.revenue / o.totals.spend : 0;
  const alerts = o.paces.filter((p) => p.status !== "ok").sort((a, b) => Math.abs(b.deviation) - Math.abs(a.deviation));
  const resultLabel = single ? single.client.resultLabel : "Resultados";
  const overdueTasks = getTaskBoard(user, f).tasks.filter((t) => t.overdue);
  const attentionCount = o.reportsToReview.length + alerts.length + overdueTasks.length;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={single ? single.client.name : user.role === "admin" ? "Overview de la agencia" : "Mis clientes"}
        description={
          <>
            Noviembre 2026 · datos al {o.elapsedDays} de noviembre ({pct(expectedShare)} del mes)
            {cur === "USD" || o.fx ? (
              <span className="ml-2 text-xs">
                · US$ 1 = $ {num(o.fx.usdArs, { decimals: 2 })} ({o.fx.source})
              </span>
            ) : null}
          </>
        }
      >
        {single && (
          <Link href={`/overview${withFilters(f, { cliente: undefined, marca: undefined })}`} className="text-sm text-primary hover:underline">
            ← Ver todos los clientes
          </Link>
        )}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Inversión del mes" value={money(o.totals.spend, cur, { compact: true })} delta={delta} deltaGoodWhenUp sub="vs. mismo período de octubre" href={`/presupuestos${qs}`} />
        <KpiCard
          label="Consumo del presupuesto"
          value={pct(consumption)}
          sub={`de ${money(o.budgetTotal, cur, { compact: true })} · esperado ${pct(expectedShare)}`}
          href={`/presupuestos${qs}`}
        >
          <div className="mt-2">
            <ProgressBar value={consumption} marker={expectedShare} tone={Math.abs(consumption / expectedShare - 1) > 0.2 ? "danger" : Math.abs(consumption / expectedShare - 1) > 0.1 ? "warning" : "primary"} />
          </div>
        </KpiCard>
        <KpiCard
          label={resultLabel}
          value={num(o.totals.results)}
          sub={
            <>
              {cpr > 0 && <span>{money(cpr, cur)} c/u</span>}
              {roas > 0 && <span>· ROAS {num(roas, { decimals: 1 })}</span>}
            </>
          }
          delta={o.prevTotals.results > 0 ? o.totals.results / o.prevTotals.results - 1 : undefined}
          href={`/reportes${qs}`}
        />
        <KpiCard label="Reportes por revisar" value={String(o.reportsToReview.length)} sub="borradores y revisados sin publicar" href={`/reportes${withFilters(f)}`} />
        <KpiCard label="Tareas abiertas" value={String(o.openTasks)} sub="de reuniones y recurrentes" href={`/tareas${qs}`} />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Requiere atención</CardTitle>
            <CardDescription>Lo que hay que resolver hoy. Tocá cada ítem para ir directo.</CardDescription>
          </div>
          {attentionCount > 0 && <Badge variant="danger">{attentionCount}</Badge>}
        </CardHeader>
        {attentionCount === 0 ? (
          <CardContent className="flex flex-col items-center py-8 text-center">
            <CheckCircle2 className="size-8 text-success" />
            <div className="mt-2 text-sm font-medium">Todo al día</div>
            <p className="text-xs text-muted-foreground">Sin reportes por aprobar, desvíos de ritmo ni tareas vencidas.</p>
          </CardContent>
        ) : (
          <CardContent className="grid gap-4 px-3 lg:grid-cols-3">
            <AttentionGroup icon={<FileText className="size-4" />} title="Reportes sin aprobar" count={o.reportsToReview.length} empty="Todos los reportes están publicados." href={`/reportes${qs}`}>
              {o.reportsToReview.map((r) => {
                const client = o.clientRows.find((c) => c.client.id === r.clientId)?.client;
                return (
                  <Link key={r.id} href={`/reportes/${r.id}${qs}`} className="flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-muted">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{r.title}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {client?.name} · {userName(r.updatedBy).split(" ")[0]}, {dateTime(r.updatedAt)}
                      </div>
                    </div>
                    <ReportStatusBadge status={r.status} />
                  </Link>
                );
              })}
            </AttentionGroup>
            <AttentionGroup icon={<Wallet className="size-4" />} title="Ritmo de gasto fuera de rango" count={alerts.length} empty="Todas las marcas van en ritmo." href={`/presupuestos${qs}`}>
              {alerts.map((a) => (
                <Link key={a.brandId} href={`/presupuestos${withFilters(f, { cliente: a.clientId, marca: a.brandId })}`} className="flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-muted">
                  <AlertTriangle className={a.status === "rojo" ? "mt-0.5 size-4 shrink-0 text-destructive" : "mt-0.5 size-4 shrink-0 text-warning"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="text-sm font-medium">
                        {a.brandName}
                        {!f.cliente && a.brandName !== a.clientName && <span className="font-normal text-muted-foreground"> · {a.clientName}</span>}
                      </span>
                      <PaceBadge status={a.status} deviation={a.deviation} />
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {money(a.spent, cur, { compact: true })} de {money(a.budget, cur, { compact: true })} · cierre proyectado {money(a.projectedClose, cur, { compact: true })}
                    </div>
                  </div>
                </Link>
              ))}
            </AttentionGroup>
            <AttentionGroup icon={<ListChecks className="size-4" />} title="Tareas vencidas" count={overdueTasks.length} empty="No hay tareas vencidas." href={`/tareas${qs}${qs ? "&" : "?"}vista=lista`}>
              {overdueTasks.map((t) => (
                <Link key={t.id} href={`/tareas${qs}${qs ? "&" : "?"}vista=lista&editar=${t.id}`} className="flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-muted">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{t.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {t.clientName} · {t.assigneeName} · venció el {shortDate(t.due)}
                    </div>
                  </div>
                </Link>
              ))}
            </AttentionGroup>
          </CardContent>
        )}
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Inversión diaria</CardTitle>
            <CardDescription>Meta y Google, convertido a {cur}</CardDescription>
          </div>
          <div className="flex gap-4">
            <PlatformBadge platform="meta" />
            <PlatformBadge platform="google" />
          </div>
        </CardHeader>
        <CardContent>
          <SpendChart data={o.daily} currency={cur} />
        </CardContent>
      </Card>

      {single ? (
        <SingleClientDetail o={o} f={f} />
      ) : (
        <Card className="mt-4">
          <CardHeader>
            <div>
              <CardTitle>Clientes</CardTitle>
              <CardDescription>Tocá un cliente para ver todo filtrado por él</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0 pb-2">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Cliente</th>
                  <th className="px-3 py-2 text-right font-medium">Inversión</th>
                  <th className="w-44 px-3 py-2 font-medium">Presupuesto</th>
                  <th className="px-3 py-2 font-medium">Ritmo</th>
                  <th className="px-3 py-2 text-right font-medium">Resultados</th>
                  <th className="px-3 py-2 font-medium">Salud</th>
                  <th className="px-3 py-2 font-medium">Reportes</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {o.clientRows.map((r) => {
                  const href = `/overview${withFilters(f, { cliente: r.client.id, marca: undefined })}`;
                  const rcpr = r.totals.results > 0 ? r.totals.spend / r.totals.results : 0;
                  return (
                    <tr key={r.client.id} className="group border-b last:border-0 hover:bg-muted/50">
                      <td className="px-5 py-3">
                        <Link href={href} className="font-medium hover:text-primary">
                          {r.client.name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {r.agency} · {r.client.industry}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{money(r.totals.spend, cur, { compact: true })}</td>
                      <td className="px-3 py-3">
                        <div className="mb-1 flex justify-between text-xs tabular-nums text-muted-foreground">
                          <span>{pct(r.consumption)}</span>
                          <span>{money(r.budget, cur, { compact: true })}</span>
                        </div>
                        <ProgressBar value={r.consumption} marker={expectedShare} />
                      </td>
                      <td className="px-3 py-3">
                        <PaceBadge status={r.worstPace} />
                        {r.alertCount > 0 && (
                          <div className="mt-1 text-xs text-muted-foreground">
                            {r.alertCount} {r.alertCount === 1 ? "marca" : "marcas"} con desvío
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {num(r.totals.results)} <span className="text-xs text-muted-foreground">{r.client.resultLabel.toLowerCase()}</span>
                        {rcpr > 0 && <div className="text-xs text-muted-foreground">{money(rcpr, cur)} c/u</div>}
                      </td>
                      <td className="px-3 py-3">
                        <HealthDot health={r.client.health} />
                      </td>
                      <td className="px-3 py-3 text-xs">
                        {r.pendingReports > 0 ? (
                          <Badge variant="warning">{r.pendingReports} por revisar</Badge>
                        ) : (
                          <span className="text-muted-foreground">Al día</span>
                        )}
                        {r.lastPublished && <div className="mt-1 text-muted-foreground">Último: {r.lastPublished.title}</div>}
                      </td>
                      <td className="pr-4">
                        <Link href={href} aria-label={`Ver ${r.client.name}`}>
                          <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

    </div>
  );
}

function SingleClientDetail({ o, f }: { o: Awaited<ReturnType<typeof getOverview>>; f: ReturnType<typeof parseFilters> }) {
  const cur = o.currency;
  const expectedShare = o.elapsedDays / o.daysInMonth;
  const client = o.clientRows[0].client;
  return (
    <div className="mt-4 grid gap-4 xl:grid-cols-3">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Presupuesto por marca</CardTitle>
            <CardDescription>Gastado contra presupuesto del mes</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {o.paces.map((p) => (
            <Link key={p.brandId} href={`/overview${withFilters(f, { marca: f.marca === p.brandId ? undefined : p.brandId })}`} className="block rounded-lg p-2 -m-2 hover:bg-muted">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{p.brandName}</span>
                <PaceBadge status={p.status} deviation={p.deviation} />
              </div>
              <ProgressBar value={p.budget > 0 ? p.spent / p.budget : 0} marker={expectedShare} tone={p.status === "rojo" ? "danger" : p.status === "amarillo" ? "warning" : "primary"} />
              <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
                <span>{money(p.spent, cur, { compact: true })} gastado</span>
                <span>{money(p.budget, cur, { compact: true })}</span>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
      <Card className="xl:col-span-2">
        <CardHeader>
          <div>
            <CardTitle>Campañas</CardTitle>
            <CardDescription>Tipo según la nomenclatura · {client.resultLabel.toLowerCase()} como resultado principal</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Campaña</th>
                <th className="px-3 py-2 font-medium">Tipo</th>
                <th className="px-3 py-2 text-right font-medium">Inversión</th>
                <th className="px-3 py-2 text-right font-medium">CTR</th>
                <th className="px-3 py-2 text-right font-medium">Resultados</th>
                <th className="px-5 py-2 text-right font-medium">Costo / ROAS</th>
              </tr>
            </thead>
            <tbody>
              {o.campaignRows.map((c) => {
                const ctr = c.totals.impressions > 0 ? c.totals.clicks / c.totals.impressions : 0;
                const cpr = c.totals.results > 0 ? c.totals.spend / c.totals.results : 0;
                const roas = c.totals.revenue > 0 ? c.totals.revenue / c.totals.spend : 0;
                return (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="px-5 py-2.5">
                      <div className="font-medium">{c.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <PlatformBadge platform={c.platform} />
                        <span>{c.brandName}</span>
                        <span>{c.objective}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={c.type === "BR" ? "primary" : "default"}>
                        {c.type === "BR" ? "Branding" : "Performance"} · {c.mode}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">{money(c.totals.spend, cur, { compact: true })}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">{pct(ctr, 2)}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">{c.type === "BR" ? <span className="text-xs text-muted-foreground">{num(c.totals.impressions, { compact: true })} impr.</span> : num(c.totals.results)}</td>
                    <td className="px-5 py-2.5 text-right text-xs whitespace-nowrap tabular-nums">
                      {roas > 0 ? `ROAS ${num(roas, { decimals: 1 })}` : cpr > 0 ? `${money(cpr, cur)} c/u` : c.type === "BR" ? `CPM ${money((c.totals.spend / Math.max(1, c.totals.impressions)) * 1000, cur)}` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function AttentionGroup({ icon, title, count, empty, href, children }: { icon: React.ReactNode; title: string; count: number; empty: string; href: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-lg border p-2">
      <div className="flex items-center justify-between gap-2 px-2 pb-1.5 pt-1">
        <Link href={href} className="inline-flex items-center gap-2 text-sm font-semibold hover:text-primary">
          {icon} {title}
        </Link>
        <Badge variant={count > 0 ? "danger" : "success"}>{count}</Badge>
      </div>
      {count === 0 ? <p className="px-2 py-3 text-xs text-muted-foreground">{empty}</p> : <div className="max-h-80 space-y-0.5 overflow-y-auto">{children}</div>}
    </section>
  );
}
