import { requireRole } from "@/lib/auth";
import { parseFilters } from "@/lib/filters";
import { exportName, scenarioSheet } from "@/lib/export/sheets";
import { tableResponse } from "@/lib/export/tabular";

// Escenarios guardados del simulador, recalculados con los datos actuales.
export async function GET(req: Request) {
  const user = await requireRole("admin", "equipo");
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const f = parseFilters(sp);
  return tableResponse([scenarioSheet(user, f)], exportName(user, f, "escenarios"), sp.formato ?? null);
}
