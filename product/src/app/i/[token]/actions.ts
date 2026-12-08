"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { TOKEN } from "../invitation";

const rsvpSchema = z.object({
  attending: z.enum(["yes", "no"]),
  count: z.coerce.number().int().min(1).max(20).catch(1),
  note: z.string().max(500).optional(),
});

/** A guest answers their invitation (no sign-in; the token is the key). */
export async function answerInvitation(token: string, fd: FormData) {
  if (!TOKEN.test(token)) redirect("/");
  const base = `/i/${token}`;
  const parsed = rsvpSchema.safeParse({
    attending: fd.get("attending"),
    count: fd.get("count"),
    note: fd.get("note") ?? undefined,
  });
  if (!parsed.success) redirect(`${base}?e=choose`);
  const db = createPublicClient();
  if (!db) redirect(`${base}?e=later`);
  const { data, error } = await db.rpc("submit_rsvp", {
    p_token: token,
    p_attending: parsed.data.attending === "yes",
    p_count: parsed.data.count,
    p_note: parsed.data.note?.trim() || null,
  });
  if (error) redirect(`${base}?e=later`);
  if (data === "closed") redirect(`${base}?e=closed`);
  if (data !== "saved") redirect("/");
  redirect(`${base}?saved=1#answer`);
}

const doorSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/)
    .optional()
    .or(z.literal("")),
  count: z.coerce.number().int().min(1).max(20).catch(1),
});

/**
 * Checks a guest in at the door. Uses the cookie client so the couple (signed
 * in) don't need the PIN; door staff are anonymous and must enter it.
 */
export async function checkInAtDoor(token: string, fd: FormData) {
  if (!TOKEN.test(token)) redirect("/");
  const base = `/i/${token}/door`;
  const parsed = doorSchema.safeParse({ pin: fd.get("pin") ?? "", count: fd.get("count") });
  if (!parsed.success) redirect(`${base}?r=wrong_pin`);
  const db = await createClient();
  const { data, error } = await db.rpc("check_in_guest", {
    p_token: token,
    p_pin: parsed.data.pin || "",
    p_count: parsed.data.count,
  });
  if (error) redirect(`${base}?r=error`);
  redirect(`${base}?r=${encodeURIComponent(String(data))}`);
}
