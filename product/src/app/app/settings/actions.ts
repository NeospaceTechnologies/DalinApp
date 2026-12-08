"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCouple, requireMember } from "@/lib/auth";
import { cancelSubscription, switchPlanStage } from "@/lib/billing";
import {
  createUploadTicket,
  destroyAssets,
  destroyCoupleFolder,
  isValidPublicId,
  verifyUpload,
  type UploadTicket,
} from "@/lib/cloudinary";
import { createClient } from "@/lib/supabase/server";
import { coupleSchema, profileSchema } from "@/lib/validation";

export type SettingsResult = { error?: string; ok?: boolean };

/** My name, daily-scripture choice, country and marketing consent. */
export async function saveProfile(input: unknown): Promise<SettingsResult> {
  const { profile } = await requireCouple("/app/settings");
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const db = await createClient();
  const { error } = await db
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      faith: parsed.data.faith,
      country: parsed.data.country,
      marketing_opt_in: parsed.data.marketing,
    })
    .eq("id", profile.id);
  if (error) return { error: "Couldn't save your details. Try again." };
  revalidatePath("/app", "layout");
  return { ok: true };
}

/**
 * The couple's name, stage, anniversary, time zone and currency. Refused by
 * RLS while the space is read-only. Moving between dating and married also
 * moves a paid subscription to the matching price.
 */
export async function saveCouple(input: unknown): Promise<SettingsResult> {
  const { couple } = await requireCouple("/app/settings");
  const parsed = coupleSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const db = await createClient();
  const { data, error } = await db
    .from("couples")
    .update({
      name: d.name,
      stage: d.stage,
      anniversary: d.anniversary,
      time_zone: d.timeZone,
      currency: d.currency,
    })
    .eq("id", couple.id)
    .select("id");
  if (error) {
    return {
      error: error.message.includes("time zone")
        ? "That time zone isn't recognised."
        : "Couldn't save. Try again.",
    };
  }
  if (!data?.length) return { error: "Your space is read-only until you choose a plan." };
  if (d.stage !== couple.stage && couple.stripeSubscriptionId) {
    const moved = await switchPlanStage(couple.id, couple.stripeSubscriptionId, d.stage);
    if (!moved) {
      return {
        ok: true,
        error:
          "Saved. Your subscription will move to the new plan shortly; if it doesn't, contact us.",
      };
    }
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}

/** A fresh invite code (the old one stops working). */
export async function renewInvite(): Promise<SettingsResult> {
  await requireCouple("/app/settings");
  const db = await createClient();
  const { error } = await db.rpc("renew_invite");
  if (error) {
    return {
      error: error.message.includes("already joined")
        ? "Your partner has already joined."
        : "Couldn't make a new code. Try again.",
    };
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}

// Profile photo ----------------------------------------------------------------------------

/** One-time signed upload for a profile photo (private, the couple only). */
export async function getAvatarUploadTicket(): Promise<UploadTicket> {
  await requireMember();
  return createUploadTicket("avatar");
}

/** Sets (or with null, removes) your profile photo and deletes the old file. */
export async function setAvatar(publicId: string | null): Promise<SettingsResult> {
  const me = await requireMember();
  const db = await createClient();
  if (publicId !== null && !(await verifyUpload(publicId, "avatar"))) {
    if (typeof publicId === "string" && isValidPublicId(publicId, "avatar")) {
      const { count } = await db
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("avatar_path", publicId);
      if (!count) await destroyAssets([publicId]);
    }
    return { error: "That photo didn't upload correctly. Try again." };
  }
  const { data: current } = await db
    .from("profiles")
    .select("avatar_path")
    .eq("id", me.id)
    .maybeSingle();
  const { error } = await db.from("profiles").update({ avatar_path: publicId }).eq("id", me.id);
  if (error) return { error: "Couldn't save your photo. Try again." };
  if (current?.avatar_path && current.avatar_path !== publicId) {
    await destroyAssets([current.avatar_path]);
  }
  revalidatePath("/app", "layout");
  return {};
}

// Deleting an account -----------------------------------------------------------------------

const deleteSchema = z.object({ confirm: z.literal("DELETE") });

/**
 * Deletes my account. If my partner is still here, our shared diary stays with
 * them; if I'm the last one, the whole space, its photos and its subscription go.
 */
export async function deleteAccount(input: unknown): Promise<SettingsResult> {
  const { profile, couple } = await requireCouple("/app/settings");
  if (!deleteSchema.safeParse(input).success) return { error: "Type DELETE to confirm." };
  const db = await createClient();
  const alone = couple.members.length <= 1;

  if (alone && couple.stripeSubscriptionId) {
    const ok = await cancelSubscription(couple.stripeSubscriptionId);
    if (!ok) return { error: "We couldn't cancel your subscription. Try again, or contact us." };
  }
  const { data: removedCouple, error } = await db.rpc("delete_my_account");
  if (error) return { error: "Your account couldn't be deleted. Try again, or contact us." };

  if (profile.avatarPath) await destroyAssets([profile.avatarPath]);
  if (removedCouple) await destroyCoupleFolder(removedCouple as string);
  await db.auth.signOut();
  redirect("/?deleted=1");
}
