"use client";

import { Suspense, useState } from "react";
import { LogOut, Menu } from "lucide-react";
import { Sidebar } from "./sidebar";
import { FilterBar, type FilterOptions } from "./filter-bar";
import type { NavItem } from "@/lib/nav";
import { logout } from "@/app/actions";
import { cn } from "@/lib/utils";

interface Props {
  main: NavItem[];
  soon: NavItem[];
  filters: FilterOptions;
  user: { name: string; title: string; roleLabel: string };
  brand: { name: string; subtitle: string; color?: string };
  children: React.ReactNode;
}

export function AppShell({ main, soon, filters, user, brand, children }: Props) {
  const [open, setOpen] = useState(false);
  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="min-h-screen">
      {/* Menú lateral: fijo en escritorio, cajón en pantallas chicas */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-60 bg-sidebar transition-transform lg:translate-x-0 print:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Suspense>
          <Sidebar main={main} soon={soon} brand={brand} onNavigate={() => setOpen(false)} />
        </Suspense>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="lg:pl-60 print:pl-0">
        <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur print:hidden">
          <div className="flex items-center gap-3 px-4 py-2.5 lg:px-6">
            <button
              type="button"
              className="rounded-md p-1.5 hover:bg-muted lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              <Suspense>
                <FilterBar {...filters} />
              </Suspense>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right leading-tight sm:block">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs text-muted-foreground">{user.roleLabel}</div>
              </div>
              <div className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {initials}
              </div>
              <form action={logout}>
                <button type="submit" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Cambiar de usuario">
                  <LogOut className="size-4" />
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="px-4 py-6 lg:px-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}
