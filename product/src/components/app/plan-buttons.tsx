"use client";

import { useState, useTransition } from "react";
import { openBillingPortal, startCheckout } from "@/app/app/plan/actions";
import { Button } from "@/components/ui/button";
import type { Interval } from "@/lib/billing";

/** "Pay monthly" / "Pay yearly": both go to Stripe Checkout. */
export function CheckoutButton({
  interval,
  label,
  primary,
}: {
  interval: Interval;
  label: string;
  primary?: boolean;
}) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant={primary ? "primary" : "secondary"}
        fullWidth
        pending={pending}
        onClick={() =>
          startTransition(async () => {
            setError(undefined);
            const res = await startCheckout(interval);
            if (res?.error) setError(res.error);
          })
        }
      >
        {label}
      </Button>
      {error && (
        <p role="alert" className="text-caption text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}

export function ManageBillingButton() {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="secondary"
        pending={pending}
        onClick={() =>
          startTransition(async () => {
            setError(undefined);
            const res = await openBillingPortal();
            if (res?.error) setError(res.error);
          })
        }
      >
        Manage billing
      </Button>
      {error && (
        <p role="alert" className="text-caption text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}
