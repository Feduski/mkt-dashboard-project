// Proyección del simulador. Es una función pura para poder usarla en el
// servidor (escenarios guardados) y en el navegador (simulación en vivo).

export interface SimBaseline {
  /** Inversión de los últimos 30 días, en la moneda de la marca */
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  revenue: number;
  days: number;
  /** Variación semanal del costo por resultado (desvío / promedio) */
  volatility: number;
}

export interface SimRange {
  low: number;
  expected: number;
  high: number;
}

export interface SimResult {
  scale: number; // cuántas veces el ritmo actual
  impressions: number;
  clicks: number;
  results: SimRange;
  revenue: SimRange;
  cpr: SimRange; // costo por resultado (bajo = mejor caso)
  roas: SimRange;
}

// Rendimientos decrecientes: duplicar la inversión no duplica los resultados.
// Con 0,85 duplicar la inversión da ~1,8 veces los resultados.
const RESULT_ELASTICITY = 0.85;
const REACH_ELASTICITY = 0.93;

export function simulate(b: SimBaseline, amount: number, days: number): SimResult {
  const baseForPeriod = b.days > 0 ? (b.spend / b.days) * days : 0;
  const scale = baseForPeriod > 0 ? amount / baseForPeriod : 0;
  const factor = (e: number) => (scale > 0 ? Math.pow(scale, e) : 0) * (b.days > 0 ? days / b.days : 0);
  const band = Math.min(0.3, Math.max(0.08, b.volatility));
  const expected = b.results * factor(RESULT_ELASTICITY);
  const ticket = b.results > 0 ? b.revenue / b.results : 0;
  const results = { low: expected * (1 - band), expected, high: expected * (1 + band) };
  const revenue = { low: results.low * ticket, expected: results.expected * ticket, high: results.high * ticket };
  const div = (a: number, c: number) => (c > 0 ? a / c : 0);
  return {
    scale,
    impressions: b.impressions * factor(REACH_ELASTICITY),
    clicks: b.clicks * factor(REACH_ELASTICITY),
    results,
    revenue,
    cpr: { low: div(amount, results.high), expected: div(amount, results.expected), high: div(amount, results.low) },
    roas: { low: div(revenue.low, amount), expected: div(revenue.expected, amount), high: div(revenue.high, amount) },
  };
}
