"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getClient } from "@/lib/data/queries";
import { staffUsers, taskInScope } from "@/lib/data/modules";
import { addMeeting, addTask, allMeetings, deleteTask, spawnNextOccurrence, updateTask } from "@/lib/data/work-store";
import type { Area, Recurrence, TaskStatus } from "@/lib/types";

const AREAS: Area[] = ["Trafficker", "Creativo", "Comercial"];
const STATUSES: TaskStatus[] = ["pendiente", "en_curso", "hecho"];

function area(v: FormDataEntryValue | null): Area {
  return AREAS.includes(v as Area) ? (v as Area) : "Trafficker";
}

const RECURRENCES: Recurrence[] = ["semanal", "quincenal", "mensual"];

function recurrence(v: FormDataEntryValue | null): Recurrence | undefined {
  return RECURRENCES.includes(v as Recurrence) ? (v as Recurrence) : undefined;
}

function assignee(v: FormDataEntryValue | null) {
  const id = String(v ?? "");
  return staffUsers().some((u) => u.id === id) ? id : "";
}

function date(v: FormDataEntryValue | null, fallback: string) {
  const s = String(v ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : fallback;
}

function done(back: string): never {
  revalidatePath("/", "layout");
  redirect(back);
}

export async function createTask(back: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const clientId = String(formData.get("clientId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!title || !getClient(user, clientId)) done(back);
  const meetingId = String(formData.get("meetingId") ?? "");
  const meeting = allMeetings().find((m) => m.id === meetingId && m.clientId === clientId);
  addTask({
    clientId,
    meetingId: meeting?.id,
    title,
    area: area(formData.get("area")),
    assigneeId: assignee(formData.get("assigneeId")) || user.id,
    due: date(formData.get("due"), "2026-12-07"),
    status: "pendiente",
    recurrence: recurrence(formData.get("recurrence")),
  });
  done(back);
}

export async function editTask(id: string, back: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const t = taskInScope(user, id);
  if (!t) done(back);
  const status = String(formData.get("status"));
  updateTask(id, {
    title: String(formData.get("title") ?? "").trim() || t.title,
    area: area(formData.get("area")),
    assigneeId: assignee(formData.get("assigneeId")) || t.assigneeId,
    due: date(formData.get("due"), t.due),
    status: STATUSES.includes(status as TaskStatus) ? (status as TaskStatus) : t.status,
    recurrence: recurrence(formData.get("recurrence")),
  });
  spawnNextOccurrence(id);
  done(back);
}

export async function moveTask(id: string, status: TaskStatus, back: string) {
  const user = await requireRole("admin", "equipo");
  if (taskInScope(user, id) && STATUSES.includes(status)) {
    updateTask(id, { status });
    spawnNextOccurrence(id);
  }
  done(back);
}

export async function removeTask(id: string, back: string) {
  const user = await requireRole("admin", "equipo");
  if (taskInScope(user, id)) deleteTask(id);
  done(back);
}

/** Carga una reunión (en la versión real llega sola desde Fathom) y crea una tarea por cada pendiente. */
export async function importMeeting(back: string, formData: FormData) {
  const user = await requireRole("admin", "equipo");
  const clientId = String(formData.get("clientId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!title || !getClient(user, clientId)) done(back);
  const meetingDate = date(formData.get("date"), "2026-11-30");
  const meetingId = addMeeting({
    clientId,
    date: meetingDate,
    title,
    summary: String(formData.get("summary") ?? "").trim() || undefined,
  });
  const lines = String(formData.get("pending") ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(Boolean);
  for (const l of lines) {
    addTask({
      clientId,
      meetingId,
      title: l,
      area: area(formData.get("area")),
      assigneeId: assignee(formData.get("assigneeId")) || user.id,
      due: date(formData.get("due"), "2026-12-07"),
      status: "pendiente",
    });
  }
  done(back);
}
