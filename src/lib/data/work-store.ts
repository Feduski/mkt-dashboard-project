import "server-only";
import { budgets as seedBudgets, campaignDrafts as seedDrafts, meetings as seedMeetings, scenarios as seedScenarios, tasks as seedTasks } from "./seed";
import type { Budget, BudgetChange, CampaignDraft, Meeting, Scenario, Task } from "../types";

// Estado editable de presupuestos, escenarios, tareas y borradores de campaña.
// Igual que los reportes, para la demo vive en memoria del servidor (se
// reinicia con el servidor). Con Supabase cada colección pasa a una tabla.

interface WorkState {
  budgets: Budget[];
  budgetLog: BudgetChange[];
  scenarios: Scenario[];
  meetings: Meeting[];
  tasks: Task[];
  drafts: CampaignDraft[];
  seq: number;
}

const g = globalThis as unknown as { __workStore?: WorkState };

function state(): WorkState {
  if (!g.__workStore) {
    g.__workStore = {
      budgets: seedBudgets.map((b) => ({ ...b })),
      budgetLog: [],
      scenarios: seedScenarios.map((s) => ({ ...s })),
      meetings: seedMeetings.map((m) => ({ ...m })),
      tasks: seedTasks.map((t) => ({ ...t })),
      drafts: seedDrafts.map((d) => ({ ...d })),
      seq: 1,
    };
  }
  return g.__workStore;
}

function nextId(prefix: string) {
  const s = state();
  s.seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${s.seq}`;
}

export function nowIso() {
  // Hora local de Buenos Aires, sin zona, como el resto de los datos de la demo
  return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19);
}

// --- Presupuestos -----------------------------------------------------------

export function allBudgets(): Budget[] {
  return state().budgets;
}

export function budgetLog(): BudgetChange[] {
  return [...state().budgetLog].reverse();
}

export function setBudgetAmount(id: string, amount: number, note: string, by: string) {
  const s = state();
  const b = s.budgets.find((x) => x.id === id);
  if (!b || !Number.isFinite(amount) || amount < 0 || amount === b.amount) return;
  s.budgetLog.push({ id: nextId("bl"), budgetId: id, at: nowIso(), by, from: b.amount, to: amount, currency: b.currency, note });
  b.amount = amount;
}

// --- Escenarios del simulador ------------------------------------------------

export function allScenarios(): Scenario[] {
  return state().scenarios;
}

export function upsertScenario(input: Omit<Scenario, "id" | "updatedAt"> & { id?: string }) {
  const s = state();
  const existing = input.id ? s.scenarios.find((x) => x.id === input.id) : undefined;
  if (existing) {
    Object.assign(existing, input, { id: existing.id, createdBy: existing.createdBy, updatedAt: nowIso() });
    return existing.id;
  }
  const id = nextId("s");
  s.scenarios.unshift({ ...input, id, updatedAt: nowIso() });
  return id;
}

export function deleteScenario(id: string) {
  const s = state();
  s.scenarios = s.scenarios.filter((x) => x.id !== id);
}

// --- Reuniones y tareas ------------------------------------------------------

export function allMeetings(): Meeting[] {
  return state().meetings;
}

export function allTasks(): Task[] {
  return state().tasks;
}

export function addTask(t: Omit<Task, "id">) {
  state().tasks.push({ ...t, id: nextId("t") });
}

export function updateTask(id: string, changes: Partial<Omit<Task, "id" | "clientId">>) {
  const t = state().tasks.find((x) => x.id === id);
  if (t) Object.assign(t, changes);
}

export function deleteTask(id: string) {
  const s = state();
  s.tasks = s.tasks.filter((x) => x.id !== id);
}

export function addMeeting(m: Omit<Meeting, "id">) {
  const id = nextId("m");
  state().meetings.unshift({ ...m, id });
  return id;
}

// --- Borradores de campaña ---------------------------------------------------

export function allDrafts(): CampaignDraft[] {
  return state().drafts;
}

export function upsertDraft(input: Omit<CampaignDraft, "id" | "updatedAt"> & { id?: string }) {
  const s = state();
  const existing = input.id ? s.drafts.find((x) => x.id === input.id) : undefined;
  if (existing) {
    Object.assign(existing, input, { id: existing.id, updatedAt: nowIso() });
    return existing.id;
  }
  const id = nextId("d");
  s.drafts.unshift({ ...input, id, updatedAt: nowIso() });
  return id;
}

export function setDraftStatus(id: string, status: CampaignDraft["status"], by: string) {
  const d = state().drafts.find((x) => x.id === id);
  if (d) Object.assign(d, { status, updatedBy: by, updatedAt: nowIso() });
}

export function deleteDraft(id: string) {
  const s = state();
  s.drafts = s.drafts.filter((x) => x.id !== id);
}
