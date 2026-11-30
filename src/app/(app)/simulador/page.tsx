import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo");
  return (
    <ModulePlaceholder
      title="Simulador"
      description="Si invierto X, obtengo Y"
      items={["Proyección con rango bajo, esperado y alto a partir de las métricas históricas","Escenarios guardados y comparación lado a lado"]}
    />
  );
}
