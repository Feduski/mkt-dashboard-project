import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getOverview } from "@/lib/data/queries";
import { accounts, brands } from "@/lib/data/seed";
import { allUsers } from "@/lib/data/work-store";
import { parseFilters, withFilters } from "@/lib/filters";
import { money, num, pct } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { HealthDot, PaceBadge, PageHeader, ProgressBar } from "@/components/dashboard/bits";

export default async function ClientesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const f = parseFilters(await searchParams);
  // El listado muestra todos los clientes visibles aunque haya uno elegido en el filtro
  const o = await getOverview(user, { ...f, cliente: undefined, marca: undefined });
  const cur = o.currency;
  const share = o.elapsedDays / o.daysInMonth;
  const team = allUsers().filter((u) => u.role === "equipo");
  const agencies = [...new Set(o.clientRows.map((r) => r.agency))];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Clientes" description="Cada cliente con todo lo suyo en un lugar. Entrá a uno para ver reportes, presupuesto, campañas, tareas y escenarios." />
      {agencies.map((agency) => (
        <section key={agency} className="mb-6">
          <h2 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{agency}</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {o.clientRows
              .filter((r) => r.agency === agency)
              .map((r) => {
                const c = r.client;
                const cBrands = brands.filter((b) => b.clientId === c.id);
                const cAccounts = accounts.filter((a) => a.clientId === c.id);
                const people = team.filter((u) => u.clientIds.includes(c.id));
                return (
                  <Link
                    key={c.id}
                    href={`/clientes/${c.id}${withFilters(f, { cliente: undefined, marca: undefined })}`}
                    className="group rounded-xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold group-hover:text-primary">{c.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {c.industry} · {c.city}
                        </div>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground group-hover:text-foreground" />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <HealthDot health={c.health} />
                      <PaceBadge status={r.worstPace} />
                      {r.pendingReports > 0 && <Badge variant="warning">{r.pendingReports} reportes por revisar</Badge>}
                    </div>
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-xs tabular-nums text-muted-foreground">
                        <span>
                          {money(r.totals.spend, cur, { compact: true })} de {money(r.budget, cur, { compact: true })}
                        </span>
                        <span>{pct(r.consumption)}</span>
                      </div>
                      <ProgressBar value={r.consumption} marker={share} />
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <dt className="text-muted-foreground">{c.resultLabel}</dt>
                        <dd className="font-medium tabular-nums">{num(r.totals.results)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Tareas abiertas</dt>
                        <dd className="font-medium tabular-nums">{r.openTasks}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Marcas · cuentas</dt>
                        <dd className="font-medium tabular-nums">
                          {cBrands.length} · {cAccounts.length}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-3 border-t pt-2 text-xs text-muted-foreground">
                      Equipo: {people.length > 0 ? people.map((u) => u.name.split(" ")[0]).join(", ") : "sin asignar"}
                    </div>
                  </Link>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
