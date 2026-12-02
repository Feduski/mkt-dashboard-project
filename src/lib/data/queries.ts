import "server-only";
import {
  accounts,
  brands,
  campaigns,
  clients,
  CURRENT_MONTH,
  DEMO_TODAY,
  metrics,
  PREVIOUS_MONTH,
} from "./seed";
import { allAgencies, allBudgets, allMeetings, allTasks, allUsers } from "./work-store";
import type { Filters } from "../filters";
import type { Budget, Client, Currency, Report, User } from "../types";
import { getFxRate, type FxRate } from "../fx";
import { allReports, getEntry, type ReportEdits, type ReportVersion } from "./report-store";

// Capa de acceso a datos. Todas las consultas pasan por el alcance del usuario:
// un cliente o un trafficker nunca reciben datos de clientes que no le tocan.
// Hoy lee los datos de ejemplo; después la misma interfaz lee de Supabase.

export function visibleClientIds(user: User): string[] {
  if (user.role === "admin") return clients.map((c) => c.id);
  if (user.agencyId) return clients.filter((c) => c.agencyId === user.agencyId).map((c) => c.id);
  return user.clientIds;
}

export function getVisibleClients(user: User): Client[] {
  const ids = new Set(visibleClientIds(user));
  return clients.filter((c) => ids.has(c.id));
}

export function getClient(user: User, id: string) {
  return getVisibleClients(user).find((c) => c.id === id) ?? null;
}

export function getBrands(user: User, clientId?: string) {
  const ids = new Set(visibleClientIds(user));
  return brands.filter((b) => ids.has(b.clientId) && (!clientId || b.clientId === clientId));
}

export function agencyName(id: string) {
  return allAgencies().find((a) => a.id === id)?.name ?? "";
}

export function userName(id: string) {
  return allUsers().find((u) => u.id === id)?.name ?? "";
}

/** Clientes que entran en el filtro actual, ya recortados por permisos. */
export function scopedClientIds(user: User, f: Filters) {
  const ids = visibleClientIds(user);
  return f.cliente ? ids.filter((id) => id === f.cliente) : ids;
}

export function toCurrency(amount: number, from: Currency, to: Currency, fx: FxRate) {
  if (from === to) return amount;
  return from === "USD" ? amount * fx.usdArs : amount / fx.usdArs;
}

export interface Totals {
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  revenue: number;
}

export const emptyTotals = (): Totals => ({ spend: 0, impressions: 0, clicks: 0, results: 0, revenue: 0 });

interface MetricQuery {
  from: string;
  to: string;
}

export function rowsFor(user: User, f: Filters, q: MetricQuery) {
  const clientIds = new Set(scopedClientIds(user, f));
  const camps = new Map(
    campaigns
      .filter(
        (c) =>
          clientIds.has(c.clientId) &&
          (!f.marca || c.brandId === f.marca) &&
          (!f.canal || c.platform === f.canal) &&
          (!f.tipo || c.type === f.tipo),
      )
      .map((c) => [c.id, c]),
  );
  const accCur = new Map(accounts.map((a) => [a.id, a.currency]));
  return metrics
    .filter((m) => m.date >= q.from && m.date <= q.to && camps.has(m.campaignId))
    .map((m) => {
      const c = camps.get(m.campaignId)!;
      return { m, c, currency: accCur.get(c.accountId)! };
    });
}

export function monthRange(month: string, uptoDay?: number): MetricQuery {
  const [y, mo] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const day = Math.min(uptoDay ?? last, last);
  return { from: `${month}-01`, to: `${month}-${String(day).padStart(2, "0")}` };
}

export const elapsedDays = Number(DEMO_TODAY.slice(8)) - 1; // datos hasta ayer
export const daysInCurrentMonth = 30;

export type PaceStatus = "ok" | "amarillo" | "rojo";

export interface BrandPace {
  brandId: string;
  brandName: string;
  clientId: string;
  clientName: string;
  budget: number; // moneda de visualización
  spent: number; // moneda de visualización
  expected: number;
  deviation: number; // +0.2 = 20% por encima del ritmo esperado
  status: PaceStatus;
  projectedClose: number;
}

export function paceStatus(deviation: number): PaceStatus {
  const a = Math.abs(deviation);
  if (a > 0.2) return "rojo";
  if (a > 0.1) return "amarillo";
  return "ok";
}

export interface ClientRow {
  client: Client;
  agency: string;
  totals: Totals;
  prevTotals: Totals;
  budget: number;
  consumption: number; // gastado / presupuesto
  worstPace: PaceStatus;
  alertCount: number;
  pendingReports: number;
  lastPublished: Report | null;
  openTasks: number;
}

export interface CampaignRow {
  id: string;
  name: string;
  clientId: string;
  brandName: string;
  platform: "meta" | "google";
  type: "BR" | "PF";
  mode: "AON" | "TC";
  objective: string;
  totals: Totals;
}

