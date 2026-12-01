import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowUpRight, FileText, Swords } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { agencyName, getClient, getOverview, getReports, userName } from "@/lib/data/queries";
import { getBudgetView, getCampaignsView, getScenarios, getSimBrands, getTaskBoard } from "@/lib/data/modules";
import { accounts, brands } from "@/lib/data/seed";
import { allUsers } from "@/lib/data/work-store";
import { parseFilters, withFilters, type Filters } from "@/lib/filters";
import { dateTime, money, num, pct, shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HealthDot, KpiCard, PaceBadge, PageHeader, PlatformBadge, ProgressBar, ReportStatusBadge } from "@/components/dashboard/bits";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "resumen", label: "Resumen" },
  { id: "reportes", label: "Reportes" },
  { id: "presupuesto", label: "Presupuesto" },
  { id: "campanas", label: "Campañas" },
  { id: "tareas", label: "Tareas" },
  { id: "simulador", label: "Escenarios" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default async function ClientePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const { id } = await params;
  const sp = await searchParams;
  const client = getClient(user, id);
  if (!client) notFound();
  const f = parseFilters(sp);
  const fc: Filters = { ...f, cliente: id, marca: undefined };
  const tab: Tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as Tab) : "resumen";
  const tabHref = (t: Tab) => {
    const q = new URLSearchParams(withFilters({ ...f, cliente: undefined, marca: undefined }).slice(1));
    if (t !== "resumen") q.set("tab", t);
    const s = q.toString();
    return `/clientes/${id}${s ? `?${s}` : ""}`;
  };
  const moduleHref = (path: string) => `${path}${withFilters(fc)}`;

  const o = await getOverview(user, fc);
  const row = o.clientRows[0];
  const cur = o.currency;
  const reports = getReports(user, { cliente: id });
  const tasks = getTaskBoard(user, fc);
  const openTasks = tasks.tasks.filter((t) => t.status !== "hecho");
  const people = allUsers().filter((u) => u.role === "equipo" && u.clientIds.includes(id));
  const logins = allUsers().filter((u) => u.role === "cliente" && u.clientIds.includes(id));
  const cBrands = brands.filter((b) => b.clientId === id);
  const cAccounts = accounts.filter((a) => a.clientId === id);
  const share = o.elapsedDays / o.daysInMonth;
  const cpr = o.totals.results > 0 ? o.totals.spend / o.totals.results : 0;

  return (
    <div className="mx-auto max-w-7xl">
      <Link href={`/clientes${withFilters({ ...f, cliente: undefined, marca: undefined })}`} className="text-sm text-primary hover:underline">
        ← Todos los clientes
      </Link>
      <div className="mt-3">
        <PageHeader
          title={client.name}
          description={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                {client.industry} · {client.city}, {client.country} · {agencyName(client.agencyId)}
              </span>
              <HealthDot health={client.health} />
            </span>
          }
        >
          <Link href={moduleHref("/overview")} className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-card px-3 text-sm font-medium shadow-xs hover:bg-muted">
            Ver en el overview <ArrowUpRight className="size-4" />
          </Link>
        </PageHeader>
      </div>

      <nav className="mb-4 flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={tabHref(t.id)}
            className={cn("-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap", tab === t.id ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t.label}
            {t.id === "tareas" && openTasks.length > 0 && <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs">{openTasks.length}</span>}
            {t.id === "reportes" && row.pendingReports > 0 && <span className="ml-1.5 rounded-full bg-warning/25 px-1.5 text-xs">{row.pendingReports}</span>}
          </Link>
        ))}
      </nav>

      {tab === "resumen" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Inversión del mes" value={money(o.totals.spend, cur, { compact: true })} delta={o.prevTotals.spend > 0 ? o.totals.spend / o.prevTotals.spend - 1 : undefined} sub="vs. octubre" href={tabHref("presupuesto")} />
            <KpiCard label="Consumo del presupuesto" value={pct(row.consumption)} sub={`de ${money(row.budget, cur, { compact: true })} · esperado ${pct(share)}`} href={tabHref("presupuesto")}>
              <div className="mt-2">
                <ProgressBar value={row.consumption} marker={share} />
              </div>
            </KpiCard>
            <KpiCard
              label={client.resultLabel}
              value={num(o.totals.results)}
              delta={o.prevTotals.results > 0 ? o.totals.results / o.prevTotals.results - 1 : undefined}
              sub={cpr > 0 ? `${money(cpr, cur)} c/u` : undefined}
              href={tabHref("reportes")}
            />
            <KpiCard label="Tareas abiertas" value={String(openTasks.length)} sub={`${openTasks.filter((t) => t.overdue).length} vencidas`} href={tabHref("tareas")} />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Marcas y cuentas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {cBrands.map((b) => {
                  const p = o.paces.find((x) => x.brandId === b.id);
                  return (
                    <div key={b.id}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{b.name}</span>
                        {p && <PaceBadge status={p.status} />}
                      </div>
                      <ul className="mt-1 space-y-0.5">
                        {cAccounts
                          .filter((a) => a.brandId === b.id)
                          .map((a) => (
                            <li key={a.id} className="flex items-center justify-between text-xs text-muted-foreground">
                              <PlatformBadge platform={a.platform} />
                              <span>
                                {a.name} · {a.currency}
                              </span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Equipo y accesos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">Trabajan la cuenta</div>
                  {people.length > 0 ? people.map((u) => <div key={u.id}>{u.name} <span className="text-xs text-muted-foreground">· {u.title}</span></div>) : <div className="text-muted-foreground">Sin asignar</div>}
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Entran a ver sus reportes</div>
                  {logins.length > 0 ? logins.map((u) => <div key={u.id}>{u.name} <span className="text-xs text-muted-foreground">· {u.email}</span></div>) : <div className="text-muted-foreground">Todavía sin login</div>}
                </div>
                {user.role === "admin" && (
                  <Link href="/configuracion" className="text-xs text-primary hover:underline">
                    Cambiar accesos en Configuración
                  </Link>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Lo último</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {row.lastPublished && (
                  <Link href={`/reportes/${row.lastPublished.id}`} className="flex items-center gap-2 hover:text-primary">
                    <FileText className="size-4 shrink-0 text-muted-foreground" /> Publicado: {row.lastPublished.title}
                  </Link>
                )}
                {tasks.meetings[0] && (
                  <div className="text-muted-foreground">
                    Última reunión: <span className="text-foreground">{tasks.meetings[0].title}</span> · {shortDate(tasks.meetings[0].date)}
                  </div>
                )}
                {openTasks
                  .filter((t) => t.overdue)
                  .map((t) => (
                    <div key={t.id} className="flex items-start gap-2 text-destructive">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" /> {t.title} (venció el {shortDate(t.due)})
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {tab === "reportes" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Reportes y benchmarks</CardTitle>
              <CardDescription>El cliente ve solo los publicados</CardDescription>
            </div>
            <ModuleLink href={moduleHref("/reportes")} label="Abrir Reportes" />
          </CardHeader>
          <CardContent className="px-2">
            {reports.length === 0 && <Empty text="No hay reportes todavía." />}
            {reports.map((r) => (
              <Link key={r.id} href={`/reportes/${r.id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted">
                {r.type === "benchmark" ? <Swords className="size-4 shrink-0 text-muted-foreground" /> : <FileText className="size-4 shrink-0 text-muted-foreground" />}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{r.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {userName(r.updatedBy)} · {dateTime(r.updatedAt)} · versión {r.version}
                  </div>
                </div>
                <ReportStatusBadge status={r.status} />
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === "presupuesto" && <BudgetTab user={user} fc={fc} moduleHref={moduleHref("/presupuestos")} />}

      {tab === "campanas" && <CampaignsTab user={user} fc={fc} campaigns={o.campaignRows} cur={cur} moduleHref={moduleHref("/campanas")} />}

      {tab === "tareas" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tareas</CardTitle>
              <ModuleLink href={moduleHref("/tareas")} label="Abrir tablero" />
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks.tasks.length === 0 && <Empty text="No hay tareas." />}
              {tasks.tasks.map((t) => (
                <div key={t.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                  <div>
                    <div className={cn("text-sm font-medium", t.status === "hecho" && "text-muted-foreground line-through")}>{t.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {t.area} · {t.assigneeName} · <span className={cn(t.overdue && "text-destructive")}>vence {shortDate(t.due)}</span>
                    </div>
                  </div>
                  <Badge variant={t.status === "hecho" ? "success" : t.status === "en_curso" ? "primary" : "default"}>{t.status === "en_curso" ? "En curso" : t.status === "hecho" ? "Hecho" : "Pendiente"}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Reuniones</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {tasks.meetings.length === 0 && <Empty text="No hay reuniones cargadas." />}
              {tasks.meetings.map((m) => (
                <div key={m.id} className="rounded-lg border p-3">
                  <div className="text-sm font-medium">{m.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {shortDate(m.date)}
                    {m.durationMin ? ` · ${m.durationMin} min` : ""} · {m.tasks.length} pendientes
                  </div>
                  {m.summary && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{m.summary}</p>}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "simulador" && <ScenariosTab user={user} fc={fc} moduleHref={moduleHref("/simulador")} />}
    </div>
  );
}

function ModuleLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
      {label} <ArrowUpRight className="size-3.5" />
    </Link>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="px-3 py-4 text-sm text-muted-foreground">{text}</p>;
}

type U = Awaited<ReturnType<typeof requireRole>>;

async function BudgetTab({ user, fc, moduleHref }: { user: U; fc: Filters; moduleHref: string }) {
  const v = await getBudgetView(user, fc);
  const cur = v.currency;
  const share = v.elapsedDays / v.daysInMonth;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Presupuesto de noviembre por marca</CardTitle>
          <CardDescription>Datos al {v.elapsedDays} de noviembre · el cliente no ve esta información</CardDescription>
        </div>
        <ModuleLink href={moduleHref} label="Editar en Presupuestos" />
      </CardHeader>
      <CardContent className="space-y-4">
        {v.rows.map((r) => (
          <div key={r.pace.brandId}>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">{r.pace.brandName}</span>
              <PaceBadge status={r.pace.status} deviation={r.pace.deviation} />
            </div>
            <ProgressBar value={r.pace.budget > 0 ? r.pace.spent / r.pace.budget : 0} marker={share} tone={r.pace.status === "rojo" ? "danger" : r.pace.status === "amarillo" ? "warning" : "primary"} />
            <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-xs tabular-nums text-muted-foreground">
              <span>
                {money(r.pace.spent, cur, { compact: true })} de {money(r.pace.budget, cur, { compact: true })}
              </span>
              <span>Cierre proyectado {money(r.pace.projectedClose, cur, { compact: true })}</span>
              <span>Diciembre {money(r.nextDisplay, cur, { compact: true })}</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function CampaignsTab({ user, fc, campaigns, cur, moduleHref }: { user: U; fc: Filters; campaigns: Awaited<ReturnType<typeof getOverview>>["campaignRows"]; cur: Filters["moneda"]; moduleHref: string }) {
  const { drafts } = getCampaignsView(user, fc);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Campañas nuevas</CardTitle>
          <ModuleLink href={moduleHref} label="Abrir Campañas" />
        </CardHeader>
        <CardContent className="space-y-2">
          {drafts.length === 0 && <Empty text="No hay campañas nuevas." />}
          {drafts.map((d) => (
            <div key={d.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
              <div>
                <div className="font-mono text-[13px] font-medium">{d.name}</div>
                <div className="text-xs text-muted-foreground">
                  {d.objective} · desde {shortDate(d.start)}
                  {d.dailyBudget > 0 && ` · ${money(d.dailyBudget, d.currency)}/día`}
                </div>
              </div>
              <Badge variant={d.status === "creada" ? "success" : d.status === "lista" ? "warning" : "outline"}>{d.status === "creada" ? "Creada en pausa" : d.status === "lista" ? "Lista" : "Borrador"}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Activas en noviembre</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-2">
          <table className="w-full text-sm">
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="px-5 py-2">
                    <div className="font-mono text-[13px]">{c.name}</div>
                    <PlatformBadge platform={c.platform} />
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{money(c.totals.spend, cur, { compact: true })}</td>
                  <td className="px-5 py-2 text-right tabular-nums">{c.totals.results > 0 ? num(c.totals.results) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function ScenariosTab({ user, fc, moduleHref }: { user: U; fc: Filters; moduleHref: string }) {
  const scenarios = getScenarios(user, getSimBrands(user, fc));
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Escenarios del simulador</CardTitle>
          <CardDescription>Proyecciones guardadas para este cliente</CardDescription>
        </div>
        <ModuleLink href={moduleHref} label="Abrir Simulador" />
      </CardHeader>
      <CardContent className="space-y-2">
        {scenarios.length === 0 && <Empty text="Todavía no hay escenarios para este cliente." />}
        {scenarios.map(({ scenario: s, brand: b, sim }) => (
          <Link key={s.id} href={`/simulador${withFilters(fc)}${withFilters(fc) ? "&" : "?"}escenario=${s.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted">
            <div>
              <div className="text-sm font-medium">{s.name}</div>
              <div className="text-xs text-muted-foreground">
                {b.brandName} · {s.days} días · {money(s.amount, s.currency)}
              </div>
            </div>
            <div className="text-right text-sm tabular-nums">
              {b.baseline.results > 0 ? (
                <>
                  {num(sim.results.expected)} {b.resultLabel.toLowerCase()}
                  <div className="text-xs text-muted-foreground">
                    {num(sim.results.low)} a {num(sim.results.high)} · {money(sim.cpr.expected, s.currency)} c/u
                  </div>
                </>
              ) : (
                "—"
              )}
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
