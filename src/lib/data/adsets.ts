import type { CampaignRow, Totals } from "./queries";

// Conjuntos y anuncios de ejemplo para el drill-down de Campañas. Se arman a
// partir de los totales de cada campaña y se reparten de forma determinística,
// de modo que la suma de los anuncios da el conjunto y la de los conjuntos da
// la campaña (los números cierran en todos los niveles).

export interface AdSetRow {
  id: string;
  campaignId: string;
  campaignName: string;
  name: string;
  status: "activa" | "pausada";
  totals: Totals;
}

export interface AdRow {
  id: string;
  adSetId: string;
  adSetName: string;
  campaignId: string;
  campaignName: string;
  name: string;
  format: string;
  status: "activa" | "pausada";
  totals: Totals;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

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

/** Reparte un total decimal según pesos; el último se lleva el resto exacto. */
function splitFloat(total: number, weights: number[]) {
  const sum = weights.reduce((s, w) => s + w, 0);
  if (sum === 0) return weights.map(() => 0);
  let acc = 0;
  return weights.map((w, i) => {
    if (i === weights.length - 1) return total - acc;
    const v = (total * w) / sum;
    acc += v;
    return v;
  });
}

/** Reparte un entero según pesos (mayor resto), sin perder unidades. */
function splitInt(total: number, weights: number[]) {
  const sum = weights.reduce((s, w) => s + w, 0);
  if (sum === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((s, x) => s + x, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    if (weights[i] > 0) {
      out[i] += 1;
      left -= 1;
    }
  }
  return out;
}

/** Divide unos totales en partes con eficiencias distintas pero que suman exacto. */
function splitTotals(t: Totals, spendW: number[], r: () => number): Totals[] {
  const jitter = (w: number[]) => w.map((x) => (x === 0 ? 0 : x * (0.7 + r() * 0.6)));
  const spend = splitFloat(t.spend, spendW);
  const impressions = splitInt(t.impressions, jitter(spendW));
  const clicks = splitInt(t.clicks, jitter(spendW));
  const results = splitInt(t.results, jitter(spendW));
  const revenue = splitFloat(t.revenue, results.map((x, i) => (spendW[i] === 0 ? 0 : x + 0.01)));
  return spendW.map((_, i) => ({ spend: spend[i], impressions: impressions[i], clicks: clicks[i], results: results[i], revenue: revenue[i] }));
}

const ADSET_NAMES: Record<string, string[]> = {
  "meta-PF": ["Advantage+ amplio", "Lookalike 1% compradores", "Intereses 25-44", "Remarketing 30 días", "Público guardado clientes"],
  "meta-BR": ["Amplio 18-65", "Intereses afines", "Radio 5 km sucursales", "Seguidores e interacción"],
  "google-PF": ["Grupo marca", "Grupo genéricas", "Grupo competencia", "Grupo de recursos catálogo"],
  "google-BR": ["Grupo YouTube", "Grupo display"],
};

const AD_FORMATS: Record<string, { name: string; format: string }[]> = {
  meta: [
    { name: "Reel UGC testimonio", format: "Video 9:16" },
    { name: "Carrusel de productos", format: "Carrusel" },
    { name: "Estática oferta", format: "Imagen 1:1" },
    { name: "Video demo 15s", format: "Video 4:5" },
    { name: "Catálogo dinámico", format: "Colección" },
  ],
  google: [
    { name: "RSA principal", format: "Búsqueda responsiva" },
    { name: "RSA promo", format: "Búsqueda responsiva" },
    { name: "Recursos de imagen", format: "Pmax" },
  ],
};

export function buildHierarchy(campaigns: CampaignRow[]) {
  const adSets: AdSetRow[] = [];
  const ads: AdRow[] = [];
  for (const c of campaigns) {
    const r = rng(hash(c.id));
    const pool = ADSET_NAMES[`${c.platform}-${c.type}`] ?? ADSET_NAMES["meta-PF"];
    const nSets = 2 + Math.floor(r() * 2); // 2 o 3
    const start = Math.floor(r() * pool.length);
    const names = Array.from({ length: nSets }, (_, i) => pool[(start + i) % pool.length]);
    // Un conjunto pausado de vez en cuando, para mostrar filas sin gasto
    const paused = nSets === 3 && r() < 0.5 ? 2 : -1;
    const weights = names.map((_, i) => (i === paused ? 0 : 0.5 + r()));
    const setTotals = splitTotals(c.totals, weights, r);
    names.forEach((name, i) => {
      const set: AdSetRow = {
        id: `${c.id}-s${i + 1}`,
        campaignId: c.id,
        campaignName: c.name,
        name,
        status: i === paused ? "pausada" : "activa",
        totals: setTotals[i],
      };
      adSets.push(set);
      const formats = AD_FORMATS[c.platform];
      const nAds = c.platform === "google" ? 2 : 2 + Math.floor(r() * 2);
      const aStart = Math.floor(r() * formats.length);
      const chosen = Array.from({ length: nAds }, (_, k) => formats[(aStart + k) % formats.length]);
      const aw = chosen.map(() => (set.status === "pausada" ? 0 : 0.4 + r()));
      const adTotals = set.status === "pausada" ? chosen.map(() => ({ spend: 0, impressions: 0, clicks: 0, results: 0, revenue: 0 })) : splitTotals(set.totals, aw, r);
      chosen.forEach((a, k) =>
        ads.push({
          id: `${set.id}-a${k + 1}`,
          adSetId: set.id,
          adSetName: set.name,
          campaignId: c.id,
          campaignName: c.name,
          name: a.name,
          format: a.format,
          status: set.status,
          totals: adTotals[k],
        }),
      );
    });
  }
  return { adSets, ads };
}
