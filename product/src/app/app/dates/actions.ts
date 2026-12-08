"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { DATE_CATEGORIES, DATE_IDEA_LIBRARY } from "@/lib/constants";
import { todayInDiary } from "@/lib/format";
import { back, dbMessage, optionalDate, optionalText, parseForm, text } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/dates";
const category = z.enum(DATE_CATEGORIES.map((c) => c.value) as [string, ...string[]]);

const ideaSchema = z.object({
  title: text("Idea", 160),
  category: category.catch("other"),
  note: optionalText("Note", 1000),
  plannedFor: optionalDate,
});

export async function addIdea(fd: FormData) {
  await requireWriter();
  const i = parseForm(ideaSchema, fd, PATH);
  const db = await createClient();
  const { error } = await db.from("date_ideas").insert({
    title: i.title,
    category: i.category,
    note: i.note,
    planned_for: i.plannedFor,
  });
  if (error) back(PATH, dbMessage(error, "Couldn't add the idea. Try again."));
  back(PATH, "Added.", "ok");
}

/** Adds one of the built-in ideas. */
export async function addLibraryIdea(index: number) {
  await requireWriter();
  const idea = DATE_IDEA_LIBRARY[index];
  if (!idea) back(PATH);
  const db = await createClient();
  const { error } = await db
    .from("date_ideas")
    .insert({ title: idea.title, category: idea.category });
  if (error) back(PATH, dbMessage(error, "Couldn't add the idea. Try again."));
  back(PATH, "Added to your list.", "ok");
}

const planSchema = z.object({ plannedFor: optionalDate });

export async function planIdea(id: string, fd: FormData) {
  await requireWriter();
  const p = parseForm(planSchema, fd, PATH);
  const db = await createClient();
  const { error } = await db
    .from("date_ideas")
    .update({ planned_for: p.plannedFor })
    .eq("id", z.uuid().parse(id));
  if (error) back(PATH, dbMessage(error, "Couldn't save the date. Try again."));
  back(PATH);
}

export async function markIdeaDone(id: string, done: boolean) {
  const me = await requireWriter();
  const db = await createClient();
  const { error } = await db
    .from("date_ideas")
    .update({ done_on: done ? todayInDiary(me.timeZone) : null })
    .eq("id", z.uuid().parse(id));
  if (error) back(PATH, dbMessage(error, "Couldn't update it. Try again."));
  back(PATH, done ? "Lovely. Marked as done." : undefined, "ok");
}

export async function deleteIdea(id: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("date_ideas").delete().eq("id", z.uuid().parse(id));
  if (error) back(PATH, dbMessage(error, "Couldn't delete it. Try again."));
  back(PATH, "Deleted.", "ok");
}
