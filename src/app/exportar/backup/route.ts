import { requireRole } from "@/lib/auth";
import { buildBackup } from "@/lib/backup";
import { fileResponse } from "@/lib/export/tabular";

// Backup completo en JSON. Solo administradores: incluye todos los clientes y usuarios.
export async function GET() {
  const user = await requireRole("admin");
  const b = buildBackup(user);
  const stamp = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 16).replace("T", "-").replace(":", "");
  return fileResponse(JSON.stringify(b, null, 2), `backup-agencia-${stamp}.json`, "application/json; charset=utf-8");
}
