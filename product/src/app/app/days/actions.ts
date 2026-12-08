"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { IMPORTANT_DATE_KINDS } from "@/lib/constants";
import { back, date, dbMessage, parseForm, text } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/days";

const daySchema = z.object({
  id: z.string().optional(),
  title: text("Name", 120),
  kind: z.enum(IMPORTANT_DATE_KINDS.map((k) => k.value) as [string, ...string[]]).catch("other"),
  onDate: date("Date"),
});

export async function saveDay(fd: FormData) {
  await requireWriter();
  const d = parseForm(daySchema, fd, PATH);
  const row = { title: d.title, kind: d.kind, on_date: d.onDate };
  const db = await createClient();
  const id = d.id ? z.uuid().safeParse(d.id).data : undefined;
  const { error } = id
    ? await db.from("important_dates").update(row).eq("id", id)
    : await db.from("important_dates").insert(row);
  if (error) back(PATH, dbMessage(error, "Couldn't save the date. Try again."));
  back(PATH, "Saved.", "ok");
}

export async function deleteDay(id: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("important_dates").delete().eq("id", z.uuid().parse(id));
  if (error) back(PATH, dbMessage(error, "Couldn't delete it. Try again."));
  back(PATH, "Deleted.", "ok");
}
