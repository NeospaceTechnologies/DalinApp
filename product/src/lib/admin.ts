import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** The product owner's pages: signed in and listed in private.admins, else a 404. */
export const requireAdmin = cache(async () => {
  const profile = await requireUser("/admin");
  const db = await createClient();
  const { data } = await db.rpc("is_admin");
  if (data !== true) notFound();
  return profile;
});
