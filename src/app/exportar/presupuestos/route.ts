import { requireRole } from "@/lib/auth";
import { parseFilters } from "@/lib/filters";
import { budgetSheets, exportName } from "@/lib/export/sheets";
import { tableResponse } from "@/lib/export/tabular";

// Presupuestos en Excel (con plan semanal, escenarios y cambios en otras
// hojas) o en CSV (solo la tabla por marca). Mismo alcance que la pantalla.
export async function GET(req: Request) {
  const user = await requireRole("admin", "equipo");
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const f = parseFilters(sp);
  return tableResponse(await budgetSheets(user, f), exportName(user, f, "presupuestos noviembre 2026"), sp.formato ?? null);
}
