import type { Role } from "./types";

export interface NavItem {
  href: string;
  label: string;
  icon: string; // nombre de ícono de lucide, resuelto en el cliente
  roles: Role[];
  soon?: boolean;
}

const staff: Role[] = ["admin", "equipo"];

export const navMain: NavItem[] = [
  { href: "/overview", label: "Overview", icon: "LayoutDashboard", roles: staff },
  { href: "/inicio", label: "Inicio", icon: "Home", roles: ["cliente"] },
  { href: "/clientes", label: "Clientes", icon: "Building2", roles: staff },
  { href: "/reportes", label: "Reportes", icon: "FileBarChart", roles: ["admin", "equipo", "cliente"] },
  { href: "/presupuestos", label: "Presupuestos", icon: "Wallet", roles: staff },
  { href: "/simulador", label: "Simulador", icon: "Calculator", roles: staff },
  { href: "/campanas", label: "Campañas", icon: "Megaphone", roles: staff },
  { href: "/tareas", label: "Reuniones y tareas", icon: "ListChecks", roles: staff },
  { href: "/benchmarks", label: "Benchmarks", icon: "Swords", roles: ["admin", "equipo", "cliente"] },
  { href: "/configuracion", label: "Configuración", icon: "Settings", roles: ["admin"] },
];

export const navSoon: NavItem[] = [
  { href: "/proximamente/guiones", label: "Guiones creativos", icon: "Clapperboard", roles: staff, soon: true },
  { href: "/proximamente/contratos", label: "Contratos y onboarding", icon: "FileSignature", roles: ["admin"], soon: true },
  { href: "/proximamente/crm", label: "CRM y propuestas", icon: "Handshake", roles: ["admin"], soon: true },
  { href: "/proximamente/mapa", label: "Mapa de clientes", icon: "Map", roles: ["admin"], soon: true },
  { href: "/proximamente/calendario", label: "Calendario y publicaciones", icon: "CalendarDays", roles: staff, soon: true },
];
