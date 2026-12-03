import Link from "next/link";
import { History, Pencil } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getBudgetView, WEEKS } from "@/lib/data/modules";
import { userName } from "@/lib/data/queries";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, money, num, pct } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard, PaceBadge, PageHeader, ProgressBar } from "@/components/dashboard/bits";
import { cn } from "@/lib/utils";
import { saveBudgets } from "./actions";
import { ExportMenu, withFormat } from "@/components/modules/export-menu";

const monthName: Record<string, string> = { "2026-10": "octubre", "2026-11": "noviembre", "2026-12": "diciembre" };

export default async function PresupuestosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const qs = withFilters(f);
  const editing = sp.editar === "1";
  const v = await getBudgetView(user, f);
  const cur = v.currency;
  const share = v.elapsedDays / v.daysInMonth;
  const consumption = v.totals.budget > 0 ? v.totals.spent / v.totals.budget : 0;
  const projDev = v.totals.budget > 0 ? v.totals.projected / v.totals.budget - 1 : 0;
  const showClient = !f.cliente;

  const table = (
    <table className="w-full min-w-[920px] text-sm">
      <thead>
        <tr className="border-b text-left text-xs text-muted-foreground">
          <th className="px-5 py-2 font-medium">Marca</th>
          <th className="px-3 py-2 text-right font-medium">Presupuesto nov.</th>
          <th className="w-48 px-3 py-2 font-medium">Invertido</th>
          <th className="px-3 py-2 font-medium">Ritmo</th>
          <th className="px-3 py-2 text-right font-medium">Cierre proyectado</th>
          <th className="px-3 py-2 text-right font-medium">Saldo</th>
          <th className="px-3 py-2 text-right font-medium">Diciembre</th>
        </tr>
      </thead>
      <tbody>
        {v.rows.map((r) => (
          <tr key={r.pace.brandId} className="border-b last:border-0 align-top">
            <td className="px-5 py-3">
              <div className="font-medium">{r.pace.brandName}</div>
              {showClient && r.pace.brandName !== r.pace.clientName && <div className="text-xs text-muted-foreground">{r.pace.clientName}</div>}
            </td>
            <td className="px-3 py-3 text-right tabular-nums">
              {editing ? (
                <BudgetInput id={r.current.id} amount={r.current.amount} currency={r.current.currency} />
              ) : (
                <>
                  {money(r.pace.budget, cur)}
                  {r.current.currency !== cur && <div className="text-xs text-muted-foreground">{money(r.current.amount, r.current.currency)}</div>}
                </>
              )}
            </td>
            <td className="px-3 py-3">
              <div className="mb-1 flex justify-between text-xs tabular-nums">
                <span>{money(r.pace.spent, cur, { compact: true })}</span>
                <span className="text-muted-foreground">{pct(r.pace.budget > 0 ? r.pace.spent / r.pace.budget : 0)}</span>
              </div>
              <ProgressBar
                value={r.pace.budget > 0 ? r.pace.spent / r.pace.budget : 0}
                marker={share}
                tone={r.pace.status === "rojo" ? "danger" : r.pace.status === "amarillo" ? "warning" : "primary"}
              />
            </td>
            <td className="px-3 py-3">
              <PaceBadge status={r.pace.status} deviation={r.pace.deviation} />
              <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                {r.pace.deviation >= 0 ? "+" : "−"}
                {pct(Math.abs(r.pace.deviation))} vs. esperado
              </div>
            </td>
            <td className={cn("px-3 py-3 text-right tabular-nums", r.pace.status === "rojo" && "text-destructive")}>
              {money(r.pace.projectedClose, cur, { compact: true })}
            </td>
            <td className="px-3 py-3 text-right tabular-nums">
              <span className={cn(r.remaining < 0 && "text-destructive")}>{money(r.remaining, cur, { compact: true })}</span>
              {r.remaining > 0 && <div className="text-xs text-muted-foreground">{money(r.dailyToClose, cur, { compact: true })}/día para cerrar</div>}
              {r.remaining < 0 && <div className="text-xs text-destructive">pasado del presupuesto</div>}
            </td>
            <td className="px-3 py-3 text-right tabular-nums">
              {editing && r.next ? (
                <BudgetInput id={r.next.id} amount={r.next.amount} currency={r.next.currency} />
              ) : (
                <>
                  {money(r.nextDisplay, cur, { compact: true })}
                  {r.next && <div className="text-xs text-muted-foreground">{money(r.nextDisplay / 31, cur, { compact: true })}/día</div>}
                </>
              )}
            </td>
          </tr>
        ))}
        {v.rows.length > 1 && (
          <tr className="border-t bg-muted/40 font-medium">
            <td className="px-5 py-3">Total</td>
            <td className="px-3 py-3 text-right tabular-nums">{money(v.totals.budget, cur, { compact: true })}</td>
            <td className="px-3 py-3 tabular-nums">
              {money(v.totals.spent, cur, { compact: true })} <span className="text-xs font-normal text-muted-foreground">· {pct(consumption)}</span>
            </td>
            <td />
            <td className="px-3 py-3 text-right tabular-nums">{money(v.totals.projected, cur, { compact: true })}</td>
            <td className="px-3 py-3 text-right tabular-nums">{money(v.totals.budget - v.totals.spent, cur, { compact: true })}</td>
            <td className="px-3 py-3 text-right tabular-nums">{money(v.totals.next, cur, { compact: true })}</td>
          </tr>
        )}
      </tbody>
    </table>
  );

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Presupuestos"
        description={
          <>
            Noviembre 2026 · datos al {v.elapsedDays} de noviembre ({pct(share)} del mes) · montos en {cur}
            <span className="ml-2 text-xs">· US$ 1 = $ {num(v.fx.usdArs, { decimals: 2 })} ({v.fx.source})</span>
          </>
        }
      >
        {!editing && v.rows.length > 0 && (
          <ExportMenu
            items={[
              { kind: "pdf", href: `/pdf/presupuestos${qs}`, label: "PDF de presupuestos y escenarios", hint: "Con el mismo formato que los reportes, para mandar al cliente o al equipo" },
              { kind: "xlsx", href: `/exportar/presupuestos${withFormat(qs, "xlsx")}`, label: "Excel", hint: "Por marca, plan semanal, escenarios e historial de cambios en hojas separadas" },
              { kind: "csv", href: `/exportar/presupuestos${withFormat(qs, "csv")}`, label: "CSV", hint: "Solo la tabla por marca, para Google Sheets" },
            ]}
          />
        )}
        {!editing && v.rows.length > 0 && (
          <Link
            href={`/presupuestos${qs ? `${qs}&` : "?"}editar=1`}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-card px-3 text-sm font-medium shadow-xs hover:bg-muted"
          >
            <Pencil className="size-4" /> Editar montos
          </Link>
        )}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Presupuesto de noviembre" value={money(v.totals.budget, cur, { compact: true })} sub={`${v.rows.length} ${v.rows.length === 1 ? "marca" : "marcas"}`} />
        <KpiCard label="Invertido a hoy" value={money(v.totals.spent, cur, { compact: true })} sub={`${pct(consumption)} del presupuesto · esperado ${pct(share)}`}>
          <div className="mt-2">
            <ProgressBar value={consumption} marker={share} />
          </div>
        </KpiCard>
        <KpiCard
          label="Cierre proyectado"
          value={money(v.totals.projected, cur, { compact: true })}
          sub={
            <span className={cn(Math.abs(projDev) > 0.1 && "text-destructive")}>
              {projDev >= 0 ? "+" : "−"}
              {pct(Math.abs(projDev))} vs. presupuesto
            </span>
          }
        />
        <KpiCard
          label="Planificado para diciembre"
          value={money(v.totals.next, cur, { compact: true })}
          delta={v.totals.budget > 0 ? v.totals.next / v.totals.budget - 1 : undefined}
          sub="vs. noviembre"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Por marca</CardTitle>
            <CardDescription>
              El ritmo compara lo invertido contra lo esperado a hoy (la rayita en la barra). Desvío leve desde 10%, fuerte desde 20%.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          {v.rows.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted-foreground">No hay presupuestos cargados para este filtro.</p>
          ) : editing ? (
            <form action={saveBudgets.bind(null, qs)}>
              <div className="mx-5 mb-3 rounded-lg border-2 border-primary/30 bg-accent/40 px-4 py-3 text-sm">
                Editá el presupuesto de noviembre o de diciembre. Cada monto va en la moneda en la que factura la marca. El cambio queda registrado con tu nombre.
              </div>
              {table}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 pt-3">
                <input name="note" placeholder="Motivo del cambio (opcional)" className="h-9 w-72 rounded-md border bg-background px-3 text-sm" />
                <Link href={`/presupuestos${qs}`} className="h-9 rounded-md px-4 text-sm leading-9 hover:bg-muted">
                  Cancelar
                </Link>
                <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Guardar presupuestos</button>
              </div>
            </form>
          ) : (
            table
          )}
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Plan semanal de noviembre</CardTitle>
              <CardDescription>Invertido contra lo planificado para cada semana (presupuesto repartido por días)</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0 pb-2">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Marca</th>
                  {WEEKS.map((w) => (
                    <th key={w.label} className="px-3 py-2 text-right font-medium">
                      {w.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {v.rows.map((r) => (
                  <tr key={r.pace.brandId} className="border-b last:border-0">
                    <td className="px-5 py-2.5 font-medium">{r.pace.brandName}</td>
                    {r.weeks.map((w, i) => {
                      const dev = w.plan > 0 ? w.spent / w.plan - 1 : 0;
                      const partial = !w.closed;
                      return (
                        <td key={i} className="px-3 py-2.5 text-right tabular-nums">
                          <div className={cn(!partial && Math.abs(dev) > 0.2 ? "text-destructive" : !partial && Math.abs(dev) > 0.1 ? "text-[oklch(0.5_0.12_70)]" : "")}>
                            {money(w.spent, cur, { compact: true })}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            de {money(w.plan, cur, { compact: true })}
                            {partial && " · en curso"}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Octubre cerrado</CardTitle>
                <CardDescription>Para comparar cómo se ejecutó el mes anterior</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {v.rows.map((r) => {
                const c = r.prevBudget > 0 ? r.prevSpent / r.prevBudget : 0;
                return (
                  <div key={r.pace.brandId}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{r.pace.brandName}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {money(r.prevSpent, cur, { compact: true })} de {money(r.prevBudget, cur, { compact: true })} · {pct(c)}
                      </span>
                    </div>
                    <ProgressBar value={c} tone={Math.abs(c - 1) > 0.1 ? "warning" : "success"} />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="size-4" /> Cambios recientes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {v.log.length === 0 ? (
                <p className="text-sm text-muted-foreground">Todavía no se editó ningún presupuesto. Los cambios quedan acá con quién y cuándo.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {v.log.map((l, i) => (
                    <li key={i}>
                      <div className="font-medium">
                        {l.brand} · {monthName[l.month] ?? l.month}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {money(l.from, l.currency)} → {money(l.to, l.currency)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {userName(l.by)} · {dateTime(l.at)}
                        {l.note && ` · ${l.note}`}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function BudgetInput({ id, amount, currency }: { id: string; amount: number; currency: "ARS" | "USD" }) {
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="text-xs text-muted-foreground">{currency === "USD" ? "US$" : "$"}</span>
      <input
        type="number"
        name={`amt_${id}`}
        defaultValue={amount}
        min={0}
        step="any"
        className="h-8 w-32 rounded-md border bg-background px-2 text-right text-sm tabular-nums outline-none focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}
