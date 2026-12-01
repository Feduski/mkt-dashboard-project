import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/dashboard/bits";

const modules: Record<string, { title: string; text: string; phase: string }> = {
  guiones: { title: "Guiones creativos", text: "Guiones mensuales por cuenta a partir de la reunión de Fathom y de los datos del reporte, con la estructura de la agencia.", phase: "Fase 2" },
  contratos: { title: "Contratos y onboarding", text: "Contrato al cerrar, renovación a los 3 meses con aviso previo y checklist de alta del cliente.", phase: "Fase 2" },
  crm: { title: "CRM y propuestas", text: "Pipeline de prospectos y propuestas, o el vínculo con Kommo y el estado de cada cliente.", phase: "Fase 2" },
  mapa: { title: "Mapa de clientes", text: "Mapa de calor por ciudad y país, con el ánimo de cada cliente.", phase: "Fase 3" },
  calendario: { title: "Calendario y publicaciones", text: "Calendario comercial por cliente y publicaciones en redes con flujo de aprobación.", phase: "Fase 3" },
};

export default async function SoonPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireRole("admin", "equipo");
  const { slug } = await params;
  const m = modules[slug];
  if (!m) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={m.title} description={m.phase} />
      <div className="rounded-xl border bg-card p-8">
        <Sparkles className="size-5 text-primary" />
        <p className="mt-3 text-sm">{m.text}</p>
        <p className="mt-2 text-xs text-muted-foreground">Este módulo forma parte de las próximas fases.</p>
      </div>
    </div>
  );
}
