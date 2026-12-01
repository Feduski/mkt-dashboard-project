import Link from "next/link";
import { AlertTriangle, ChevronRight, FileText } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getOverview, userName } from "@/lib/data/queries";
import { parseFilters, withFilters } from "@/lib/filters";
import { money, num, pct, dateTime } from "@/lib/format";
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
        <KpiCard label="Tareas abiertas" value={String(o.openTasks)} sub="de reuniones de Fathom" href={`/tareas${qs}`} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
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

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Alertas de ritmo</CardTitle>
              <CardDescription>Marcas que se desvían del gasto esperado a hoy</CardDescription>
            </div>
            {alerts.length > 0 && <Badge variant="danger">{alerts.length}</Badge>}
          </CardHeader>
          <CardContent className="space-y-1 px-2">
            {alerts.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Todo en ritmo.</p>}
            {alerts.map((a) => (
              <Link
                key={a.brandId}
                href={`/presupuestos${withFilters(f, { cliente: a.clientId, marca: a.brandId })}`}
                className="flex gap-3 rounded-lg px-3 py-2.5 hover:bg-muted"
              >
                <AlertTriangle className={a.status === "rojo" ? "mt-0.5 size-4 shrink-0 self-start text-destructive" : "mt-0.5 size-4 shrink-0 self-start text-warning"} />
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
          </CardContent>
        </Card>
      </div>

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

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Reportes por revisar</CardTitle>
            <CardDescription>Se revisan y corrigen acá; el cliente los ve recién cuando se publican</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-2">
          {o.reportsToReview.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No hay reportes pendientes.</p>}
          <ul>
            {o.reportsToReview.map((r) => {
              const client = o.clientRows.find((c) => c.client.id === r.clientId)?.client;
              return (
                <li key={r.id}>
                  <Link href={`/reportes/${r.id}${qs}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted">
                    <FileText className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {client?.name} · {r.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Editado por {userName(r.updatedBy)} · {dateTime(r.updatedAt)} · versión {r.version}
                      </div>
                    </div>
                    <ReportStatusBadge status={r.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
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
