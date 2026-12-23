import { requireSuperAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

/** CSV exports for super admins (each one is logged): consented marketing contacts, or the singles waitlist. Never faith. */
export async function GET(request: Request) {
  await requireSuperAdmin();
  const list = new URL(request.url).searchParams.get("list");
  const db = await createClient();
  const { data, error } =
    list === "waitlist" ? await db.rpc("admin_waitlist") : await db.rpc("admin_marketing_list");
  if (error) return new Response("Couldn't export.", { status: 500 });
  const rows = (data ?? []) as Record<string, unknown>[];
  const headers =
    list === "waitlist"
      ? ["email", "consent_at", "source"]
      : ["email", "display_name", "country", "stage", "opted_in_at", "signed_up_at"];
  const csv = [headers, ...rows.map((r) => headers.map((h) => r[h]))]
    .map((r) => r.map(cell).join(","))
    .join("\r\n");
  const name = `${list === "waitlist" ? "waitlist" : "marketing"}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Quotes a CSV cell and defuses formulas (=, +, -, @) for spreadsheet apps. */
function cell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
