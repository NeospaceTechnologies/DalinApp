import type Stripe from "stripe";
import { recordCustomer, recordSubscription, stripe } from "@/lib/billing";

/*
 * Stripe → DaLin. Point a Stripe webhook endpoint at /api/stripe/webhook with
 * these events: checkout.session.completed, customer.subscription.created,
 * customer.subscription.updated, customer.subscription.deleted,
 * invoice.payment_failed, invoice.paid. Its signing secret goes in
 * STRIPE_WEBHOOK_SECRET. Every event is verified before anything is written.
 */

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object;
        const coupleId = s.client_reference_id ?? s.metadata?.couple_id ?? null;
        const customer = typeof s.customer === "string" ? s.customer : s.customer?.id;
        if (coupleId && customer) await recordCustomer(coupleId, customer);
        const subId = typeof s.subscription === "string" ? s.subscription : s.subscription?.id;
        if (subId) await recordSubscription(await stripe().subscriptions.retrieve(subId), coupleId);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await recordSubscription(event.data.object);
        break;
      case "invoice.paid":
      case "invoice.payment_failed": {
        // Refresh from the subscription itself (period end, status).
        const invoice = event.data.object;
        const ref = invoice.parent?.subscription_details?.subscription;
        const subId = typeof ref === "string" ? ref : ref?.id;
        if (subId) await recordSubscription(await stripe().subscriptions.retrieve(subId));
        break;
      }
    }
  } catch (e) {
    console.error(`Stripe ${event.type} failed`, e);
    // 500 makes Stripe retry later.
    return new Response("Failed", { status: 500 });
  }
  return Response.json({ received: true });
}
