import { Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/ui/logo-mark";
import { Suspense } from "react";
import { JoinCoupleForm } from "@/components/onboarding/onboarding-forms";
import { buttonClasses } from "@/components/ui/button";
import { currentCouple } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "You're invited",
  description: "Your partner invited you to share a private space for the two of you.",
  robots: { index: false },
};

/** The link a partner shares. Works signed in or out; the code is checked on joining. */
export default function JoinPage(props: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-ivory" />}>
      <JoinPageContent {...props} />
    </Suspense>
  );
}

async function JoinPageContent({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const couple = signedIn ? await currentCouple() : null;
  const here = `/join/${encodeURIComponent(code)}`;

  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <header className="mx-auto w-full max-w-120 px-4 pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-serif text-card-sm font-semibold text-ink no-underline"
        >
          <LogoMark />
          {SITE_NAME}
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-120 flex-col gap-6 px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Heart aria-hidden className="size-10 text-accent" strokeWidth={1.5} />
          <h1 className="text-title">You&rsquo;re invited</h1>
          <p className="text-ink-soft">
            Your partner has set up a private space on {SITE_NAME} for the two of you: your diary,
            photos, love notes and plans, together.
          </p>
        </div>

        {!signedIn ? (
          <div className="flex flex-col gap-3">
            <Link
              href={`/signup?next=${encodeURIComponent(here)}`}
              className={buttonClasses({ fullWidth: true })}
            >
              Create my account
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent(here)}`}
              className={buttonClasses({ variant: "secondary", fullWidth: true })}
            >
              I already have an account
            </Link>
            <p className="text-center text-caption text-muted">
              Your partner&rsquo;s subscription covers you. Nothing to pay.
            </p>
          </div>
        ) : couple ? (
          <p className="rounded-xl bg-linen px-4 py-3 text-center text-ink-soft">
            You&rsquo;re already in a space ({couple.name}). <Link href="/app">Open it</Link>
          </p>
        ) : (
          <JoinCoupleForm code={code} />
        )}
      </main>
    </div>
  );
}
