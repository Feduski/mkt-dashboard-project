import "server-only";
import { accounts, brands, campaigns, clients, CURRENT_MONTH, metrics, NEXT_MONTH, PREVIOUS_MONTH } from "./seed";
import {
  brandPaces,
  daysInCurrentMonth,
  elapsedDays,
  monthRange,
  rowsFor,
  scopedClientIds,
  toCurrency,
  visibleClientIds,
  type BrandPace,
} from "./queries";
import { allBudgets, allDrafts, allMeetings, allScenarios, allTasks, allUsers, budgetLog } from "./work-store";
import { getFxRate, type FxRate } from "../fx";
import type { Filters } from "../filters";
import type { Budget, CampaignDraft, Currency, Meeting, Scenario, Task, User } from "../types";
import { simulate, type SimBaseline, type SimResult } from "../sim";

// Consultas de los módulos de gestión (presupuestos, simulador, tareas y
// campañas). Igual que queries.ts, todo pasa por el alcance del usuario.

const brandName = (id: string) => brands.find((b) => b.id === id)?.name ?? "";
const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "";

export function staffUsers() {
  return allUsers().filter((u) => u.role !== "cliente");
}

function brandCurrency(brandId: string): Currency {
  const accs = accounts.filter((a) => a.brandId === brandId);
  return accs.length > 0 && accs.every((a) => a.currency === "USD") ? "USD" : "ARS";
}

// ---------------------------------------------------------------------------
// Presupuestos

export const WEEKS = [
  { label: "1 al 7", from: 1, to: 7 },
  { label: "8 al 14", from: 8, to: 14 },
  { label: "15 al 21", from: 15, to: 21 },
  { label: "22 al 28", from: 22, to: 28 },
  { label: "29 al 30", from: 29, to: 30 },
];

export interface BudgetRow {
  pace: BrandPace;
  current: Budget; // en moneda nativa, para editar
  next: Budget | null;
  nextDisplay: number;
  prevBudget: number;
  prevSpent: number;
  weeks: { plan: number; spent: number; closed: boolean }[];
  remaining: number;
  dailyToClose: number;
}

export interface BudgetView {
  fx: FxRate;
  currency: Currency;
  rows: BudgetRow[];
  totals: { budget: number; spent: number; expected: number; projected: number; next: number; prevBudget: number; prevSpent: number };
  log: { at: string; by: string; brand: string; client: string; month: string; from: number; to: number; currency: Currency; note: string }[];
  elapsedDays: number;
  daysInMonth: number;
}

export async function getBudgetView(user: User, f: Filters): Promise<BudgetView> {
  const fx = await getFxRate();
  const cur = f.moneda;
  const nf: Filters = { ...f, canal: undefined, tipo: undefined };
  const rows = rowsFor(user, nf, monthRange(CURRENT_MONTH, elapsedDays));
  const prevRows = rowsFor(user, nf, monthRange(PREVIOUS_MONTH));
  const paces = brandPaces(user, nf, fx, rows);
  const all = allBudgets();

  const result: BudgetRow[] = paces.map((pace) => {
    const current = all.find((b) => b.brandId === pace.brandId && b.month === CURRENT_MONTH)!;
    const next = all.find((b) => b.brandId === pace.brandId && b.month === NEXT_MONTH) ?? null;
    const prev = all.find((b) => b.brandId === pace.brandId && b.month === PREVIOUS_MONTH);
    let prevSpent = 0;
    for (const { m, c, currency } of prevRows) if (c.brandId === pace.brandId) prevSpent += toCurrency(m.spend, currency, cur, fx);
    const weeks = WEEKS.map((w) => {
      let spent = 0;
      for (const { m, c, currency } of rows) {
        const d = Number(m.date.slice(8));
        if (c.brandId === pace.brandId && d >= w.from && d <= w.to) spent += toCurrency(m.spend, currency, cur, fx);
      }
      return { plan: (pace.budget * (w.to - w.from + 1)) / daysInCurrentMonth, spent, closed: w.to <= elapsedDays };
    });
    const remaining = pace.budget - pace.spent;
    const daysLeft = daysInCurrentMonth - elapsedDays;
    return {
      pace,
      current,
      next,
      nextDisplay: next ? toCurrency(next.amount, next.currency, cur, fx) : 0,
      prevBudget: prev ? toCurrency(prev.amount, prev.currency, cur, fx) : 0,
      prevSpent,
      weeks,
      remaining,
      dailyToClose: daysLeft > 0 ? Math.max(0, remaining) / daysLeft : 0,
    };
  });

  const sum = (fn: (r: BudgetRow) => number) => result.reduce((s, r) => s + fn(r), 0);
  const ids = new Set(result.map((r) => r.current.id).concat(result.flatMap((r) => (r.next ? [r.next.id] : []))));
  return {
    fx,
    currency: cur,
    rows: result,
    totals: {
      budget: sum((r) => r.pace.budget),
      spent: sum((r) => r.pace.spent),
      expected: sum((r) => r.pace.expected),
      projected: sum((r) => r.pace.projectedClose),
      next: sum((r) => r.nextDisplay),
      prevBudget: sum((r) => r.prevBudget),
      prevSpent: sum((r) => r.prevSpent),
    },
    log: budgetLog()
      .filter((l) => ids.has(l.budgetId))
      .slice(0, 8)
      .map((l) => {
        const b = all.find((x) => x.id === l.budgetId)!;
        return { at: l.at, by: l.by, brand: brandName(b.brandId), client: clientName(b.clientId), month: b.month, from: l.from, to: l.to, currency: l.currency, note: l.note };
      }),
    elapsedDays,
    daysInMonth: daysInCurrentMonth,
  };
}

