import "server-only";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Wedding = {
  title: string;
  weddingDate: string | null;
  ceremonyTime: string | null;
  venue: string | null;
  venueAddress: string | null;
  receptionVenue: string | null;
  receptionAddress: string | null;
  receptionTime: string | null;
  dressCode: string | null;
  message: string | null;
  rsvpBy: string | null;
  currency: string;
  budgetTotal: number | null;
  checkinPin: string;
};

type WeddingRow = {
  title: string;
  wedding_date: string | null;
  ceremony_time: string | null;
  venue: string | null;
  venue_address: string | null;
  reception_venue: string | null;
  reception_address: string | null;
  reception_time: string | null;
  dress_code: string | null;
  message: string | null;
  rsvp_by: string | null;
  currency: string;
  budget_total: string | number | null;
  checkin_pin: string;
};

const num = (v: string | number | null) => (v === null ? null : Number(v));
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);

/** The couple's wedding, or null if they haven't started planning. */
export async function getWedding(): Promise<Wedding | null> {
  await requireMember();
  const db = await createClient();
  const { data, error } = await db
    .from("weddings")
    .select(
      "title, wedding_date, ceremony_time, venue, venue_address, reception_venue, reception_address, reception_time, dress_code, message, rsvp_by, currency, budget_total, checkin_pin",
    )
    .maybeSingle<WeddingRow>();
  if (error) throw new Error(`Couldn't load the wedding: ${error.message}`);
  if (!data) return null;
  return {
    title: data.title,
    weddingDate: data.wedding_date,
    ceremonyTime: hhmm(data.ceremony_time),
    venue: data.venue,
    venueAddress: data.venue_address,
    receptionVenue: data.reception_venue,
    receptionAddress: data.reception_address,
    receptionTime: hhmm(data.reception_time),
    dressCode: data.dress_code,
    message: data.message,
    rsvpBy: data.rsvp_by,
    currency: data.currency,
    budgetTotal: num(data.budget_total),
    checkinPin: data.checkin_pin,
  };
}

export type Guest = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  sideOf: string | null;
  groupName: string | null;
  partySize: number;
  token: string;
  invitedAt: string | null;
  rsvp: "pending" | "yes" | "no";
  rsvpCount: number | null;
  rsvpNote: string | null;
  rsvpAt: string | null;
  tableName: string | null;
  checkedInAt: string | null;
  checkedInCount: number | null;
  notes: string | null;
};

export async function listGuests(): Promise<Guest[]> {
  await requireMember();
  const db = await createClient();
  const { data, error } = await db
    .from("wedding_guests")
    .select(
      "id, name, phone, email, side_of, group_name, party_size, token, invited_at, rsvp, rsvp_count, rsvp_note, rsvp_at, table_name, checked_in_at, checked_in_count, notes",
    )
    .order("name");
  if (error) throw new Error(`Couldn't load guests: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    sideOf: r.side_of,
    groupName: r.group_name,
    partySize: r.party_size,
    token: r.token,
    invitedAt: r.invited_at,
    rsvp: r.rsvp,
    rsvpCount: r.rsvp_count,
    rsvpNote: r.rsvp_note,
    rsvpAt: r.rsvp_at,
    tableName: r.table_name,
    checkedInAt: r.checked_in_at,
    checkedInCount: r.checked_in_count,
    notes: r.notes,
  }));
}

export async function getGuest(id: string): Promise<Guest | null> {
  const guests = await listGuests();
  return guests.find((g) => g.id === id) ?? null;
}

/** Head counts from the guest list. */
export function guestTotals(guests: Guest[]) {
  const invited = guests.reduce((n, g) => n + g.partySize, 0);
  const yes = guests.filter((g) => g.rsvp === "yes");
  const coming = yes.reduce((n, g) => n + (g.rsvpCount ?? g.partySize), 0);
  const declined = guests.filter((g) => g.rsvp === "no").length;
  const pending = guests.filter((g) => g.rsvp === "pending").length;
  const arrived = guests.reduce((n, g) => n + (g.checkedInAt ? (g.checkedInCount ?? 1) : 0), 0);
  return { invitations: guests.length, invited, coming, declined, pending, arrived };
}

export type BudgetItem = {
  id: string;
  category: string;
  item: string;
  vendor: string | null;
  contact: string | null;
  estimated: number;
  actual: number | null;
  paid: number;
  dueDate: string | null;
  notes: string | null;
};

export async function listBudget(): Promise<BudgetItem[]> {
  await requireMember();
  const db = await createClient();
  const { data, error } = await db
    .from("wedding_budget_items")
    .select("id, category, item, vendor, contact, estimated, actual, paid, due_date, notes")
    .order("category")
    .order("created_at");
  if (error) throw new Error(`Couldn't load the budget: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    category: r.category,
    item: r.item,
    vendor: r.vendor,
    contact: r.contact,
    estimated: Number(r.estimated),
    actual: num(r.actual),
    paid: Number(r.paid),
    dueDate: r.due_date,
    notes: r.notes,
  }));
}

export type WeddingTask = {
  id: string;
  title: string;
  phase: string | null;
  dueDate: string | null;
  assigneeId: string | null;
  done: boolean;
};

export async function listWeddingTasks(): Promise<WeddingTask[]> {
  await requireMember();
  const db = await createClient();
  const { data, error } = await db
    .from("wedding_tasks")
    .select("id, title, phase, due_date, assignee_id, done")
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(`Couldn't load the checklist: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    phase: r.phase,
    dueDate: r.due_date,
    assigneeId: r.assignee_id,
    done: r.done,
  }));
}

export type Gift = {
  id: string;
  fromName: string;
  description: string;
  receivedOn: string | null;
  thanked: boolean;
};

export async function listGifts(): Promise<Gift[]> {
  await requireMember();
  const db = await createClient();
  const { data, error } = await db
    .from("wedding_gifts")
    .select("id, from_name, description, received_on, thanked")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load gifts: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    fromName: r.from_name,
    description: r.description,
    receivedOn: r.received_on,
    thanked: r.thanked,
  }));
}

/** The wedding, or back to the planner's start page when there isn't one yet. */
export async function requireWedding(): Promise<Wedding> {
  const wedding = await getWedding();
  if (!wedding) redirect("/app/wedding");
  return wedding;
}
