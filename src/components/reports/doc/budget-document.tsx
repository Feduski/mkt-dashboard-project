import { WEEKS, type BudgetView, type ScenarioRow } from "@/lib/data/modules";
import { money, num, pct, signedPct } from "@/lib/format";
import { DocHeader } from "./parts";

const paceText = { ok: "En ritmo", amarillo: "Desvío leve", rojo: "Desvío fuerte" } as const;

/**
 * Presupuestos y escenarios en formato de entrega: mismo estilo que los
 * reportes (título, fecha y autor, secciones con tablas) para mandarlo al
 * equipo o al cliente en PDF.
 */
export function BudgetDocument({ v, scenarios, scope, author, date }: { v: BudgetView; scenarios: ScenarioRow[]; scope: string; author: string; date: string }) {
  const cur = v.currency;
  const t = v.totals;
  const share = v.elapsedDays / v.daysInMonth;
  const consumption = t.budget > 0 ? t.spent / t.budget : 0;
  const projDev = t.budget > 0 ? t.projected / t.budget - 1 : 0;
  const late = v.rows.filter((r) => r.pace.status !== "ok");
  const showClient = new Set(v.rows.map((r) => r.pace.clientId)).size > 1;

  return (
    <article className="doc">
      <DocHeader title={`Presupuestos y escenarios — ${scope}`} date={date} author={author} />
      <p>
        Noviembre 2026, con datos al {v.elapsedDays} de noviembre ({pct(share)} del mes). Montos en {cur === "USD" ? "dólares (US$)" : "pesos ($)"}; las marcas que facturan en otra moneda
        se convierten a US$ 1 = $ {num(v.fx.usdArs, { decimals: 2 })} ({v.fx.source}).
      </p>

      <h2>Resumen</h2>
      <p>
        Va invertido el {pct(consumption)} del presupuesto del mes, contra un {pct(share)} esperado a hoy.{" "}
        {late.length === 0
          ? "Todas las marcas vienen en ritmo."
          : `${late.length === 1 ? "Una marca viene" : `${late.length} marcas vienen`} con desvío: ${late.map((r) => `${r.pace.brandName} (${r.pace.deviation > 0 ? "gasta de más" : "atrasada"})`).join(", ")}.`}{" "}
        Al ritmo actual el mes cierra en {money(t.projected, cur, { compact: true })}, {signedPct(projDev)} contra lo presupuestado.
      </p>
      <div className="doc-kpis">
        <Kpi label="Presupuesto de noviembre" value={money(t.budget, cur, { compact: true })} sub={`${v.rows.length} ${v.rows.length === 1 ? "marca" : "marcas"}`} />
        <Kpi label="Invertido a hoy" value={money(t.spent, cur, { compact: true })} sub={`${pct(consumption)} del presupuesto`} />
        <Kpi label="Cierre proyectado" value={money(t.projected, cur, { compact: true })} sub={`${signedPct(projDev)} vs. presupuesto`} />
        <Kpi label="Planificado para diciembre" value={money(t.next, cur, { compact: true })} sub={t.budget > 0 ? `${signedPct(t.next / t.budget - 1)} vs. noviembre` : " "} />
      </div>

      <h2>Por marca</h2>
      <p>El ritmo compara lo invertido contra lo esperado a hoy. Desvío leve desde 10%, fuerte desde 20%.</p>
      <table>
        <thead>
          <tr>
            <th>Marca</th>
            <th className="num">Presupuesto</th>
            <th className="num">Invertido</th>
            <th>Ritmo</th>
            <th className="num">Cierre proyectado</th>
            <th className="num">Saldo</th>
            <th className="num">Diciembre</th>
          </tr>
        </thead>
        <tbody>
          {v.rows.map((r) => (
            <tr key={r.pace.brandId}>
              <td>
                {r.pace.brandName}
                {showClient && r.pace.brandName !== r.pace.clientName && <div className="doc-note">{r.pace.clientName}</div>}
              </td>
              <td className="num">
                {money(r.pace.budget, cur, { compact: true })}
                {r.current.currency !== cur && <div className="doc-note">{money(r.current.amount, r.current.currency)}</div>}
              </td>
              <td className="num">
                {money(r.pace.spent, cur, { compact: true })}
                <div className="doc-note">{pct(r.pace.budget > 0 ? r.pace.spent / r.pace.budget : 0)}</div>
              </td>
              <td>
                <span className="doc-status">{paceText[r.pace.status]}</span>
                <div className="doc-note">{signedPct(r.pace.deviation)} vs. esperado</div>
              </td>
              <td className="num">{money(r.pace.projectedClose, cur, { compact: true })}</td>
              <td className="num">
                {money(r.remaining, cur, { compact: true })}
                {r.remaining > 0 && <div className="doc-note">{money(r.dailyToClose, cur, { compact: true })}/día</div>}
              </td>
              <td className="num">{money(r.nextDisplay, cur, { compact: true })}</td>
            </tr>
          ))}
          {v.rows.length > 1 && (
            <tr>
              <td>
                <b>Total</b>
              </td>
              <td className="num">
                <b>{money(t.budget, cur, { compact: true })}</b>
              </td>
              <td className="num">
                <b>{money(t.spent, cur, { compact: true })}</b>
              </td>
              <td />
              <td className="num">
                <b>{money(t.projected, cur, { compact: true })}</b>
              </td>
              <td className="num">
                <b>{money(t.budget - t.spent, cur, { compact: true })}</b>
              </td>
              <td className="num">
                <b>{money(t.next, cur, { compact: true })}</b>
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <h2>Plan semanal de noviembre</h2>
      <p>Invertido contra lo planificado para cada semana, con el presupuesto repartido por días.</p>
      <table>
        <thead>
          <tr>
            <th>Marca</th>
            {WEEKS.map((w) => (
              <th key={w.label} className="num">
                {w.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {v.rows.map((r) => (
            <tr key={r.pace.brandId}>
              <td>{r.pace.brandName}</td>
              {r.weeks.map((w, i) => (
                <td key={i} className="num">
                  {money(w.spent, cur, { compact: true })}
                  <div className="doc-note">
                    de {money(w.plan, cur, { compact: true })}
                    {!w.closed && " · en curso"}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Escenarios del simulador</h2>
      {scenarios.length === 0 ? (
        <p>No hay escenarios guardados para este filtro.</p>
      ) : (
        <>
          <p>Proyecciones guardadas, recalculadas con lo que rindió cada marca en los últimos 30 días. El rango sale de cuánto varió el costo por resultado semana a semana.</p>
          <table>
            <thead>
              <tr>
                <th>Escenario</th>
                <th className="num">Inversión</th>
                <th className="num">Resultados esperados</th>
                <th className="num">Rango</th>
                <th className="num">Costo por resultado</th>
                <th className="num">ROAS</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map(({ scenario: s, brand: b, sim }) => {
                const has = b.baseline.results > 0;
                return (
                  <tr key={s.id}>
                    <td>
                      {s.name}
                      <div className="doc-note">
                        {b.brandName === b.clientName ? b.brandName : `${b.brandName} · ${b.clientName}`} · {s.days} días
                      </div>
                    </td>
                    <td className="num">{money(s.amount, s.currency)}</td>
                    <td className="num">{has ? `${num(sim.results.expected)} ${b.resultLabel.toLowerCase()}` : "—"}</td>
                    <td className="num">{has ? `${num(sim.results.low)} a ${num(sim.results.high)}` : "—"}</td>
                    <td className="num">{sim.cpr.expected > 0 ? money(sim.cpr.expected, s.currency) : "—"}</td>
                    <td className="num">{sim.roas.expected > 0 ? num(sim.roas.expected, { decimals: 1 }) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="doc-note">Es una estimación para conversar, no una promesa: duplicar la inversión no duplica los resultados.</p>
        </>
      )}

      {v.log.length > 0 && (
        <>
          <h2>Cambios de presupuesto</h2>
          <ul>
            {v.log.map((l, i) => (
              <li key={i}>
                <b>
                  {l.brand} · {l.month === "2026-12" ? "diciembre" : "noviembre"}:
                </b>{" "}
                {money(l.from, l.currency)} → {money(l.to, l.currency)}
                {l.note && ` (${l.note})`}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Fuentes</h2>
      <ul>
        <li>Inversión de Meta Ads y Google Ads del 1 al {v.elapsedDays} de noviembre de 2026</li>
        <li>Presupuestos cargados en el panel por marca y mes</li>
        <li>
          Tipo de cambio: {v.fx.source}, US$ 1 = $ {num(v.fx.usdArs, { decimals: 2 })}
        </li>
      </ul>
    </article>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="doc-kpi">
      <div className="doc-kpi-label">{label}</div>
      <div className="doc-kpi-value">{value}</div>
      <div className="doc-kpi-delta">{sub}</div>
    </div>
  );
}
