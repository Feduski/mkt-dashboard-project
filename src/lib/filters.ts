import type { CampaignType, Currency, Platform } from "./types";

// Filtros globales. Viven en la URL (?cliente=...&marca=...) para que se
// mantengan al pasar de un módulo a otro y se puedan compartir con un link.

export interface Filters {
  cliente?: string;
  marca?: string;
  canal?: Platform;
  tipo?: CampaignType;
  moneda: Currency;
}

export const FILTER_KEYS = ["cliente", "marca", "canal", "tipo", "moneda"] as const;

type Params = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export function parseFilters(params: Params): Filters {
  const canal = one(params.canal);
  const tipo = one(params.tipo);
  const moneda = one(params.moneda);
  return {
    cliente: one(params.cliente) || undefined,
    marca: one(params.marca) || undefined,
    canal: canal === "meta" || canal === "google" ? canal : undefined,
    tipo: tipo === "BR" || tipo === "PF" ? tipo : undefined,
    moneda: moneda === "USD" ? "USD" : "ARS",
  };
}

/** Arma un query string con los filtros actuales más los cambios pedidos. */
export function withFilters(base: Filters, changes: Partial<Record<keyof Filters, string | undefined>> = {}) {
  const merged: Record<string, string | undefined> = { ...base, ...changes };
  const sp = new URLSearchParams();
  for (const k of FILTER_KEYS) {
    const v = merged[k];
    if (v && !(k === "moneda" && v === "ARS")) sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
