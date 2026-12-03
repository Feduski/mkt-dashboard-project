import Link from "next/link";
import { Check, DatabaseBackup, Download, Minus, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { clients } from "@/lib/data/seed";
import { allAgencies, allUsers, getFxManual } from "@/lib/data/work-store";
import { getFxRate } from "@/lib/fx";
import { aiEnabled } from "@/lib/ai";
import { num } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/dashboard/bits";
import { ConfigTabs } from "@/components/shell/config-tabs";
import { cn } from "@/lib/utils";
import type { Role, User } from "@/lib/types";
import { cancelRestore, confirmRestore, removeUser, saveAgency, saveFx, saveUser, uploadBackup } from "./actions";
import { getPendingImport } from "@/lib/data/work-store";
import { parseBackup, type Backup } from "@/lib/backup";
import { dateTime } from "@/lib/format";

const roleLabel: Record<Role, string> = { admin: "Administrador", equipo: "Equipo", cliente: "Cliente" };
const field = "mt-1 h-9 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";

const PERMISSIONS: { label: string; admin: boolean; equipo: boolean | string; cliente: boolean | string }[] = [
  { label: "Overview de la agencia", admin: true, equipo: "sus clientes", cliente: false },
  { label: "Reportes y benchmarks", admin: true, equipo: "sus clientes", cliente: "solo publicados" },
  { label: "Editar y publicar reportes", admin: true, equipo: true, cliente: false },
  { label: "Presupuestos y consumo", admin: true, equipo: "sus clientes", cliente: false },
  { label: "Simulador y escenarios", admin: true, equipo: "sus clientes", cliente: false },
  { label: "Campañas y tareas", admin: true, equipo: "sus clientes", cliente: false },
  { label: "Descargar reportes y benchmarks en PDF", admin: true, equipo: "sus clientes", cliente: "solo publicados" },
  { label: "Exportar presupuestos, escenarios y tareas", admin: true, equipo: "sus clientes", cliente: false },
  { label: "Configuración y backup", admin: true, equipo: false, cliente: false },
];

export default async function ConfiguracionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireRole("admin");
  const sp = await searchParams;
  const users = allUsers();
  const agencies = allAgencies();
  const editId = typeof sp.editar === "string" ? sp.editar : undefined;
  const editing = editId ? users.find((u) => u.id === editId) : undefined;
  const creating = sp.nuevo === "1";
  const fx = await getFxRate();
  const manual = getFxManual();
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const restoreId = one("restaurar");
  const pendingBackup = restoreId ? getPendingImport<Backup>(restoreId, me.id) : null;
  const backupStatus = one("backup");
  const backupReason = one("motivo");

  const access = (u: User) => {
    if (u.role === "admin") return "Todos los clientes";
    if (u.agencyId) return `${agencies.find((a) => a.id === u.agencyId)?.name}: todos sus clientes`;
    const names = clients.filter((c) => u.clientIds.includes(c.id)).map((c) => c.name);
    return names.length > 0 ? names.join(", ") : "Ningún cliente asignado";
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Configuración" description="Usuarios y accesos, marca de cada agencia, tipo de cambio y conexiones con las plataformas." />
      <ConfigTabs active="general" />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Usuarios y accesos</CardTitle>
            <CardDescription>Cada persona ve solo los clientes que tiene asignados. Los cambios se aplican apenas se guardan.</CardDescription>
          </div>
          {!creating && !editing && (
            <Link href="/configuracion?nuevo=1" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">
              <Plus className="size-3.5" /> Nuevo usuario
            </Link>
          )}
        </CardHeader>
        <CardContent className="px-0 pb-2">
          {(creating || editing) && (
            <div className="px-5 pb-4">
              <UserForm user={editing} agencies={agencies.filter((a) => a.kind === "asociada")} />
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Usuario</th>
                  <th className="px-3 py-2 font-medium">Rol</th>
                  <th className="px-3 py-2 font-medium">Ve</th>
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className={cn("border-b last:border-0", u.id === editId && "bg-accent/40")}>
                    <td className="px-5 py-3">
                      <div className="font-medium">
                        {u.name} {u.id === me.id && <span className="text-xs font-normal text-muted-foreground">(vos)</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {u.email} · {u.title}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant={u.role === "admin" ? "primary" : u.role === "equipo" ? "default" : "outline"}>{u.agencyId ? "Agencia asociada" : roleLabel[u.role]}</Badge>
                    </td>
                    <td className="max-w-sm px-3 py-3 text-xs text-muted-foreground">{access(u)}</td>
                    <td className="pr-5">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/configuracion?editar=${u.id}`} aria-label="Editar" title="Editar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                          <Pencil className="size-4" />
                        </Link>
                        {u.id !== me.id && (
                          <form action={removeUser.bind(null, u.id)}>
                            <button aria-label="Borrar" title="Borrar" className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                              <Trash2 className="size-4" />
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Qué ve cada rol</CardTitle>
              <CardDescription>En la versión con Supabase esto también se aplica en la base de datos</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0 pb-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium" />
                  <th className="px-3 py-2 font-medium">Admin</th>
                  <th className="px-3 py-2 font-medium">Equipo</th>
                  <th className="px-3 py-2 font-medium">Cliente</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map((p) => (
                  <tr key={p.label} className="border-b last:border-0">
                    <td className="px-5 py-2.5">{p.label}</td>
                    {[p.admin, p.equipo, p.cliente].map((v, i) => (
                      <td key={i} className="px-3 py-2.5 text-xs">
                        {v === true ? <Check className="size-4 text-success" /> : v === false ? <Minus className="size-4 text-muted-foreground/50" /> : <span className="text-muted-foreground">{v}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Marca de cada agencia</CardTitle>
                <CardDescription>Las agencias asociadas y sus clientes ven su propia marca, no la de Metanoia (white label)</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {agencies.map((a) => (
                <form key={a.id} action={saveAgency.bind(null, a.id)} className="rounded-lg border p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: a.color }}>
                      {a.name[0]}
                    </span>
                    <div>
                      <div className="text-sm font-medium">{a.name}</div>
                      <div className="text-xs text-muted-foreground">{a.kind === "propia" ? "Agencia propia" : "Agencia asociada"}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <label>
                      <span className="text-xs font-medium">Nombre</span>
                      <input name="name" defaultValue={a.name} className={field} />
                    </label>
                    <label>
                      <span className="text-xs font-medium">Bajada</span>
                      <input name="subtitle" defaultValue={a.subtitle} className={field} />
                    </label>
                    <label>
                      <span className="text-xs font-medium">Color</span>
                      <input type="color" name="color" defaultValue={a.color} className="mt-1 block h-9 w-12 cursor-pointer rounded-md border bg-background p-1" />
                    </label>
                  </div>
                  <div className="mt-2 flex justify-end">
                    <button className="h-8 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted">Guardar</button>
                  </div>
                </form>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Tipo de cambio</CardTitle>
                <CardDescription>Se usa para pasar de pesos a dólares en todo el panel</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tabular-nums">US$ 1 = $ {num(fx.usdArs, { decimals: 2 })}</div>
              <div className="text-xs text-muted-foreground">{fx.source}</div>
              <form action={saveFx} className="mt-3 space-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" name="mode" value="auto" defaultChecked={!manual} className="accent-[var(--primary)]" />
                  Automático: dólar oficial venta (DolarAPI, se actualiza cada hora)
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="mode" value="manual" defaultChecked={Boolean(manual)} className="accent-[var(--primary)]" />
                  Fijo:
                  <input name="value" type="number" step="any" min={1} defaultValue={manual ?? Math.round(fx.usdArs)} className="h-8 w-28 rounded-md border bg-background px-2 tabular-nums" />
                  pesos por dólar
                </label>
                <div className="flex justify-end">
                  <button className="h-8 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted">Guardar</button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Redacción con IA</CardTitle>
                <CardDescription>Bajada y conclusiones de los reportes redactadas por Claude a partir de los números</CardDescription>
              </div>
              <Badge variant={aiEnabled() ? "success" : "outline"}>{aiEnabled() ? "Activa" : "Sin clave"}</Badge>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {aiEnabled()
                ? "Desde cualquier reporte, en Editar, el botón Redactar con IA arma los textos. Siempre quedan para revisar antes de publicar."
                : "Se activa al cargar la variable ANTHROPIC_API_KEY en el servidor (en Vercel: Settings → Environment Variables). Mientras tanto se usa el texto sugerido armado con los datos."}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4" id="backup">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <DatabaseBackup className="size-4" /> Backup de los datos
            </CardTitle>
            <CardDescription>
              Descargá en un archivo JSON todo lo que se cargó o editó en la app: reportes con sus versiones, presupuestos y cambios, escenarios, reuniones, tareas,
              borradores de campaña, usuarios, marca de cada agencia y tipo de cambio. Subilo de nuevo para restaurar ese estado.
            </CardDescription>
          </div>
          <a href="/exportar/backup" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">
            <Download className="size-3.5" /> Descargar backup
          </a>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {backupStatus === "restaurado" && <p className="rounded-lg border border-success/40 bg-success/10 px-4 py-2.5">Backup restaurado. Toda la app ya muestra los datos del archivo.</p>}
          {backupStatus && backupStatus !== "restaurado" && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5">
              {backupStatus === "vacio"
                ? "Elegí un archivo de backup antes de subirlo."
                : backupStatus === "grande"
                  ? "El archivo pesa más de 4 MB; no parece un backup de esta app."
                  : backupStatus === "vencido"
                    ? "La vista previa venció. Subí el archivo de nuevo."
                    : (backupReason ?? "No se pudo leer el backup.")}
            </p>
          )}
          {pendingBackup ? (
            <PendingRestore id={pendingBackup.id} source={pendingBackup.source} backup={pendingBackup.rows[0]} meId={me.id} />
          ) : (
            <form action={uploadBackup} className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                name="file"
                accept="application/json,.json"
                className="block text-sm file:mr-3 file:h-8 file:rounded-md file:border file:bg-card file:px-3 file:text-xs file:font-medium hover:file:bg-muted"
              />
              <button className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted">
                <Upload className="size-3.5" /> Revisar backup
              </button>
              <span className="text-xs text-muted-foreground">Primero te mostramos qué trae; nada se reemplaza hasta que confirmes.</span>
            </form>
          )}
          <p className="text-xs text-muted-foreground">
            Mientras la demo guarda todo en memoria, el backup es la forma de no perder lo cargado si se reinicia el servidor. Con Supabase la copia diaria es automática y esto queda como
            respaldo manual.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function PendingRestore({ id, source, backup, meId }: { id: string; source: string; backup: Backup; meId: string }) {
  const parsed = parseBackup(JSON.stringify(backup));
  const s = "summary" in parsed ? parsed.summary : null;
  const stillAdmin = backup.data.work.users.some((u) => u.id === meId && u.role === "admin");
  const items = s
    ? [
        [s.reports, "reportes y benchmarks"],
        [s.budgets, "presupuestos"],
        [s.scenarios, "escenarios"],
        [s.tasks, "tareas"],
        [s.meetings, "reuniones"],
        [s.drafts, "borradores de campaña"],
        [s.users, "usuarios"],
      ]
    : [];
  return (
    <div className="rounded-lg border-2 border-primary/30 bg-accent/40 px-4 py-3">
      <div className="font-medium">¿Restaurar {source}?</div>
      <div className="text-xs text-muted-foreground">
        Generado el {dateTime(new Date(Date.parse(backup.exportedAt) - 3 * 3600 * 1000).toISOString())} por {backup.exportedBy}. Reemplaza todo lo que hay ahora en la app.
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {items.map(([n, l]) => (
          <span key={l}>
            <b className="tabular-nums">{n}</b> {l}
          </span>
        ))}
      </div>
      {!stillAdmin && <p className="mt-2 text-xs text-destructive">Tu usuario no figura como administrador en este backup: al restaurarlo vas a tener que volver a entrar con otro usuario.</p>}
      <div className="mt-3 flex gap-2">
        <form action={confirmRestore.bind(null, id)}>
          <button className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">Restaurar backup</button>
        </form>
        <form action={cancelRestore.bind(null, id)}>
          <button className="h-8 rounded-md px-3 text-xs hover:bg-muted">Cancelar</button>
        </form>
      </div>
    </div>
  );
}

function UserForm({ user, agencies }: { user?: User; agencies: { id: string; name: string }[] }) {
  const byAgency = allAgencies().map((a) => ({ agency: a, clients: clients.filter((c) => c.agencyId === a.id) }));
  return (
    <form action={saveUser} className="rounded-xl border-2 border-primary/30 bg-card p-4">
      <input type="hidden" name="id" value={user?.id ?? ""} />
      <h3 className="text-sm font-semibold">{user ? `Editar a ${user.name}` : "Nuevo usuario"}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="text-xs font-medium">Nombre</span>
          <input name="name" required defaultValue={user?.name} className={field} />
        </label>
        <label>
          <span className="text-xs font-medium">Mail</span>
          <input name="email" type="email" required defaultValue={user?.email} className={field} />
        </label>
        <label>
          <span className="text-xs font-medium">Rol</span>
          <select name="role" defaultValue={user?.role ?? "equipo"} className={field}>
            <option value="admin">Administrador (ve todo)</option>
            <option value="equipo">Equipo (sus clientes)</option>
            <option value="cliente">Cliente (solo reportes)</option>
          </select>
        </label>
        <label>
          <span className="text-xs font-medium">Puesto</span>
          <input name="title" defaultValue={user?.title} placeholder="Ej.: Trafficker" className={field} />
        </label>
      </div>
      <fieldset className="mt-3">
        <legend className="text-xs font-medium">Clientes asignados (para equipo y clientes; el admin ve todos)</legend>
        <div className="mt-1 grid gap-3 sm:grid-cols-2">
          {byAgency.map(({ agency, clients: cs }) => (
            <div key={agency.id}>
              <div className="mb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{agency.name}</div>
              <div className="flex flex-wrap gap-1.5">
                {cs.map((c) => (
                  <label key={c.id} className="flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm has-[:checked]:border-primary has-[:checked]:bg-accent">
                    <input type="checkbox" name="clientIds" value={c.id} defaultChecked={user?.clientIds.includes(c.id)} className="accent-[var(--primary)]" />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block max-w-sm">
        <span className="text-xs font-medium">Login de agencia asociada (solo rol cliente)</span>
        <select name="agencyId" defaultValue={user?.agencyId ?? ""} className={field}>
          <option value="">No, es un cliente directo</option>
          {agencies.map((a) => (
            <option key={a.id} value={a.id}>
              Sí: {a.name} (ve todos sus clientes con su marca)
            </option>
          ))}
        </select>
      </label>
      <div className="mt-4 flex justify-end gap-2">
        <Link href="/configuracion" className="h-9 rounded-md px-4 text-sm leading-9 hover:bg-muted">
          Cancelar
        </Link>
        <button className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">{user ? "Guardar cambios" : "Crear usuario"}</button>
      </div>
    </form>
  );
}
