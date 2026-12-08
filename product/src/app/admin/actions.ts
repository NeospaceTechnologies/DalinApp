"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { back } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

export async function extendTrial(coupleId: string, fd: FormData) {
  await requireAdmin();
  const days = z.coerce.number().int().min(1).max(60).safeParse(fd.get("days"));
  const q = String(fd.get("q") ?? "");
  const path = `/admin${q ? `?q=${encodeURIComponent(q)}` : ""}`;
  if (!days.success) back(path, "Choose 1 to 60 days.");
  const db = await createClient();
  const { data, error } = await db.rpc("admin_extend_trial", {
    p_couple: z.uuid().parse(coupleId),
    p_days: days.data,
  });
  if (error) back(path, "Couldn't extend the trial.");
  back(
    path,
    data
      ? `Trial now ends ${new Date(data as string).toUTCString()}.`
      : "That couple is paying; nothing changed.",
    "ok",
  );
}
