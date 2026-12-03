import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getBudgetView, getScenarios, getSimBrands } from "@/lib/data/modules";
import { getVisibleClients } from "@/lib/data/queries";
import { DEMO_TODAY } from "@/lib/data/seed";
import { parseFilters, withFilters } from "@/lib/filters";
import { BudgetDocument } from "@/components/reports/doc/budget-document";
import { PrintToolbar } from "../[id]/print-toolbar";

// Presupuestos y escenarios en el formato de entrega de la agencia, para
// guardar como PDF. Solo admin y equipo, y solo los clientes que cada uno ve.

type SP = Promise<Record<string, string | string[] | undefined>>;

async function scopeName(sp: SP) {
  const user = await requireRole("admin", "equipo");
  const f = parseFilters(await sp);
  const client = f.cliente ? getVisibleClients(user).find((c) => c.id === f.cliente) : undefined;
  return { user, f, scope: client?.name ?? (user.role === "admin" ? "Todos los clientes" : "Mis clientes") };
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { scope } = await scopeName(searchParams);
  return { title: `Presupuestos y escenarios — ${scope}` };
}

function cssString(s: string) {
  return `"${s.replace(/[\\"]/g, "\\$&").replace(/\s+/g, " ")}"`;
}

export default async function BudgetPdfPage({ searchParams }: { searchParams: SP }) {
  const { user, f, scope } = await scopeName(searchParams);
  const sp = await searchParams;
  const v = await getBudgetView(user, f);
  const scenarios = getScenarios(user, getSimBrands(user, f));
  const title = `Presupuestos y escenarios — ${scope}`;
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
      <PrintToolbar backHref={`/presupuestos${withFilters(f)}`} backLabel="Volver a presupuestos" auto={sp.vista !== "1"} />
      <main className="min-h-screen bg-muted px-3 py-6 sm:py-10 print:min-h-0 print:bg-white print:p-0">
        <div className="doc-sheet">
          <BudgetDocument v={v} scenarios={scenarios} scope={scope} author={user.name} date={DEMO_TODAY} />
        </div>
      </main>
    </>
  );
}
