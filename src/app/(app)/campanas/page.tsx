import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo");
  return (
    <ModulePlaceholder
      title="Campañas"
      description="Plan de pauta y creación de campañas en borrador"
      items={["Plan de pauta por cliente (como la Agenda de Pauta)","Formulario con la plantilla de campaña y registro de lo creado"]}
    />
  );
}
