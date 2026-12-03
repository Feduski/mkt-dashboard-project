import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getReportView, userName, type ReportView } from "@/lib/data/queries";
import { getBenchmarkDoc } from "@/lib/data/benchmark-content";
import { BenchmarkDocument } from "@/components/reports/doc/benchmark-document";
import { PerformanceDocument } from "@/components/reports/doc/performance-document";
import { PrintToolbar } from "./print-toolbar";

// Vista de descarga del reporte en el formato de entrega de la agencia.
// El navegador la guarda como PDF (A4, título arriba y "Página X de N" abajo).
// Respeta los mismos permisos que la vista del reporte: el cliente solo baja
// lo publicado de sus cuentas.

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

function docTitle(v: ReportView) {
  const r = v.report;
  if (r.type === "benchmark") return getBenchmarkDoc(v.client.id, v.client.name).title;
  const ch = v.channels.length > 1 ? "Meta + Google" : v.channels[0]?.platform === "google" ? "Google Ads" : "Meta Ads";
  return `Reporte ${r.type} de ${ch} — ${v.client.name}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await requireUser();
  const v = await getReportView(user, (await params).id);
  // El título del documento es el nombre con el que se guarda el PDF.
  return { title: v ? docTitle(v) : "Reporte" };
}

function cssString(s: string) {
  return `"${s.replace(/[\\"]/g, "\\$&").replace(/\s+/g, " ")}"`;
}

export default async function PdfPage({ params, searchParams }: Props) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const v = await getReportView(user, id);
  if (!v) notFound();
  const r = v.report;
  const author = userName(r.updatedBy);
  const title = docTitle(v);

  const pageCss = `
@page {
  size: A4;
  margin: 16mm 18mm 18mm;
  @top-left { content: ${cssString(title)}; font-family: system-ui, sans-serif; font-size: 7.5pt; color: #6b6a65; }
  @bottom-right { content: "Página " counter(page) " de " counter(pages); font-family: system-ui, sans-serif; font-size: 7.5pt; color: #6b6a65; }
}
@media print { html, body { background: #fff !important; } }`;

  return (
    <>
      <style>{pageCss}</style>
      <PrintToolbar backHref={`/reportes/${id}`} auto={sp.vista !== "1"} />
      <main className="min-h-screen bg-muted px-3 py-6 sm:py-10 print:min-h-0 print:bg-white print:p-0">
        <div className="doc-sheet">
          {r.type === "benchmark" ? (
            <BenchmarkDocument doc={getBenchmarkDoc(v.client.id, v.client.name)} date={r.periodStart} author={author} />
          ) : (
            <PerformanceDocument v={v} author={author} />
          )}
        </div>
      </main>
    </>
  );
}