export interface Overview {
  fx: FxRate;
  currency: Currency;
  totals: Totals;
  prevTotals: Totals;
  budgetTotal: number;
  expectedTotal: number;
  paces: BrandPace[];
  clientRows: ClientRow[];
  daily: { date: string; meta: number; google: number }[];
  reportsToReview: Report[];
  openTasks: number;
  campaignRows: CampaignRow[];
  elapsedDays: number;
  daysInMonth: number;
}

function sumTotals(rows: ReturnType<typeof rowsFor>, to: Currency, fx: FxRate, filter?: (clientId: string) => boolean) {
  const t = emptyTotals();
  for (const { m, c, currency } of rows) {
    if (filter && !filter(c.clientId)) continue;
    t.spend += toCurrency(m.spend, currency, to, fx);
    t.revenue += toCurrency(m.revenue, currency, to, fx);
    t.impressions += m.impressions;
    t.clicks += m.clicks;
    t.results += m.results;
  }
  return t;
}

export function brandPaces(user: User, f: Filters, fx: FxRate, rows: ReturnType<typeof rowsFor>): BrandPace[] {
  const clientIds = new Set(scopedClientIds(user, f));
  const share = elapsedDays / daysInCurrentMonth;
  return allBudgets()
    .filter((b: Budget) => b.month === CURRENT_MONTH && clientIds.has(b.clientId) && (!f.marca || b.brandId === f.marca))
    .map((b) => {
      let spent = 0;
      for (const { m, c, currency } of rows) if (c.brandId === b.brandId) spent += toCurrency(m.spend, currency, f.moneda, fx);
      const budget = toCurrency(b.amount, b.currency, f.moneda, fx);
      const expected = budget * share;
      const deviation = expected > 0 ? spent / expected - 1 : 0;
      const brand = brands.find((x) => x.id === b.brandId)!;
      const client = clients.find((x) => x.id === b.clientId)!;
      return {
        brandId: b.brandId,
        brandName: brand.name,
        clientId: b.clientId,
        clientName: client.name,
        budget,
        spent,
        expected,
        deviation,
        status: paceStatus(deviation),
        projectedClose: share > 0 ? spent / share : 0,
      };
    });
}

export async function getOverview(user: User, f: Filters): Promise<Overview> {
  const fx = await getFxRate();
  const cur = monthRange(CURRENT_MONTH, elapsedDays);
  const prev = monthRange(PREVIOUS_MONTH, elapsedDays);
  const rows = rowsFor(user, f, cur);
  const prevRows = rowsFor(user, f, prev);
  // El presupuesto no depende de canal ni tipo: se compara contra todo lo invertido en la marca.
  const budgetRows = rowsFor(user, { ...f, canal: undefined, tipo: undefined }, cur);
  const paces = brandPaces(user, f, fx, budgetRows);

  const dailyMap = new Map<string, { date: string; meta: number; google: number }>();
  for (const { m, c, currency } of rows) {
    const d = dailyMap.get(m.date) ?? { date: m.date, meta: 0, google: 0 };
    d[c.platform] += toCurrency(m.spend, currency, f.moneda, fx);
    dailyMap.set(m.date, d);
  }

  const visible = getVisibleClients(user).filter((c) => !f.cliente || c.id === f.cliente);
  const clientRows: ClientRow[] = visible.map((client) => {
    const cp = paces.filter((p) => p.clientId === client.id);
    const budget = cp.reduce((s, p) => s + p.budget, 0);
    const spentForBudget = cp.reduce((s, p) => s + p.spent, 0);
    const order: PaceStatus[] = ["ok", "amarillo", "rojo"];
    const worstPace = cp.reduce<PaceStatus>((w, p) => (order.indexOf(p.status) > order.indexOf(w) ? p.status : w), "ok");
    const creps = allReports().filter((r) => r.clientId === client.id);
    const lastPublished =
      creps.filter((r) => r.status === "publicado" && r.type !== "benchmark").sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))[0] ?? null;
    return {
      client,
      agency: agencyName(client.agencyId),
      totals: sumTotals(rows, f.moneda, fx, (id) => id === client.id),
      prevTotals: sumTotals(prevRows, f.moneda, fx, (id) => id === client.id),
      budget,
      consumption: budget > 0 ? spentForBudget / budget : 0,
      worstPace,
      alertCount: cp.filter((p) => p.status !== "ok").length,
      pendingReports: creps.filter((r) => r.status !== "publicado").length,
      lastPublished,
      openTasks: allTasks().filter((t) => t.clientId === client.id && t.status !== "hecho").length,
    };
  });

  const campMap = new Map<string, CampaignRow>();
  for (const { m, c, currency } of rows) {
    let r = campMap.get(c.id);
    if (!r) {
      r = {
        id: c.id,
        name: c.name,
        clientId: c.clientId,
        brandName: brands.find((b) => b.id === c.brandId)?.name ?? "",
        platform: c.platform,
        type: c.type,
        mode: c.mode,
        objective: c.objective,
        totals: emptyTotals(),
      };
      campMap.set(c.id, r);
    }
    r.totals.spend += toCurrency(m.spend, currency, f.moneda, fx);
    r.totals.revenue += toCurrency(m.revenue, currency, f.moneda, fx);
    r.totals.impressions += m.impressions;
    r.totals.clicks += m.clicks;
    r.totals.results += m.results;
  }

  const clientIds = new Set(visible.map((c) => c.id));
  const budgetTotal = paces.reduce((s, p) => s + p.budget, 0);
  return {
    fx,
    currency: f.moneda,
    totals: sumTotals(rows, f.moneda, fx),
    prevTotals: sumTotals(prevRows, f.moneda, fx),
    budgetTotal,
    expectedTotal: budgetTotal * (elapsedDays / daysInCurrentMonth),
    paces,
    clientRows,
    daily: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    reportsToReview: allReports()
      .filter((r) => clientIds.has(r.clientId) && r.status !== "publicado")
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    openTasks: allTasks().filter((t) => clientIds.has(t.clientId) && t.status !== "hecho").length,
    campaignRows: [...campMap.values()].sort((a, b) => b.totals.spend - a.totals.spend),
    elapsedDays,
    daysInMonth: daysInCurrentMonth,
  };
}

