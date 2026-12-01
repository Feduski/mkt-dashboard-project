"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getClient } from "@/lib/data/queries";
import { brands } from "@/lib/data/seed";
import { allScenarios, deleteScenario, upsertScenario } from "@/lib/data/work-store";
import type { Currency } from "@/lib/types";

export async function saveScenario(qs: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const brand = brands.find((b) => b.id === String(formData.get("brandId")));
  if (!brand || !getClient(user, brand.clientId)) redirect(`/simulador${qs}`);
  const amount = Number(formData.get("amount"));
  const days = Math.round(Number(formData.get("days")));
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(days) || days < 1) redirect(`/simulador${qs}`);
  const asNew = formData.get("asNew") === "1";
  const rawId = String(formData.get("id") ?? "");
  const existing = !asNew && rawId ? allScenarios().find((s) => s.id === rawId && getClient(user, s.clientId)) : undefined;
  const id = upsertScenario({
    id: existing?.id,
    clientId: brand.clientId,
    brandId: brand.id,
    name: String(formData.get("name") ?? "").trim() || `${brand.name} · escenario`,
    amount,
    currency: (formData.get("currency") === "USD" ? "USD" : "ARS") as Currency,
    days: Math.min(days, 366),
    createdBy: user.id,
  });
  revalidatePath("/simulador");
  const sep = qs ? `${qs}&` : "?";
  redirect(`/simulador${sep}escenario=${id}`);
}

export async function removeScenario(id: string, qs: string) {
  const user = await requireRole("admin", "equipo");
  const s = allScenarios().find((x) => x.id === id);
  if (s && getClient(user, s.clientId)) deleteScenario(id);
  revalidatePath("/simulador");
  redirect(`/simulador${qs}`);
}
