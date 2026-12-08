"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { MONEY_KINDS } from "@/lib/constants";
import { back, dbMessage, money, optionalMoney, optionalText, parseForm, text } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

const month = z.string().regex(/^\d{4}-\d{2}-01$/);
const path = (m: string) => `/app/money?m=${m.slice(0, 7)}`;

const itemSchema = z.object({
  month,
  kind: z.enum(MONEY_KINDS.map((k) => k.value) as [string, ...string[]]),
  category: text("Category", 60),
  label: optionalText("Label", 160),
  planned: money("Planned"),
  actual: optionalMoney("Actual"),
});

export async function addMoneyItem(fd: FormData) {
  await requireWriter();
  const m = String(fd.get("month") ?? "");
  const i = parseForm(itemSchema, fd, path(month.safeParse(m).success ? m : "2000-01-01"));
  const db = await createClient();
  const { error } = await db.from("money_items").insert({
    month: i.month,
    kind: i.kind,
    category: i.category,
    label: i.label,
    planned: i.planned,
    actual: i.actual,
  });
  if (error) back(path(i.month), dbMessage(error, "Couldn't add it. Try again."));
  back(`${path(i.month)}#${i.kind}`);
}

export async function updateMoneyActual(id: string, m: string, fd: FormData) {
  await requireWriter();
  const a = parseForm(
    z.object({ actual: optionalMoney("Actual"), planned: money("Planned") }),
    fd,
    path(m),
  );
  const db = await createClient();
  const { error } = await db
    .from("money_items")
    .update({ actual: a.actual, planned: a.planned })
    .eq("id", z.uuid().parse(id));
  if (error) back(path(m), dbMessage(error, "Couldn't save it."));
  back(`${path(m)}#i-${id}`);
}

export async function deleteMoneyItem(id: string, m: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("money_items").delete().eq("id", z.uuid().parse(id));
  if (error) back(path(m), dbMessage(error, "Couldn't delete it."));
  back(path(m));
}

/** Copies the planned lines of `from` into `to` (actuals start empty). */
export async function copyMonth(from: string, to: string) {
  await requireWriter();
  month.parse(from);
  month.parse(to);
  const db = await createClient();
  const { data, error } = await db
    .from("money_items")
    .select("kind, category, label, planned")
    .eq("month", from);
  if (error) back(path(to), dbMessage(error, "Couldn't copy the plan."));
  if (!data?.length) back(path(to), "There's nothing in last month's plan to copy.");
  const res = await db.from("money_items").insert(data.map((r) => ({ ...r, month: to })));
  if (res.error) back(path(to), dbMessage(res.error, "Couldn't copy the plan."));
  back(path(to), "Last month's plan copied. Fill in the actual amounts as you go.", "ok");
}
