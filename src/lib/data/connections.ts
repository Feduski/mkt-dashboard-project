import { accounts } from "./seed";

// Conexiones de ejemplo por cliente. Es solo visual: la conexión real con cada
// plataforma (OAuth de Meta, TikTok y Google) se hace en la fase de APIs.

export type ConnectionPlatform = "meta" | "tiktok" | "google" | "sheets";
export type ConnectionStatus = "vinculado" | "atencion" | "reconectar" | "sin_conectar";

export interface Connection {
  clientId: string;
  platform: ConnectionPlatform;
  status: ConnectionStatus;
  /** Quién autorizó la conexión */
  via?: string;
  /** Cuentas, hojas o perfiles que trae la conexión */
  items: string[];
  lastSync?: string; // YYYY-MM-DDTHH:mm
  note?: string;
}

export const PLATFORMS: { id: ConnectionPlatform; name: string; what: string; letter: string; color: string }[] = [
  { id: "meta", name: "Meta Ads", what: "Cuentas publicitarias, páginas e Instagram", letter: "M", color: "#0866ff" },
  { id: "tiktok", name: "TikTok Ads", what: "Cuentas publicitarias y perfil", letter: "T", color: "#111111" },
  { id: "google", name: "Google Ads", what: "Cuentas de búsqueda, Pmax y YouTube", letter: "G", color: "#e37400" },
  { id: "sheets", name: "Google Sheets", what: "Planillas de pauta para importar campañas", letter: "S", color: "#0f9d58" },
];

const acc = (clientId: string, platform: "meta" | "google") => accounts.filter((a) => a.clientId === clientId && a.platform === platform).map((a) => a.name);

export const connections: Connection[] = [
  // Grupo Suplementos: todo andando
  { clientId: "supl", platform: "meta", status: "vinculado", via: "Reyner", items: acc("supl", "meta"), lastSync: "2026-11-30T08:00" },
  { clientId: "supl", platform: "google", status: "vinculado", via: "Martina Gómez", items: acc("supl", "google"), lastSync: "2026-11-30T08:00" },
  { clientId: "supl", platform: "tiktok", status: "sin_conectar", items: [] },
  { clientId: "supl", platform: "sheets", status: "vinculado", via: "Martina Gómez", items: ["Plan de pauta Suplementos 2026"], lastSync: "2026-11-29T18:40" },
  // Barbería del Puerto: el permiso de Meta vence pronto
  { clientId: "barb", platform: "meta", status: "atencion", via: "Lucas Pérez", items: acc("barb", "meta"), lastSync: "2026-11-30T08:00", note: "El permiso vence el 5 de diciembre. Renovalo antes para no cortar los datos." },
  { clientId: "barb", platform: "google", status: "vinculado", via: "Lucas Pérez", items: acc("barb", "google"), lastSync: "2026-11-30T08:00" },
  { clientId: "barb", platform: "tiktok", status: "sin_conectar", items: [] },
  { clientId: "barb", platform: "sheets", status: "sin_conectar", items: [] },
  // ElectroHogar: Google Ads perdió el acceso
  { clientId: "retail", platform: "meta", status: "vinculado", via: "Reyner", items: acc("retail", "meta"), lastSync: "2026-11-30T08:00" },
  { clientId: "retail", platform: "google", status: "reconectar", via: "Martina Gómez", items: acc("retail", "google"), lastSync: "2026-11-29T23:10", note: "Google revocó el acceso. Hasta reconectar no entran datos nuevos (último dato: 29 nov)." },
  { clientId: "retail", platform: "tiktok", status: "atencion", via: "Reyner", items: ["ElectroHogar · TikTok"], lastSync: "2026-11-28T10:00", note: "La cuenta está en revisión de TikTok. Mientras tanto no se pueden leer métricas." },
  { clientId: "retail", platform: "sheets", status: "vinculado", via: "Martina Gómez", items: ["Pauta ElectroHogar · Navidad"], lastSync: "2026-11-27T12:15" },
  // Café Molino (Agencia Norte)
  { clientId: "cafe", platform: "meta", status: "vinculado", via: "Agencia Norte", items: acc("cafe", "meta"), lastSync: "2026-11-30T08:00" },
  { clientId: "cafe", platform: "google", status: "sin_conectar", items: [] },
  { clientId: "cafe", platform: "tiktok", status: "sin_conectar", items: [] },
  { clientId: "cafe", platform: "sheets", status: "vinculado", via: "Agencia Norte", items: ["Pauta Café Molino"], lastSync: "2026-11-25T16:00" },
  // Pilates Sur (Agencia Norte): hay que volver a autorizar Meta
  { clientId: "pila", platform: "meta", status: "reconectar", via: "Agencia Norte", items: acc("pila", "meta"), lastSync: "2026-11-29T23:00", note: "Cambió la contraseña de quien autorizó y el permiso se invalidó. Último dato: 29 nov." },
  { clientId: "pila", platform: "google", status: "sin_conectar", items: [] },
  { clientId: "pila", platform: "tiktok", status: "sin_conectar", items: [] },
  { clientId: "pila", platform: "sheets", status: "sin_conectar", items: [] },
];
