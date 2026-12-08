"use server";

import { redirect } from "next/navigation";
import { requireCouple } from "@/lib/auth";
import { billingConfigured, createCheckout, createPortal, type Interval } from "@/lib/billing";
import { siteUrl } from "@/lib/site";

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
