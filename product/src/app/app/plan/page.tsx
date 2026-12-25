import { format, parseISO } from "date-fns";
import { Check, Globe } from "lucide-react";
import type { Metadata } from "next";
import { FormNotice } from "@/components/app/form-notice";
import { CheckoutButton, ManageBillingButton } from "@/components/app/plan-buttons";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { buttonClasses } from "@/components/ui/button";
import { requireCouple } from "@/lib/auth";
import { accessSummary } from "@/lib/access";
import {
  CUSTOM_DOMAIN,
  DATING_FEATURES,
  MARRIED_FEATURES,
  PLANS,
  SHARED_FEATURES,
} from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { redeemGiftCode } from "./actions";

export const metadata: Metadata = { title: "Plan" };

export default async function PlanPage({ searchParams }: PageProps<"/app/plan">) {
  const { couple } = await requireCouple("/app/plan");
  const params = await searchParams;
  const { paid, locked } = params;
  const plan = PLANS[couple.stage];
  const summary = accessSummary(couple);
  const limit = plan.storageGb * 1024 ** 3;
  const share = Math.min(100, (couple.storageUsedBytes / limit) * 100);
  const saving = Math.round((1 - plan.yearly / (plan.monthly * 12)) * 100);
  const subscribed = Boolean(couple.stripeSubscriptionId) && couple.access === "active";
  const extras = couple.stage === "married" ? MARRIED_FEATURES : DATING_FEATURES;

  return (
    <div className="mx-auto flex max-w-160 flex-col gap-8">
      <FormNotice params={params} />
      {paid === "1" && (
        <p role="status" className="rounded-xl bg-linen px-4 py-3 text-ink">
          Thank you! Your payment went through. It can take a minute to show here.
        </p>
      )}
      {locked === "1" && couple.access === "locked" && (
        <p role="alert" className="rounded-xl bg-rose-tint px-4 py-3 text-danger-text">
          Your space is read-only, so that change wasn&rsquo;t saved. Choose a plan to keep adding;
          everything you&rsquo;ve written is safe.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <h1 className="text-title">{plan.name} plan</h1>
        <p className="text-ink-soft">{plan.blurb}</p>
        <p
          className={cn(
            "text-label font-medium",
            summary.tone === "urgent" ? "text-danger-text" : "text-muted",
          )}
        >
          {summary.text}
          {couple.access === "trial" &&
            ` It ends ${format(parseISO(couple.trialEndsAt), "EEEE d MMMM 'at' HH:mm")}.`}
          {subscribed &&
            couple.billingInterval &&
            ` Billed ${couple.billingInterval === "year" ? "yearly" : "monthly"}.`}
        </p>
      </div>

      {subscribed ? (
        <section className="flex flex-col gap-3 rounded-xl border border-sand p-5">
          <p className="text-ink-soft">
            Change your card, switch between monthly and yearly, download receipts or cancel, on
            Stripe&rsquo;s secure page.
          </p>
          <div>
            <ManageBillingButton />
          </div>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <PriceCard label="Monthly" price={`$${plan.monthly}`} per="a month">
              <CheckoutButton interval="month" label="Pay monthly" />
            </PriceCard>
            <PriceCard
              label="Yearly"
              price={`$${plan.yearly}`}
              per="a year"
              note={saving > 0 ? `Save ${saving}%` : undefined}
            >
              <CheckoutButton interval="year" label="Pay yearly" primary />
            </PriceCard>
          </div>
          <p className="text-caption text-muted">
            One payment covers both of you. Paid securely through Stripe; cancel any time.
            {couple.access === "trial" &&
              " If you pay during your free trial, billing starts when the trial ends."}
          </p>
          {couple.stripeCustomerId && (
            <div>
              <ManageBillingButton />
            </div>
          )}
        </section>
      )}

      {!subscribed && (
        <section id="gift" className="flex flex-col gap-3 rounded-xl border border-sand p-5">
          <h2 className="text-card-sm">Have a gift code?</h2>
          <form action={redeemGiftCode} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field id="gift-code" label="Gift code" className="flex-1">
              <Input id="gift-code" name="code" autoComplete="off" maxLength={24} required />
            </Field>
            <Button type="submit" variant="secondary">
              Use code
            </Button>
          </form>
          <p className="text-caption text-muted">
            One code per couple. It adds free days to your trial.
          </p>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-card-sm">Photo space</h2>
        <div
          role="meter"
          aria-label="Photo space used"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share)}
          className="h-2 overflow-hidden rounded-full bg-track"
        >
          <div
            className={cn("h-2 rounded-full", share >= 90 ? "bg-danger" : "bg-accent")}
            style={{ width: `${share}%` }}
          />
        </div>
        <p className="text-caption text-muted">
          {formatBytes(couple.storageUsedBytes)} of {plan.storageGb} GB used. Photos are resized to
          about half a megabyte each.
          {couple.stage === "dating" && " The Married plan has 15 GB."}
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-sand p-5">
        <h2 className="flex items-center gap-2 text-card-sm">
          <Globe aria-hidden className="size-5 text-accent" strokeWidth={1.8} />
          Your own web address
        </h2>
        <p className="text-ink-soft">
          Open your space at an address with your names, like {CUSTOM_DOMAIN.example}, for $
          {CUSTOM_DOMAIN.price} a year. We register the domain for you and set everything up. It
          stays private: only the two of you can sign in.
        </p>
        <div>
          <a
            href={`mailto:${CUSTOM_DOMAIN.email}?subject=${encodeURIComponent("Our own web address")}`}
            className={buttonClasses({ variant: "secondary" })}
          >
            Ask for your address
          </a>
        </div>
        <p className="text-caption text-muted">
          Tell us the address you&rsquo;d like and we&rsquo;ll check it&rsquo;s free and send you a
          payment link.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-card-sm">What&rsquo;s included</h2>
        <ul className="flex flex-col gap-2">
          {[...SHARED_FEATURES, ...extras].map((f) => (
            <li key={f} className="flex gap-2.5 text-ink-soft">
              <Check aria-hidden className="mt-1 size-4 shrink-0 text-accent" strokeWidth={2} />
              {f}
            </li>
          ))}
        </ul>
        <p className="text-caption text-muted">
          {couple.stage === "dating"
            ? "Getting married? Change your stage in Settings and your plan moves to Married."
            : "Your wedding records, if you planned with us, stay with you."}
        </p>
      </section>
    </div>
  );
}

function PriceCard({
  label,
  price,
  per,
  note,
  children,
}: {
  label: string;
  price: string;
  per: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-sand p-5">
      <div className="flex flex-col gap-1">
        <span className="flex items-center justify-between text-label font-medium text-muted">
          {label}
          {note && (
            <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-micro font-semibold text-accent-deep">
              {note}
            </span>
          )}
        </span>
        <span className="font-serif text-[2.5rem] leading-none font-semibold">{price}</span>
        <span className="text-caption text-muted">{per}, for both of you</span>
      </div>
      {children}
    </div>
  );
}
