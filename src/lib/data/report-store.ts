import "server-only";
import { reports as seedReports } from "./seed";
import type { Report, ReportStatus } from "../types";

// Estado editable de los reportes: textos, secciones visibles, estado y versiones.
// Para la demo vive en memoria del servidor (se reinicia si el servidor se
// reinicia). En la versión con Supabase esto pasa a una tabla `report_versions`.

export const REPORT_SECTIONS = [
  { id: "resumen", label: "Resumen" },
  { id: "canales", label: "Meta + Google" },
  { id: "evolucion", label: "Evolución diaria" },
  { id: "campanas", label: "Campaña por campaña" },
  { id: "conclusiones", label: "Conclusiones" },
] as const;

export const KPI_KEYS = ["spend", "results", "cpr", "roas", "ctr", "impressions"] as const;
export type KpiKey = (typeof KPI_KEYS)[number];

export type SectionId = (typeof REPORT_SECTIONS)[number]["id"];

export interface KpiOverride {
  value: string;
  note: string;
}

export interface ReportEdits {
  intro: string;
  conclusions: string;
  hidden: SectionId[];
  /** Números ajustados a mano, por clave de KPI. Se muestran marcados. */
  overrides: Record<string, KpiOverride>;
}

export interface ReportVersion {
  version: number;
  at: string;
  by: string;
  status: ReportStatus;
  note: string;
}

export interface Entry {
  report: Report;
  edits: ReportEdits | null; // null = todavía usa los textos sugeridos
  history: ReportVersion[];
}

const globalStore = globalThis as unknown as { __reportStore?: Map<string, Entry> };

function store() {
  if (!globalStore.__reportStore) {
    globalStore.__reportStore = new Map(
      seedReports.map((r) => [
        r.id,
        {
          report: { ...r },
          edits: null,
          history: Array.from({ length: r.version }, (_, i) => ({
            version: i + 1,
            at: r.updatedAt,
            by: r.updatedBy,
            status: i + 1 === r.version ? r.status : "revisado",
            note: i === 0 ? "Generado con los datos del período" : "Correcciones de texto",
          })),
        },
      ]),
    );
  }
  return globalStore.__reportStore;
}

export function allReports(): Report[] {
  return [...store().values()].map((e) => e.report);
}

export function getEntry(id: string) {
  return store().get(id) ?? null;
}

function nowIso() {
  // Hora local de Buenos Aires, sin zona, como el resto de los datos de la demo
  return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 19);
}

export function saveEdits(id: string, edits: ReportEdits, by: string, note = "Edición de textos o secciones") {
  const e = store().get(id);
  if (!e) return;
  e.edits = edits;
  // Editar algo ya publicado lo vuelve a "revisado" hasta que se republique
  const status: ReportStatus = e.report.status === "publicado" ? "revisado" : e.report.status;
  bump(e, by, status, note);
}

export function setStatus(id: string, status: ReportStatus, by: string) {
  const e = store().get(id);
  if (!e || e.report.status === status) return;
  const note = status === "publicado" ? "Publicado al cliente" : status === "revisado" ? "Marcado como revisado" : "Vuelto a borrador";
  bump(e, by, status, note);
}

function bump(e: Entry, by: string, status: ReportStatus, note: string) {
  const at = nowIso();
  e.report = { ...e.report, status, version: e.report.version + 1, updatedAt: at, updatedBy: by };
  e.history.push({ version: e.report.version, at, by, status, note });
}

// --- Backup (Configuración) --------------------------------------------------

export type ReportSnapshot = Entry[];

export function exportReportState(): ReportSnapshot {
  return structuredClone([...store().values()]);
}

export function importReportState(entries: ReportSnapshot) {
  globalStore.__reportStore = new Map(structuredClone(entries).map((e) => [e.report.id, e]));
}
