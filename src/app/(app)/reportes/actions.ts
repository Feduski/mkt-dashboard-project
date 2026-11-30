"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getClient } from "@/lib/data/queries";
import { getEntry, KPI_KEYS, REPORT_SECTIONS, saveEdits, setStatus, type KpiOverride, type SectionId } from "@/lib/data/report-store";
import type { ReportStatus } from "@/lib/types";

async function authorize(id: string) {
  const user = await requireRole("admin", "equipo");
  const entry = getEntry(id);
  if (!entry || !getClient(user, entry.report.clientId)) redirect("/reportes");
  return user;
}

export async function saveReport(id: string, qs: string, formData: FormData) {
  const user = await authorize(id);
  const hidden = REPORT_SECTIONS.map((s) => s.id).filter((s) => formData.get(`show_${s}`) !== "on") as SectionId[];
  const overrides: Record<string, KpiOverride> = {};
  for (const k of KPI_KEYS) {
    const value = String(formData.get(`ov_${k}`) ?? "").trim();
    if (value) overrides[k] = { value, note: String(formData.get(`ovnote_${k}`) ?? "").trim() };
  }
  saveEdits(
    id,
    {
      intro: String(formData.get("intro") ?? "").replace(/\r\n/g, "\n").trim(),
      conclusions: String(formData.get("conclusions") ?? "").replace(/\r\n/g, "\n").trim(),
      hidden,
      overrides,
    },
    user.id,
  );
  revalidatePath("/", "layout");
  redirect(`/reportes/${id}${qs}`);
}

export async function changeStatus(id: string, status: ReportStatus) {
  const user = await authorize(id);
  setStatus(id, status, user.id);
  revalidatePath("/", "layout");
}