/** Presupuestos que el usuario puede editar (por id). */
export function editableBudget(user: User, id: string) {
  const b = allBudgets().find((x) => x.id === id);
  return b && visibleClientIds(user).includes(b.clientId) ? b : null;
}

// ---------------------------------------------------------------------------
// Simulador

export interface SimBrand {
  brandId: string;
  brandName: string;
  clientId: string;
  clientName: string;
  resultLabel: string;
  currency: Currency;
  baseline: SimBaseline;
  /** Presupuesto de diciembre cargado, para sugerirlo como punto de partida */
  nextBudget: number;
}

export function getSimBrands(user: User, f: Filters): SimBrand[] {
  const ids = new Set(scopedClientIds(user, f));
  const from = "2026-10-31";
  const to = "2026-11-29";
  return brands
    .filter((b) => ids.has(b.clientId) && (!f.marca || b.id === f.marca))
    .map((b) => {
      const client = clients.find((c) => c.id === b.clientId)!;
      const currency = brandCurrency(b.id);
      const camps = new Map(campaigns.filter((c) => c.brandId === b.id).map((c) => [c.id, c]));
      const accCur = new Map(accounts.map((a) => [a.id, a.currency]));
      const base = { spend: 0, impressions: 0, clicks: 0, results: 0, revenue: 0 };
      const weekly = new Map<number, { spend: number; results: number }>();
      for (const m of metrics) {
        if (m.date < from || m.date > to) continue;
        const c = camps.get(m.campaignId);
        if (!c) continue;
        const mc = accCur.get(c.accountId)!;
        const conv = (n: number) => (mc === currency ? n : mc === "USD" ? n * 1450 : n / 1450);
        base.spend += conv(m.spend);
        base.revenue += conv(m.revenue);
        base.impressions += m.impressions;
        base.clicks += m.clicks;
        base.results += m.results;
        const wk = Math.floor((Date.parse(m.date) - Date.parse(from)) / (7 * 864e5));
        const w = weekly.get(wk) ?? { spend: 0, results: 0 };
        w.spend += conv(m.spend);
        w.results += m.results;
        weekly.set(wk, w);
      }
      const cprs = [...weekly.values()].filter((w) => w.results > 0).map((w) => w.spend / w.results);
      const mean = cprs.reduce((s, x) => s + x, 0) / (cprs.length || 1);
      const sd = Math.sqrt(cprs.reduce((s, x) => s + (x - mean) ** 2, 0) / (cprs.length || 1));
      const next = allBudgets().find((x) => x.brandId === b.id && x.month === NEXT_MONTH);
      return {
        brandId: b.id,
        brandName: b.name,
        clientId: b.clientId,
        clientName: client.name,
        resultLabel: client.resultLabel,
        currency,
        baseline: { ...base, days: 30, volatility: mean > 0 ? sd / mean + 0.05 : 0.15 },
        nextBudget: next?.amount ?? 0,
      };
    });
}

export interface ScenarioRow {
  scenario: Scenario;
  brand: SimBrand;
  sim: SimResult;
  author: string;
}

