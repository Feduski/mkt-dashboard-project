import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Columns3, List, Pencil, Plus, Repeat, Trash2, Video } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getTaskBoard, staffUsers, TODAY, type TaskRow } from "@/lib/data/modules";
import { getVisibleClients } from "@/lib/data/queries";
import { nextDue } from "@/lib/data/work-store";
import { parseFilters, withFilters } from "@/lib/filters";
import { shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KpiCard, PageHeader } from "@/components/dashboard/bits";
import { cn } from "@/lib/utils";
import type { Area, Recurrence, TaskStatus } from "@/lib/types";
import { createTask, editTask, importMeeting, moveTask, removeTask } from "./actions";
import { ExportMenu, withFormat } from "@/components/modules/export-menu";

type Group = "estado" | "area" | "persona" | "cliente";
type View = "tablero" | "lista" | "calendario";
type Scale = "mes" | "semana";
const GROUPS: { id: Group; label: string }[] = [
  { id: "estado", label: "Estado" },
  { id: "area", label: "Área" },
  { id: "persona", label: "Persona" },
  { id: "cliente", label: "Cliente" },
];
const VIEWS: { id: View; label: string; icon: typeof List }[] = [
  { id: "calendario", label: "Calendario", icon: CalendarDays },
  { id: "lista", label: "Lista", icon: List },
  { id: "tablero", label: "Tablero", icon: Columns3 },
];
const STATUS: { id: TaskStatus; label: string }[] = [
  { id: "pendiente", label: "Pendiente" },
  { id: "en_curso", label: "En curso" },
  { id: "hecho", label: "Hecho" },
];
const AREAS: Area[] = ["Trafficker", "Creativo", "Comercial"];
const REC_LABEL: Record<Recurrence, string> = { semanal: "Cada semana", quincenal: "Cada 2 semanas", mensual: "Cada mes" };
const nextStatus: Record<TaskStatus, TaskStatus | null> = { pendiente: "en_curso", en_curso: "hecho", hecho: null };
const AREA_DOT: Record<Area, string> = { Trafficker: "bg-chart-1", Creativo: "bg-chart-4", Comercial: "bg-chart-3" };
const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const WEEK_END = "2026-12-06";

const field = "h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";

