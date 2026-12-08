"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { MILESTONE_KINDS } from "@/lib/constants";
import { back, date, dbMessage, optionalText, parseForm, text, uuid } from "@/lib/forms";
import { pushSoon } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/story";

const milestoneSchema = z.object({
  id: uuid.optional().or(z.literal("").transform(() => undefined)),
  title: text("Title", 160),
  happenedOn: date("Date"),
  kind: z.enum(MILESTONE_KINDS.map((k) => k.value) as [string, ...string[]], "Pick a kind."),
  note: optionalText("Note", 2000),
});

export async function saveMilestone(fd: FormData) {
  await requireWriter();
  pushSoon();
  const m = parseForm(milestoneSchema, fd, PATH);
  const row = { title: m.title, happened_on: m.happenedOn, kind: m.kind, note: m.note };
  const db = await createClient();
  const { error } = m.id
    ? await db.from("milestones").update(row).eq("id", m.id)
    : await db.from("milestones").insert(row);
  if (error) back(PATH, dbMessage(error, "Couldn't save the moment. Try again."));
  back(`${PATH}`, m.id ? "Saved." : "Added to your story.", "ok");
}

export async function deleteMilestone(id: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("milestones").delete().eq("id", z.uuid().parse(id));
  if (error) back(PATH, dbMessage(error, "Couldn't delete it. Try again."));
  back(PATH, "Deleted.", "ok");
}
