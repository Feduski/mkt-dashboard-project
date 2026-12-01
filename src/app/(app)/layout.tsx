import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/lib/auth";
import { agencyName, getBrands, getVisibleClients } from "@/lib/data/queries";
import { navMain, navSoon } from "@/lib/nav";

const roleLabel = { admin: "Administrador", equipo: "Equipo", cliente: "Cliente" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const clients = getVisibleClients(user);
  const isClient = user.role === "cliente";

  return (
    <AppShell
      main={navMain.filter((n) => n.roles.includes(user.role))}
      soon={navSoon.filter((n) => n.roles.includes(user.role))}
      // White label: la agencia asociada ve su propia marca, no la de Metanoia
      brand={user.agencyId ? { name: agencyName(user.agencyId), subtitle: "Reportes de campañas" } : { name: "Metanoia", subtitle: "Panel de agencia" }}
      user={{ name: user.name, title: user.title, roleLabel: user.agencyId ? "Agencia asociada" : roleLabel[user.role] }}
      filters={{
        clients: clients.map((c) => ({ id: c.id, name: c.name, agency: agencyName(c.agencyId) })),
        brands: getBrands(user).map((b) => ({ id: b.id, name: b.name, clientId: b.clientId })),
        showClient: clients.length > 1,
        showCampaignFilters: !isClient,
      }}
    >
      {children}
    </AppShell>
  );
}
