"use server";

import { z } from "zod";
import { requireWriter } from "@/lib/auth";
import { WEDDING_CHECKLIST } from "@/lib/constants";
import {
  back,
  checkbox,
  dbMessage,
  money,
  optionalDate,
  optionalMoney,
  optionalText,
  optionalTime,
  parseForm,
  text,
} from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

const BASE = "/app/wedding";
const id = (v: string) => z.uuid().parse(v);
const optionalId = z
  .string()
  .optional()
  .transform((v) => (v && z.uuid().safeParse(v).success ? v : null));

// The wedding itself ---------------------------------------------------------------------------------

const startSchema = z.object({ title: text("Names", 120), weddingDate: optionalDate });

/** Starts planning: creates the wedding and the starter checklist. Dating couples only (RLS). */
export async function startWedding(fd: FormData) {
  const me = await requireWriter();
  const w = parseForm(startSchema, fd, BASE);
  const db = await createClient();
  const { error } = await db
    .from("weddings")
    .insert({ title: w.title, wedding_date: w.weddingDate, currency: me.currency });
  if (error?.code === "23505") back(BASE);
  if (error) back(BASE, dbMessage(error, "Couldn't start planning. Try again."));
  let order = 0;
  const tasks = WEDDING_CHECKLIST.flatMap((p) =>
    p.items.map((title) => ({ title, phase: p.phase, sort_order: (order += 10) })),
  );
  await db.from("wedding_tasks").insert(tasks);
  back(BASE, "Your wedding planner is ready, with a starter checklist.", "ok");
}

const detailsSchema = z.object({
  title: text("Names", 120),
  weddingDate: optionalDate,
  ceremonyTime: optionalTime,
  venue: optionalText("Ceremony venue", 200),
  venueAddress: optionalText("Ceremony address", 300),
  receptionVenue: optionalText("Reception venue", 200),
  receptionAddress: optionalText("Reception address", 300),
  receptionTime: optionalTime,
  dressCode: optionalText("Dress code", 120),
  message: optionalText("Message", 1500),
  rsvpBy: optionalDate,
  currency: z.string().regex(/^[A-Z]{3}$/, "Pick a currency."),
  budgetTotal: optionalMoney("Total budget"),
});

export async function saveWeddingDetails(fd: FormData) {
  const me = await requireWriter();
  const path = `${BASE}/details`;
  const w = parseForm(detailsSchema, fd, path);
  const db = await createClient();
  const { error } = await db
    .from("weddings")
    .update({
      title: w.title,
      wedding_date: w.weddingDate,
      ceremony_time: w.ceremonyTime,
      venue: w.venue,
      venue_address: w.venueAddress,
      reception_venue: w.receptionVenue,
      reception_address: w.receptionAddress,
      reception_time: w.receptionTime,
      dress_code: w.dressCode,
      message: w.message,
      rsvp_by: w.rsvpBy,
      currency: w.currency,
      budget_total: w.budgetTotal,
    })
    .eq("couple_id", me.coupleId);
  if (error) back(path, dbMessage(error, "Couldn't save the details. Try again."));
  back(path, "Saved.", "ok");
}

/** A new door PIN, e.g. after it was shared too widely. */
export async function newCheckinPin() {
  const me = await requireWriter();
  const pin = String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
  const db = await createClient();
  const { error } = await db
    .from("weddings")
    .update({ checkin_pin: pin })
    .eq("couple_id", me.coupleId);
  if (error) back(`${BASE}/checkin`, dbMessage(error, "Couldn't change the PIN."));
  back(`${BASE}/checkin`, "New PIN set. Give it to the people at the door.", "ok");
}

// Checklist ---------------------------------------------------------------------------------------------

const taskSchema = z.object({
  title: text("Task", 200),
  phase: optionalText("When", 40),
  dueDate: optionalDate,
  assigneeId: optionalId,
});

export async function addWeddingTask(fd: FormData) {
  await requireWriter();
  const path = `${BASE}/checklist`;
  const t = parseForm(taskSchema, fd, path);
  const db = await createClient();
  const { error } = await db.from("wedding_tasks").insert({
    title: t.title,
    phase: t.phase,
    due_date: t.dueDate,
    assignee_id: t.assigneeId,
    sort_order: 100_000,
  });
  if (error) back(path, dbMessage(error, "Couldn't add the task. Try again."));
  back(path, "Added.", "ok");
}

