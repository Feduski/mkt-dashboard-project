// Modelo de dominio. Todo cuelga de un cliente (y opcionalmente de una marca),
// lo que permite filtrar cualquier módulo desde la barra global.

export type Role = "admin" | "equipo" | "cliente";
export type Platform = "meta" | "google";
export type Currency = "ARS" | "USD";
export type CampaignType = "BR" | "PF"; // Branding / Performance
export type CampaignMode = "AON" | "TC"; // Always on / Táctica
export type Health = "bien" | "neutral" | "bajo";
export type ClientObjective = "ecommerce" | "leads" | "branding";

export interface Agency {
  id: string;
  name: string;
  kind: "propia" | "asociada";
}

export interface Client {
  id: string;
  name: string;
  agencyId: string;
  industry: string;
  objective: ClientObjective;
  /** Nombre de la métrica principal según el objetivo (ventas, conversaciones...) */
  resultLabel: string;
  health: Health;
  city: string;
  country: string;
}

export interface Brand {
  id: string;
  clientId: string;
  name: string;
}

export interface AdAccount {
  id: string;
  clientId: string;
  brandId: string;
  platform: Platform;
  name: string;
  currency: Currency;
}

export interface Campaign {
  id: string;
  accountId: string;
  clientId: string;
  brandId: string;
  platform: Platform;
  /** Nombre según la nomenclatura de la agencia, p. ej. PF_DPA_Cyber */
  name: string;
  type: CampaignType;
  mode: CampaignMode;
  objective: string;
  status: "activa" | "pausada";
}

export interface DailyMetric {
  campaignId: string;
  date: string; // YYYY-MM-DD
  spend: number; // en la moneda de la cuenta
  impressions: number;
  clicks: number;
  results: number;
  revenue: number; // en la moneda de la cuenta, 0 si no aplica
}

export interface Budget {
  id: string;
  clientId: string;
  brandId: string;
  month: string; // YYYY-MM
  currency: Currency;
  amount: number;
}

export type ReportType = "semanal" | "mensual" | "benchmark";
export type ReportStatus = "borrador" | "revisado" | "publicado";

export interface Report {
  id: string;
  clientId: string;
  brandId?: string;
  type: ReportType;
  title: string;
  periodStart: string;
  periodEnd: string;
  status: ReportStatus;
  version: number;
  updatedAt: string;
  updatedBy: string;
}

export interface Meeting {
  id: string;
  clientId: string;
  date: string;
  title: string;
  /** Resumen de la grabación (en la versión real llega de Fathom) */
  summary?: string;
  attendees?: string[];
  durationMin?: number;
}

export type TaskStatus = "pendiente" | "en_curso" | "hecho";
export type Area = "Trafficker" | "Creativo" | "Comercial";
/** Cada cuánto se repite una tarea. Al marcarla hecha se crea la siguiente. */
export type Recurrence = "semanal" | "quincenal" | "mensual";

export interface Task {
  id: string;
  clientId: string;
  meetingId?: string;
  title: string;
  area: Area;
  assigneeId: string;
  due: string;
  status: TaskStatus;
  recurrence?: Recurrence;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  /** Clientes asignados (equipo) o propios (cliente). Admin ve todo. */
  clientIds: string[];
  /** Para logins de agencia asociada: ve todos los clientes de esa agencia */
  agencyId?: string;
}

export interface BudgetChange {
  id: string;
  budgetId: string;
  at: string;
  by: string;
  from: number;
  to: number;
  currency: Currency;
  note: string;
}

export interface Scenario {
  id: string;
  clientId: string;
  brandId: string;
  name: string;
  /** Inversión del período simulado, en la moneda del escenario */
  amount: number;
  currency: Currency;
  days: number;
  createdBy: string;
  updatedAt: string;
}

export type DraftStatus = "borrador" | "lista" | "creada";

export interface CampaignDraft {
  id: string;
  clientId: string;
  brandId: string;
  accountId: string;
  type: CampaignType;
  mode: CampaignMode;
  /** Sigla de formato según la nomenclatura: DPA, PRO, RMKT, WA, LD... */
  format: string;
  label: string;
  objective: string;
  dailyBudget: number;
  start: string;
  end?: string;
  audience: string;
  creatives: string;
  notes: string;
  status: DraftStatus;
  updatedAt: string;
  updatedBy: string;
}
