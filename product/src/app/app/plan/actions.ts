"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCouple } from "@/lib/auth";
import { billingConfigured, createCheckout, createPortal, type Interval } from "@/lib/billing";
import { back } from "@/lib/forms";
import { GIFT_MESSAGES, type GiftResult, giftCodeSchema } from "@/lib/gift";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type PlanResult = { error?: string };

/** Opens Stripe Checkout for the couple's plan (dating or married) and the chosen interval. */
export async function startCheckout(interval: Interval): Promise<PlanResult> {
  const { profile, couple } = await requireCouple("/app/plan");
  if (interval !== "month" && interval !== "year") return { error: "Choose monthly or yearly." };
  if (!billingConfigured()) return { error: "Payments aren't switched on yet. Try again soon." };
  if (couple.access === "active" && couple.stripeSubscriptionId) {
    return { error: "You already have a plan. Use “Manage billing” to change it." };
  }
  let url: string | null = null;
  try {
    url = await createCheckout({
      coupleId: couple.id,
      stage: couple.stage,
      interval,
      email: profile.email,
      customerId: couple.stripeCustomerId,
      trialEndsAt: couple.trialEndsAt,
      baseUrl: siteUrl(),
    });
  } catch (e) {
    console.error("Checkout failed", e);
  }
  if (!url) return { error: "Couldn't open the payment page. Try again." };
  redirect(url);
}

/** Stripe's billing portal: card, receipts, monthly/yearly, cancel. */
export async function openBillingPortal(): Promise<PlanResult> {
  const { couple } = await requireCouple("/app/plan");
  if (!couple.stripeCustomerId) return { error: "There's no billing account yet." };
  let url: string | null = null;
  try {
    url = await createPortal(couple.stripeCustomerId, siteUrl());
  } catch (e) {
    console.error("Billing portal failed", e);
  }
  if (!url) return { error: "Couldn't open billing. Try again." };
  redirect(url);
}

/** Applies a gift code (a giveaway) to the couple's free trial. */
export async function redeemGiftCode(fd: FormData) {
  await requireCouple("/app/plan");
  const parsed = giftCodeSchema.safeParse(String(fd.get("code") ?? ""));
  if (!parsed.success) back("/app/plan#gift", parsed.error.issues[0]?.message);
  if (!parsed.data) back("/app/plan#gift", "Enter your gift code.");
  const db = await createClient();
  const { data, error } = await db.rpc("redeem_gift_code", { p_code: parsed.data });
  if (error) back("/app/plan#gift", "Couldn't use the gift code right now. Try again later.");
  const result = data as GiftResult;
  if (result !== "applied") back("/app/plan#gift", GIFT_MESSAGES[result]);
  revalidatePath("/app", "layout");
  back("/app/plan", "Gift code applied. Enjoy Dalin, and Merry Christmas!", "ok");
}
