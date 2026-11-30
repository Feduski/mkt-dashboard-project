import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo");
  return (
    <ModulePlaceholder
      title="Reuniones y tareas"
      description="Pendientes de cada reunión de Fathom"
      items={["Reuniones por cliente con sus pendientes","Tablero por área, persona o cliente con estados editables"]}
    />
  );
}
