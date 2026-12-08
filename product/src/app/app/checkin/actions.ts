"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { CHECKIN_AREAS } from "@/lib/constants";
import { todayInDiary } from "@/lib/format";
import { back, dbMessage, optionalText, parseForm } from "@/lib/forms";
import { pushSoon } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/checkin";

const score = z.coerce.number().int().min(1, "Score every area.").max(5);
const checkinSchema = z.object({
  ...Object.fromEntries(CHECKIN_AREAS.map((a) => [a.key, score])),
  gratefulFor: optionalText("Grateful for", 1000),
  need: optionalText("What you need", 1000),
});

/** Saves (or updates) my check-in for the current month. */
export async function saveCheckin(fd: FormData) {
  const me = await requireWriter();
  pushSoon();
  const c = parseForm(checkinSchema, fd, PATH) as Record<string, unknown> & {
    gratefulFor: string | null;
    need: string | null;
  };
  const month = `${todayInDiary(me.timeZone).slice(0, 7)}-01`;
  const scores = Object.fromEntries(CHECKIN_AREAS.map((a) => [a.key, c[a.key] as number]));
  const db = await createClient();
  const updated = await db
    .from("checkins")
    .update({ scores, grateful_for: c.gratefulFor, need: c.need })
    .eq("month", month)
    .eq("profile_id", me.id)
    .select("month");
  const { error } =
    updated.error || updated.data?.length
      ? updated
      : await db
          .from("checkins")
          .insert({ month, scores, grateful_for: c.gratefulFor, need: c.need });
  if (error) back(PATH, dbMessage(error, "Couldn't save your check-in. Try again."));
  back(PATH, "Thank you. Your check-in is saved.", "ok");
}
