import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, Link2, RefreshCw, Unlink } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getVisibleClients } from "@/lib/data/queries";
import { connections, PLATFORMS, type Connection, type ConnectionStatus } from "@/lib/data/connections";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KpiCard, PageHeader } from "@/components/dashboard/bits";
import { ConfigTabs } from "@/components/shell/config-tabs";
import { cn } from "@/lib/utils";

const STATUS: Record<ConnectionStatus, { label: string; variant: "success" | "warning" | "danger" | "outline" }> = {
  vinculado: { label: "Vinculado", variant: "success" },
  atencion: { label: "Atención", variant: "warning" },
  reconectar: { label: "Reconectar", variant: "danger" },
  sin_conectar: { label: "Sin conectar", variant: "outline" },
};

const soon = "Se activa en la fase de integración con APIs";

export default async function ConexionesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin");
  const f = parseFilters(await searchParams);
  const all = getVisibleClients(user);
  const clients = all.filter((c) => !f.cliente || c.id === f.cliente);
  const mine = connections.filter((c) => clients.some((x) => x.id === c.clientId));
  const count = (s: ConnectionStatus) => mine.filter((c) => c.status === s).length;
  const issues = mine.filter((c) => c.status === "atencion" || c.status === "reconectar");
  const clientName = (id: string) => all.find((c) => c.id === id)?.name ?? "";

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Configuración" description="Usuarios y accesos, marca de cada agencia, tipo de cambio y conexiones con las plataformas." />
      <ConfigTabs active="conexiones" query={withFilters(f)} />

      <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-primary/30 bg-accent/40 px-4 py-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <div>
          <span className="font-medium">Vista de ejemplo.</span> Así se van a ver las cuentas conectadas de cada cliente. La conexión real con Meta, TikTok y Google (y la sincronización automática) se
          hace en la fase de integración con APIs; por ahora los estados y las cuentas son de muestra.
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Vinculadas" value={String(count("vinculado"))} sub="sincronizando sin problemas" />
        <KpiCard label="Requieren atención" value={String(count("atencion"))} sub="permisos por vencer o en revisión" />
        <KpiCard label="Para reconectar" value={String(count("reconectar"))} sub="no entran datos nuevos" />
        <KpiCard label="Sin conectar" value={String(count("sin_conectar"))} sub="plataformas disponibles" />
      </div>

      {issues.length > 0 && (
        <Card className="mt-4">
          <CardHeader>
            <div>
              <CardTitle>Para resolver</CardTitle>
              <CardDescription>Conexiones que cortan o van a cortar la llegada de datos</CardDescription>
            </div>
            <Badge variant="danger">{issues.length}</Badge>
          </CardHeader>
          <CardContent className="space-y-1 px-2">
            {issues.map((c) => {
              const p = PLATFORMS.find((x) => x.id === c.platform)!;
              return (
                <a key={`${c.clientId}-${c.platform}`} href={`#cliente-${c.clientId}`} className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-muted">
                  <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", c.status === "reconectar" ? "text-destructive" : "text-warning")} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        {clientName(c.clientId)} · {p.name}
                      </span>
                      <Badge variant={STATUS[c.status].variant}>{STATUS[c.status].label}</Badge>
                    </div>
                    {c.note && <div className="mt-0.5 text-xs text-muted-foreground">{c.note}</div>}
                  </div>
                </a>
              );
            })}
          </CardContent>
        </Card>
      )}

      <div className="mt-4 mb-3 flex flex-wrap items-center gap-1.5 text-sm">
        <span className="mr-1 text-xs text-muted-foreground">Cliente</span>
        <Link href={`/configuracion/conexiones${withFilters(f, { cliente: undefined, marca: undefined })}`} className={cn("rounded-full border px-2.5 py-0.5", !f.cliente ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}>
          Todos
        </Link>
        {all.map((c) => (
          <Link
            key={c.id}
            href={`/configuracion/conexiones${withFilters(f, { cliente: c.id, marca: undefined })}`}
            className={cn("rounded-full border px-2.5 py-0.5", f.cliente === c.id ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}
          >
            {c.name}
          </Link>
        ))}
      </div>

      <div className="space-y-4">
        {clients.map((client) => {
          const cc = PLATFORMS.map((p) => connections.find((c) => c.clientId === client.id && c.platform === p.id)!);
          const linked = cc.filter((c) => c.status !== "sin_conectar").length;
          return (
            <Card key={client.id} id={`cliente-${client.id}`} className="scroll-mt-4">
              <CardHeader>
                <div>
                  <CardTitle>{client.name}</CardTitle>
                  <CardDescription>
                    {linked} de {PLATFORMS.length} plataformas conectadas
                  </CardDescription>
                </div>
                <button type="button" disabled title={soon} className="inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-md border px-3 text-xs font-medium text-muted-foreground">
                  <Link2 className="size-3.5" /> Conexión rápida
                </button>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                {cc.map((c) => (
                  <ConnectionTile key={c.platform} c={c} />
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ConnectionTile({ c }: { c: Connection }) {
  const p = PLATFORMS.find((x) => x.id === c.platform)!;
  const s = STATUS[c.status];
  const btn = "inline-flex h-7 cursor-not-allowed items-center gap-1 rounded-md px-2 text-xs font-medium";
  return (
    <div className={cn("rounded-lg border p-3.5", c.status === "reconectar" && "border-destructive/40", c.status === "atencion" && "border-warning/60")}>
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: p.color }}>
          {p.letter}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{p.name}</span>
            <Badge variant={s.variant}>
              {c.status !== "sin_conectar" && <span className="size-1.5 rounded-full bg-current" />}
              {s.label}
            </Badge>
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">{c.via ? `Conectado por ${c.via}` : p.what}</div>
        </div>
      </div>
      {c.items.length > 0 && (
        <ul className="mt-3 space-y-1">
          {c.items.map((i) => (
            <li key={i} className="flex items-center gap-1.5 text-xs">
              <CheckCircle2 className={cn("size-3.5", c.status === "vinculado" ? "text-success" : "text-muted-foreground")} />
              {i}
            </li>
          ))}
        </ul>
      )}
      {c.note && <p className={cn("mt-2 rounded-md px-2 py-1.5 text-xs", c.status === "reconectar" ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-[oklch(0.45_0.12_70)]")}>{c.note}</p>}
      <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5">
        <span className="text-[11px] text-muted-foreground">{c.lastSync ? `Última sincronización: ${dateTime(c.lastSync)}` : "Sin datos"}</span>
        <div className="flex items-center gap-1">
          {c.status === "sin_conectar" && (
            <button type="button" disabled title={soon} className={cn(btn, "bg-primary/80 text-primary-foreground")}>
              <Link2 className="size-3.5" /> Conectar
            </button>
          )}
          {(c.status === "reconectar" || c.status === "atencion") && (
            <button type="button" disabled title={soon} className={cn(btn, "border bg-card")}>
              <RefreshCw className="size-3.5" /> {c.status === "reconectar" ? "Reconectar" : "Renovar permiso"}
            </button>
          )}
          {c.status !== "sin_conectar" && (
            <button type="button" disabled title={soon} className={cn(btn, "text-muted-foreground")}>
              <Unlink className="size-3.5" /> Desvincular
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
