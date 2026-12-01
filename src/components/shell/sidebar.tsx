"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Building2,
  Calculator,
  CalendarDays,
  Clapperboard,
  FileBarChart,
  FileSignature,
  Handshake,
  Home,
  LayoutDashboard,
  ListChecks,
  Map,
  Megaphone,
  Settings,
  Swords,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { NavItem } from "@/lib/nav";
import { FILTER_KEYS } from "@/lib/filters";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  Building2,
  Calculator,
  CalendarDays,
  Clapperboard,
  FileBarChart,
  FileSignature,
  Handshake,
  Home,
  LayoutDashboard,
  ListChecks,
  Map,
  Megaphone,
  Settings,
  Swords,
  Wallet,
};

export function Sidebar({ main, soon, brand, onNavigate }: { main: NavItem[]; soon: NavItem[]; brand: { name: string; subtitle: string; color?: string }; onNavigate?: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();

  // Los filtros activos viajan con cada link: cambiar de módulo no los pierde.
  const keep = new URLSearchParams();
  for (const k of FILTER_KEYS) {
    const v = params.get(k);
    if (v) keep.set(k, v);
  }
  const qs = keep.toString() ? `?${keep.toString()}` : "";

  const item = (it: NavItem) => {
    const Icon = icons[it.icon] ?? LayoutDashboard;
    const active = pathname === it.href || pathname.startsWith(`${it.href}/`);
    return (
      <li key={it.href}>
        <Link
          href={it.soon ? it.href : `${it.href}${qs}`}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
            active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-white",
            it.soon && !active && "text-sidebar-muted",
          )}
        >
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{it.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-5">
      <div className="flex items-center gap-2.5 px-2">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground" style={brand.color ? { background: brand.color } : undefined}>{brand.name[0]}</div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">{brand.name}</div>
          <div className="text-[11px] text-sidebar-muted">{brand.subtitle}</div>
        </div>
      </div>
      <ul className="space-y-0.5">{main.map(item)}</ul>
      {soon.length > 0 && (
        <div>
          <div className="mb-1.5 px-3 text-[11px] font-medium tracking-wide text-sidebar-muted uppercase">Próximamente</div>
          <ul className="space-y-0.5">{soon.map(item)}</ul>
        </div>
      )}
    </nav>
  );
}
