import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/configuracion", label: "General", id: "general" },
  { href: "/configuracion/conexiones", label: "Conexiones", id: "conexiones" },
] as const;

export function ConfigTabs({ active, query = "" }: { active: (typeof TABS)[number]["id"]; query?: string }) {
  return (
    <div className="mb-5 flex gap-1 border-b">
      {TABS.map((t) => (
        <Link
          key={t.id}
          href={`${t.href}${t.id === "conexiones" ? query : ""}`}
          className={cn("-mb-px border-b-2 px-3 pb-2 text-sm", active === t.id ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
