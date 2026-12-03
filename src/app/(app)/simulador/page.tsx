import Link from "next/link";
import { Trash2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getScenarios, getSimBrands } from "@/lib/data/modules";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, money, num } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/dashboard/bits";
import { Simulator } from "@/components/modules/simulator";
import { cn } from "@/lib/utils";
import { removeScenario, saveScenario } from "./actions";
import { ExportMenu, withFormat } from "@/components/modules/export-menu";

export default async function SimuladorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const qs = withFilters(f);
  const brands = getSimBrands(user, f);
  const scenarios = getScenarios(user, brands);
  const selectedId = typeof sp.escenario === "string" ? sp.escenario : undefined;
  const selected = scenarios.find((s) => s.scenario.id === selectedId)?.scenario;
  const withResults = brands.filter((b) => b.baseline.spend > 0);

  if (withResults.length === 0) {
    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Simulador" description="Si invierto X, obtengo Y" />
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">No hay marcas con inversión reciente para este filtro.</p>
      </div>
    );
  }

  const initial = selected
    ? { id: selected.id, brandId: selected.brandId, amount: selected.amount, days: selected.days, name: selected.name }
    : { brandId: (withResults.find((b) => b.baseline.results > 0) ?? withResults[0]).brandId, days: 31, name: "" };

  // Para comparar lado a lado, la mejor opción en costo por resultado de cada marca queda marcada
  const bestByBrand = new Map<string, number>();
  for (const s of scenarios) {
    const c = s.sim.cpr.expected;
    if (c > 0 && (!bestByBrand.has(s.brand.brandId) || c < bestByBrand.get(s.brand.brandId)!)) bestByBrand.set(s.brand.brandId, c);
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Simulador"
        description="Si invierto X, ¿qué obtengo? Proyección con rango bajo, esperado y alto a partir de lo que rindió cada marca en los últimos 30 días."
      >
        {scenarios.length > 0 && (
          <ExportMenu
            items={[
              { kind: "pdf", href: `/pdf/presupuestos${qs}`, label: "PDF de presupuestos y escenarios", hint: "Con el mismo formato que los reportes" },
              { kind: "xlsx", href: `/exportar/escenarios${withFormat(qs, "xlsx")}`, label: "Excel de escenarios", hint: "Inversión, resultados esperados, rango, costo y ROAS" },
              { kind: "csv", href: `/exportar/escenarios${withFormat(qs, "csv")}`, label: "CSV de escenarios", hint: "Para Google Sheets" },
            ]}
          />
        )}
        {selected && (
          <Link href={`/simulador${qs}`} className="text-sm text-primary hover:underline">
            + Nuevo escenario
          </Link>
        )}
      </PageHeader>

      {selected && (
        <div className="mb-3 flex items-center gap-2 text-sm">
          <Badge variant="primary">Editando</Badge> {selected.name}
        </div>
      )}

      <Simulator key={selected?.id ?? "nuevo"} brands={withResults} initial={initial} action={saveScenario.bind(null, qs)} />

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Escenarios guardados</CardTitle>
            <CardDescription>Compará opciones lado a lado. Abrí uno para ajustarlo; los números se recalculan con los datos más recientes.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          {scenarios.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">Todavía no hay escenarios. Simulá arriba y tocá Guardar.</p>
          ) : (
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Escenario</th>
                  <th className="px-3 py-2 text-right font-medium">Inversión</th>
                  <th className="px-3 py-2 text-right font-medium">Resultados esperados</th>
                  <th className="px-3 py-2 text-right font-medium">Rango</th>
                  <th className="px-3 py-2 text-right font-medium">Costo por resultado</th>
                  <th className="px-3 py-2 text-right font-medium">ROAS</th>
                  <th className="px-3 py-2 font-medium">Guardado</th>
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody>
                {scenarios.map(({ scenario: s, brand: b, sim, author }) => {
                  const best = sim.cpr.expected > 0 && bestByBrand.get(b.brandId) === sim.cpr.expected && scenarios.filter((x) => x.brand.brandId === b.brandId).length > 1;
                  return (
                    <tr key={s.id} className={cn("border-b last:border-0", s.id === selectedId && "bg-accent/40")}>
                      <td className="px-5 py-3">
                        <Link href={`/simulador${qs ? `${qs}&` : "?"}escenario=${s.id}`} className="font-medium hover:text-primary">
                          {s.name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {b.brandName === b.clientName ? b.brandName : `${b.brandName} · ${b.clientName}`} · {s.days} días
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{money(s.amount, s.currency)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {b.baseline.results > 0 ? (
                          <>
                            {num(sim.results.expected)} <span className="text-xs text-muted-foreground">{b.resultLabel.toLowerCase()}</span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-3 text-right text-xs tabular-nums text-muted-foreground">
                        {b.baseline.results > 0 ? `${num(sim.results.low)} a ${num(sim.results.high)}` : "—"}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {sim.cpr.expected > 0 ? money(sim.cpr.expected, s.currency) : "—"}
                        {best && (
                          <div>
                            <Badge variant="success">Mejor costo</Badge>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{sim.roas.expected > 0 ? num(sim.roas.expected, { decimals: 1 }) : "—"}</td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {author}
                        <div>{dateTime(s.updatedAt)}</div>
                      </td>
                      <td className="pr-5">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/simulador${qs ? `${qs}&` : "?"}escenario=${s.id}`} className="h-8 rounded-md border bg-card px-2.5 text-xs leading-8 hover:bg-muted">
                            Abrir
                          </Link>
                          <form action={removeScenario.bind(null, s.id, qs)}>
                            <button aria-label={`Borrar ${s.name}`} title="Borrar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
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
      <p className="mt-3 text-xs text-muted-foreground">
        Cómo se calcula: se toma el costo, los clics y los resultados de los últimos 30 días y se proyectan con rendimientos decrecientes. El rango sale de cuánto
        varió el costo por resultado semana a semana. Es una estimación para conversar con el cliente, no una promesa.
      </p>
    </div>
  );
}
