import { Building2, ShieldCheck, UserRound, Users } from "lucide-react";
import { loginAs } from "../actions";
import { allUsers } from "@/lib/data/work-store";

export const dynamic = "force-dynamic";
import type { Role } from "@/lib/types";

const roleInfo: Record<Role, { label: string; text: string }> = {
  admin: { label: "Administrador", text: "Ve todo: clientes, presupuestos, reportes y configuración." },
  equipo: { label: "Equipo", text: "Ve solo los clientes que tiene asignados." },
  cliente: { label: "Cliente", text: "Ve solo sus reportes publicados." },
};

const icons = { "u-reyner": ShieldCheck, "u-martina": Users, "u-lucas": Users, "u-supl": UserRound, "u-norte": Building2 } as const;

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-sidebar px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="mb-8 text-center text-sidebar-foreground">
          <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">M</div>
          <h1 className="text-2xl font-semibold">Panel de agencia</h1>
          <p className="mt-1 text-sm text-sidebar-muted">Demo: elegí con qué usuario entrar para ver cada tipo de acceso.</p>
        </div>
        <div className="space-y-6 rounded-2xl bg-card p-6 shadow-xl">
          {(["admin", "equipo", "cliente"] as Role[]).map((role) => (
            <section key={role}>
              <div className="mb-2">
                <h2 className="text-sm font-semibold">{roleInfo[role].label}</h2>
                <p className="text-xs text-muted-foreground">{roleInfo[role].text}</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {allUsers()
                  .filter((u) => u.role === role)
                  .map((u) => {
                    const Icon = icons[u.id as keyof typeof icons] ?? UserRound;
                    return (
                      <form key={u.id} action={loginAs}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button
                          type="submit"
                          className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary hover:bg-accent"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                            <Icon className="size-4 text-muted-foreground" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{u.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{u.title}</span>
                          </span>
                        </button>
                      </form>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-sidebar-muted">En la versión final se entra con mail y contraseña o con Google.</p>
      </div>
    </main>
  );
}
