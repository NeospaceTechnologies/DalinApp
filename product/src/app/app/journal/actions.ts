"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { todayInDiary } from "@/lib/format";
import { back, dbMessage, optionalText, parseForm, text } from "@/lib/forms";
import { pushSoon } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/journal";

const entrySchema = z.object({
  kind: z.enum(["gratitude", "prayer"]),
  body: text("Entry", 2000),
});

export async function addJournalEntry(fd: FormData) {
  await requireWriter();
  pushSoon();
  const e = parseForm(entrySchema, fd, PATH);
  const db = await createClient();
  const { error } = await db.from("journal_entries").insert({ kind: e.kind, body: e.body });
  if (error) back(PATH, dbMessage(error, "Couldn't save. Try again."));
  back(`${PATH}?show=${e.kind}`, "Saved.", "ok");
}

const answerSchema = z.object({ answerNote: optionalText("Note", 1000) });

/** Marks a prayer as answered today, with an optional note; or clears it. */
export async function markAnswered(id: string, answered: boolean, fd: FormData) {
  const me = await requireWriter();
  pushSoon();
  const a = parseForm(answerSchema, fd, PATH);
  const db = await createClient();
  const { error } = await db
    .from("journal_entries")
    .update(
      answered
        ? { answered_on: todayInDiary(me.timeZone), answer_note: a.answerNote }
        : { answered_on: null, answer_note: null },
    )
    .eq("id", z.uuid().parse(id))
    .eq("kind", "prayer");
  if (error) back(PATH, dbMessage(error, "Couldn't update it. Try again."));
  back(`${PATH}?show=prayer#j-${id}`, answered ? "Praise! Marked as answered." : undefined, "ok");
}

export async function deleteJournalEntry(id: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("journal_entries").delete().eq("id", z.uuid().parse(id));
  if (error) back(PATH, dbMessage(error, "Couldn't delete it."));
  back(PATH, "Deleted.", "ok");
}
