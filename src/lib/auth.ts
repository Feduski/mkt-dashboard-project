import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { allUsers } from "./data/work-store";
import type { User } from "./types";

// Login de demo: se elige un usuario de ejemplo y se guarda en una cookie.
// En la versión real esto lo reemplaza Supabase Auth (mail + contraseña o Google)
// y los permisos se aplican también en la base con Row Level Security.

export const SESSION_COOKIE = "demo_user";

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value;
  return allUsers().find((u) => u.id === id) ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Corta el acceso a una página si el rol no está permitido. */
export async function requireRole(...roles: User["role"][]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(user.role === "cliente" ? "/inicio" : "/overview");
  return user;
}

export function homeFor(user: User) {
  return user.role === "cliente" ? "/inicio" : "/overview";
}
