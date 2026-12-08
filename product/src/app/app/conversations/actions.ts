"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { CONVERSATIONS } from "@/lib/constants";
import { todayInDiary } from "@/lib/format";
import { back, dbMessage, parseForm, text } from "@/lib/forms";
import { pushSoon } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/conversations";
const topic = z.enum(CONVERSATIONS.map((c) => c.topic) as [string, ...string[]]);

const answerSchema = z.object({ topic, answer: text("Your answer", 3000) });

/** Saves my answer to a topic (one per person; RLS shows the partner's once I've answered). */
export async function saveAnswer(fd: FormData) {
  const me = await requireWriter();
  pushSoon();
  const path = `${PATH}?open=${String(fd.get("topic") ?? "")}#${String(fd.get("topic") ?? "")}`;
  const a = parseForm(answerSchema, fd, path);
  const db = await createClient();
  // Update first (only `answer` may change), insert when there was nothing to update.
  const updated = await db
    .from("conversation_answers")
    .update({ answer: a.answer })
    .eq("topic", a.topic)
    .eq("profile_id", me.id)
    .select("topic");
  const { error } =
    updated.error || updated.data?.length
      ? updated
      : await db.from("conversation_answers").insert({ topic: a.topic, answer: a.answer });
  if (error) back(path, dbMessage(error, "Couldn't save your answer. Try again."));
  back(path, "Answer saved.", "ok");
}

/** Marks a topic as talked through today, or clears it. */
export async function setDiscussed(topicKey: string, discussed: boolean) {
  const me = await requireWriter();
  const t = topic.parse(topicKey);
  const path = `${PATH}?open=${t}#${t}`;
  const db = await createClient();
  let error;
  if (discussed) {
    const today = todayInDiary(me.timeZone);
    const updated = await db
      .from("conversation_status")
      .update({ discussed_on: today })
      .eq("topic", t)
      .select("topic");
    error =
      updated.error ??
      (updated.data?.length
        ? null
        : (await db.from("conversation_status").insert({ topic: t, discussed_on: today })).error);
  } else {
    error = (await db.from("conversation_status").delete().eq("topic", t)).error;
  }
  if (error) back(path, dbMessage(error, "Couldn't update it. Try again."));
  back(path);
}
