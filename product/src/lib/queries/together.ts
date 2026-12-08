import "server-only";
import { addYears, differenceInCalendarDays, format, parseISO } from "date-fns";
import type {
  ConversationTopic,
  DateCategory,
  ImportantDateKind,
  MilestoneKind,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export type Milestone = {
  id: string;
  title: string;
  happenedOn: string;
  kind: MilestoneKind;
  note: string | null;
};

export async function listMilestones(): Promise<Milestone[]> {
  const db = await createClient();
  const { data, error } = await db
    .from("milestones")
    .select("id, title, happened_on, kind, note")
    .order("happened_on")
    .order("created_at");
  if (error) throw new Error(`Couldn't load milestones: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    happenedOn: r.happened_on,
    kind: r.kind,
    note: r.note,
  }));
}

export type ImportantDate = {
  id: string;
  title: string;
  kind: ImportantDateKind;
  onDate: string;
};

export async function listImportantDates(): Promise<ImportantDate[]> {
  const db = await createClient();
  const { data, error } = await db
    .from("important_dates")
    .select("id, title, kind, on_date")
    .order("title");
  if (error) throw new Error(`Couldn't load dates: ${error.message}`);
  return (data ?? []).map((r) => ({ id: r.id, title: r.title, kind: r.kind, onDate: r.on_date }));
}

export type Upcoming = {
  key: string;
  title: string;
  kind: ImportantDateKind;
  /** The next time it comes round (today counts). */
  next: string;
  inDays: number;
  /** Years since the first one, on `next` (age, years married …); null for the first time. */
  years: number | null;
};

/** Next occurrence of a yearly date on or after `today` (29 Feb falls on 28 Feb in other years). */
export function nextYearly(onDate: string, today: string) {
  const first = parseISO(onDate);
  const now = parseISO(today);
  let years = Math.max(0, now.getFullYear() - first.getFullYear());
  let next = addYears(first, years);
  if (differenceInCalendarDays(next, now) < 0) next = addYears(first, ++years);
  return { next: format(next, "yyyy-MM-dd"), inDays: differenceInCalendarDays(next, now), years };
}

/** Birthdays, anniversaries and other yearly dates in the next `days` days, soonest first. */
export function upcomingDates(
  dates: ImportantDate[],
  today: string,
  days = 30,
  extra: { title: string; kind: ImportantDateKind; onDate: string }[] = [],
): Upcoming[] {
  return [
    ...dates.map((d) => ({ key: d.id, ...d })),
    ...extra.map((d, i) => ({ key: `extra-${i}`, ...d })),
  ]
    .filter((d) => d.onDate <= today || d.onDate.slice(0, 4) === today.slice(0, 4))
    .map((d) => {
      const { next, inDays, years } = nextYearly(d.onDate, today);
      return { key: d.key, title: d.title, kind: d.kind, next, inDays, years: years || null };
    })
    .filter((d) => d.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays);
}

export type ConversationState = {
  topic: ConversationTopic;
  mine: string | null;
  /** Only visible once I've answered (RLS); `partnerAnswered` says whether they have. */
  partner: string | null;
  partnerAnswered: boolean;
  discussedOn: string | null;
};

export async function getConversations(
  meId: string,
): Promise<Map<string, Omit<ConversationState, "topic">>> {
  const db = await createClient();
  const [answers, status, progress] = await Promise.all([
    db.from("conversation_answers").select("topic, profile_id, answer"),
    db.from("conversation_status").select("topic, discussed_on"),
    db.rpc("conversation_progress"),
  ]);
  if (answers.error) throw new Error(`Couldn't load answers: ${answers.error.message}`);
  if (status.error) throw new Error(`Couldn't load conversations: ${status.error.message}`);
  const map = new Map<string, Omit<ConversationState, "topic">>();
  const get = (t: string) => {
    if (!map.has(t))
      map.set(t, { mine: null, partner: null, partnerAnswered: false, discussedOn: null });
    return map.get(t)!;
  };
  for (const a of answers.data ?? []) {
    const s = get(a.topic);
    if (a.profile_id === meId) s.mine = a.answer;
    else {
      s.partner = a.answer;
      s.partnerAnswered = true;
    }
  }
  // Topics the partner has answered, even when RLS still hides the answer from me.
  for (const p of (progress.data ?? []) as { topic: string; profile_id: string }[])
    if (p.profile_id !== meId) get(p.topic).partnerAnswered = true;
  for (const r of status.data ?? []) get(r.topic).discussedOn = r.discussed_on;
  return map;
}

export type DateIdea = {
  id: string;
  title: string;
  category: DateCategory;
  note: string | null;
  plannedFor: string | null;
  doneOn: string | null;
};

export async function listDateIdeas(): Promise<DateIdea[]> {
  const db = await createClient();
  const { data, error } = await db
    .from("date_ideas")
    .select("id, title, category, note, planned_for, done_on")
    .order("done_on", { ascending: false, nullsFirst: true })
    .order("planned_for", { nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load date ideas: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    note: r.note,
    plannedFor: r.planned_for,
    doneOn: r.done_on,
  }));
}