/** Reportes visibles. El cliente solo ve los publicados. */
export function getReports(user: User, f: Pick<Filters, "cliente" | "marca">) {
  const ids = new Set(scopedClientIds(user, { ...f, moneda: "ARS" }));
  return allReports()
    .filter((r) => ids.has(r.clientId) && (user.role !== "cliente" || r.status === "publicado"))
    .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
}

export function getMeetings(user: User) {
  const ids = new Set(visibleClientIds(user));
  return allMeetings().filter((m) => ids.has(m.clientId));
}

// ---------------------------------------------------------------------------
// Reportes: datos del período + textos editables

export interface ReportChannel {
  platform: "meta" | "google";
  currency: Currency; // moneda en la que factura la cuenta
  native: Totals; // en esa moneda
}

export interface ReportView {
  report: Report;
  client: Client;
  currency: Currency;
  fx: FxRate;
  totals: Totals;
  prevTotals: Totals;
  prevLabel: string;
  channels: ReportChannel[];
  campaigns: CampaignRow[];
  daily: { date: string; spend: number; results: number }[];
  edits: ReportEdits;
  suggested: Pick<ReportEdits, "intro" | "conclusions">;
  history: ReportVersion[];
  canEdit: boolean;
}

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5) + 1;
}

export function clientCurrency(clientId: string): Currency {
  const accs = accounts.filter((a) => a.clientId === clientId);
  return accs.length > 0 && accs.every((a) => a.currency === "USD") ? "USD" : "ARS";
}

export async function getReportView(user: User, id: string): Promise<ReportView | null> {
  const entry = getEntry(id);
  if (!entry) return null;
  const report = entry.report;
  const client = getClient(user, report.clientId);
  if (!client) return null; // fuera de su alcance
  if (user.role === "cliente" && report.status !== "publicado") return null;

  const fx = await getFxRate();
  const currency = clientCurrency(client.id);
  const f: Filters = { cliente: client.id, marca: report.brandId, moneda: currency };
  const len = daysBetween(report.periodStart, report.periodEnd);
  const prevQ = { from: addDays(report.periodStart, -len), to: addDays(report.periodStart, -1) };
  const rows = rowsFor(user, f, { from: report.periodStart, to: report.periodEnd });
  const prevRows = rowsFor(user, f, prevQ);

  const channels: ReportChannel[] = (["meta", "google"] as const)
    .map((platform) => {
      const pr = rows.filter((r) => r.c.platform === platform);
      if (pr.length === 0) return null;
      const cur = pr[0].currency;
      const native = emptyTotals();
      for (const { m } of pr) {
        native.spend += m.spend;
        native.revenue += m.revenue;
        native.impressions += m.impressions;
        native.clicks += m.clicks;
        native.results += m.results;
      }
      return native.spend > 0 ? { platform, currency: cur, native } : null;
    })
    .filter((x): x is ReportChannel => x !== null);

  const campMap = new Map<string, CampaignRow>();
  const dailyMap = new Map<string, { date: string; spend: number; results: number }>();
  for (const { m, c, currency: from } of rows) {
    let r = campMap.get(c.id);
    if (!r) {
      r = { id: c.id, name: c.name, clientId: c.clientId, brandName: brands.find((b) => b.id === c.brandId)?.name ?? "", platform: c.platform, type: c.type, mode: c.mode, objective: c.objective, totals: emptyTotals() };
      campMap.set(c.id, r);
    }
    const spend = toCurrency(m.spend, from, currency, fx);
    r.totals.spend += spend;
    r.totals.revenue += toCurrency(m.revenue, from, currency, fx);
    r.totals.impressions += m.impressions;
    r.totals.clicks += m.clicks;
    r.totals.results += m.results;
    const d = dailyMap.get(m.date) ?? { date: m.date, spend: 0, results: 0 };
    d.spend += spend;
    d.results += m.results;
    dailyMap.set(m.date, d);
  }

  const totals = sumTotals(rows, currency, fx);
  const prevTotals = sumTotals(prevRows, currency, fx);
  const camps = [...campMap.values()].filter((c) => c.totals.spend > 0).sort((a, b) => b.totals.spend - a.totals.spend);
  const suggested = suggestTexts(client, totals, prevTotals, camps, channels, currency, report);

  return {
    report,
    client,
    currency,
    fx,
    totals,
    prevTotals,
    prevLabel: `${prevQ.from.slice(8)}/${prevQ.from.slice(5, 7)} al ${prevQ.to.slice(8)}/${prevQ.to.slice(5, 7)}`,
    channels,
    campaigns: camps,
    daily: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    edits: entry.edits ?? { ...suggested, hidden: [], overrides: {} },
    suggested,
    history: [...entry.history].reverse(),
    canEdit: user.role !== "cliente",
  };
}

