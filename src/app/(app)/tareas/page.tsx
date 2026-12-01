import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarDays, Check, Pencil, Plus, Trash2, Video } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getTaskBoard, staffUsers, TODAY, type TaskRow } from "@/lib/data/modules";
import { getVisibleClients } from "@/lib/data/queries";
import { parseFilters, withFilters } from "@/lib/filters";
import { shortDate } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KpiCard, PageHeader } from "@/components/dashboard/bits";
import { cn } from "@/lib/utils";
import type { Area, TaskStatus } from "@/lib/types";
import { createTask, editTask, importMeeting, moveTask, removeTask } from "./actions";

type Group = "estado" | "area" | "persona" | "cliente";
const GROUPS: { id: Group; label: string }[] = [
  { id: "estado", label: "Estado" },
  { id: "area", label: "Área" },
  { id: "persona", label: "Persona" },
  { id: "cliente", label: "Cliente" },
];
const STATUS: { id: TaskStatus; label: string }[] = [
  { id: "pendiente", label: "Pendiente" },
  { id: "en_curso", label: "En curso" },
  { id: "hecho", label: "Hecho" },
];
const AREAS: Area[] = ["Trafficker", "Creativo", "Comercial"];
const nextStatus: Record<TaskStatus, TaskStatus | null> = { pendiente: "en_curso", en_curso: "hecho", hecho: null };

const field = "h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";

export default async function TareasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin", "equipo");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const group: Group = GROUPS.some((g) => g.id === one("agrupar")) ? (one("agrupar") as Group) : "estado";
  const persona = one("persona");
  const editing = one("editar");
  const verHechas = one("hechas") === "1";

  const base = withFilters(f);
  const link = (changes: Record<string, string | undefined>) => {
    const p = new URLSearchParams(base.slice(1));
    const cur: Record<string, string | undefined> = { agrupar: group === "estado" ? undefined : group, persona, hechas: verHechas ? "1" : undefined, ...changes };
    for (const [k, v] of Object.entries(cur)) if (v) p.set(k, v);
    const s = p.toString();
    return `/tareas${s ? `?${s}` : ""}`;
  };
  const back = link({});

  const { tasks: all, meetings } = getTaskBoard(user, f);
  const staff = staffUsers();
  const clients = getVisibleClients(user).filter((c) => !f.cliente || c.id === f.cliente);
  const tasks = all.filter((t) => (!persona || t.assigneeId === persona) && (group === "estado" || verHechas || t.status !== "hecho"));
  const open = all.filter((t) => t.status !== "hecho");
  const weekEnd = "2026-12-06";

  const columns: { id: string; label: string; items: TaskRow[] }[] =
    group === "estado"
      ? STATUS.map((s) => ({ id: s.id, label: s.label, items: tasks.filter((t) => t.status === s.id) }))
      : group === "area"
        ? AREAS.map((a) => ({ id: a, label: a, items: tasks.filter((t) => t.area === a) }))
        : group === "persona"
          ? staff.map((u) => ({ id: u.id, label: u.name, items: tasks.filter((t) => t.assigneeId === u.id) }))
          : clients.map((c) => ({ id: c.id, label: c.name, items: tasks.filter((t) => t.clientId === c.id) }));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Reuniones y tareas" description="Los pendientes de cada reunión de Fathom, en un tablero por estado, área, persona o cliente." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Tareas abiertas" value={String(open.length)} sub={`${open.filter((t) => t.status === "en_curso").length} en curso`} />
        <KpiCard label="Vencidas" value={String(open.filter((t) => t.overdue).length)} sub={open.some((t) => t.overdue) ? "pasaron la fecha y siguen abiertas" : "nada vencido"} />
        <KpiCard label="Vencen esta semana" value={String(open.filter((t) => t.due >= TODAY && t.due <= weekEnd).length)} sub="hasta el domingo 6 de diciembre" />
        <KpiCard label="Reuniones" value={String(meetings.length)} sub={`${meetings.filter((m) => m.date >= "2026-11-23").length} en los últimos 7 días`} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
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
        {group !== "estado" && (
          <Link href={link({ hechas: verHechas ? undefined : "1" })} className="text-xs text-primary hover:underline">
            {verHechas ? "Ocultar hechas" : "Mostrar hechas"}
          </Link>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_340px]">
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
              <div className="flex items-end justify-end">
                <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Agregar tarea</button>
              </div>
            </form>
          </details>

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
                      <EditCard key={t.id} t={t} back={back} staff={staff} cancel={link({})} />
                    ) : (
                      <TaskCard key={t.id} t={t} back={back} group={group} editHref={link({ editar: t.id })} />
                    ),
                  )}
                </div>
              </section>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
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
