"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireSuperAdmin } from "@/lib/admin";
import { cancelSubscription } from "@/lib/billing";
import { destroyAssets, destroyCoupleFolder } from "@/lib/cloudinary";
import { back } from "@/lib/forms";
import { createClient } from "@/lib/supabase/server";

/*
 * Admin console actions. Each checks the role here and again in the database
 * (migration 0007), and the database writes every change to the audit log.
 */

const id = z.uuid();
const couplePath = (coupleId: string) => `/admin/couples/${coupleId}`;
const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type CoupleInfo = {
  couple: { stripe_subscription_id: string | null };
  members: { id: string; admin_role: string | null }[];
};

async function coupleInfo(coupleId: string) {
  const db = await createClient();
  const { data } = await db.rpc("admin_couple", { p_couple: coupleId });
  return data as CoupleInfo | null;
}

// Trials and free access ------------------------------------------------------------------------

export async function extendTrial(coupleId: string, fd: FormData) {
  await requireAdmin();
  const c = id.parse(coupleId);
  const days = z.coerce.number().int().min(1).max(60).safeParse(fd.get("days"));
  if (!days.success) back(couplePath(c), "Choose 1 to 60 days.");
  const db = await createClient();
  const { data, error } = await db.rpc("admin_extend_trial", { p_couple: c, p_days: days.data });
  if (error) back(couplePath(c), "Couldn't extend the trial.");
  revalidatePath("/admin", "layout");
  back(
    couplePath(c),
    data
      ? `Trial now ends ${when(data as string)}.`
      : "This couple has a paid subscription, so their trial wasn't changed.",
    "ok",
  );
}

const grantSchema = z.object({
  months: z.coerce
    .number()
    .int()
    .min(1, "Choose 1 to 24 months.")
    .max(24, "Choose 1 to 24 months."),
  reason: z
    .string()
    .trim()
    .min(3, "Say why, so the audit log makes sense later.")
    .max(200, "Keep the reason under 200 characters."),
});

export async function grantAccess(coupleId: string, fd: FormData) {
  await requireSuperAdmin();
  const c = id.parse(coupleId);
  const parsed = grantSchema.safeParse({ months: fd.get("months"), reason: fd.get("reason") });
  if (!parsed.success) back(couplePath(c), parsed.error.issues[0]?.message);
  const db = await createClient();
  const { data, error } = await db.rpc("admin_grant_access", {
    p_couple: c,
    p_months: parsed.data.months,
    p_reason: parsed.data.reason,
  });
  if (error || !data) back(couplePath(c), "Couldn't give free access.");
  revalidatePath("/admin", "layout");
  back(couplePath(c), `Free access until ${when(data as string)}.`, "ok");
}

export async function endAccess(coupleId: string) {
  await requireSuperAdmin();
  const c = id.parse(coupleId);
  const db = await createClient();
  const { error } = await db.rpc("admin_end_access", { p_couple: c });
  if (error) back(couplePath(c), "Couldn't end free access.");
  revalidatePath("/admin", "layout");
  back(couplePath(c), "Free access ended.", "ok");
}

// Deleting ----------------------------------------------------------------------------------------

/** Deletes a couple, its files, its subscription and both accounts. */
export async function deleteCouple(coupleId: string) {
  await requireSuperAdmin();
  const c = id.parse(coupleId);
  const info = await coupleInfo(c);
  if (!info) back("/admin/couples", "That couple no longer exists.");
  if (info.members.some((m) => m.admin_role)) {
    back(couplePath(c), "This couple includes an admin. Remove them from the team first.");
  }
  const sub = info.couple.stripe_subscription_id;
  if (sub && !(await cancelSubscription(sub))) {
    back(couplePath(c), "Couldn't cancel their Stripe subscription, so nothing was deleted.");
  }
  const db = await createClient();
  const { data, error } = await db.rpc("admin_delete_couple", { p_couple: c });
  if (error) back(couplePath(c), "Couldn't delete the couple.");
  await destroyCoupleFolder(c);
  await destroyAssets(((data as { avatars?: string[] } | null)?.avatars ?? []).filter(Boolean));
  revalidatePath("/admin", "layout");
  back("/admin/couples", "Couple, files and both accounts deleted.", "ok");
}

/**
 * Deletes one account, as if they did it themselves: a partner keeps the shared
 * space; if they were alone, the couple, its files and its subscription go too.
 */
export async function deletePerson(profileId: string, coupleId: string | null, returnTo: string) {
  await requireSuperAdmin();
  const p = id.parse(profileId);
  const path = returnTo.startsWith("/admin") ? returnTo : "/admin/people";
  if (coupleId) {
    const info = await coupleInfo(id.parse(coupleId));
    const sub = info?.couple.stripe_subscription_id;
    if (info && info.members.length <= 1 && sub && !(await cancelSubscription(sub))) {
      back(path, "Couldn't cancel their Stripe subscription, so nothing was deleted.");
    }
  }
  const db = await createClient();
  const { data, error } = await db.rpc("admin_delete_person", { p_profile: p });
  if (error) {
    back(
      path,
      error.code === "42501"
        ? "Admins can't be deleted here. Remove them from the team first."
        : "Couldn't delete the account.",
    );
  }
  const result = data as { avatar: string | null; couple_removed: string | null };
  if (result.avatar) await destroyAssets([result.avatar]);
  if (result.couple_removed) await destroyCoupleFolder(result.couple_removed);
  revalidatePath("/admin", "layout");
  back(
    path.startsWith("/admin/couples/") && result.couple_removed ? "/admin/couples" : path,
    result.couple_removed
      ? "Account deleted. They were alone in their couple, so the couple was deleted too."
      : "Account deleted.",
    "ok",
  );
}

// Admin team --------------------------------------------------------------------------------------

const teamSchema = z.object({
  email: z.email("Enter the email they use for Dalin."),
  role: z.enum(["super", "support"], "Choose a role."),
});

function teamError(message: string | undefined) {
  if (message?.includes("at least one super"))
    return "There must always be at least one super admin.";
  if (message?.includes("no account"))
    return "No Dalin account uses that email. They need to sign up first.";
  return "Couldn't update the team.";
}

export async function setAdmin(fd: FormData) {
  await requireSuperAdmin();
  const parsed = teamSchema.safeParse({
    email: String(fd.get("email") ?? "").trim(),
    role: fd.get("role"),
  });
  if (!parsed.success) back("/admin/team", parsed.error.issues[0]?.message);
  const db = await createClient();
  const { error } = await db.rpc("admin_set_admin", {
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });
  if (error) back("/admin/team", teamError(error.message));
  revalidatePath("/admin", "layout");
  back("/admin/team", `${parsed.data.email} is now ${parsed.data.role} admin.`, "ok");
}

export async function removeAdmin(profileId: string) {
  const { profile } = await requireSuperAdmin();
  const p = id.parse(profileId);
  const db = await createClient();
  const { error } = await db.rpc("admin_remove_admin", { p_profile: p });
  if (error) back("/admin/team", teamError(error.message));
  revalidatePath("/admin", "layout");
  if (p === profile.id) back("/app");
  back("/admin/team", "Removed from the admin team.", "ok");
}
