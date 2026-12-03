import { requireRole } from "@/lib/auth";
import { parseFilters } from "@/lib/filters";
import { exportName, taskSheets } from "@/lib/export/sheets";
import { tableResponse } from "@/lib/export/tabular";

// Tareas (y reuniones en otra hoja del Excel). El CSV trae solo las tareas.
export async function GET(req: Request) {
  const user = await requireRole("admin", "equipo");
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const f = parseFilters(sp);
  return tableResponse(taskSheets(user, f), exportName(user, f, "tareas"), sp.formato ?? null);
}
