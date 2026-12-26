import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/ui/logo-mark";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CreateCoupleForm, JoinCoupleForm } from "@/components/onboarding/onboarding-forms";
import { currentCouple, requireUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Set up your space", robots: { index: false } };

export default function OnboardingPage(props: PageProps<"/onboarding">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-ivory" />}>
      <OnboardingPageContent {...props} />
    </Suspense>
  );
}

async function OnboardingPageContent({ searchParams }: PageProps<"/onboarding">) {
  const me = await requireUser("/onboarding");
  if (await currentCouple()) redirect("/app");
  const { join } = await searchParams;
  const joining = join === "1";

  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <header className="mx-auto w-full max-w-140 px-4 pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-serif text-card-sm font-semibold text-ink no-underline"
        >
          <LogoMark />
          {SITE_NAME}
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-140 flex-col gap-6 px-4 py-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-title">
            {joining ? "Join your partner" : `Welcome, ${me.displayName}`}
          </h1>
          <p className="text-muted">
            {joining
              ? "Enter the code your partner shared with you."
              : "Set up the space you'll share. Then invite your partner with a link or code."}
          </p>
        </div>

        <nav
          aria-label="Setup"
          className="grid grid-cols-2 rounded-xl bg-track p-1 text-label font-medium"
        >
          <Link
            href="/onboarding"
            aria-current={!joining ? "page" : undefined}
            className="flex h-11 items-center justify-center rounded-lg text-ink no-underline aria-[current=page]:bg-ivory aria-[current=page]:shadow-segment"
          >
            Start our space
          </Link>
          <Link
            href="/onboarding?join=1"
            aria-current={joining ? "page" : undefined}
            className="flex h-11 items-center justify-center rounded-lg text-ink no-underline aria-[current=page]:bg-ivory aria-[current=page]:shadow-segment"
          >
            I have a code
          </Link>
        </nav>

        {joining ? <JoinCoupleForm /> : <CreateCoupleForm myName={me.displayName} />}
      </main>
    </div>
  );
}
