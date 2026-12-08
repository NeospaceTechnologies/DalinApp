"use client";

import { useActionState } from "react";
import { joinWaitlist } from "@/app/(marketing)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, {});

  if (state.done) {
    return (
      <p role="status" className="rounded-xl bg-ivory px-4 py-3 text-center text-ink">
        You&rsquo;re on the list. We&rsquo;ll email you when it opens.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          name="email"
          type="email"
          autoComplete="email"
          aria-label="Your email"
          placeholder="Your email"
          defaultValue={state.email}
          className="bg-ivory"
        />
        <Button type="submit" pending={pending} className="sm:w-auto">
          Join the waitlist
        </Button>
      </div>
      <label className="flex items-start gap-3 text-label text-ink-soft">
        <input
          type="checkbox"
          name="consent"
          className="mt-0.5 size-5 shrink-0 accent-accent-dark"
        />
        <span>Email me when it opens, and about related news. Unsubscribe any time.</span>
      </label>
      {state.error && (
        <p role="alert" className="text-label text-danger-text">
          {state.error}
        </p>
      )}
    </form>
  );
}
