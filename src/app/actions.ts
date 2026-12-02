"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/auth";
import { allUsers } from "@/lib/data/work-store";

export async function loginAs(formData: FormData) {
  const id = String(formData.get("userId") ?? "");
  const user = allUsers().find((u) => u.id === id);
  if (!user) redirect("/login");
  const store = await cookies();
  store.set(SESSION_COOKIE, user.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  redirect(user.role === "cliente" ? "/inicio" : "/overview");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
