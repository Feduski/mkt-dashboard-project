import "server-only";
import { agencies as seedAgencies, users as seedUsers, budgets as seedBudgets, campaignDrafts as seedDrafts, meetings as seedMeetings, scenarios as seedScenarios, tasks as seedTasks } from "./seed";
import type { Agency, User, Budget, BudgetChange, CampaignDraft, Meeting, Scenario, Task } from "../types";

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
  users: User[];
  agencies: (Agency & { subtitle: string; color: string })[];
  fxManual: number | null;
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
      users: seedUsers.map((u) => ({ ...u, clientIds: [...u.clientIds] })),
      agencies: seedAgencies.map((a) => ({ ...a, subtitle: a.kind === "propia" ? "Panel de agencia" : "Reportes de campañas", color: a.kind === "propia" ? "#3b4fd8" : "#0f8a6c" })),
      fxManual: null,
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

/** Fecha de la próxima repetición de una tarea recurrente. */
export function nextDue(due: string, rec: NonNullable<Task["recurrence"]>) {
  const d = new Date(`${due}T12:00:00Z`);
  if (rec === "mensual") {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
  } else {
    d.setUTCDate(d.getUTCDate() + (rec === "semanal" ? 7 : 14));
  }
  return d.toISOString().slice(0, 10);
}

/** Si la tarea es recurrente y se cerró, crea la siguiente (una sola vez). */
export function spawnNextOccurrence(id: string) {
  const s = state();
  const t = s.tasks.find((x) => x.id === id);
  if (!t?.recurrence || t.status !== "hecho") return;
  const due = nextDue(t.due, t.recurrence);
  const exists = s.tasks.some((x) => x.clientId === t.clientId && x.title === t.title && x.recurrence === t.recurrence && x.due === due);
  if (!exists) addTask({ clientId: t.clientId, title: t.title, area: t.area, assigneeId: t.assigneeId, due, status: "pendiente", recurrence: t.recurrence });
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

// --- Usuarios, marca y tipo de cambio (Configuración) -----------------------

export function allUsers(): User[] {
  return state().users;
}

export function upsertUser(input: Omit<User, "id"> & { id?: string }) {
  const s = state();
  const existing = input.id ? s.users.find((u) => u.id === input.id) : undefined;
  if (existing) {
    Object.assign(existing, input, { id: existing.id });
    if (!input.agencyId) delete existing.agencyId;
    return existing.id;
  }
  const id = nextId("u");
  s.users.push({ ...input, id });
  return id;
}

export function deleteUser(id: string) {
  const s = state();
  s.users = s.users.filter((u) => u.id !== id);
}

export function allAgencies() {
  return state().agencies;
}

export function updateAgency(id: string, changes: { name: string; subtitle: string; color: string }) {
  const a = state().agencies.find((x) => x.id === id);
  if (a) Object.assign(a, changes);
}

export function getFxManual() {
  return state().fxManual;
}

export function setFxManual(v: number | null) {
  state().fxManual = v;
}

// --- Importaciones pendientes de confirmar (vista previa) --------------------

export interface PendingImport<T> {
  id: string;
  by: string;
  source: string;
  createdAt: string;
  rows: T[];
  missing: string[];
}

const pending = globalThis as unknown as { __pendingImports?: Map<string, PendingImport<unknown>> };

export function savePendingImport<T>(p: Omit<PendingImport<T>, "id" | "createdAt">) {
  pending.__pendingImports ??= new Map();
  const id = nextId("imp");
  pending.__pendingImports.set(id, { ...p, id, createdAt: nowIso() });
  return id;
}

export function getPendingImport<T>(id: string, by: string): PendingImport<T> | null {
  const p = pending.__pendingImports?.get(id);
  return p && p.by === by ? (p as PendingImport<T>) : null;
}

export function dropPendingImport(id: string) {
  pending.__pendingImports?.delete(id);
}

// --- Backup (Configuración) --------------------------------------------------

export type WorkSnapshot = Omit<WorkState, "seq">;

/** Copia de todo lo editable de los módulos, para el backup descargable. */
export function exportWorkState(): WorkSnapshot {
  const { seq: _seq, ...rest } = state();
  void _seq;
  return structuredClone(rest);
}

/** Reemplaza el estado con un backup ya validado. */
export function importWorkState(snap: WorkSnapshot) {
  const s = state();
  Object.assign(s, structuredClone(snap));
}
