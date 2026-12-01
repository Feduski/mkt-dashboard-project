import { requireUser } from "@/lib/auth";
import { parseFilters } from "@/lib/filters";
import { PageHeader } from "@/components/dashboard/bits";
import { ReportList } from "@/components/reports/report-list";

export default async function ReportesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const f = parseFilters(sp);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Reportes"
        description={user.role === "cliente" ? "Todos tus reportes publicados, listos para ver o descargar." : "Todos los reportes en un solo lugar, ordenados por cliente, tipo y estado."}
      />
      <ReportList user={user} f={f} basePath="/reportes" type={one(sp.tipo_reporte)} status={user.role === "cliente" ? undefined : one(sp.estado)} />
    </div>
  );
}
