import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * The admin console (migration 0007). `super` can do everything; `support` can read
 * reports, couples and people, and extend trials. Anyone else gets a 404, so the
 * console's existence isn't revealed. The database enforces the same rules.
 */
export type AdminRole = "super" | "support";

export const requireAdmin = cache(async () => {
  const profile = await requireUser("/admin");
  const db = await createClient();
  const { data } = await db.rpc("admin_role");
  if (data !== "super" && data !== "support") notFound();
  return { profile, role: data as AdminRole };
});

export async function requireSuperAdmin() {
  const admin = await requireAdmin();
  if (admin.role !== "super") notFound();
  return admin;
}
