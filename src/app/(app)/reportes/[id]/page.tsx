import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo", "cliente");
  return (
    <ModulePlaceholder
      title="Reporte"
      description="Visor y editor del reporte"
      items={["Visor del reporte con secciones editables","Estados borrador, revisado y publicado, con historial de versiones"]}
    />
  );
}
