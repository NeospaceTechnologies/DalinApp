import "server-only";
import { requireStage } from "@/lib/auth";
import type { MoneyKind } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

// Children ------------------------------------------------------------------------------------------

export type Child = {
  id: string;
  name: string;
  birthDate: string | null;
  dueDate: string | null;
  note: string | null;
};

const toChild = (r: {
  id: string;
  name: string;
  birth_date: string | null;
  due_date: string | null;
  note: string | null;
}): Child => ({
  id: r.id,
  name: r.name,
  birthDate: r.birth_date,
  dueDate: r.due_date,
  note: r.note,
});

export async function listChildren(): Promise<Child[]> {
  await requireStage("married");
  const db = await createClient();
  const { data, error } = await db
    .from("children")
    .select("id, name, birth_date, due_date, note")
    .order("birth_date", { nullsFirst: false })
    .order("created_at");
  if (error) throw new Error(`Couldn't load children: ${error.message}`);
  return (data ?? []).map(toChild);
}

export async function getChild(id: string): Promise<Child | null> {
  await requireStage("married");
  const db = await createClient();
  const { data, error } = await db
    .from("children")
    .select("id, name, birth_date, due_date, note")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return data ? toChild(data) : null;
}

export type ChildMoment = {
  id: string;
  kind: "milestone" | "letter";
  title: string;
  body: string | null;
  happenedOn: string;
  openOn: string | null;
  authorId: string | null;
};

export async function listChildMoments(childId: string): Promise<ChildMoment[]> {
  await requireStage("married");
  const db = await createClient();
  const { data, error } = await db
    .from("child_moments")
    .select("id, kind, title, body, happened_on, open_on, author_id")
    .eq("child_id", childId)
    .order("happened_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load moments: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    happenedOn: r.happened_on,
    openOn: r.open_on,
    authorId: r.author_id,
  }));
}

// Journal -----------------------------------------------------------------------------------------------

export type JournalEntry = {
  id: string;
  kind: "gratitude" | "prayer";
  body: string;
  answeredOn: string | null;
  answerNote: string | null;
  authorId: string;
  createdAt: string;
};

export async function listJournal(kind?: "gratitude" | "prayer"): Promise<JournalEntry[]> {
  await requireStage("married");
  const db = await createClient();
  let q = db
    .from("journal_entries")
    .select("id, kind, body, answered_on, answer_note, author_id, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (kind) q = q.eq("kind", kind);
  const { data, error } = await q;
  if (error) throw new Error(`Couldn't load the journal: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind,
    body: r.body,
    answeredOn: r.answered_on,
    answerNote: r.answer_note,
    authorId: r.author_id,
    createdAt: r.created_at,
  }));
}

// Check-ins -------------------------------------------------------------------------------------------------

export type Checkin = {
  month: string;
  profileId: string;
  scores: Record<string, number>;
  gratefulFor: string | null;
  need: string | null;
};

/** Check-ins RLS lets me see: all of mine, and the partner's for months I've done too. */
export async function listCheckins(): Promise<Checkin[]> {
  await requireStage("married");
  const db = await createClient();
  const { data, error } = await db
    .from("checkins")
    .select("month, profile_id, scores, grateful_for, need")
    .order("month", { ascending: false })
    .limit(48);
  if (error) throw new Error(`Couldn't load check-ins: ${error.message}`);
  return (data ?? []).map((r) => ({
    month: r.month,
    profileId: r.profile_id,
    scores: (r.scores ?? {}) as Record<string, number>,
    gratefulFor: r.grateful_for,
    need: r.need,
  }));
}

/** Who has done this month's check-in (without their answers). */
export async function checkinDoneBy(month: string): Promise<string[]> {
  const db = await createClient();
  const { data } = await db.rpc("checkin_progress", { p_month: month });
  return ((data ?? []) as { profile_id: string }[]).map((r) => r.profile_id);
}

// Money ------------------------------------------------------------------------------------------------------

export type MoneyItem = {
  id: string;
  month: string;
  kind: MoneyKind;
  category: string;
  label: string | null;
  planned: number;
  actual: number | null;
};

export async function listMoney(month: string): Promise<MoneyItem[]> {
  await requireStage("married");
  const db = await createClient();
  const { data, error } = await db
    .from("money_items")
    .select("id, month, kind, category, label, planned, actual")
    .eq("month", month)
    .order("kind")
    .order("category")
    .order("created_at");
  if (error) throw new Error(`Couldn't load the money plan: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    month: r.month,
    kind: r.kind,
    category: r.category,
    label: r.label,
    planned: Number(r.planned),
    actual: r.actual === null ? null : Number(r.actual),
  }));
}
