import "server-only";
import { exportReportState, importReportState, type ReportSnapshot } from "./data/report-store";
import { exportWorkState, importWorkState, type WorkSnapshot } from "./data/work-store";
import type { User } from "./types";

// Backup de todo lo que hoy vive en memoria del servidor: reportes (textos,
// estados y versiones), presupuestos y su historial, escenarios, reuniones,
// tareas, borradores de campaña, usuarios, marca de cada agencia y tipo de
// cambio manual. Se descarga como JSON desde Configuración y se puede volver a
// subir para restaurar. Cuando se conecte Supabase, el backup diario lo hace
// GitHub Actions y esto queda como copia manual.

export const BACKUP_APP = "agencia-reyner";
export const BACKUP_VERSION = 1;

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  exportedBy: string;
  data: { reports: ReportSnapshot; work: WorkSnapshot };
}

export function buildBackup(user: User): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    exportedBy: user.name,
    data: { reports: exportReportState(), work: exportWorkState() },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const hasIds = (v: unknown) => Array.isArray(v) && v.every((x) => isObj(x) && typeof x.id === "string");

const WORK_LISTS = ["budgets", "budgetLog", "scenarios", "meetings", "tasks", "drafts", "users", "agencies"] as const;

export interface BackupSummary {
  reports: number;
  budgets: number;
  scenarios: number;
  tasks: number;
  meetings: number;
  drafts: number;
  users: number;
}

/** Valida un backup subido. Devuelve un mensaje de error o el backup listo para restaurar. */
export function parseBackup(text: string): { error: string } | { backup: Backup; summary: BackupSummary } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { error: "El archivo no es un JSON válido." };
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) return { error: "El archivo no es un backup de esta app." };
  if (typeof raw.version !== "number" || raw.version > BACKUP_VERSION) return { error: "El backup es de una versión más nueva de la app." };
  const data = raw.data;
  if (!isObj(data) || !Array.isArray(data.reports) || !isObj(data.work)) return { error: "Al backup le faltan datos." };
  const reportsOk = data.reports.every((e) => isObj(e) && isObj(e.report) && typeof e.report.id === "string" && Array.isArray(e.history));
  const work = data.work;
  const workOk = WORK_LISTS.every((k) => hasIds(work[k])) && (work.fxManual === null || typeof work.fxManual === "number");
  if (!reportsOk || !workOk) return { error: "El backup está incompleto o fue modificado a mano." };
  const users = work.users as User[];
  if (!users.some((u) => u.role === "admin")) return { error: "El backup no tiene ningún administrador; restaurarlo dejaría la app sin acceso a Configuración." };
  const backup = raw as unknown as Backup;
  const w = backup.data.work;
  return {
    backup,
    summary: {
      reports: backup.data.reports.length,
      budgets: w.budgets.length,
      scenarios: w.scenarios.length,
      tasks: w.tasks.length,
      meetings: w.meetings.length,
      drafts: w.drafts.length,
      users: w.users.length,
    },
  };
}

export function restoreBackup(b: Backup) {
  importReportState(b.data.reports);
  importWorkState(b.data.work);
}
