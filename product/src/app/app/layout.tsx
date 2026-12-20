import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app/app-header";
import { BottomNav } from "@/components/app/bottom-nav";
import { TimeZoneProvider } from "@/components/app/time-zone";
import { requireCouple } from "@/lib/auth";
import { accessSummary } from "@/lib/access";
import { cn } from "@/lib/utils";
import AppLoading from "./loading";

export const metadata: Metadata = {
  title: { default: "Home", template: "%s · Dalin" },
  robots: { index: false, follow: false },
};

const MAIN = "mx-auto w-full max-w-300 flex-1 px-5 pt-8 pb-10 md:px-6 md:pb-16";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <Suspense
        fallback={
          <>
            <AppHeader stage={null} />
            <main className={MAIN}>
              <AppLoading />
            </main>
          </>
        }
      >
        <Shell>{children}</Shell>
      </Suspense>
    </div>
  );
}

/**
 * Renders the app only for someone signed in and part of a couple (else to
 * /login or /onboarding), with the trial or read-only banner and the couple's
 * time zone. Every page and Server Action checks again; this is not the only gate.
 */
async function Shell({ children }: { children: React.ReactNode }) {
  const { couple } = await requireCouple();
  const access = accessSummary(couple);
  return (
    <TimeZoneProvider zone={couple.timeZone}>
      <AppHeader stage={couple.stage} />
      {access.tone !== "ok" && (
        <div
          role="status"
          className={cn(
            "px-4 py-2.5 text-center text-label print:hidden",
            access.tone === "urgent" ? "bg-rose-tint text-danger-text" : "bg-linen text-ink-soft",
          )}
        >
          {access.text}{" "}
          <Link href="/app/plan" className="font-semibold">
            Choose a plan
          </Link>
        </div>
      )}
      <main className={MAIN}>{children}</main>
      <BottomNav stage={couple.stage} />
    </TimeZoneProvider>
  );
}