function fmtMoney(n: number, c: Currency) {
  const digits = c === "USD" ? 2 : 0;
  return `${c === "USD" ? "US$" : "$"} ${n.toLocaleString("es-AR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

// Textos sugeridos a partir de los datos. En la versión final los redacta
// Claude con el mismo contexto; el equipo siempre los puede editar.
function suggestTexts(
  client: Client,
  t: Totals,
  prev: Totals,
  camps: CampaignRow[],
  channels: ReportChannel[],
  cur: Currency,
  report: Report,
) {
  const label = client.resultLabel.toLowerCase();
  const results = Math.round(t.results);
  const intro =
    client.objective === "ecommerce" && t.revenue > 0
      ? `${results} ${label} y ${fmtMoney(t.revenue, cur)} en ingresos atribuidos, con ${fmtMoney(t.spend, cur)} invertidos (ROAS ${(t.revenue / t.spend).toFixed(1).replace(".", ",")}).`
      : `${results} ${label} con ${fmtMoney(t.spend, cur)} invertidos.`;

  const lines: string[] = [];
  if (prev.results > 0) {
    const d = t.results / prev.results - 1;
    const cprNow = t.results > 0 ? t.spend / t.results : 0;
    const cprPrev = prev.spend / prev.results;
    lines.push(
      `Los resultados ${d >= 0 ? "subieron" : "bajaron"} ${Math.abs(Math.round(d * 100))}% contra el período anterior, y el costo por resultado ${cprNow <= cprPrev ? "bajó" : "subió"} de ${fmtMoney(cprPrev, cur)} a ${fmtMoney(cprNow, cur)}.`,
    );
  }
  const perf = camps.filter((c) => c.totals.results >= 1);
  if (perf.length > 0) {
    const best =
      client.objective === "ecommerce"
        ? [...perf].sort((a, b) => b.totals.revenue / b.totals.spend - a.totals.revenue / a.totals.spend)[0]
        : [...perf].sort((a, b) => a.totals.spend / a.totals.results - b.totals.spend / b.totals.results)[0];
    lines.push(
      client.objective === "ecommerce"
        ? `La campaña más rentable fue ${best.name}, con ROAS ${(best.totals.revenue / best.totals.spend).toFixed(1).replace(".", ",")}. Conviene sostenerle el presupuesto.`
        : `La campaña con mejor costo fue ${best.name}: ${fmtMoney(best.totals.spend / best.totals.results, cur)} por ${label.replace(/s$/, "")}.`,
    );
  }
  if (channels.length === 2) {
    lines.push("Meta y Google se reportan juntos: los resultados se suman arriba y la inversión de cada canal se muestra en su moneda.");
  }
  const br = camps.filter((c) => c.type === "BR");
  if (br.length > 0) {
    const imp = br.reduce((s, c) => s + c.totals.impressions, 0);
    lines.push(`Las campañas de branding sumaron ${Math.round(imp / 1000).toLocaleString("es-AR")} mil impresiones; su objetivo es alcance, no ${label}.`);
  }
  lines.push(report.type === "mensual" ? "Próximo mes: reforzar lo que mejor rindió y renovar creativos de los anuncios con más frecuencia." : "Próxima semana: seguir el ritmo de inversión y probar un creativo nuevo en la campaña principal.");
  return { intro, conclusions: lines.join("\n\n") };
}
