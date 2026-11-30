import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo", "cliente");
  return (
    <ModulePlaceholder
      title="Benchmarks"
      description="Análisis de competencia por cliente"
      items={["Benchmark de competencia con el formato del de suplementos","Editable y publicable al cliente"]}
    />
  );
}
