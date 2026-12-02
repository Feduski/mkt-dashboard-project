"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { editableBudget } from "@/lib/data/modules";
import { setBudgetAmount } from "@/lib/data/work-store";

/** Guarda los montos editados de la planilla (campos amt_<idPresupuesto>). */
export async function saveBudgets(qs: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const note = String(formData.get("note") ?? "").trim();
  for (const [key, raw] of formData.entries()) {
    if (!key.startsWith("amt_")) continue;
    const b = editableBudget(user, key.slice(4));
    if (!b) continue;
    const amount = Number(String(raw).trim().replace(",", "."));
    if (String(raw).trim() === "" || !Number.isFinite(amount)) continue;
    setBudgetAmount(b.id, Math.round(amount * 100) / 100, note, user.id);
  }
  revalidatePath("/", "layout");
  redirect(`/presupuestos${qs}`);
}
