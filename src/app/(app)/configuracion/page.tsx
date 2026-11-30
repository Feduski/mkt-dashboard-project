import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin");
  return (
    <ModulePlaceholder
      title="Configuración"
      description="Usuarios, roles, asignaciones y marca"
      items={["Usuarios y roles, asignación de clientes","Logos para white label y tipo de cambio"]}
    />
  );
}
