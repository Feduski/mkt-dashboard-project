import "server-only";
import {
  accounts,
  agencies,
  brands,
  budgets,
  campaigns,
  clients,
  CURRENT_MONTH,
  DEMO_TODAY,
  meetings,
  metrics,
  PREVIOUS_MONTH,
  reports,
  tasks,
  users,
} from "./seed";
import type { Filters } from "../filters";
import type { Budget, Client, Currency, Report, User } from "../types";
import { getFxRate, type FxRate } from "../fx";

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
  return agencies.find((a) => a.id === id)?.name ?? "";
}

export function userName(id: string) {
  return users.find((u) => u.id === id)?.name ?? "";
}

/** Clientes que entran en el filtro actual, ya recortados por permisos. */
function scopedClientIds(user: User, f: Filters) {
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

const emptyTotals = (): Totals => ({ spend: 0, impressions: 0, clicks: 0, results: 0, revenue: 0 });

interface MetricQuery {
  from: string;
  to: string;
}

function rowsFor(user: User, f: Filters, q: MetricQuery) {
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

function monthRange(month: string, uptoDay?: number): MetricQuery {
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

function brandPaces(user: User, f: Filters, fx: FxRate, rows: ReturnType<typeof rowsFor>): BrandPace[] {
  const clientIds = new Set(scopedClientIds(user, f));
  const share = elapsedDays / daysInCurrentMonth;
  return budgets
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
    const creps = reports.filter((r) => r.clientId === client.id);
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
      openTasks: tasks.filter((t) => t.clientId === client.id && t.status !== "hecho").length,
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
    reportsToReview: reports
      .filter((r) => clientIds.has(r.clientId) && r.status !== "publicado")
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    openTasks: tasks.filter((t) => clientIds.has(t.clientId) && t.status !== "hecho").length,
    campaignRows: [...campMap.values()].sort((a, b) => b.totals.spend - a.totals.spend),
    elapsedDays,
    daysInMonth: daysInCurrentMonth,
  };
}

/** Reportes visibles. El cliente solo ve los publicados. */
export function getReports(user: User, f: Pick<Filters, "cliente" | "marca">) {
  const ids = new Set(scopedClientIds(user, { ...f, moneda: "ARS" }));
  return reports
    .filter((r) => ids.has(r.clientId) && (user.role !== "cliente" || r.status === "publicado"))
    .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
}

export function getMeetings(user: User) {
  const ids = new Set(visibleClientIds(user));
  return meetings.filter((m) => ids.has(m.clientId));
}