export async function toggleWeddingTask(taskId: string, done: boolean) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("wedding_tasks").update({ done }).eq("id", id(taskId));
  if (error) back(`${BASE}/checklist`, dbMessage(error, "Couldn't update it."));
  back(`${BASE}/checklist#t-${taskId}`);
}

export async function assignWeddingTask(taskId: string, fd: FormData) {
  await requireWriter();
  const t = parseForm(
    z.object({ assigneeId: optionalId, dueDate: optionalDate }),
    fd,
    `${BASE}/checklist`,
  );
  const db = await createClient();
  const { error } = await db
    .from("wedding_tasks")
    .update({ assignee_id: t.assigneeId, due_date: t.dueDate })
    .eq("id", id(taskId));
  if (error) back(`${BASE}/checklist`, dbMessage(error, "Couldn't update it."));
  back(`${BASE}/checklist#t-${taskId}`);
}

export async function deleteWeddingTask(taskId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("wedding_tasks").delete().eq("id", id(taskId));
  if (error) back(`${BASE}/checklist`, dbMessage(error, "Couldn't delete it."));
  back(`${BASE}/checklist`, "Deleted.", "ok");
}

// Budget ---------------------------------------------------------------------------------------------------

const budgetSchema = z.object({
  id: optionalId,
  category: text("Category", 60),
  item: text("Item", 160),
  vendor: optionalText("Vendor", 160),
  contact: optionalText("Contact", 200),
  estimated: money("Estimate"),
  actual: optionalMoney("Actual cost"),
  paid: money("Paid"),
  dueDate: optionalDate,
  notes: optionalText("Notes", 1000),
});

export async function saveBudgetItem(fd: FormData) {
  await requireWriter();
  const path = `${BASE}/budget`;
  const b = parseForm(budgetSchema, fd, path);
  const row = {
    category: b.category,
    item: b.item,
    vendor: b.vendor,
    contact: b.contact,
    estimated: b.estimated,
    actual: b.actual,
    paid: b.paid,
    due_date: b.dueDate,
    notes: b.notes,
  };
  const db = await createClient();
  const { error } = b.id
    ? await db.from("wedding_budget_items").update(row).eq("id", b.id)
    : await db.from("wedding_budget_items").insert(row);
  if (error) back(path, dbMessage(error, "Couldn't save the item. Try again."));
  back(path, "Saved.", "ok");
}

export async function deleteBudgetItem(itemId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("wedding_budget_items").delete().eq("id", id(itemId));
  if (error) back(`${BASE}/budget`, dbMessage(error, "Couldn't delete it."));
  back(`${BASE}/budget`, "Deleted.", "ok");
}

// Guests ------------------------------------------------------------------------------------------------------

const guestSchema = z.object({
  id: optionalId,
  name: text("Name", 120),
  phone: optionalText("Phone", 40),
  email: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || /^[^@\s]+@[^@\s]+$/.test(v), "Enter a valid email address."),
  sideOf: optionalId,
  groupName: optionalText("Group", 60),
  partySize: z.coerce.number().int("Seats must be a whole number.").min(1).max(20),
  tableName: optionalText("Table", 60),
  notes: optionalText("Notes", 1000),
});

export async function saveGuest(fd: FormData) {
  await requireWriter();
  const path = `${BASE}/guests`;
  const g = parseForm(guestSchema, fd, path);
  const row = {
    name: g.name,
    phone: g.phone,
    email: g.email,
    side_of: g.sideOf,
    group_name: g.groupName,
    party_size: g.partySize,
    table_name: g.tableName,
    notes: g.notes,
  };
  const db = await createClient();
  const { error } = g.id
    ? await db.from("wedding_guests").update(row).eq("id", g.id)
    : await db.from("wedding_guests").insert(row);
  if (error) back(g.id ? `${path}/${g.id}` : path, dbMessage(error, "Couldn't save the guest."));
  back(path, g.id ? "Guest saved." : `${g.name} added.`, "ok");
}

