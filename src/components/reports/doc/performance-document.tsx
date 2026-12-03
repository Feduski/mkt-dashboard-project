import type { ReportView } from "@/lib/data/queries";
import { KPI_KEYS } from "@/lib/data/report-store";
import { money, num, pct, shortDate, signedPct } from "@/lib/format";
import type { Currency } from "@/lib/types";
import { kpiLabels, kpiValues } from "../kpis";
import { DocHeader, docDate } from "./parts";

const platformName = { meta: "Meta Ads", google: "Google Ads" } as const;

/**
 * Reporte semanal o mensual en formato de entrega: mismo estilo que los
 * documentos de la agencia (título, fecha y autor, secciones con texto y
 * tablas) con las secciones del reporte que se dejaron visibles.
 */
export function PerformanceDocument({ v, author }: { v: ReportView; author: string }) {
  const r = v.report;
  const cur = v.currency;
  const hidden = new Set(v.edits.hidden);
  const kpis = kpiValues(v);
  const label = v.client.resultLabel;
  const singular = label.toLowerCase().replace(/s$/, "");
  const channelsLabel = v.channels.length > 1 ? "Meta + Google" : v.channels[0] ? platformName[v.channels[0].platform] : "Meta + Google";
  const conclusions = v.edits.conclusions.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const overrides = KPI_KEYS.filter((k) => v.edits.overrides[k]);

  return (
    <article className="doc">
      <DocHeader title={`Reporte ${r.type} de ${channelsLabel} — ${v.client.name}`} date={r.updatedAt} author={author} />
      <p>
        Período del {shortDate(r.periodStart)} al {docDate(r.periodEnd)}, comparado con {v.prevLabel}. Montos en {cur === "USD" ? "dólares (US$)" : "pesos ($)"}.
      </p>

      {!hidden.has("resumen") && (
        <>
          <h2>Resumen</h2>
          <p>{v.edits.intro}</p>
          <div className="doc-kpis">
            {KPI_KEYS.filter((k) => kpis[k].show).map((k) => {
              const ov = v.edits.overrides[k];
              const lbl = k === "results" ? label : k === "cpr" ? `Costo por ${singular}` : kpiLabels[k];
              const d = kpis[k].delta;
              const good = d !== undefined && (d > 0) === kpis[k].goodUp;
              return (
                <div key={k} className="doc-kpi">
                  <div className="doc-kpi-label">{lbl}</div>
                  <div className="doc-kpi-value">{ov ? ov.value : kpis[k].value}</div>
                  <div className="doc-kpi-delta">
                    {ov ? (
                      "Ajustado a mano"
                    ) : d !== undefined ? (
                      <>
                        <span className={Math.abs(d) < 0.0005 ? undefined : good ? "up" : "down"}>{signedPct(d)}</span> vs. {v.prevLabel}
                      </>
                    ) : (
                      " "
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {!hidden.has("canales") && v.channels.length > 0 && (
        <>
          <h2>{v.channels.length > 1 ? "Meta + Google" : "Por canal"}</h2>
          <p>
            {num(v.totals.results)} {label.toLowerCase()}
            {v.channels.length > 1 ? " entre los dos canales" : ""}. Cada canal se muestra en la moneda en la que factura.
          </p>
          <table>
            <thead>
              <tr>
                <th>Canal</th>
                <th>Moneda</th>
                <th className="num">Inversión</th>
                <th className="num">{label}</th>
                <th className="num">Clics · CTR</th>
                <th className="num">Costo por {singular}</th>
              </tr>
            </thead>
            <tbody>
              {v.channels.map((c) => {
                const n = c.native;
                return (
                  <tr key={c.platform}>
                    <td>{platformName[c.platform]}</td>
                    <td>{c.currency === "USD" ? "Dólares (US$)" : "Pesos ($)"}</td>
                    <td className="num">{money(n.spend, c.currency)}</td>
                    <td className="num">{num(n.results)}</td>
                    <td className="num">
                      {num(n.clicks)} · {pct(n.impressions > 0 ? n.clicks / n.impressions : 0, 2)}
                    </td>
                    <td className="num">{n.results > 0 ? money(n.spend / n.results, c.currency) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {v.channels.some((c) => c.currency !== cur) && (
            <p>
              Para los totales se usó US$ 1 = $ {num(v.fx.usdArs, { decimals: 2 })} ({v.fx.source}).
            </p>
          )}
        </>
      )}

      {!hidden.has("evolucion") && v.daily.length > 0 && (
        <>
          <h2>Evolución diaria</h2>
          <p>Inversión y {label.toLowerCase()} de cada día del período.</p>
          <figure className="doc-figure">
            <DailyChart data={v.daily} currency={cur} />
          </figure>
          <div className="doc-label">
            evolución diaria · barras: inversión · línea: {label.toLowerCase()}
          </div>
        </>
      )}

      {!hidden.has("campanas") && v.campaigns.length > 0 && (
        <>
          <h2>Campaña por campaña</h2>
          <table>
            <thead>
              <tr>
                <th>Campaña</th>
                <th>Canal y objetivo</th>
                <th className="num">Inversión</th>
                <th className="num">CTR</th>
                <th className="num">{label}</th>
                <th className="num">Costo / ROAS</th>
              </tr>
            </thead>
            <tbody>
              {v.campaigns.map((c) => {
                const t = c.totals;
                return (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>
                      {platformName[c.platform]} · {c.objective}
                    </td>
                    <td className="num">{money(t.spend, cur)}</td>
                    <td className="num">{pct(t.impressions > 0 ? t.clicks / t.impressions : 0, 2)}</td>
                    <td className="num">{c.type === "BR" ? "—" : num(t.results)}</td>
                    <td className="num">
                      {t.revenue > 0
                        ? `ROAS ${num(t.revenue / t.spend, { decimals: 1 })}`
                        : t.results >= 1
                          ? money(t.spend / t.results, cur)
                          : c.type === "BR"
                            ? `CPM ${money((t.spend / Math.max(1, t.impressions)) * 1000, cur)}`
                            : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}

      {!hidden.has("conclusiones") && conclusions.length > 0 && (
        <>
          <h2>Conclusiones</h2>
          {conclusions.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </>
      )}

      <h2>Fuentes</h2>
      <ul>
        {v.channels.map((c) => (
          <li key={c.platform}>
            {platformName[c.platform]}, del {shortDate(r.periodStart)} al {docDate(r.periodEnd)}
          </li>
        ))}
        {overrides.map((k) => (
          <li key={k}>
            {kpiLabels[k]} ajustado a mano{v.edits.overrides[k]!.note ? `: ${v.edits.overrides[k]!.note}` : ""}
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Gráfico estático (SVG) para que salga nítido en el PDF. */
function DailyChart({ data, currency }: { data: { date: string; spend: number; results: number }[]; currency: Currency }) {
  const W = 640;
  const H = 190;
  const pad = { l: 58, r: 30, t: 8, b: 22 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const maxS = Math.max(1, ...data.map((d) => d.spend));
  const maxR = Math.max(1, ...data.map((d) => d.results));
  const step = iw / data.length;
  const bw = Math.max(2, step * 0.62);
  const x = (i: number) => pad.l + step * i + step / 2;
  const ys = (v: number) => pad.t + ih - (v / maxS) * ih;
  const yr = (v: number) => pad.t + ih - (v / maxR) * ih;
  const every = Math.ceil(data.length / 10);
  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${yr(d.results).toFixed(1)}`).join(" ");
  const ticks = [0, 0.5, 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Inversión y resultados por día" style={{ display: "block" }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih - t * ih} y2={pad.t + ih - t * ih} stroke="#e6e4dd" />
          <text x={pad.l - 6} y={pad.t + ih - t * ih + 3} fontSize="9" textAnchor="end" fill="#5f5e5a">
            {money(maxS * t, currency, { compact: true })}
          </text>
          <text x={W - pad.r + 6} y={pad.t + ih - t * ih + 3} fontSize="9" fill="#5f5e5a">
            {num(maxR * t, { decimals: maxR < 10 ? 1 : 0 })}
          </text>
        </g>
      ))}
      {data.map((d, i) => (
        <rect key={d.date} x={x(i) - bw / 2} y={ys(d.spend)} width={bw} height={pad.t + ih - ys(d.spend)} rx="1.5" fill="#3b6fd8" fillOpacity="0.28" />
      ))}
      <path d={line} fill="none" stroke="#3b6fd8" strokeWidth="2" strokeLinejoin="round" />
      {data.map((d, i) =>
        i % every === 0 ? (
          <text key={d.date} x={x(i)} y={H - 6} fontSize="9" textAnchor="middle" fill="#5f5e5a">
            {Number(d.date.slice(8))}
          </text>
        ) : null,
      )}
    </svg>
  );
}
