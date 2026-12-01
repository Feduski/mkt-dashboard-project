import Link from "next/link";
import { FileBarChart, Swords } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getReports, getVisibleClients } from "@/lib/data/queries";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/bits";

// Inicio del cliente o de la agencia asociada: solo reportes publicados.
export default async function InicioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("cliente");
  const f = parseFilters(await searchParams);
  const clients = getVisibleClients(user).filter((c) => !f.cliente || c.id === f.cliente);
  const reports = getReports(user, f);
  const latest = reports.find((r) => r.type !== "benchmark");

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={`Hola, ${user.name}`}
        description={clients.length > 1 ? `Tus clientes: ${clients.map((c) => c.name).join(", ")}` : "Acá encontrás todos tus reportes, siempre actualizados."}
      />

      {latest && (
        <Link
          href={`/reportes/${latest.id}${withFilters(f)}`}
          className="block rounded-xl border bg-gradient-to-br from-primary to-[oklch(0.38_0.16_280)] p-6 text-primary-foreground shadow-sm transition-opacity hover:opacity-95"
        >
          <div className="text-xs font-medium tracking-wide uppercase opacity-80">Último reporte publicado</div>
          <div className="mt-2 text-xl font-semibold">{latest.title}</div>
          <div className="mt-1 text-sm opacity-85">
            {clients.find((c) => c.id === latest.clientId)?.name} · {shortDate(latest.periodStart)} al {shortDate(latest.periodEnd)}
          </div>
          <div className="mt-4 inline-flex rounded-md bg-white/15 px-3 py-1.5 text-sm font-medium">Ver reporte →</div>
        </Link>
      )}

      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>Historial de reportes</CardTitle>
            <CardDescription>Se pueden ver online o descargar en PDF</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-2">
          {reports.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">Todavía no hay reportes publicados.</p>}
          <ul>
            {reports.map((r) => {
              const Icon = r.type === "benchmark" ? Swords : FileBarChart;
              return (
                <li key={r.id}>
                  <Link href={`/reportes/${r.id}${withFilters(f)}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted">
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{r.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {clients.find((c) => c.id === r.clientId)?.name} · actualizado {dateTime(r.updatedAt)}
                      </div>
                    </div>
                    <span className="text-xs capitalize text-muted-foreground">{r.type}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
