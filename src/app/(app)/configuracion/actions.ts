"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { clients } from "@/lib/data/seed";
import { allAgencies, allUsers, deleteUser, dropPendingImport, getPendingImport, savePendingImport, setFxManual, updateAgency, upsertUser } from "@/lib/data/work-store";
import { parseBackup, restoreBackup, type Backup } from "@/lib/backup";
import type { Role } from "@/lib/types";

function done(): never {
  revalidatePath("/", "layout");
  redirect("/configuracion");
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function saveUser(formData: FormData) {
  await requireRole("admin");
  const id = str(formData, "id") || undefined;
  const role = (["admin", "equipo", "cliente"] as Role[]).find((r) => r === str(formData, "role")) ?? "equipo";
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  if (!name || !/^[^@\s]+@[^@\s]+$/.test(email)) done();
  if (allUsers().some((u) => u.email === email && u.id !== id)) done();
  const valid = new Set(clients.map((c) => c.id));
  const clientIds = role === "admin" ? [] : formData.getAll("clientIds").map(String).filter((c) => valid.has(c));
  const agencyId = role === "cliente" ? str(formData, "agencyId") : "";
  const agency = allAgencies().find((a) => a.id === agencyId && a.kind === "asociada");
  upsertUser({
    id,
    name,
    email,
    role,
    title: str(formData, "title") || (role === "admin" ? "Administrador" : role === "equipo" ? "Equipo" : agency ? "Agencia asociada" : "Cliente"),
    // Una agencia asociada ve todos sus clientes; si no, solo los marcados
    clientIds: agency ? clients.filter((c) => c.agencyId === agency.id).map((c) => c.id) : clientIds,
    agencyId: agency?.id,
  });
  done();
}

export async function removeUser(id: string) {
  const me = await requireRole("admin");
  if (id !== me.id) deleteUser(id);
  done();
}

export async function saveAgency(id: string, formData: FormData) {
  await requireRole("admin");
  const color = str(formData, "color");
  updateAgency(id, {
    name: str(formData, "name") || "Agencia",
    subtitle: str(formData, "subtitle"),
    color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#3b4fd8",
  });
  done();
}

export async function saveFx(formData: FormData) {
  await requireRole("admin");
  const manual = formData.get("mode") === "manual";
  const v = Number(str(formData, "value").replace(",", "."));
  setFxManual(manual && Number.isFinite(v) && v > 0 ? v : null);
  done();
}

// --- Backup ------------------------------------------------------------------

/** Sube un backup y lo deja en vista previa: todavía no reemplaza nada. */
export async function uploadBackup(formData: FormData) {
  const user = await requireRole("admin");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect("/configuracion?backup=vacio#backup");
  if (file.size > 4 * 1024 * 1024) redirect("/configuracion?backup=grande#backup");
  const parsed = parseBackup(await file.text());
  if ("error" in parsed) redirect(`/configuracion?backup=error&motivo=${encodeURIComponent(parsed.error)}#backup`);
  const id = savePendingImport({ by: user.id, source: file.name, rows: [parsed.backup], missing: [] });
  redirect(`/configuracion?restaurar=${id}#backup`);
}

/** Confirma la restauración del backup en vista previa. */
export async function confirmRestore(id: string) {
  const user = await requireRole("admin");
  const p = getPendingImport<Backup>(id, user.id);
  if (!p) redirect("/configuracion?backup=vencido#backup");
  restoreBackup(p.rows[0]);
  dropPendingImport(id);
  revalidatePath("/", "layout");
  redirect("/configuracion?backup=restaurado#backup");
}

export async function cancelRestore(id: string) {
  const user = await requireRole("admin");
  if (getPendingImport(id, user.id)) dropPendingImport(id);
  redirect("/configuracion#backup");
}
