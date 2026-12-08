import "server-only";
import Stripe from "stripe";
import type { Stage } from "@/lib/constants";
import { createPublicClient } from "@/lib/supabase/public";

/*
 * Stripe billing. Checkout and the customer portal are Stripe-hosted pages;
 * the webhook (/api/stripe/webhook) is the only thing that records payments,
 * through apply_billing() with BILLING_SECRET (no service-role key). Prices
 * live in Stripe; their ids are in the environment:
 *   STRIPE_PRICE_DATING_MONTH, STRIPE_PRICE_DATING_YEAR,
 *   STRIPE_PRICE_MARRIED_MONTH, STRIPE_PRICE_MARRIED_YEAR
 */

export type Interval = "month" | "year";

let client: Stripe | null = null;

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe isn't configured. Add STRIPE_SECRET_KEY to the environment.");
  client ??= new Stripe(key);
  return client;
}

export function billingConfigured() {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
    priceId("dating", "month") &&
    priceId("dating", "year") &&
    priceId("married", "month") &&
    priceId("married", "year"),
  );
}

export function priceId(stage: Stage, interval: Interval) {
  return process.env[`STRIPE_PRICE_${stage.toUpperCase()}_${interval.toUpperCase()}`] ?? "";
}

/** Which plan a Stripe price is, or null for a price we don't sell. */
export function planForPrice(id: string): { stage: Stage; interval: Interval } | null {
  for (const stage of ["dating", "married"] as const) {
    for (const interval of ["month", "year"] as const) {
      if (priceId(stage, interval) === id) return { stage, interval };
    }
  }
  return null;
}

/**
 * A Stripe Checkout page for this couple's plan. If the free trial still has
 * more than two days left, Stripe starts billing when it ends, so paying early
 * never loses trial days.
 */
export async function createCheckout(opts: {
  coupleId: string;
  stage: Stage;
  interval: Interval;
  email: string;
  customerId: string | null;
  trialEndsAt: string;
  baseUrl: string;
}) {
  const trialEnd = Math.floor(new Date(opts.trialEndsAt).getTime() / 1000);
  const keepTrial = trialEnd - Date.now() / 1000 > 2 * 24 * 3600 + 600;
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId(opts.stage, opts.interval), quantity: 1 }],
    client_reference_id: opts.coupleId,
    metadata: { couple_id: opts.coupleId },
    subscription_data: {
      metadata: { couple_id: opts.coupleId },
      ...(keepTrial ? { trial_end: trialEnd } : {}),
    },
    ...(opts.customerId ? { customer: opts.customerId } : { customer_email: opts.email }),
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    success_url: `${opts.baseUrl}/app/plan?paid=1`,
    cancel_url: `${opts.baseUrl}/app/plan`,
  });
  return session.url;
}

/** Stripe's portal: change card, switch monthly/yearly, cancel, receipts. */
export async function createPortal(customerId: string, baseUrl: string) {
  const session = await stripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${baseUrl}/app/plan`,
  });
  return session.url;
}

/** Moves a subscription to the other plan's price (same interval) from the next renewal (no proration), as the terms say. */
export async function switchPlanStage(coupleId: string, subscriptionId: string, stage: Stage) {
  if (!billingConfigured()) return false;
  try {
    const sub = await stripe().subscriptions.retrieve(subscriptionId);
    if (sub.metadata?.couple_id && sub.metadata.couple_id !== coupleId) return false;
    const item = sub.items.data[0];
    const current = item ? planForPrice(item.price.id) : null;
    if (!item || !current) return false;
    if (current.stage === stage) return true;
    await stripe().subscriptions.update(subscriptionId, {
      items: [{ id: item.id, price: priceId(stage, current.interval) }],
      proration_behavior: "none",
    });
    return true;
  } catch (e) {
    console.error("Switching plan failed", e);
    return false;
  }
}

/** Cancels at once (used when a couple's space is deleted). */
export async function cancelSubscription(subscriptionId: string) {
  if (!process.env.STRIPE_SECRET_KEY) return true;
  try {
    await stripe().subscriptions.cancel(subscriptionId);
    return true;
  } catch (e) {
    // Already canceled or gone: nothing left to stop.
    if ((e as { code?: string }).code === "resource_missing") return true;
    console.error("Canceling subscription failed", e);
    return false;
  }
}

// Recording payments (webhook only) ------------------------------------------------------

type Status = "trialing" | "active" | "past_due" | "canceled" | "expired";

/** Our status for a Stripe subscription, or null to leave the couple unchanged. */
function statusFor(sub: Stripe.Subscription): Status | null {
  switch (sub.status) {
    case "active":
    case "trialing": // a paid plan that starts when the free days end
      return "active";
    case "past_due":
    case "unpaid":
      return "past_due";
    case "canceled":
      return "canceled";
    case "paused":
    case "incomplete_expired":
      return "expired";
    default: // incomplete: the first payment hasn't gone through yet
      return null;
  }
}

/** Writes a subscription's state onto its couple through apply_billing(). */
export async function recordSubscription(sub: Stripe.Subscription, coupleIdHint?: string | null) {
  const secret = process.env.BILLING_SECRET;
  const db = createPublicClient();
  if (!secret || !db) throw new Error("BILLING_SECRET or Supabase isn't configured.");

  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let coupleId = sub.metadata?.couple_id || coupleIdHint || null;
  if (!coupleId) {
    const { data } = await db.rpc("billing_couple_for_customer", {
      p_secret: secret,
      p_customer: customer,
    });
    coupleId = (data as string | null) ?? null;
  }
  if (!coupleId) {
    console.error(`Stripe subscription ${sub.id} has no couple`);
    return;
  }

  const status = statusFor(sub);
  if (!status) return;
  const item = sub.items.data[0];
  const plan = item ? planForPrice(item.price.id) : null;
  const periodEnd =
    sub.status === "trialing" && sub.trial_end
      ? sub.trial_end
      : sub.status === "canceled"
        ? (sub.ended_at ?? sub.canceled_at ?? Math.floor(Date.now() / 1000))
        : (item?.current_period_end ?? null);

  const { error } = await db.rpc("apply_billing", {
    p_secret: secret,
    p_couple: coupleId,
    p_status: status,
    p_interval: plan?.interval ?? item?.price.recurring?.interval ?? null,
    p_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    p_customer: customer,
    p_subscription: sub.id,
    p_stage: plan?.stage ?? null,
  });
  if (error) throw new Error(`apply_billing failed: ${error.message}`);
}

/** Links a new Stripe customer to its couple as soon as checkout finishes. */
export async function recordCustomer(coupleId: string, customerId: string) {
  const secret = process.env.BILLING_SECRET;
  const db = createPublicClient();
  if (!secret || !db) return;
  await db.rpc("set_stripe_customer", {
    p_secret: secret,
    p_couple: coupleId,
    p_customer: customerId,
  });
}
