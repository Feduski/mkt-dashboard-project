import Link from "next/link";
import { ArrowRight, Pencil, Plus, Trash2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getCampaignsView } from "@/lib/data/modules";
import { getOverview } from "@/lib/data/queries";
import { parseFilters, withFilters } from "@/lib/filters";
import { dateTime, money, num, shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, PlatformBadge } from "@/components/dashboard/bits";
import { DraftForm } from "@/components/modules/draft-form";
import type { DraftStatus } from "@/lib/types";
import { changeDraftStatus, removeDraft, saveDraft } from "./actions";

const STATUS: Record<DraftStatus, { label: string; variant: "outline" | "warning" | "success"; next?: DraftStatus; nextLabel?: string }> = {
  borrador: { label: "Borrador", variant: "outline", next: "lista", nextLabel: "Marcar lista" },
  lista: { label: "Lista para subir", variant: "warning", next: "creada", nextLabel: "Crear en pausa" },
  creada: { label: "Creada en pausa", variant: "success" },
};

export default async function CampanasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const qs = withFilters(f);
  const href = (extra?: string) => `/campanas${qs}${extra ? `${qs ? "&" : "?"}${extra}` : ""}`;
  const back = href();
  const { drafts, options } = getCampaignsView(user, f);
  const o = await getOverview(user, f);
  const editId = typeof sp.editar === "string" ? sp.editar : undefined;
  const editing = editId ? drafts.find((d) => d.id === editId) : undefined;
  const creating = sp.nueva === "1";
  const cur = o.currency;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Campañas" description="Plan de pauta activo y campañas nuevas armadas con la plantilla de la agencia.">
        {!creating && !editing && (
          <Link href={href("nueva=1")} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <Plus className="size-4" /> Nueva campaña
          </Link>
        )}
      </PageHeader>

      {(creating || editing) && (
        <div className="mb-4">
          <DraftForm key={editing?.id ?? "nueva"} options={options} draft={editing} action={saveDraft.bind(null, back)} cancelHref={back} />
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Campañas nuevas</CardTitle>
            <CardDescription>
              Borrador → lista para subir → creada en pausa. En la versión con integración, &quot;Crear en pausa&quot; la sube a Meta por API para que nadie la cargue a mano.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          {drafts.length === 0 ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">No hay campañas nuevas para este filtro.</p>
          ) : (
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Campaña</th>
                  <th className="px-3 py-2 font-medium">Cuenta</th>
                  <th className="px-3 py-2 text-right font-medium">Diario</th>
                  <th className="px-3 py-2 font-medium">Fechas</th>
                  <th className="px-3 py-2 font-medium">Estado</th>
                  <th className="w-80" />
                </tr>
              </thead>
              <tbody>
                {drafts.map((d) => {
                  const s = STATUS[d.status];
                  return (
                    <tr key={d.id} className="border-b align-top last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-mono text-[13px] font-medium">{d.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {d.clientName} · {d.objective}
                        </div>
                        {(d.audience || d.creatives) && (
                          <div className="mt-1 max-w-md text-xs text-muted-foreground">
                            {d.audience && <div>Público: {d.audience}</div>}
                            {d.creatives && <div>Creativos: {d.creatives}</div>}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <PlatformBadge platform={d.platform} />
                        <div className="text-xs text-muted-foreground">{d.accountName}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{d.dailyBudget > 0 ? money(d.dailyBudget, d.currency) : "—"}</td>
                      <td className="px-3 py-3 text-xs">
                        {shortDate(d.start)} {d.end ? `al ${shortDate(d.end)}` : "· always on"}
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant={s.variant}>{s.label}</Badge>
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          {d.authorName} · {dateTime(d.updatedAt)}
                        </div>
                      </td>
                      <td className="pr-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {s.next && (
                            <form action={changeDraftStatus.bind(null, d.id, s.next, back)}>
                              <button className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md border bg-card px-2.5 text-xs font-medium hover:bg-muted">
                                <ArrowRight className="size-3.5" /> {s.nextLabel}
                              </button>
                            </form>
                          )}
                          {d.status !== "borrador" && (
                            <form action={changeDraftStatus.bind(null, d.id, "borrador", back)}>
                              <button className="h-8 whitespace-nowrap rounded-md px-2 text-xs text-muted-foreground hover:bg-muted">Volver a borrador</button>
                            </form>
                          )}
                          <Link href={href(`editar=${d.id}`)} aria-label="Editar" title="Editar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                            <Pencil className="size-4" />
                          </Link>
                          <form action={removeDraft.bind(null, d.id, back)}>
                            <button aria-label="Borrar" title="Borrar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                              <Trash2 className="size-4" />
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <div>
            <CardTitle>Plan de pauta activo</CardTitle>
            <CardDescription>Lo que está corriendo en noviembre, con la inversión del mes en {cur}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-2">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Campaña</th>
                <th className="px-3 py-2 font-medium">Canal</th>
                <th className="px-3 py-2 font-medium">Tipo</th>
                <th className="px-3 py-2 font-medium">Objetivo</th>
                <th className="px-3 py-2 text-right font-medium">Inversión</th>
                <th className="px-3 py-2 text-right font-medium">Resultados</th>
              </tr>
            </thead>
            <tbody>
              {o.campaignRows.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="px-5 py-2.5">
                    <div className="font-mono text-[13px]">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.brandName}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <PlatformBadge platform={c.platform} />
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    <Badge variant={c.type === "PF" ? "primary" : "default"}>{c.type === "PF" ? "Performance" : "Branding"}</Badge>{" "}
                    <span className="text-muted-foreground">{c.mode === "AON" ? "Always on" : "Táctica"}</span>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{c.objective}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{money(c.totals.spend, cur, { compact: true })}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.totals.results > 0 ? num(c.totals.results) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
