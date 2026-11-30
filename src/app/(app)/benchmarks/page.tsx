import { requireUser } from "@/lib/auth";
import { parseFilters } from "@/lib/filters";
import { PageHeader } from "@/components/dashboard/bits";
import { ReportList } from "@/components/reports/report-list";

export default async function BenchmarksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const f = parseFilters(sp);
  const estado = Array.isArray(sp.estado) ? sp.estado[0] : sp.estado;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Benchmarks" description="Análisis de competencia por cliente. Se generan a partir de la reunión y fuentes públicas, y se editan como un reporte." />
      <ReportList user={user} f={f} basePath="/benchmarks" lockType="benchmark" status={user.role === "cliente" ? undefined : estado || undefined} />
    </div>
  );
}
