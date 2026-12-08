"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { DATING_FEATURES, MARRIED_FEATURES, PLANS, TRIAL_DAYS, type Stage } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Plan cards with a monthly / yearly switch. */
export function Pricing() {
  const [yearly, setYearly] = useState(true);
  const cards: { stage: Stage; extras: string[]; lead: string }[] = [
    { stage: "dating", extras: DATING_FEATURES, lead: "Everything in the core, plus:" },
    { stage: "married", extras: MARRIED_FEATURES, lead: "Everything in the core, plus:" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div
        role="group"
        aria-label="Billing period"
        className="mx-auto grid grid-cols-2 rounded-xl bg-track p-1 text-label font-medium"
      >
        {[
          { label: "Monthly", value: false },
          { label: "Yearly", value: true },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={yearly === o.value}
            onClick={() => setYearly(o.value)}
            className={cn(
              "h-11 rounded-lg px-6",
              yearly === o.value ? "bg-ivory text-ink shadow-segment" : "text-muted",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {cards.map(({ stage, extras, lead }) => {
          const plan = PLANS[stage];
          const price = yearly ? plan.yearly : plan.monthly;
          const saving = Math.round((1 - plan.yearly / (plan.monthly * 12)) * 100);
          return (
            <article
              key={stage}
              className={cn(
                "flex flex-col gap-4 rounded-2xl border p-6",
                stage === "married" ? "border-accent-dark bg-rose-tint/40" : "border-sand bg-ivory",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-card">{plan.name}</h3>
                {yearly && saving > 0 && (
                  <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-micro font-semibold text-accent-deep">
                    Save {saving}%
                  </span>
                )}
              </div>
              <p className="text-ink-soft">{plan.blurb}</p>
              <p className="flex items-baseline gap-1.5">
                <span className="font-serif text-[3rem] leading-none font-semibold">${price}</span>
                <span className="text-muted">/ {yearly ? "year" : "month"}, for both of you</span>
              </p>
              <Link href="/signup" className={buttonClasses({ fullWidth: true })}>
                Start {TRIAL_DAYS} days free
              </Link>
              <p className="-mt-2 text-center text-caption text-muted">
                No card needed for the trial.
              </p>
              <div className="flex flex-col gap-2 border-t border-sand pt-4">
                <span className="text-label font-medium">{lead}</span>
                <ul className="flex flex-col gap-2">
                  {extras.map((f) => (
                    <li key={f} className="flex gap-2 text-ink-soft">
                      <Check
                        aria-hidden
                        className="mt-1 size-4 shrink-0 text-accent"
                        strokeWidth={2.2}
                      />
                      {f}
                    </li>
                  ))}
                  <li className="flex gap-2 text-ink-soft">
                    <Check
                      aria-hidden
                      className="mt-1 size-4 shrink-0 text-accent"
                      strokeWidth={2.2}
                    />
                    {plan.storageGb} GB for your photos
                  </li>
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
