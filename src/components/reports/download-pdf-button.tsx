import { Download } from "lucide-react";

/** Abre el reporte con el formato de entrega y el diálogo para guardarlo como PDF. */
export function DownloadPdfButton({ reportId }: { reportId: string }) {
  return (
    <a
      href={`/pdf/${reportId}`}
      target="_blank"
      rel="noopener"
      className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium shadow-xs hover:bg-muted"
    >
      <Download className="size-3.5" /> Descargar PDF
    </a>
  );
}