export async function markInvited(guestId: string, invited: boolean) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db
    .from("wedding_guests")
    .update({ invited_at: invited ? new Date().toISOString() : null })
    .eq("id", id(guestId));
  if (error) back(`${BASE}/guests`, dbMessage(error, "Couldn't update it."));
  back(`${BASE}/guests#g-${guestId}`);
}

/** Records an answer given by phone or in person. */
export async function setRsvp(guestId: string, fd: FormData) {
  await requireWriter();
  const r = parseForm(
    z.object({
      rsvp: z.enum(["pending", "yes", "no"]),
      rsvpCount: z.coerce.number().int().min(0).max(20).optional(),
    }),
    fd,
    `${BASE}/guests/${guestId}`,
  );
  const db = await createClient();
  const { error } = await db
    .from("wedding_guests")
    .update({
      rsvp: r.rsvp,
      rsvp_count: r.rsvp === "yes" ? (r.rsvpCount ?? null) : r.rsvp === "no" ? 0 : null,
    })
    .eq("id", id(guestId));
  if (error) back(`${BASE}/guests/${guestId}`, dbMessage(error, "Couldn't save the answer."));
  back(`${BASE}/guests/${guestId}`, "Answer saved.", "ok");
}

/** A fresh invitation link; the old one stops working. */
export async function resetGuestLink(guestId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.rpc("reset_guest_token", { p_guest: id(guestId) });
  if (error) back(`${BASE}/guests/${guestId}`, dbMessage(error, "Couldn't make a new link."));
  back(`${BASE}/guests/${guestId}`, "New link made. The old one no longer works.", "ok");
}

export async function deleteGuest(guestId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("wedding_guests").delete().eq("id", id(guestId));
  if (error) back(`${BASE}/guests`, dbMessage(error, "Couldn't remove the guest."));
  back(`${BASE}/guests`, "Guest removed.", "ok");
}

/** Members check a guest in at the door (no PIN needed when signed in). */
export async function checkInGuest(guestId: string, fd: FormData) {
  await requireWriter();
  const path = `${BASE}/checkin`;
  const c = parseForm(z.object({ count: z.coerce.number().int().min(1).max(20) }), fd, path);
  const db = await createClient();
  const { error } = await db
    .from("wedding_guests")
    .update({ checked_in_at: new Date().toISOString(), checked_in_count: c.count })
    .eq("id", id(guestId))
    .is("checked_in_at", null);
  if (error) back(path, dbMessage(error, "Couldn't check them in."));
  back(`${path}#g-${guestId}`);
}

export async function undoCheckIn(guestId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db
    .from("wedding_guests")
    .update({ checked_in_at: null, checked_in_count: null })
    .eq("id", id(guestId));
  if (error) back(`${BASE}/checkin`, dbMessage(error, "Couldn't undo it."));
  back(`${BASE}/checkin#g-${guestId}`);
}

// Gifts --------------------------------------------------------------------------------------------------------

const giftSchema = z.object({
  fromName: text("From", 160),
  description: text("Gift", 300),
  receivedOn: optionalDate,
  thanked: checkbox,
});

export async function addGift(fd: FormData) {
  await requireWriter();
  const path = `${BASE}/gifts`;
  const g = parseForm(giftSchema, fd, path);
  const db = await createClient();
  const { error } = await db.from("wedding_gifts").insert({
    from_name: g.fromName,
    description: g.description,
    received_on: g.receivedOn,
    thanked: g.thanked,
  });
  if (error) back(path, dbMessage(error, "Couldn't add the gift."));
  back(path, "Gift recorded.", "ok");
}

export async function setThanked(giftId: string, thanked: boolean) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("wedding_gifts").update({ thanked }).eq("id", id(giftId));
  if (error) back(`${BASE}/gifts`, dbMessage(error, "Couldn't update it."));
  back(`${BASE}/gifts#gift-${giftId}`);
}

export async function deleteGift(giftId: string) {
  await requireWriter();
  const db = await createClient();
  const { error } = await db.from("wedding_gifts").delete().eq("id", id(giftId));
  if (error) back(`${BASE}/gifts`, dbMessage(error, "Couldn't delete it."));
  back(`${BASE}/gifts`, "Deleted.", "ok");
}
