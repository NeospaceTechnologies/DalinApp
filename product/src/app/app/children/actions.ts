"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { back, date, dbMessage, optionalDate, optionalText, parseForm, text } from "@/lib/forms";
import { pushSoon } from "@/lib/push";
import { createClient } from "@/lib/supabase/server";

const PATH = "/app/children";
const id = (v: string) => z.uuid().parse(v);

const childSchema = z
  .object({
    id: z.string().optional(),
    name: text("Name", 80),
    birthDate: optionalDate,
    dueDate: optionalDate,
    note: optionalText("Note", 1000),
  })
  .refine((c) => c.birthDate || c.dueDate, "Add a birth date, or a due date if you're expecting.");

export async function saveChild(fd: FormData) {
  await requireWriter();
  const editId = z.uuid().safeParse(fd.get("id")).data;
  const path = editId ? `${PATH}/${editId}` : PATH;
  const c = parseForm(childSchema, fd, path);
  const row = {
    name: c.name,
    birth_date: c.birthDate,
    due_date: c.birthDate ? null : c.dueDate,
    note: c.note,
  };
  const db = await createClient();
  const res = editId
    ? await db.from("children").update(row).eq("id", editId).select("id")
    : await db.from("children").insert(row).select("id");
  if (res.error) back(path, dbMessage(res.error, "Couldn't save. Try again."));
  back(`${PATH}/${res.data?.[0]?.id ?? ""}`, "Saved.", "ok");
}

export async function deleteChild(childId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("children").delete().eq("id", id(childId));
  if (error) back(`${PATH}/${childId}`, dbMessage(error, "Couldn't delete. Try again."));
  back(PATH, "Deleted.", "ok");
}

const momentSchema = z.object({
  kind: z.enum(["milestone", "letter"]),
  title: text("Title", 160),
  body: optionalText("Text", 5000),
  happenedOn: date("Date"),
  openOn: optionalDate,
});

export async function addChildMoment(childId: string, fd: FormData) {
  await requireWriter();
  pushSoon();
  const path = `${PATH}/${childId}`;
  const m = parseForm(momentSchema, fd, path);
  const db = await createClient();
  const { error } = await db.from("child_moments").insert({
    child_id: id(childId),
    kind: m.kind,
    title: m.title,
    body: m.body,
    happened_on: m.happenedOn,
    open_on: m.kind === "letter" ? m.openOn : null,
  });
  if (error) back(path, dbMessage(error, "Couldn't save. Try again."));
  back(path, m.kind === "letter" ? "Letter saved." : "Moment saved.", "ok");
}

export async function deleteChildMoment(childId: string, momentId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("child_moments").delete().eq("id", id(momentId));
  if (error) back(`${PATH}/${childId}`, dbMessage(error, "Couldn't delete. Try again."));
  back(`${PATH}/${childId}`, "Deleted.", "ok");
}