export function getScenarios(user: User, simBrands: SimBrand[]): ScenarioRow[] {
  const byBrand = new Map(simBrands.map((b) => [b.brandId, b]));
  const ids = new Set(visibleClientIds(user));
  return allScenarios()
    .filter((s) => ids.has(s.clientId) && byBrand.has(s.brandId))
    .map((s) => ({
      scenario: s,
      brand: byBrand.get(s.brandId)!,
      sim: simulate(byBrand.get(s.brandId)!.baseline, s.amount, s.days),
      author: allUsers().find((u) => u.id === s.createdBy)?.name ?? "",
    }));
}

// ---------------------------------------------------------------------------
// Reuniones y tareas

export interface TaskRow extends Task {
  clientName: string;
  assigneeName: string;
  meetingTitle?: string;
  overdue: boolean;
}

export interface MeetingRow extends Meeting {
  clientName: string;
  tasks: TaskRow[];
}

export const TODAY = "2026-11-30";

export function getTaskBoard(user: User, f: Filters) {
  const ids = new Set(scopedClientIds(user, f));
  const meetings = allMeetings();
  const tasks: TaskRow[] = allTasks()
    .filter((t) => ids.has(t.clientId))
    .map((t) => ({
      ...t,
      clientName: clientName(t.clientId),
      assigneeName: allUsers().find((u) => u.id === t.assigneeId)?.name ?? "Sin asignar",
      meetingTitle: meetings.find((m) => m.id === t.meetingId)?.title,
      overdue: t.status !== "hecho" && t.due < TODAY,
    }))
    .sort((a, b) => a.due.localeCompare(b.due));
  const meetingRows: MeetingRow[] = meetings
    .filter((m) => ids.has(m.clientId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((m) => ({ ...m, clientName: clientName(m.clientId), tasks: tasks.filter((t) => t.meetingId === m.id) }));
  return { tasks, meetings: meetingRows };
}

export function taskInScope(user: User, id: string) {
  const t = allTasks().find((x) => x.id === id);
  return t && visibleClientIds(user).includes(t.clientId) ? t : null;
}

// ---------------------------------------------------------------------------
// Campañas

export interface DraftRow extends CampaignDraft {
  name: string;
  clientName: string;
  brandName: string;
  accountName: string;
  platform: "meta" | "google";
  currency: Currency;
  authorName: string;
}

/** Prefijo de la marca según cómo se vienen nombrando sus campañas. */
export function brandPrefix(brandId: string) {
  const c = campaigns.find((x) => x.brandId === brandId);
  return c ? c.name.split("_")[0] : brandName(brandId).replace(/\s+/g, "");
}

export function draftName(d: Pick<CampaignDraft, "brandId" | "type" | "format" | "label" | "accountId">) {
  const acc = accounts.find((a) => a.id === d.accountId);
  const parts = [brandPrefix(d.brandId), acc?.platform === "google" ? "GG" : null, d.type, d.format, d.label.replace(/\s+/g, "")];
  return parts.filter(Boolean).join("_");
}

export function getCampaignsView(user: User, f: Filters) {
  const ids = new Set(scopedClientIds(user, f));
  const fits = (c: { clientId: string; brandId: string }) => ids.has(c.clientId) && (!f.marca || c.brandId === f.marca);
  const drafts: DraftRow[] = allDrafts()
    .filter(fits)
    .map((d) => {
      const acc = accounts.find((a) => a.id === d.accountId)!;
      return {
        ...d,
        name: draftName(d),
        clientName: clientName(d.clientId),
        brandName: brandName(d.brandId),
        accountName: acc.name,
        platform: acc.platform,
        currency: acc.currency,
        authorName: allUsers().find((u) => u.id === d.updatedBy)?.name ?? "",
      };
    });
  const options = {
    clients: clients.filter((c) => ids.has(c.id)).map((c) => ({ id: c.id, name: c.name })),
    brands: brands.filter((b) => ids.has(b.clientId)).map((b) => ({ id: b.id, clientId: b.clientId, name: b.name, prefix: brandPrefix(b.id) })),
    accounts: accounts.filter((a) => ids.has(a.clientId)).map((a) => ({ id: a.id, brandId: a.brandId, name: a.name, platform: a.platform, currency: a.currency })),
  };
  return { drafts, options };
}

export function draftInScope(user: User, id: string) {
  const d = allDrafts().find((x) => x.id === id);
  return d && visibleClientIds(user).includes(d.clientId) ? d : null;
}
