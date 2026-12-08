import "server-only";
import { createPublicClient } from "@/lib/supabase/public";

export type Invitation = {
  guestName: string;
  partySize: number;
  rsvp: "pending" | "yes" | "no";
  rsvpCount: number | null;
  rsvpNote: string | null;
  tableName: string | null;
  checkedInAt: string | null;
  checkedInCount: number | null;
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
  today: string;
  rsvpOpen: boolean;
};

export const TOKEN = /^[A-Za-z0-9_-]{20,40}$/;

/** One guest's invitation by its private token, as the anonymous role; null if unknown. */
export async function getInvitation(token: string): Promise<Invitation | null> {
  if (!TOKEN.test(token)) return null;
  const db = createPublicClient();
  if (!db) return null;
  const { data, error } = await db.rpc("get_invitation", { p_token: token });
  if (error || !data) return null;
  const d = data as Record<string, unknown>;
  const s = (k: string) => (d[k] == null ? null : String(d[k]));
  const t = (k: string) => s(k)?.slice(0, 5) ?? null;
  return {
    guestName: String(d.guest_name),
    partySize: Number(d.party_size),
    rsvp: d.rsvp as Invitation["rsvp"],
    rsvpCount: d.rsvp_count == null ? null : Number(d.rsvp_count),
    rsvpNote: s("rsvp_note"),
    tableName: s("table_name"),
    checkedInAt: s("checked_in_at"),
    checkedInCount: d.checked_in_count == null ? null : Number(d.checked_in_count),
    title: String(d.title),
    weddingDate: s("wedding_date"),
    ceremonyTime: t("ceremony_time"),
    venue: s("venue"),
    venueAddress: s("venue_address"),
    receptionVenue: s("reception_venue"),
    receptionAddress: s("reception_address"),
    receptionTime: t("reception_time"),
    dressCode: s("dress_code"),
    message: s("message"),
    rsvpBy: s("rsvp_by"),
    today: String(d.today),
    rsvpOpen: Boolean(d.rsvp_open),
  };
}
