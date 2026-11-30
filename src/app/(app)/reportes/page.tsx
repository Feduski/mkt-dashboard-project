import { requireRole } from "@/lib/auth";
import { ModulePlaceholder } from "@/components/dashboard/placeholder";

export default async function Page() {
  await requireRole("admin", "equipo", "cliente");
  return (
    <ModulePlaceholder
      title="Reportes"
      description="Biblioteca de reportes por cliente, tipo, período y estado"
      items={["Filtros por cliente, tipo (semanal, mensual, benchmark), período y estado","Visor estilo reporte web con descarga en PDF","Edición de textos, conclusiones y secciones; publicar al cliente"]}
    />
  );
}
