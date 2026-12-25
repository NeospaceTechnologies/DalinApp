import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Faith, Stage } from "@/lib/constants";
import { safeZone } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  displayName: string;
  faith: Faith | null;
  country: string | null;
  avatarPath: string | null;
  marketingOptIn: boolean;
};

export type Access = "trial" | "active" | "locked";

export type CoupleMember = {
  id: string;
  displayName: string;
  avatarPath: string | null;
  role: "owner" | "partner";
};

export type Couple = {
  id: string;
  name: string;
  stage: Stage;
  anniversary: string | null;
  timeZone: string;
  currency: string;
  trialEndsAt: string;
  subscriptionStatus: string;
  billingInterval: "month" | "year" | null;
  billingStage: Stage | null;
  currentPeriodEnd: string | null;
  /** Free access given by an admin (migration 0007). */
  compUntil: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  storageUsedBytes: number;
  access: Access;
  members: CoupleMember[];
  /** Open while the partner hasn't joined. */
  invite: { code: string; expiresAt: string } | null;
};

/** The signed-in person inside their couple: what pages and actions work with. */
export type Member = {
  id: string;
  displayName: string;
  avatarPath: string | null;
  faith: Faith | null;
  coupleId: string;
  stage: Stage;
  access: Access;
  timeZone: string;
  currency: string;
  partner: CoupleMember | null;
};

/** The verified signed-in user and their profile, cached per request. */
const getSession = cache(async () => {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const id = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  if (!id) return null;
  const { data: p } = await db
    .from("profiles")
    .select("id, display_name, faith, country, avatar_path, marketing_opt_in")
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;
  const profile: Profile = {
    id: p.id,
    email: typeof data?.claims?.email === "string" ? data.claims.email : "",
    displayName: p.display_name,
    faith: p.faith,
    country: p.country,
    avatarPath: p.avatar_path,
    marketingOptIn: p.marketing_opt_in,
  };
  return profile;
});

type CoupleRow = {
  id: string;
  name: string;
  stage: Stage;
  anniversary: string | null;
  time_zone: string;
  currency: string;
  trial_ends_at: string;
  subscription_status: string;
  billing_interval: "month" | "year" | null;
  billing_stage: Stage | null;
  current_period_end: string | null;
  comp_until?: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  storage_used_bytes: number | string;
};

/** The signed-in person's couple, or null before onboarding. Cached per request. */
const getCouple = cache(async (): Promise<Couple | null> => {
  const db = await createClient();
  const columns =
    "id, name, stage, anniversary, time_zone, currency, trial_ends_at, subscription_status, billing_interval, billing_stage, current_period_end, stripe_customer_id, stripe_subscription_id, storage_used_bytes";
  const first = await db.from("couples").select(`${columns}, comp_until`).maybeSingle<CoupleRow>();
  let c = first.data;
  // 42703: comp_until is missing because migration 0007 hasn't been run. Read without it.
  if (first.error?.code === "42703") {
    c = (await db.from("couples").select(columns).maybeSingle<CoupleRow>()).data;
  }
  if (!c) return null;
  const [members, invite, access] = await Promise.all([
    db
      .from("couple_members")
      .select("role, joined_at, profile:profiles(id, display_name, avatar_path)")
      .eq("couple_id", c.id)
      .order("joined_at"),
    db.from("couple_invites").select("code, expires_at").eq("couple_id", c.id).maybeSingle(),
    db.rpc("couple_access", { c: c.id }),
  ]);
  type P = { id: string; display_name: string; avatar_path: string | null };
  return {
    id: c.id,
    name: c.name,
    stage: c.stage,
    anniversary: c.anniversary,
    timeZone: safeZone(c.time_zone),
    currency: c.currency,
    trialEndsAt: c.trial_ends_at,
    subscriptionStatus: c.subscription_status,
    billingInterval: c.billing_interval,
    billingStage: c.billing_stage,
    currentPeriodEnd: c.current_period_end,
    compUntil: c.comp_until ?? null,
    stripeCustomerId: c.stripe_customer_id,
    stripeSubscriptionId: c.stripe_subscription_id,
    storageUsedBytes: Number(c.storage_used_bytes),
    access: (access.data as Access | null) ?? "locked",
    members: (members.data ?? []).flatMap((m) => {
      const p = (Array.isArray(m.profile) ? m.profile[0] : m.profile) as P | null;
      return p
        ? [{ id: p.id, displayName: p.display_name, avatarPath: p.avatar_path, role: m.role }]
        : [];
    }),
    invite: invite.data ? { code: invite.data.code, expiresAt: invite.data.expires_at } : null,
  };
});

/** For pages and actions that need a signed-in person. */
export async function requireUser(next = "/app") {
  const profile = await getSession();
  if (!profile) redirect(`/login?next=${encodeURIComponent(next)}`);
  return profile;
}

/** For pages inside the app: signed in and part of a couple (else onboarding). */
export async function requireCouple(next = "/app") {
  const profile = await requireUser(next);
  const couple = await getCouple();
  if (!couple) redirect("/onboarding");
  return { profile, couple };
}

/** The couple or null, for pages that work either way (onboarding, join). */
export async function currentCouple() {
  return getCouple();
}

/**
 * Use at the top of every app page, data helper and read-only Server Action.
 * Signed out → /login; no couple yet → /onboarding.
 */
export async function requireMember(): Promise<Member> {
  const { profile, couple } = await requireCouple();
  return {
    id: profile.id,
    displayName: profile.displayName,
    avatarPath: profile.avatarPath,
    faith: profile.faith,
    coupleId: couple.id,
    stage: couple.stage,
    access: couple.access,
    timeZone: couple.timeZone,
    currency: couple.currency,
    partner: couple.members.find((m) => m.id !== profile.id) ?? null,
  };
}

/**
 * For Server Actions that add or change something. A couple whose trial or
 * plan has ended is sent to the plan page (RLS refuses the write anyway).
 */
export async function requireWriter(): Promise<Member> {
  const member = await requireMember();
  if (member.access === "locked") redirect("/app/plan?locked=1");
  return member;
}

/** Pages and actions for one plan only (the database checks too). */
export async function requireStage(stage: "dating" | "married"): Promise<Member> {
  const member = await requireMember();
  if (member.stage !== stage) notFound();
  return member;
}

/** "ABCDE-12345" for reading out or typing. */
export function formatCode(code: string) {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}
