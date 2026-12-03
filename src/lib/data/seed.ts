// Datos de ejemplo de la demo. Son ficticios pero siguen la forma de los
// archivos reales de la agencia (presupuesto por marca, nomenclatura BR/PF,
// Meta + Google en monedas distintas, agencia asociada con sus clientes).
// Se generan de forma determinística para que la demo se vea siempre igual.

import type {
  AdAccount,
  Agency,
  Brand,
  Budget,
  Campaign,
  CampaignDraft,
  CampaignMode,
  CampaignType,
  Client,
  DailyMetric,
  Meeting,
  Platform,
  Report,
  Scenario,
  Task,
  User,
} from "../types";

/** Día "de hoy" en la demo: los datos llegan hasta el día anterior. */
export const DEMO_TODAY = "2026-11-30";
export const CURRENT_MONTH = "2026-11";
export const PREVIOUS_MONTH = "2026-10";
export const NEXT_MONTH = "2026-12";
/** Tipo de cambio de respaldo si no responde la API de cotización. */
export const FALLBACK_USD_ARS = 1450;

export const agencies: Agency[] = [
  { id: "metanoia", name: "Metanoia", kind: "propia" },
  { id: "norte", name: "Agencia Norte", kind: "asociada" },
];

export const clients: Client[] = [
  { id: "supl", name: "Grupo Suplementos", agencyId: "metanoia", industry: "E-commerce de suplementos", objective: "ecommerce", resultLabel: "Ventas", health: "bien", city: "Buenos Aires", country: "Argentina" },
  { id: "barb", name: "Barbería del Puerto", agencyId: "metanoia", industry: "Servicios", objective: "leads", resultLabel: "Conversaciones", health: "neutral", city: "Montevideo", country: "Uruguay" },
  { id: "retail", name: "ElectroHogar", agencyId: "metanoia", industry: "Retail con sucursales", objective: "ecommerce", resultLabel: "Compras", health: "bajo", city: "Córdoba", country: "Argentina" },
  { id: "cafe", name: "Café Molino", agencyId: "norte", industry: "Gastronomía", objective: "leads", resultLabel: "Mensajes", health: "bien", city: "Rosario", country: "Argentina" },
  { id: "pila", name: "Pilates Sur", agencyId: "norte", industry: "Bienestar", objective: "leads", resultLabel: "Leads", health: "neutral", city: "La Plata", country: "Argentina" },
];

export const brands: Brand[] = [
  { id: "ultra", clientId: "supl", name: "Ultra" },
  { id: "vita", clientId: "supl", name: "Vita" },
  { id: "lab", clientId: "supl", name: "Protein Lab" },
  { id: "web", clientId: "supl", name: "Tienda Web" },
  { id: "barb", clientId: "barb", name: "Barbería del Puerto" },
  { id: "eh", clientId: "retail", name: "ElectroHogar" },
  { id: "molino", clientId: "cafe", name: "Café Molino" },
  { id: "pilates", clientId: "pila", name: "Pilates Sur" },
];

export const accounts: AdAccount[] = [
  { id: "act-ultra", clientId: "supl", brandId: "ultra", platform: "meta", name: "Ultra · Meta", currency: "ARS" },
  { id: "act-vita", clientId: "supl", brandId: "vita", platform: "meta", name: "Vita · Meta", currency: "ARS" },
  { id: "act-lab", clientId: "supl", brandId: "lab", platform: "meta", name: "Protein Lab · Meta", currency: "ARS" },
  { id: "act-web", clientId: "supl", brandId: "web", platform: "meta", name: "Tienda Web · Meta", currency: "ARS" },
  { id: "gg-web", clientId: "supl", brandId: "web", platform: "google", name: "Tienda Web · Google Ads", currency: "USD" },
  { id: "act-barb", clientId: "barb", brandId: "barb", platform: "meta", name: "Barbería · Meta", currency: "USD" },
  { id: "gg-barb", clientId: "barb", brandId: "barb", platform: "google", name: "Barbería · Google Ads", currency: "USD" },
  { id: "act-eh-br", clientId: "retail", brandId: "eh", platform: "meta", name: "EH Branding · Meta", currency: "ARS" },
  { id: "act-eh-as", clientId: "retail", brandId: "eh", platform: "meta", name: "EH Apoyo Sucursales · Meta", currency: "ARS" },
  { id: "gg-eh", clientId: "retail", brandId: "eh", platform: "google", name: "EH · Google Ads", currency: "ARS" },
  { id: "act-molino", clientId: "cafe", brandId: "molino", platform: "meta", name: "Café Molino · Meta", currency: "ARS" },
  { id: "act-pilates", clientId: "pila", brandId: "pilates", platform: "meta", name: "Pilates Sur · Meta", currency: "ARS" },
];

