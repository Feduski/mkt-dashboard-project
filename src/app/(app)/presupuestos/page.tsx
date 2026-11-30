import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo");
  return (
    <ModulePlaceholder
      title="Presupuestos"
      description="Presupuesto mensual por cliente, marca y cuenta"
      items={["Plan semanal editable tipo planilla, en ARS y USD","Consumo, saldo, cierre proyectado y alertas de ritmo"]}
    />
  );
}
