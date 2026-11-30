import Link from "next/link";
import { FileBarChart, Swords } from "lucide-react";
import { getReports, getVisibleClients, userName } from "@/lib/data/queries";
import { withFilters, type Filters } from "@/lib/filters";
import { dateTime, shortDate } from "@/lib/format";
import type { ReportStatus, ReportType, User } from "@/lib/types";
import { ReportStatusBadge } from "@/components/dashboard/bits";
import { cn } from "@/lib/utils";

const typeTabs: { id: ReportType | ""; label: string }[] = [
  { id: "", label: "Todos" },
  { id: "semanal", label: "Semanales" },
  { id: "mensual", label: "Mensuales" },
  { id: "benchmark", label: "Benchmarks" },
];
const statusTabs: { id: ReportStatus | ""; label: string }[] = [
  { id: "", label: "Cualquier estado" },
  { id: "borrador", label: "Borrador" },
  { id: "revisado", label: "Revisado" },
  { id: "publicado", label: "Publicado" },
];

export function ReportList({
  user,
  f,
  basePath,
  type,
  status,
  lockType,
}: {
  user: User;
  f: Filters;
  basePath: string;
  type?: string;
  status?: string;
  lockType?: ReportType;
}) {
  const staff = user.role !== "cliente";
  const clients = getVisibleClients(user);
  const effectiveType = lockType ?? type;
  const list = getReports(user, f).filter((r) => (!effectiveType || r.type === effectiveType) && (!status || r.status === status));
  const href = (changes: { tipo_reporte?: string; estado?: string }) => {
    const base = withFilters(f);
    const sp = new URLSearchParams(base.slice(1));
    const t = changes.tipo_reporte ?? type ?? "";
    const s = changes.estado ?? status ?? "";
    if (t) sp.set("tipo_reporte", t);
    if (s) sp.set("estado", s);
    const q = sp.toString();
    return `${basePath}${q ? `?${q}` : ""}`;
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {!lockType && (
          <div className="flex rounded-lg border bg-card p-0.5">
            {typeTabs.map((t) => (
              <Link
                key={t.id}
                href={href({ tipo_reporte: t.id })}
                className={cn("rounded-md px-3 py-1.5 text-xs font-medium", (type ?? "") === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {t.label}
              </Link>
            ))}
          </div>
        )}
        {staff && (
          <div className="flex rounded-lg border bg-card p-0.5">
            {statusTabs.map((t) => (
              <Link
                key={t.id}
                href={href({ estado: t.id })}
                className={cn("rounded-md px-3 py-1.5 text-xs font-medium", (status ?? "") === t.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {t.label}
              </Link>
            ))}
          </div>
        )}
        <span className="ml-auto text-xs text-muted-foreground">{list.length} reportes</span>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        {list.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No hay reportes con estos filtros.</p>}
        <ul className="divide-y">
          {list.map((r) => {
            const Icon = r.type === "benchmark" ? Swords : FileBarChart;
            return (
              <li key={r.id}>
                <Link href={`/reportes/${r.id}${withFilters(f)}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/60">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{r.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {clients.find((c) => c.id === r.clientId)?.name} · {r.type === "benchmark" ? shortDate(r.periodEnd) : `${shortDate(r.periodStart)} al ${shortDate(r.periodEnd)}`}
                    </div>
                  </div>
                  {staff && (
                    <div className="hidden text-right text-xs text-muted-foreground sm:block">
                      {userName(r.updatedBy)} · {dateTime(r.updatedAt)}
                      <div>versión {r.version}</div>
                    </div>
                  )}
                  {staff ? <ReportStatusBadge status={r.status} /> : <span className="text-xs text-muted-foreground">{dateTime(r.updatedAt)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