interface CampaignSpec {
  id: string;
  accountId: string;
  name: string;
  type: CampaignType;
  mode: CampaignMode;
  objective: string;
  daily: number; // inversión diaria base, en moneda de la cuenta
  cpm: number;
  ctr: number; // clics / impresiones
  cvr: number; // resultados / clics
  ticket?: number; // ingreso por resultado, en moneda de la cuenta
  startDay?: number; // día de noviembre en que arranca
}

const specs: CampaignSpec[] = [
  // Grupo Suplementos
  { id: "c1", accountId: "act-ultra", name: "Ultra_PF_DPA_Catalogo", type: "PF", mode: "AON", objective: "Ventas por catálogo", daily: 46000, cpm: 2500, ctr: 0.016, cvr: 0.022, ticket: 62000 },
  { id: "c2", accountId: "act-ultra", name: "Ultra_BR_AS_Whey", type: "BR", mode: "AON", objective: "Alcance", daily: 21000, cpm: 1150, ctr: 0.007, cvr: 0 },
  { id: "c3", accountId: "act-vita", name: "Vita_PF_PRO_Magnesio", type: "PF", mode: "AON", objective: "Ventas", daily: 26000, cpm: 2300, ctr: 0.014, cvr: 0.018, ticket: 38000 },
  { id: "c4", accountId: "act-vita", name: "Vita_PF_RMKT_Carrito", type: "PF", mode: "AON", objective: "Remarketing", daily: 9000, cpm: 3100, ctr: 0.021, cvr: 0.035, ticket: 41000 },
  { id: "c5", accountId: "act-lab", name: "Lab_BR_TC_Lanzamiento", type: "BR", mode: "TC", objective: "Alcance", daily: 12500, cpm: 980, ctr: 0.009, cvr: 0 },
  { id: "c6", accountId: "act-web", name: "Web_PF_COO_BlackFriday", type: "PF", mode: "TC", objective: "Ventas", daily: 36000, cpm: 2700, ctr: 0.019, cvr: 0.024, ticket: 55000, startDay: 10 },
  { id: "c7", accountId: "gg-web", name: "Web_GG_PF_Search_NB", type: "PF", mode: "AON", objective: "Ventas", daily: 18, cpm: 31, ctr: 0.052, cvr: 0.04, ticket: 44 },
  { id: "c8", accountId: "gg-web", name: "Web_GG_PF_Pmax", type: "PF", mode: "AON", objective: "Ventas", daily: 26, cpm: 9, ctr: 0.011, cvr: 0.03, ticket: 47 },
  // Barbería del Puerto
  { id: "c9", accountId: "act-barb", name: "Barb_PF_WA_Bofu", type: "PF", mode: "AON", objective: "Conversaciones de WhatsApp", daily: 9.5, cpm: 2.9, ctr: 0.013, cvr: 0.017 },
  { id: "c10", accountId: "act-barb", name: "Barb_PF_Web_Agenda", type: "PF", mode: "AON", objective: "Agendas en la web", daily: 1.3, cpm: 2.4, ctr: 0.09, cvr: 0.007 },
  { id: "c11", accountId: "act-barb", name: "Barb_PF_RMKT", type: "PF", mode: "AON", objective: "Remarketing", daily: 0.7, cpm: 3.2, ctr: 0.03, cvr: 0.03 },
  { id: "c12", accountId: "gg-barb", name: "Barb_GG_PF_Search", type: "PF", mode: "AON", objective: "Clic a WhatsApp", daily: 8, cpm: 14.5, ctr: 0.055, cvr: 0.012, startDay: 11 },
  // ElectroHogar
  { id: "c13", accountId: "act-eh-br", name: "EH_BR_TC_BlackFriday", type: "BR", mode: "TC", objective: "Alcance", daily: 260000, cpm: 160, ctr: 0.0025, cvr: 0, startDay: 8 },
  { id: "c14", accountId: "act-eh-br", name: "EH_BR_SOR_Sorteo", type: "BR", mode: "TC", objective: "Interacción", daily: 15000, cpm: 181, ctr: 0.0086, cvr: 0 },
  { id: "c15", accountId: "act-eh-as", name: "EH_BR_AS_Sucursales", type: "BR", mode: "AON", objective: "Reconocimiento", daily: 125000, cpm: 150, ctr: 0.003, cvr: 0 },
  { id: "c16", accountId: "act-eh-br", name: "EH_PF_DPA_Catalogo", type: "PF", mode: "AON", objective: "Compras", daily: 185000, cpm: 181, ctr: 0.02, cvr: 0.0002, ticket: 460000 },
  { id: "c17", accountId: "gg-eh", name: "EH_GG_PF_Search_Brand", type: "PF", mode: "AON", objective: "Compras", daily: 95000, cpm: 1200, ctr: 0.08, cvr: 0.0006, ticket: 420000 },
  { id: "c18", accountId: "gg-eh", name: "EH_GG_PF_Pmax", type: "PF", mode: "AON", objective: "Compras", daily: 510000, cpm: 590, ctr: 0.019, cvr: 0.0005, ticket: 380000 },
  // Café Molino (Agencia Norte)
  { id: "c19", accountId: "act-molino", name: "Molino_BR_AS_Marca", type: "BR", mode: "AON", objective: "Alcance", daily: 8000, cpm: 900, ctr: 0.008, cvr: 0 },
  { id: "c20", accountId: "act-molino", name: "Molino_PF_PRO_Delivery", type: "PF", mode: "AON", objective: "Mensajes", daily: 12000, cpm: 1400, ctr: 0.017, cvr: 0.05 },
  // Pilates Sur (Agencia Norte)
  { id: "c21", accountId: "act-pilates", name: "PilSur_PF_LD_ClasePrueba", type: "PF", mode: "AON", objective: "Leads", daily: 7200, cpm: 1700, ctr: 0.015, cvr: 0.06 },
];

