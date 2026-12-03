"use client";

import { useEffect } from "react";
import { ArrowLeft, Download } from "lucide-react";

/** Barra de la vista de descarga: abre el diálogo de impresión para guardar el PDF. */
export function PrintToolbar({ backHref, auto, backLabel = "Volver al reporte" }: { backHref: string; auto: boolean; backLabel?: string }) {
  useEffect(() => {
    if (!auto) return;
    // Espera a que carguen las fuentes para que el PDF salga con el formato final.
    const t = setTimeout(() => document.fonts.ready.then(() => window.print()), 400);
    return () => clearTimeout(t);
  }, [auto]);

  return (
    <div className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <a href={backHref} className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          <ArrowLeft className="size-4" /> {backLabel}
        </a>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-muted-foreground sm:inline">En el diálogo elegí “Guardar como PDF”.</span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Download className="size-4" /> Descargar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
