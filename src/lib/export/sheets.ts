import "server-only";
import { getBudgetView, getScenarios, getSimBrands, getTaskBoard, WEEKS } from "../data/modules";
import { getVisibleClients } from "../data/queries";
import { allUsers } from "../data/work-store";
import type { Filters } from "../filters";
import type { User } from "../types";
import type { Sheet } from "./tabular";

// Tablas que se exportan desde Presupuestos, Simulador y Tareas. Usan las
// mismas consultas que las pantallas, así que respetan el filtro activo y los
// clientes que puede ver cada usuario.

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const paceText = { ok: "En ritmo", amarillo: "Desvío leve", rojo: "Desvío fuerte" } as const;
const statusText = { pendiente: "Pendiente", en_curso: "En curso", hecho: "Hecho" } as const;
const recText = { semanal: "Cada semana", quincenal: "Cada 2 semanas", mensual: "Cada mes" } as const;

/** Nombre corto para los archivos: "presupuestos-grupo-suplementos-2026-11". */
export function exportName(user: User, f: Filters, what: string) {
  const client = f.cliente ? getVisibleClients(user).find((c) => c.id === f.cliente)?.name : undefined;
  return [what, client ?? "todos-los-clientes"].join(" ").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function budgetSheets(user: User, f: Filters): Promise<Sheet[]> {
  const v = await getBudgetView(user, f);
  const cur = v.currency;
  const budgets: Sheet = {
    name: "Presupuestos noviembre",
    columns: [
      "Cliente",
      "Marca",
      "Moneda de la marca",
      "Presupuesto nov. (moneda de la marca)",
      `Presupuesto nov. (${cur})`,
      `Invertido al ${v.elapsedDays}/11 (${cur})`,
      "% consumido",
      "% esperado a hoy",
      "Ritmo",
      "Desvío vs. esperado (%)",
      `Cierre proyectado (${cur})`,
      `Saldo (${cur})`,
      `Por día para cerrar (${cur})`,
      "Presupuesto dic. (moneda de la marca)",
      `Presupuesto dic. (${cur})`,
      `Octubre presupuesto (${cur})`,
      `Octubre invertido (${cur})`,
    ],
    rows: v.rows.map((r) => [
      r.pace.clientName,
      r.pace.brandName,
      r.current.currency,
      round(r.current.amount),
      round(r.pace.budget),
      round(r.pace.spent),
      r.pace.budget > 0 ? round((r.pace.spent / r.pace.budget) * 100, 1) : null,
      round((v.elapsedDays / v.daysInMonth) * 100, 1),
      paceText[r.pace.status],
      round(r.pace.deviation * 100, 1),
      round(r.pace.projectedClose),
      round(r.remaining),
      round(r.dailyToClose),
      r.next ? round(r.next.amount) : null,
      round(r.nextDisplay),
      round(r.prevBudget),
      round(r.prevSpent),
    ]),
  };
  if (v.rows.length > 1) {
    const t = v.totals;
    budgets.rows.push(["Total", "", "", null, round(t.budget), round(t.spent), t.budget > 0 ? round((t.spent / t.budget) * 100, 1) : null, null, "", null, round(t.projected), round(t.budget - t.spent), null, null, round(t.next), round(t.prevBudget), round(t.prevSpent)]);
  }
  const weekly: Sheet = {
    name: "Plan semanal",
    columns: ["Cliente", "Marca", ...WEEKS.flatMap((w) => [`${w.label} nov. planificado (${cur})`, `${w.label} nov. invertido (${cur})`])],
    rows: v.rows.map((r) => [r.pace.clientName, r.pace.brandName, ...r.weeks.flatMap((w) => [round(w.plan), round(w.spent)])]),
  };
  const log: Sheet = {
    name: "Cambios",
    columns: ["Fecha", "Quién", "Cliente", "Marca", "Mes", "Moneda", "Antes", "Después", "Motivo"],
    rows: v.log.map((l) => [l.at.replace("T", " ").slice(0, 16), userLabel(l.by), l.client, l.brand, l.month, l.currency, l.from, l.to, l.note]),
  };
  return [budgets, weekly, scenarioSheet(user, f), log];
}

function userLabel(id: string) {
  return allUsers().find((u) => u.id === id)?.name ?? id;
}

export function scenarioSheet(user: User, f: Filters): Sheet {
  const rows = getScenarios(user, getSimBrands(user, f));
  return {
    name: "Escenarios",
    columns: [
      "Escenario",
      "Cliente",
      "Marca",
      "Moneda",
      "Inversión",
      "Días",
      "Resultado",
      "Resultados esperados",
      "Resultados (bajo)",
      "Resultados (alto)",
      "Costo por resultado esperado",
      "ROAS esperado",
      "Ingresos esperados",
      "Creado por",
      "Última edición",
    ],
    rows: rows.map(({ scenario: s, brand: b, sim, author }) => {
      const has = b.baseline.results > 0;
      return [
        s.name,
        b.clientName,
        b.brandName,
        s.currency,
        round(s.amount),
        s.days,
        b.resultLabel,
        has ? Math.round(sim.results.expected) : null,
        has ? Math.round(sim.results.low) : null,
        has ? Math.round(sim.results.high) : null,
        sim.cpr.expected > 0 ? round(sim.cpr.expected) : null,
        sim.roas.expected > 0 ? round(sim.roas.expected) : null,
        sim.revenue.expected > 0 ? round(sim.revenue.expected) : null,
        author,
        s.updatedAt.replace("T", " ").slice(0, 16),
      ];
    }),
  };
}

export function taskSheets(user: User, f: Filters): Sheet[] {
  const { tasks, meetings } = getTaskBoard(user, f);
  return [
    {
      name: "Tareas",
      columns: ["Tarea", "Cliente", "Área", "Responsable", "Vence", "Estado", "Vencida", "Se repite", "Reunión de origen"],
      rows: tasks.map((t) => [t.title, t.clientName, t.area, t.assigneeName, t.due, statusText[t.status], t.overdue ? "Sí" : "No", t.recurrence ? recText[t.recurrence] : "", t.meetingTitle ?? ""]),
    },
    {
      name: "Reuniones",
      columns: ["Fecha", "Cliente", "Reunión", "Duración (min)", "Participantes", "Resumen", "Tareas abiertas", "Tareas hechas"],
      rows: meetings.map((m) => [
        m.date,
        m.clientName,
        m.title,
        m.durationMin ?? null,
        (m.attendees ?? []).join(", "),
        m.summary ?? "",
        m.tasks.filter((t) => t.status !== "hecho").length,
        m.tasks.filter((t) => t.status === "hecho").length,
      ]),
    },
  ];
}
