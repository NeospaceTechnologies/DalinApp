"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/app/(auth)/actions";
import { requireUser } from "@/lib/auth";
import { giftCodeSchema } from "@/lib/gift";
import { createClient } from "@/lib/supabase/server";
import { createCoupleSchema, inviteCodeSchema, timeZoneSchema } from "@/lib/validation";

const faithSchema = z.enum(["christian", "muslim", "none"], { error: "Choose one." });

function firstErrors(error: z.ZodError) {
  const fields = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v?.[0]]));
}

/** Starts a couple space with the signed-in person as its owner. */
export async function createCouple(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireUser("/onboarding");
  const values = {
    name: String(formData.get("name") ?? ""),
    stage: String(formData.get("stage") ?? ""),
    anniversary: String(formData.get("anniversary") ?? ""),
    faith: String(formData.get("faith") ?? ""),
    timeZone: String(formData.get("timeZone") ?? ""),
  };
  const parsed = createCoupleSchema.safeParse(values);
  if (!parsed.success) return { values, fieldErrors: firstErrors(parsed.error) };

  const db = await createClient();
  const { data: coupleId, error } = await db.rpc("create_couple", {
    p_name: parsed.data.name,
    p_stage: parsed.data.stage,
    p_anniversary: parsed.data.anniversary,
  });
  if (error) {
    if (error.message.includes("already in a couple")) redirect("/app");
    return { values, error: "Couldn't set up your space. Try again." };
  }
  await db.from("profiles").update({ faith: parsed.data.faith }).eq("id", me.id);
  const zone = timeZoneSchema.safeParse(parsed.data.timeZone);
  if (zone.success && coupleId) {
    // Best effort: an unknown zone keeps the default (UTC), changeable in Settings.
    await db
      .from("couples")
      .update({ time_zone: zone.data })
      .eq("id", coupleId as string);
  }
  // A gift code given at sign-up. Best effort: a bad or ended code just leaves the normal trial.
  const { data: claims } = await db.auth.getClaims();
  const meta = claims?.claims?.user_metadata as { gift_code?: unknown } | undefined;
  const gift = giftCodeSchema.safeParse(meta?.gift_code ?? "");
  if (gift.success && gift.data) {
    const { data: result } = await db.rpc("redeem_gift_code", { p_code: gift.data });
    if (result === "applied") redirect("/app?welcome=1&gift=1");
  }
  redirect("/app?welcome=1");
}

const JOIN_ERRORS: Record<string, string> = {
  invalid: "That code doesn't match any invite. Check it with your partner.",
  expired: "That invite has expired. Ask your partner for a new code (Settings → Invite).",
  full: "That space already has two people in it.",
  too_many_attempts: "Too many wrong codes. Wait an hour and try again.",
};

/** Joins the partner's couple space with their invite code. */
export async function joinCouple(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireUser("/onboarding");
  const values = {
    code: String(formData.get("code") ?? ""),
    faith: String(formData.get("faith") ?? ""),
  };
  const code = inviteCodeSchema.safeParse(values.code);
  const faith = faithSchema.safeParse(values.faith);
  if (!code.success || !faith.success) {
    return {
      values,
      fieldErrors: {
        code: code.success ? undefined : code.error.issues[0]?.message,
        faith: faith.success ? undefined : faith.error.issues[0]?.message,
      },
    };
  }

  const db = await createClient();
  const { data, error } = await db.rpc("accept_invite", { p_code: code.data });
  if (error) return { values, error: "Couldn't join right now. Try again." };
  if (data === "already_in_couple") redirect("/app");
  if (data !== "joined") return { values, fieldErrors: { code: JOIN_ERRORS[data as string] } };

  await db.from("profiles").update({ faith: faith.data }).eq("id", me.id);
  redirect("/app?joined=1");
}
