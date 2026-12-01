import "server-only";
import { FALLBACK_USD_ARS } from "./data/seed";
import { getFxManual } from "./data/work-store";

export interface FxRate {
  /** Pesos argentinos por 1 dólar */
  usdArs: number;
  source: string;
  updatedAt: string | null;
  live: boolean;
}

// Cotización del dólar oficial (venta) desde una API pública y gratuita.
// Se cachea una hora. Si la API no responde, se usa un valor de respaldo.
export async function getFxRate(): Promise<FxRate> {
  const manual = getFxManual();
  if (manual) return { usdArs: manual, source: "Cargado a mano en Configuración", updatedAt: null, live: false };
  try {
    const res = await fetch("https://dolarapi.com/v1/dolares/oficial", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { venta?: number; fechaActualizacion?: string };
    if (!data.venta || !Number.isFinite(data.venta)) throw new Error("sin cotización");
    return { usdArs: data.venta, source: "DolarAPI · oficial venta", updatedAt: data.fechaActualizacion ?? null, live: true };
  } catch {
    return { usdArs: FALLBACK_USD_ARS, source: "Valor de respaldo", updatedAt: null, live: false };
  }
}
