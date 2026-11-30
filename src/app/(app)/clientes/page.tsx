import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo");
  return (
    <ModulePlaceholder
      title="Clientes"
      description="Ficha por cliente con todo lo suyo en un lugar"
      items={["Listado de clientes y agencias asociadas","Ficha con pestañas: resumen, reportes, presupuesto, simulador, campañas, tareas y benchmark"]}
    />
  );
}
