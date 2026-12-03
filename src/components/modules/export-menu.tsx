import { Download, FileSpreadsheet, FileText, Table2 } from "lucide-react";

export interface ExportItem {
  href: string;
  label: string;
  hint: string;
  kind: "pdf" | "xlsx" | "csv";
}

const icons = { pdf: FileText, xlsx: FileSpreadsheet, csv: Table2 };

/** Botón "Exportar" con las descargas disponibles del módulo (sin JavaScript: usa <details>). */
export function ExportMenu({ items }: { items: ExportItem[] }) {
  return (
    <details className="group relative">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-md border bg-card px-3 text-sm font-medium shadow-xs hover:bg-muted [&::-webkit-details-marker]:hidden">
        <Download className="size-4" /> Exportar
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-72 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg">
        {items.map((it) => {
          const Icon = icons[it.kind];
          return (
            <a
              key={it.href}
              href={it.href}
              target={it.kind === "pdf" ? "_blank" : undefined}
              rel={it.kind === "pdf" ? "noopener" : undefined}
              className="flex items-start gap-2.5 rounded-md px-2.5 py-2 hover:bg-muted"
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span>
                <span className="block text-sm font-medium">{it.label}</span>
                <span className="block text-xs text-muted-foreground">{it.hint}</span>
              </span>
            </a>
          );
        })}
      </div>
    </details>
  );
}

/** Agrega el formato al query string de los filtros. */
export function withFormat(qs: string, formato: string) {
  return `${qs ? `${qs}&` : "?"}formato=${formato}`;
}