// Fechas como texto YYYY-MM-DD, calculadas en UTC para no depender de la zona.
const toDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
function addDays(day: string, n: number) {
  const d = toDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
const mondayOf = (day: string) => addDays(day, -((toDate(day).getUTCDay() + 6) % 7));
function addMonths(day: string, n: number) {
  const d = toDate(day.slice(0, 7) + "-01");
  d.setUTCMonth(d.getUTCMonth() + n);
  return iso(d);
}

interface CalItem {
  key: string;
  task: TaskRow;
  date: string;
  projected: boolean;
}

export default async function TareasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const view: View = VIEWS.some((v) => v.id === one("vista")) ? (one("vista") as View) : "tablero";
  const scale: Scale = one("escala") === "semana" ? "semana" : "mes";
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(one("fecha") ?? "") ? one("fecha")! : TODAY;
  const group: Group = GROUPS.some((g) => g.id === one("agrupar")) ? (one("agrupar") as Group) : "estado";
  const persona = one("persona");
  const editing = one("editar");
  const verHechas = one("hechas") === "1";
  const verRecurrentes = one("recurrentes") === "1";

  const base = withFilters(f);
  const link = (changes: Record<string, string | undefined>) => {
    const p = new URLSearchParams(base.slice(1));
    const cur: Record<string, string | undefined> = {
      vista: view === "tablero" ? undefined : view,
      escala: view === "calendario" && scale === "semana" ? "semana" : undefined,
      fecha: view === "calendario" && anchor !== TODAY ? anchor : undefined,
      agrupar: group === "estado" ? undefined : group,
      persona,
      hechas: verHechas ? "1" : undefined,
      recurrentes: verRecurrentes ? "1" : undefined,
      ...changes,
    };
    for (const [k, v] of Object.entries(cur)) if (v) p.set(k, v);
    const s = p.toString();
    return `/tareas${s ? `?${s}` : ""}`;
  };
  const back = link({});

  const { tasks: all, meetings } = getTaskBoard(user, f);
  const staff = staffUsers();
  const clients = getVisibleClients(user).filter((c) => !f.cliente || c.id === f.cliente);
  const mine = all.filter((t) => !persona || t.assigneeId === persona);
  const tasks = mine.filter((t) => group === "estado" || verHechas || t.status !== "hecho");
  const open = all.filter((t) => t.status !== "hecho");
  const recurring = mine.filter((t) => t.recurrence && t.status !== "hecho");
  const editTaskRow = editing ? all.find((t) => t.id === editing) : undefined;

  const columns: { id: string; label: string; items: TaskRow[] }[] =
    group === "estado"
      ? STATUS.map((s) => ({ id: s.id, label: s.label, items: tasks.filter((t) => t.status === s.id) }))
      : group === "area"
        ? AREAS.map((a) => ({ id: a, label: a, items: tasks.filter((t) => t.area === a) }))
        : group === "persona"
          ? staff.map((u) => ({ id: u.id, label: u.name, items: tasks.filter((t) => t.assigneeId === u.id) }))
          : clients.map((c) => ({ id: c.id, label: c.name, items: tasks.filter((t) => t.clientId === c.id) }));

  // Calendario: rango visible y tareas que caen adentro, más las próximas
  // repeticiones de las recurrentes (se muestran punteadas).
  const monthStart = anchor.slice(0, 7) + "-01";
  const rangeStart = scale === "mes" ? mondayOf(monthStart) : mondayOf(anchor);
  const monthEnd = addDays(addMonths(monthStart, 1), -1);
  const rangeEnd = scale === "mes" ? addDays(mondayOf(monthEnd), 6) : addDays(rangeStart, 6);
  const calItems: CalItem[] = [];
  if (view === "calendario") {
    for (const t of mine) {
      if (t.due >= rangeStart && t.due <= rangeEnd) calItems.push({ key: t.id, task: t, date: t.due, projected: false });
      if (t.recurrence && t.status !== "hecho") {
        let d = nextDue(t.due, t.recurrence);
        while (d <= rangeEnd) {
          if (d >= rangeStart) calItems.push({ key: `${t.id}-${d}`, task: t, date: d, projected: true });
          d = nextDue(d, t.recurrence);
        }
      }
    }
  }
  const days: string[] = [];
  for (let d = rangeStart; d <= rangeEnd; d = addDays(d, 1)) days.push(d);
  const prevAnchor = scale === "mes" ? addMonths(monthStart, -1) : addDays(rangeStart, -7);
  const nextAnchor = scale === "mes" ? addMonths(monthStart, 1) : addDays(rangeStart, 7);
  const rangeTitle =
    scale === "mes"
      ? `${MONTHS[Number(monthStart.slice(5, 7)) - 1]} ${monthStart.slice(0, 4)}`
      : `${shortDate(rangeStart)} al ${shortDate(rangeEnd)} ${rangeEnd.slice(0, 4)}`;
  const inRange = calItems.filter((i) => !i.projected && (scale === "semana" || i.date.slice(0, 7) === monthStart.slice(0, 7))).length;

  // Lista: secciones por vencimiento
  const listSections: { id: string; label: string; items: TaskRow[]; tone?: string }[] = [
    { id: "vencidas", label: "Vencidas", items: mine.filter((t) => t.overdue), tone: "text-destructive" },
    { id: "hoy", label: "Hoy", items: mine.filter((t) => t.status !== "hecho" && t.due === TODAY) },
    { id: "semana", label: "Esta semana", items: mine.filter((t) => t.status !== "hecho" && t.due > TODAY && t.due <= WEEK_END) },
    { id: "despues", label: "Más adelante", items: mine.filter((t) => t.status !== "hecho" && t.due > WEEK_END) },
    ...(verHechas ? [{ id: "hechas", label: "Hechas", items: mine.filter((t) => t.status === "hecho") }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Reuniones y tareas" description="Los pendientes de cada reunión de Fathom y las tareas fijas de cada cliente, en calendario, lista o tablero.">
        <ExportMenu
          items={[
            { kind: "xlsx", href: `/exportar/tareas${withFormat(withFilters(f), "xlsx")}`, label: "Excel", hint: "Todas las tareas del filtro (abiertas y hechas) y las reuniones en otra hoja" },
            { kind: "csv", href: `/exportar/tareas${withFormat(withFilters(f), "csv")}`, label: "CSV", hint: "Solo las tareas, para Google Sheets o Notion" },
          ]}
        />
        <Link
          href={link({ recurrentes: verRecurrentes ? undefined : "1" })}
          className={cn("inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium shadow-xs", verRecurrentes ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:bg-muted")}
        >
          <Repeat className="size-4" /> Recurrentes <span className="text-xs text-muted-foreground tabular-nums">{recurring.length}</span>
        </Link>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Tareas abiertas" value={String(open.length)} sub={`${open.filter((t) => t.status === "en_curso").length} en curso · ${open.filter((t) => t.recurrence).length} recurrentes`} />
        <KpiCard label="Vencidas" value={String(open.filter((t) => t.overdue).length)} sub={open.some((t) => t.overdue) ? "pasaron la fecha y siguen abiertas" : "nada vencido"} />
        <KpiCard label="Vencen esta semana" value={String(open.filter((t) => t.due >= TODAY && t.due <= WEEK_END).length)} sub="hasta el domingo 6 de diciembre" />
        <KpiCard label="Reuniones" value={String(meetings.length)} sub={`${meetings.filter((m) => m.date >= "2026-11-23").length} en los últimos 7 días`} />
      </div>

      {verRecurrentes && (
        <Card className="mt-4">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Repeat className="size-4" /> Tareas recurrentes
              </CardTitle>
              <CardDescription>Se repiten solas: cuando marcás una como hecha, se crea la próxima con la misma persona y área.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0 pb-2">
            {recurring.length === 0 ? (
              <p className="px-5 py-3 text-sm text-muted-foreground">No hay tareas recurrentes para este filtro. Elegí &quot;Repetir&quot; al crear una tarea.</p>
            ) : (
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-5 py-2 font-medium">Tarea</th>
                    <th className="px-3 py-2 font-medium">Cliente</th>
                    <th className="px-3 py-2 font-medium">Frecuencia</th>
                    <th className="px-3 py-2 font-medium">Responsable</th>
                    <th className="px-3 py-2 font-medium">Próxima</th>
                    <th className="px-5 py-2 font-medium">Siguiente</th>
                  </tr>
                </thead>
                <tbody>
                  {recurring.map((t) => (
                    <tr key={t.id} className="border-b last:border-0">
                      <td className="px-5 py-2.5 font-medium">
                        <Link href={link({ editar: t.id })} scroll={false} className="hover:text-primary">
                          {t.title}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">{t.clientName}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="primary">
                          <Repeat className="size-3" /> {REC_LABEL[t.recurrence!]}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">{t.assigneeName}</td>
                      <td className={cn("px-3 py-2.5 tabular-nums", t.overdue && "font-medium text-destructive")}>{shortDate(t.due)}</td>
                      <td className="px-5 py-2.5 text-muted-foreground tabular-nums">{shortDate(nextDue(t.due, t.recurrence!))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-1 rounded-lg border bg-card p-1 text-sm">
          {VIEWS.map((v) => (
            <Link
              key={v.id}
              href={link({ vista: v.id === "tablero" ? undefined : v.id, editar: undefined, escala: undefined, fecha: undefined })}
              className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1", view === v.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              <v.icon className="size-3.5" /> {v.label}
            </Link>
          ))}
        </div>
        {view === "tablero" && (
          <div className="flex items-center gap-1 rounded-lg border bg-card p-1 text-sm">
            <span className="px-2 text-xs text-muted-foreground">Agrupar por</span>
            {GROUPS.map((g) => (
              <Link
                key={g.id}
                href={link({ agrupar: g.id === "estado" ? undefined : g.id })}
                className={cn("rounded-md px-2.5 py-1", group === g.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
              >
                {g.label}
              </Link>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <Link href={link({ persona: undefined })} className={cn("rounded-full border px-2.5 py-0.5", !persona ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}>
            Todos
          </Link>
          {staff.map((u) => (
            <Link
              key={u.id}
              href={link({ persona: u.id })}
              className={cn("rounded-full border px-2.5 py-0.5", persona === u.id ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}
            >
              {u.name.split(" ")[0]}
            </Link>
          ))}
        </div>
        {((view === "tablero" && group !== "estado") || view === "lista") && (
          <Link href={link({ hechas: verHechas ? undefined : "1" })} className="text-xs text-primary hover:underline">
            {verHechas ? "Ocultar hechas" : "Mostrar hechas"}
          </Link>
        )}
      </div>

      <div className={cn("mt-4 grid gap-4", view === "tablero" && "xl:grid-cols-[1fr_340px]")}>
        <div className="min-w-0 space-y-4">
          <details className="group rounded-xl border bg-card shadow-xs">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-sm font-medium">
              <Plus className="size-4" /> Nueva tarea
            </summary>
            <form action={createTask.bind(null, back)} className="grid gap-3 border-t px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="sm:col-span-2 lg:col-span-3">
                <span className="text-xs font-medium">Qué hay que hacer</span>
                <input name="title" required className={cn(field, "mt-1")} placeholder="Ej.: Subir creativos de verano" />
              </label>
              <ClientSelect clients={clients} />
              <label>
                <span className="text-xs font-medium">Reunión (opcional)</span>
                <select name="meetingId" className={cn(field, "mt-1")} defaultValue="">
                  <option value="">Sin reunión</option>
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.clientName} · {m.title}
                    </option>
                  ))}
                </select>
              </label>
              <AreaSelect />
              <AssigneeSelect staff={staff} defaultValue={user.id} />
              <label>
                <span className="text-xs font-medium">Vence</span>
                <input type="date" name="due" defaultValue="2026-12-04" className={cn(field, "mt-1")} />
              </label>
              <RecurrenceSelect />
              <div className="flex items-end justify-end sm:col-span-2 lg:col-span-3">
                <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Agregar tarea</button>
              </div>
            </form>
          </details>

          {view !== "tablero" && editTaskRow && (
            <div className="max-w-xl">
              <EditCard t={editTaskRow} back={back} staff={staff} cancel={link({ editar: undefined })} />
            </div>
          )}

          {view === "tablero" && (
            <div className={cn("grid gap-3", columns.length >= 4 ? "md:grid-cols-2 2xl:grid-cols-4" : "md:grid-cols-3")}>
              {columns.map((col) => (
                <section key={col.id} className="min-w-0 rounded-xl bg-muted/60 p-2">
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <h3 className="text-sm font-semibold">{col.label}</h3>
                    <span className="text-xs text-muted-foreground tabular-nums">{col.items.length}</span>
                  </div>
                  <div className="space-y-2">
                    {col.items.length === 0 && <p className="px-2 py-4 text-center text-xs text-muted-foreground">Sin tareas</p>}
                    {col.items.map((t) =>
                      editing === t.id ? (
                        <EditCard key={t.id} t={t} back={back} staff={staff} cancel={link({ editar: undefined })} />
                      ) : (
                        <TaskCard key={t.id} t={t} back={back} group={group} editHref={link({ editar: t.id })} />
                      ),
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}

          {view === "lista" && (
            <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-4 py-2 font-medium">Tarea</th>
                    <th className="px-3 py-2 font-medium">Cliente</th>
                    <th className="px-3 py-2 font-medium">Área</th>
                    <th className="px-3 py-2 font-medium">Responsable</th>
                    <th className="px-3 py-2 font-medium">Vence</th>
                    <th className="px-3 py-2 font-medium">Estado</th>
                    <th className="w-32" />
                  </tr>
                </thead>
                {listSections.map((sec) => (
                  <tbody key={sec.id}>
                    <tr className="border-b bg-muted/50">
                      <td colSpan={7} className={cn("px-4 py-1.5 text-xs font-semibold", sec.tone)}>
                        {sec.label} <span className="font-normal text-muted-foreground">· {sec.items.length}</span>
                      </td>
                    </tr>
                    {sec.items.length === 0 && (
                      <tr className="border-b">
                        <td colSpan={7} className="px-4 py-2.5 text-xs text-muted-foreground">
                          Nada por acá.
                        </td>
                      </tr>
                    )}
                    {sec.items.map((t) => (
                      <ListRow key={t.id} t={t} back={back} editHref={link({ editar: t.id })} />
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          )}

          {view === "calendario" && (
            <div className="rounded-xl border bg-card shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
                <div className="flex items-center gap-2">
                  <Link href={link({ fecha: prevAnchor })} aria-label="Anterior" className="flex size-8 items-center justify-center rounded-md border hover:bg-muted">
                    <ChevronLeft className="size-4" />
                  </Link>
                  <Link href={link({ fecha: undefined })} className="h-8 rounded-md border px-3 text-sm leading-8 hover:bg-muted">
                    Hoy
                  </Link>
                  <Link href={link({ fecha: nextAnchor })} aria-label="Siguiente" className="flex size-8 items-center justify-center rounded-md border hover:bg-muted">
                    <ChevronRight className="size-4" />
                  </Link>
                  <h2 className="ml-1 text-base font-semibold">{rangeTitle}</h2>
                  <span className="text-xs text-muted-foreground">
                    · {inRange} {inRange === 1 ? "tarea con vencimiento" : "tareas con vencimiento"}
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-lg border p-1 text-sm">
                  {(["mes", "semana"] as Scale[]).map((sc) => (
                    <Link
                      key={sc}
                      href={link({ escala: sc === "mes" ? undefined : sc })}
                      className={cn("rounded-md px-2.5 py-0.5", scale === sc ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
                    >
                      {sc === "mes" ? "Mes" : "Semana"}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <div className="grid min-w-[760px] grid-cols-7">
                  {WEEKDAYS.map((d) => (
                    <div key={d} className="border-b px-2 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      {d}
                    </div>
                  ))}
                  {days.map((d, i) => {
                    const items = calItems.filter((c) => c.date === d);
                    const outside = scale === "mes" && d.slice(0, 7) !== monthStart.slice(0, 7);
                    const max = scale === "mes" ? 3 : 12;
                    return (
                      <div
                        key={d}
                        className={cn(
                          "border-b p-1.5",
                          i % 7 !== 6 && "border-r",
                          scale === "mes" ? "min-h-24" : "min-h-80",
                          outside && "bg-muted/40",
                          d === TODAY && "bg-accent/40",
                        )}
                      >
                        <div className={cn("mb-1 flex items-center justify-between px-0.5 text-xs", outside ? "text-muted-foreground/60" : "text-muted-foreground")}>
                          <span
                            className={cn(
                              "flex size-6 items-center justify-center rounded-full tabular-nums",
                              d === TODAY && "bg-primary font-semibold text-primary-foreground",
                            )}
                          >
                            {Number(d.slice(8))}
                          </span>
                          {scale === "semana" && <span>{shortDate(d).split(" ")[1]}</span>}
                        </div>
                        <div className="space-y-1">
                          {items.slice(0, max).map((c) => (
                            <CalChip key={c.key} item={c} href={link({ editar: c.task.id })} detailed={scale === "semana"} />
                          ))}
                          {items.length > max && (
                            <Link href={link({ escala: "semana", fecha: d })} className="block px-1 text-[11px] text-primary hover:underline">
                              +{items.length - max} más
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[11px] text-muted-foreground">
                {AREAS.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1.5">
                    <span className={cn("size-2 rounded-full", AREA_DOT[a])} /> {a}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-5 rounded border border-dashed border-muted-foreground/50" /> Próxima repetición
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-5 rounded border border-destructive/40 bg-destructive/10" /> Vencida
                </span>
              </div>
            </div>
          )}
        </div>
        <aside className={cn("gap-4", view === "tablero" ? "space-y-4" : "grid items-start lg:grid-cols-2")}>
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Video className="size-4" /> Reuniones
                </CardTitle>
                <CardDescription>Resumen de Fathom y los pendientes que salieron</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {meetings.length === 0 && <p className="text-sm text-muted-foreground">No hay reuniones para este filtro.</p>}
              {meetings.map((m) => {
                const doneCount = m.tasks.filter((t) => t.status === "hecho").length;
                return (
                  <details key={m.id} className="group rounded-lg border p-3" open={m === meetings[0]}>
                    <summary className="cursor-pointer list-none">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium">{m.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {m.clientName} · {shortDate(m.date)}
                            {m.durationMin ? ` · ${m.durationMin} min` : ""}
                          </div>
                        </div>
                        <Badge variant={m.tasks.length > 0 && doneCount === m.tasks.length ? "success" : "outline"}>
                          {doneCount}/{m.tasks.length}
                        </Badge>
                      </div>
                    </summary>
                    {m.summary && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{m.summary}</p>}
                    {m.attendees && <p className="mt-1.5 text-[11px] text-muted-foreground">Participaron: {m.attendees.join(", ")}</p>}
                    {m.tasks.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {m.tasks.map((t) => (
                          <li key={t.id} className="flex items-start gap-2 text-xs">
                            <span className={cn("mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-sm border", t.status === "hecho" && "border-success bg-success text-white")}>
                              {t.status === "hecho" && <Check className="size-2.5" />}
                            </span>
                            <span className={cn(t.status === "hecho" && "text-muted-foreground line-through")}>
                              {t.title} <span className="text-muted-foreground">· {t.assigneeName.split(" ")[0]}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>
                );
              })}
            </CardContent>
          </Card>

          <details className="rounded-xl border bg-card shadow-xs">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-sm font-medium">
              <Plus className="size-4" /> Cargar reunión
            </summary>
            <form action={importMeeting.bind(null, back)} className="space-y-3 border-t px-5 py-4">
              <p className="text-xs text-muted-foreground">
                En la versión con integración las reuniones llegan solas desde Fathom. Por ahora se pega el resumen y cada pendiente (uno por línea) se vuelve una tarea.
              </p>
              <label className="block">
                <span className="text-xs font-medium">Título</span>
                <input name="title" required className={cn(field, "mt-1")} placeholder="Ej.: Reunión mensual" />
              </label>
              <ClientSelect clients={clients} />
              <label className="block">
                <span className="text-xs font-medium">Fecha</span>
                <input type="date" name="date" defaultValue="2026-11-30" className={cn(field, "mt-1")} />
              </label>
              <label className="block">
                <span className="text-xs font-medium">Resumen</span>
                <textarea name="summary" rows={3} className="mt-1 w-full rounded-md border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </label>
              <label className="block">
                <span className="text-xs font-medium">Pendientes (uno por línea)</span>
                <textarea name="pending" rows={4} className="mt-1 w-full rounded-md border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder={"Mandar propuesta de enero\nArmar 3 creativos nuevos"} />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <AreaSelect />
                <AssigneeSelect staff={staff} defaultValue={user.id} />
              </div>
              <label className="block">
                <span className="text-xs font-medium">Vencen</span>
                <input type="date" name="due" defaultValue="2026-12-04" className={cn(field, "mt-1")} />
              </label>
              <button className="h-9 w-full rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Cargar reunión y tareas</button>
            </form>
          </details>
        </aside>
      </div>
    </div>
  );
}

function TaskCard({ t, back, group, editHref }: { t: TaskRow; back: string; group: Group; editHref: string }) {
  const next = nextStatus[t.status];
  return (
    <article className={cn("rounded-lg border bg-card p-3 shadow-xs", t.status === "hecho" && "opacity-70")}>
      <div className={cn("text-sm font-medium", t.status === "hecho" && "line-through")}>{t.title}</div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        {group !== "cliente" && <span>{t.clientName}</span>}
        {group !== "area" && <Badge variant="outline">{t.area}</Badge>}
        {group !== "persona" && <span>{t.assigneeName}</span>}
        {group !== "estado" && <Badge variant={t.status === "hecho" ? "success" : t.status === "en_curso" ? "primary" : "default"}>{STATUS.find((s) => s.id === t.status)!.label}</Badge>}
        {t.recurrence && (
          <span className="inline-flex items-center gap-1 text-primary" title={REC_LABEL[t.recurrence]}>
            <Repeat className="size-3" /> {REC_LABEL[t.recurrence].toLowerCase()}
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className={cn("inline-flex items-center gap-1 text-xs", t.overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
          {t.overdue ? <AlertCircle className="size-3.5" /> : <CalendarDays className="size-3.5" />}
          {t.overdue ? "Venció el " : "Vence "}
          {shortDate(t.due)}
        </span>
        <div className="flex items-center gap-1">
          <Link href={editHref} scroll={false} aria-label="Editar" title="Editar" className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <Pencil className="size-3.5" />
          </Link>
          {next && (
            <form action={moveTask.bind(null, t.id, next, back)}>
              <button className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs hover:bg-muted">
                {next === "hecho" ? <Check className="size-3.5" /> : <ArrowRight className="size-3.5" />}
                {next === "hecho" ? "Hecho" : "Empezar"}
              </button>
            </form>
          )}
          {!next && (
            <form action={moveTask.bind(null, t.id, "pendiente", back)}>
              <button className="h-7 rounded-md px-2 text-xs text-muted-foreground hover:bg-muted">Reabrir</button>
            </form>
          )}
        </div>
      </div>
      {t.meetingTitle && <div className="mt-1.5 truncate text-[11px] text-muted-foreground">De la reunión: {t.meetingTitle}</div>}
    </article>
  );
}

function EditCard({ t, back, staff, cancel }: { t: TaskRow; back: string; staff: ReturnType<typeof staffUsers>; cancel: string }) {
  return (
    <div className="rounded-lg border-2 border-primary/40 bg-card p-3 shadow-xs">
      <form action={editTask.bind(null, t.id, back)} className="space-y-2">
        <input name="title" defaultValue={t.title} required className={field} />
        <div className="grid grid-cols-2 gap-2">
          <select name="status" defaultValue={t.status} className={field}>
            {STATUS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <select name="area" defaultValue={t.area} className={field}>
            {AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <select name="assigneeId" defaultValue={t.assigneeId} className={field}>
            {staff.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <input type="date" name="due" defaultValue={t.due} className={field} />
          <select name="recurrence" defaultValue={t.recurrence ?? ""} className={cn(field, "col-span-2")} aria-label="Repetir">
            <option value="">No se repite</option>
            {(Object.keys(REC_LABEL) as Recurrence[]).map((r) => (
              <option key={r} value={r}>
                Repetir {REC_LABEL[r].toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-end gap-1.5">
          <Link href={cancel} scroll={false} className="h-8 rounded-md px-3 text-xs leading-8 hover:bg-muted">
            Cancelar
          </Link>
          <button className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">Guardar</button>
        </div>
      </form>
      <form action={removeTask.bind(null, t.id, back)} className="mt-1 border-t pt-1.5">
        <button className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
          <Trash2 className="size-3.5" /> Borrar tarea
        </button>
      </form>
    </div>
  );
}

function ClientSelect({ clients }: { clients: { id: string; name: string }[] }) {
  return (
    <label className="block">
      <span className="text-xs font-medium">Cliente</span>
      <select name="clientId" required className={cn(field, "mt-1")} defaultValue={clients.length === 1 ? clients[0].id : ""}>
        {clients.length > 1 && (
          <option value="" disabled>
            Elegí un cliente
          </option>
        )}
        {clients.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function AreaSelect() {
  return (
    <label className="block">
      <span className="text-xs font-medium">Área</span>
      <select name="area" className={cn(field, "mt-1")} defaultValue="Trafficker">
        {AREAS.map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
    </label>
  );
}

function AssigneeSelect({ staff, defaultValue }: { staff: ReturnType<typeof staffUsers>; defaultValue: string }) {
  return (
    <label className="block">
      <span className="text-xs font-medium">Responsable</span>
      <select name="assigneeId" className={cn(field, "mt-1")} defaultValue={defaultValue}>
        {staff.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function RecurrenceSelect() {
  return (
    <label className="block">
      <span className="text-xs font-medium">Repetir</span>
      <select name="recurrence" className={cn(field, "mt-1")} defaultValue="">
        <option value="">No se repite</option>
        {(Object.keys(REC_LABEL) as Recurrence[]).map((r) => (
          <option key={r} value={r}>
            {REC_LABEL[r]}
          </option>
        ))}
      </select>
    </label>
  );
}

function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge variant={status === "hecho" ? "success" : status === "en_curso" ? "primary" : "default"}>{STATUS.find((s) => s.id === status)!.label}</Badge>;
}

function ListRow({ t, back, editHref }: { t: TaskRow; back: string; editHref: string }) {
  const next = nextStatus[t.status];
  return (
    <tr className={cn("border-b last:border-0 hover:bg-muted/40", t.status === "hecho" && "opacity-70")}>
      <td className="px-4 py-2.5">
        <div className={cn("font-medium", t.status === "hecho" && "line-through")}>
          {t.title}
          {t.recurrence && <Repeat className="ml-1.5 inline size-3.5 text-primary" aria-label={REC_LABEL[t.recurrence]} />}
        </div>
        {t.meetingTitle && <div className="truncate text-[11px] text-muted-foreground">De la reunión: {t.meetingTitle}</div>}
        {t.recurrence && !t.meetingTitle && <div className="text-[11px] text-muted-foreground">{REC_LABEL[t.recurrence]}</div>}
      </td>
      <td className="px-3 py-2.5 text-muted-foreground">{t.clientName}</td>
      <td className="px-3 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs">
          <span className={cn("size-2 rounded-full", AREA_DOT[t.area])} /> {t.area}
        </span>
      </td>
      <td className="px-3 py-2.5 text-muted-foreground">{t.assigneeName}</td>
      <td className={cn("px-3 py-2.5 whitespace-nowrap tabular-nums", t.overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
        {t.overdue && <AlertCircle className="mr-1 inline size-3.5" />}
        {shortDate(t.due)}
      </td>
      <td className="px-3 py-2.5">
        <StatusBadge status={t.status} />
      </td>
      <td className="pr-3 py-2.5">
        <div className="flex items-center justify-end gap-1">
          <Link href={editHref} scroll={false} aria-label="Editar" title="Editar" className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <Pencil className="size-3.5" />
          </Link>
          <form action={moveTask.bind(null, t.id, next ?? "pendiente", back)}>
            <button className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs hover:bg-muted">
              {next === "hecho" ? <Check className="size-3.5" /> : next ? <ArrowRight className="size-3.5" /> : null}
              {next === "hecho" ? "Hecho" : next ? "Empezar" : "Reabrir"}
            </button>
          </form>
        </div>
      </td>
    </tr>
  );
}

function CalChip({ item, href, detailed }: { item: CalItem; href: string; detailed: boolean }) {
  const t = item.task;
  const done = !item.projected && t.status === "hecho";
  const overdue = !item.projected && t.overdue;
  return (
    <Link
      href={href}
      scroll={false}
      title={`${t.title} · ${t.clientName} · ${t.assigneeName}${item.projected ? " · próxima repetición" : ""}`}
      className={cn(
        "block rounded-md border px-1.5 py-1 text-[11px] leading-tight hover:border-primary/50",
        item.projected ? "border-dashed border-muted-foreground/40 text-muted-foreground" : "bg-card shadow-xs",
        overdue && "border-destructive/40 bg-destructive/10",
        t.status === "en_curso" && !item.projected && "border-primary/40",
        done && "opacity-60",
      )}
    >
      <div className={cn("flex gap-1", detailed ? "items-start" : "items-center")}>
        <span className={cn("size-1.5 shrink-0 rounded-full", detailed && "mt-1", AREA_DOT[t.area])} />
        <span className={cn("font-medium", !detailed && "truncate", done && "line-through")}>{t.title}</span>
        {t.recurrence && <Repeat className="size-2.5 shrink-0 text-primary" />}
      </div>
      <div className={cn("mt-0.5 text-muted-foreground", !detailed && "truncate")}>
        {t.clientName}
        {detailed && ` · ${t.assigneeName.split(" ")[0]}`}
      </div>
      {detailed && !item.projected && (
        <div className="mt-1">
          <StatusBadge status={t.status} />
        </div>
      )}
    </Link>
  );
}