const accountById = new Map(accounts.map((a) => [a.id, a]));

export const campaigns: Campaign[] = specs.map((s) => {
  const acc = accountById.get(s.accountId)!;
  return {
    id: s.id,
    accountId: s.accountId,
    clientId: acc.clientId,
    brandId: acc.brandId,
    platform: acc.platform as Platform,
    name: s.name,
    type: s.type,
    mode: s.mode,
    objective: s.objective,
    status: "activa",
  };
});

// Generador pseudoaleatorio determinístico (mulberry32)
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dates(month: string, lastDay: number) {
  return Array.from({ length: lastDay }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

function generateMetrics(): DailyMetric[] {
  const out: DailyMetric[] = [];
  const oct = dates(PREVIOUS_MONTH, 31);
  const nov = dates(CURRENT_MONTH, 29); // hasta ayer
  specs.forEach((s, idx) => {
    const r = rng(1000 + idx * 97);
    const emit = (date: string, monthBoost: number, active: boolean) => {
      const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
      const weekend = dow === 0 || dow === 6 ? 0.82 : 1;
      const noise = 0.75 + r() * 0.5;
      const spend = active ? s.daily * weekend * noise * monthBoost : 0;
      const impressions = spend > 0 ? (spend / s.cpm) * 1000 * (0.9 + r() * 0.2) : 0;
      const clicks = impressions * s.ctr * (0.85 + r() * 0.3);
      const results = clicks * s.cvr * (0.7 + r() * 0.6);
      const revenue = s.ticket ? results * s.ticket * (0.9 + r() * 0.2) : 0;
      out.push({
        campaignId: s.id,
        date,
        spend: round2(spend),
        impressions: Math.round(impressions),
        clicks: Math.round(clicks),
        // Ventas, leads y mensajes son enteros: se redondea al azar para no
        // perder volumen en campañas chicas y para que las sumas siempre cierren.
        results: Math.floor(results) + (r() < results - Math.floor(results) ? 1 : 0),
        revenue: round2(revenue),
      });
    };
    // Octubre: algo menos de inversión, sin tácticas de Black Friday
    oct.forEach((d) => emit(d, 0.88, s.mode !== "TC" || s.name.includes("Lanzamiento") || s.name.includes("Sorteo")));
    nov.forEach((d) => emit(d, 1, !s.startDay || Number(d.slice(8)) >= s.startDay));
  });
  return out;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export const metrics: DailyMetric[] = generateMetrics();

// Presupuestos por marca. Se calculan a partir de lo invertido para que la
// demo muestre casos distintos de ritmo: en línea, pasado y atrasado.
const paceFactor: Record<string, number> = {
  ultra: 1.0,
  vita: 1.27, // gastando de más
  lab: 0.74, // atrasada
  web: 1.04,
  barb: 0.98,
  eh: 1.22, // gastando de más
  molino: 0.97,
  pilates: 1.01,
};

function buildBudgets(month: string, elapsedShare: number): Budget[] {
  return brands.map((b) => {
    const camps = campaigns.filter((c) => c.brandId === b.id);
    const accs = accounts.filter((a) => a.brandId === b.id);
    const currency = accs.every((a) => a.currency === "USD") ? "USD" : "ARS";
    let spent = 0;
    for (const m of metrics) {
      if (!m.date.startsWith(month)) continue;
      const c = camps.find((x) => x.id === m.campaignId);
      if (!c) continue;
      const acc = accountById.get(c.accountId)!;
      spent += acc.currency === currency ? m.spend : acc.currency === "USD" ? m.spend * FALLBACK_USD_ARS : m.spend / FALLBACK_USD_ARS;
    }
    const factor = month === CURRENT_MONTH ? paceFactor[b.id] ?? 1 : 1;
    const raw = spent / elapsedShare / factor;
    const step = currency === "USD" ? 10 : 50000;
    return {
      id: `bud-${b.id}-${month}`,
      clientId: b.clientId,
      brandId: b.id,
      month,
      currency,
      amount: Math.max(step, Math.round(raw / step) * step),
    };
  });
}

const currentBudgets = buildBudgets(CURRENT_MONTH, 29 / 30);

export const budgets: Budget[] = [
  ...currentBudgets,
  ...buildBudgets(PREVIOUS_MONTH, 0.97),
  // Diciembre arranca igual que noviembre; se ajusta desde Presupuestos
  ...currentBudgets.map((b) => ({ ...b, id: `bud-${b.brandId}-${NEXT_MONTH}`, month: NEXT_MONTH })),
];

export const users: User[] = [
  { id: "u-reyner", name: "Reyner", email: "reyner@metanoia.ar", role: "admin", title: "Dueño · Metanoia", clientIds: [] },
  { id: "u-martina", name: "Martina Gómez", email: "martina@metanoia.ar", role: "equipo", title: "Trafficker", clientIds: ["supl", "retail"] },
  { id: "u-lucas", name: "Lucas Pérez", email: "lucas@metanoia.ar", role: "equipo", title: "Creativo", clientIds: ["barb", "cafe"] },
  { id: "u-supl", name: "Grupo Suplementos", email: "marketing@gruposuplementos.ar", role: "cliente", title: "Cliente", clientIds: ["supl"] },
  { id: "u-norte", name: "Agencia Norte", email: "hola@agencianorte.ar", role: "cliente", title: "Agencia asociada", clientIds: ["cafe", "pila"], agencyId: "norte" },
];

export const reports: Report[] = [
  { id: "r1", clientId: "supl", type: "mensual", title: "Reporte mensual · Octubre", periodStart: "2026-10-01", periodEnd: "2026-10-31", status: "publicado", version: 2, updatedAt: "2026-11-03T15:20:00", updatedBy: "u-reyner" },
  { id: "r2", clientId: "supl", type: "semanal", title: "Semanal · 9 al 15 nov", periodStart: "2026-11-09", periodEnd: "2026-11-15", status: "publicado", version: 1, updatedAt: "2026-11-16T11:00:00", updatedBy: "u-martina" },
  { id: "r3", clientId: "supl", type: "semanal", title: "Semanal · 16 al 22 nov", periodStart: "2026-11-16", periodEnd: "2026-11-22", status: "publicado", version: 1, updatedAt: "2026-11-23T10:40:00", updatedBy: "u-martina" },
  { id: "r4", clientId: "supl", type: "semanal", title: "Semanal · 23 al 29 nov", periodStart: "2026-11-23", periodEnd: "2026-11-29", status: "borrador", version: 1, updatedAt: "2026-11-30T09:10:00", updatedBy: "u-martina" },
  { id: "r5", clientId: "supl", type: "benchmark", title: "Benchmark de competencia", periodStart: "2026-10-22", periodEnd: "2026-10-22", status: "publicado", version: 1, updatedAt: "2026-10-23T18:00:00", updatedBy: "u-reyner" },
  { id: "r6", clientId: "barb", type: "mensual", title: "Reporte mensual · Octubre", periodStart: "2026-10-01", periodEnd: "2026-10-31", status: "publicado", version: 1, updatedAt: "2026-11-02T12:00:00", updatedBy: "u-reyner" },
  { id: "r7", clientId: "barb", type: "semanal", title: "Semanal · 1 al 18 nov", periodStart: "2026-11-01", periodEnd: "2026-11-18", status: "publicado", version: 3, updatedAt: "2026-11-19T09:30:00", updatedBy: "u-reyner" },
  { id: "r8", clientId: "barb", type: "semanal", title: "Semanal · 23 al 29 nov", periodStart: "2026-11-23", periodEnd: "2026-11-29", status: "revisado", version: 2, updatedAt: "2026-11-30T10:15:00", updatedBy: "u-lucas" },
  { id: "r9", clientId: "retail", type: "mensual", title: "Reporte mensual · Octubre", periodStart: "2026-10-01", periodEnd: "2026-10-31", status: "publicado", version: 1, updatedAt: "2026-11-04T16:45:00", updatedBy: "u-reyner" },
  { id: "r10", clientId: "retail", type: "semanal", title: "Semanal · 23 al 29 nov", periodStart: "2026-11-23", periodEnd: "2026-11-29", status: "borrador", version: 1, updatedAt: "2026-11-30T08:50:00", updatedBy: "u-martina" },
  { id: "r11", clientId: "cafe", type: "mensual", title: "Reporte mensual · Octubre", periodStart: "2026-10-01", periodEnd: "2026-10-31", status: "publicado", version: 1, updatedAt: "2026-11-05T10:00:00", updatedBy: "u-lucas" },
  { id: "r12", clientId: "pila", type: "semanal", title: "Semanal · 16 al 22 nov", periodStart: "2026-11-16", periodEnd: "2026-11-22", status: "publicado", version: 1, updatedAt: "2026-11-23T13:00:00", updatedBy: "u-reyner" },
  { id: "r13", clientId: "pila", type: "semanal", title: "Semanal · 23 al 29 nov", periodStart: "2026-11-23", periodEnd: "2026-11-29", status: "borrador", version: 1, updatedAt: "2026-11-30T09:40:00", updatedBy: "u-reyner" },
  { id: "r14", clientId: "barb", type: "benchmark", title: "Benchmark de competencia", periodStart: "2026-11-26", periodEnd: "2026-11-26", status: "publicado", version: 1, updatedAt: "2026-11-26T17:30:00", updatedBy: "u-lucas" },
  { id: "r15", clientId: "retail", type: "benchmark", title: "Benchmark de competencia", periodStart: "2026-11-27", periodEnd: "2026-11-27", status: "publicado", version: 2, updatedAt: "2026-11-27T19:10:00", updatedBy: "u-martina" },
  { id: "r16", clientId: "cafe", type: "benchmark", title: "Benchmark de competencia", periodStart: "2026-11-21", periodEnd: "2026-11-21", status: "publicado", version: 1, updatedAt: "2026-11-21T16:00:00", updatedBy: "u-lucas" },
  { id: "r17", clientId: "pila", type: "benchmark", title: "Benchmark de competencia", periodStart: "2026-11-28", periodEnd: "2026-11-28", status: "borrador", version: 1, updatedAt: "2026-11-28T12:20:00", updatedBy: "u-reyner" },
];

export const meetings: Meeting[] = [
  {
    id: "m1",
    clientId: "supl",
    date: "2026-11-25",
    title: "Revisión Black Friday",
    durationMin: 42,
    attendees: ["Reyner", "Martina Gómez", "Lucas Pérez", "Grupo Suplementos"],
    summary:
      "Black Friday cerró por encima de lo esperado en Ultra y Tienda Web. Vita viene gastando de más y hay que bajarle el ritmo. Para Cyber se duplica la campaña de catálogo y se suman creativos de combos. Protein Lab sigue sin píxel verificado.",
  },
  {
    id: "m2",
    clientId: "retail",
    date: "2026-11-26",
    title: "Planificación diciembre",
    durationMin: 55,
    attendees: ["Reyner", "Martina Gómez", "ElectroHogar"],
    summary:
      "El cliente quiere sostener la presencia de marca en diciembre pero con menos inversión en branding. Se arma plan de pauta de Navidad con foco en catálogo y Pmax. Se propone sorteo de verano para enero y renovar el contrato con el nuevo alcance.",
  },
  {
    id: "m3",
    clientId: "barb",
    date: "2026-11-24",
    title: "Reunión mensual",
    durationMin: 30,
    attendees: ["Reyner", "Lucas Pérez", "Barbería del Puerto"],
    summary:
      "Las conversaciones por WhatsApp vienen estables. El dueño quiere probar el servicio nuevo de color en Reels y llegar a un público de más de 45 años.",
  },
  {
    id: "m4",
    clientId: "cafe",
    date: "2026-11-20",
    title: "Kickoff verano",
    durationMin: 38,
    attendees: ["Lucas Pérez", "Agencia Norte", "Café Molino"],
    summary: "Arranca la carta de verano en diciembre. Hacen falta fotos de producto nuevas y una promo de delivery para los días de calor.",
  },
];

export const tasks: Task[] = [
  { id: "t1", clientId: "supl", meetingId: "m1", title: "Subir creativos de combos de creatina", area: "Creativo", assigneeId: "u-lucas", due: "2026-12-02", status: "pendiente" },
  { id: "t2", clientId: "supl", meetingId: "m1", title: "Duplicar campaña de catálogo para Cyber", area: "Trafficker", assigneeId: "u-martina", due: "2026-12-01", status: "en_curso" },
  { id: "t3", clientId: "supl", meetingId: "m1", title: "Pedir accesos al píxel de Protein Lab", area: "Trafficker", assigneeId: "u-martina", due: "2026-11-28", status: "pendiente" },
  { id: "t4", clientId: "retail", meetingId: "m2", title: "Armar plan de pauta de Navidad", area: "Trafficker", assigneeId: "u-martina", due: "2026-12-03", status: "pendiente" },
  { id: "t5", clientId: "retail", meetingId: "m2", title: "Guiones para sorteo de verano", area: "Creativo", assigneeId: "u-lucas", due: "2026-12-05", status: "pendiente" },
  { id: "t6", clientId: "retail", meetingId: "m2", title: "Enviar propuesta de renovación", area: "Comercial", assigneeId: "u-reyner", due: "2026-12-01", status: "en_curso" },
  { id: "t7", clientId: "barb", meetingId: "m3", title: "Probar anuncio de nuevo servicio en Reels", area: "Creativo", assigneeId: "u-lucas", due: "2026-11-27", status: "hecho" },
  { id: "t8", clientId: "barb", meetingId: "m3", title: "Ajustar públicos 45+", area: "Trafficker", assigneeId: "u-martina", due: "2026-11-29", status: "pendiente" },
  { id: "t9", clientId: "cafe", meetingId: "m4", title: "Fotos de producto de verano", area: "Creativo", assigneeId: "u-lucas", due: "2026-12-04", status: "pendiente" },
  // Tareas recurrentes: al marcarlas hechas se crea la próxima sola
  { id: "t10", clientId: "supl", title: "Armar y enviar reporte semanal", area: "Trafficker", assigneeId: "u-martina", due: "2026-11-30", status: "en_curso", recurrence: "semanal" },
  { id: "t11", clientId: "retail", title: "Revisar consumo y ajustar presupuestos del mes", area: "Trafficker", assigneeId: "u-martina", due: "2026-12-01", status: "pendiente", recurrence: "mensual" },
  { id: "t12", clientId: "barb", title: "Refresh de creativos de WhatsApp", area: "Creativo", assigneeId: "u-lucas", due: "2026-12-04", status: "pendiente", recurrence: "quincenal" },
  { id: "t13", clientId: "pila", title: "Armar y enviar reporte semanal", area: "Trafficker", assigneeId: "u-reyner", due: "2026-11-30", status: "pendiente", recurrence: "semanal" },
];


export const scenarios: Scenario[] = [
  { id: "s1", clientId: "supl", brandId: "ultra", name: "Ultra diciembre +30%", amount: 2400000, currency: "ARS", days: 31, createdBy: "u-martina", updatedAt: "2026-11-27T16:10:00" },
  { id: "s2", clientId: "supl", brandId: "ultra", name: "Ultra diciembre igual a noviembre", amount: 1850000, currency: "ARS", days: 31, createdBy: "u-martina", updatedAt: "2026-11-27T16:02:00" },
  { id: "s3", clientId: "barb", brandId: "barb", name: "Barbería con Google todo el mes", amount: 620, currency: "USD", days: 31, createdBy: "u-reyner", updatedAt: "2026-11-26T11:30:00" },
];

export const campaignDrafts: CampaignDraft[] = [
  {
    id: "d1",
    clientId: "supl",
    brandId: "ultra",
    accountId: "act-ultra",
    type: "PF",
    mode: "TC",
    format: "DPA",
    label: "Cyber",
    objective: "Ventas por catálogo",
    dailyBudget: 60000,
    start: "2026-12-01",
    end: "2026-12-04",
    audience: "Advantage+ con exclusión de compradores de los últimos 30 días",
    creatives: "Catálogo completo + 3 placas de combos de creatina",
    notes: "Sale de la reunión de Black Friday: duplicar la campaña de catálogo.",
    status: "lista",
    updatedAt: "2026-11-29T18:20:00",
    updatedBy: "u-martina",
  },
  {
    id: "d2",
    clientId: "retail",
    brandId: "eh",
    accountId: "act-eh-br",
    type: "BR",
    mode: "TC",
    format: "AS",
    label: "Navidad",
    objective: "Alcance",
    dailyBudget: 180000,
    start: "2026-12-10",
    end: "2026-12-24",
    audience: "Córdoba y alrededores, 25-60, radio de 15 km a sucursales",
    creatives: "Video 15s de Navidad + carrusel de ofertas",
    notes: "",
    status: "borrador",
    updatedAt: "2026-11-30T09:00:00",
    updatedBy: "u-martina",
  },
  {
    id: "d3",
    clientId: "barb",
    brandId: "barb",
    accountId: "act-barb",
    type: "PF",
    mode: "AON",
    format: "WA",
    label: "Color",
    objective: "Conversaciones de WhatsApp",
    dailyBudget: 4,
    start: "2026-11-28",
    audience: "Montevideo, 45+, intereses en cuidado personal",
    creatives: "Reel del servicio de color",
    notes: "Creada en Meta en pausa, esperando OK del cliente.",
    status: "creada",
    updatedAt: "2026-11-28T12:40:00",
    updatedBy: "u-lucas",
  },
];
