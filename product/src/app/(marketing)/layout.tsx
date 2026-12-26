import Link from "next/link";
import { HolidayDecor, HolidayHat } from "@/components/marketing/holiday";
import { LogoMark } from "@/components/ui/logo-mark";
import { buttonClasses } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/constants";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <HolidayDecor />
      <header className="sticky top-0 z-20 border-b border-sand/70 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-280 items-center gap-2 px-4 py-3">
          <Link
            href="/"
            className="relative mr-auto inline-flex items-center gap-2 font-serif text-card font-semibold text-ink no-underline"
          >
            <HolidayHat />
            <LogoMark className="size-8" />
            {SITE_NAME}
          </Link>
          <Link
            href="/about"
            className="hidden h-11 items-center rounded-xl px-3 text-label font-medium text-ink no-underline hover:bg-linen sm:flex"
          >
            About
          </Link>
          <Link
            href="/#pricing"
            className="hidden h-11 items-center rounded-xl px-3 text-label font-medium text-ink no-underline hover:bg-linen sm:flex"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className="flex h-11 items-center rounded-xl px-3 text-label font-medium text-ink no-underline hover:bg-linen"
          >
            Sign in
          </Link>
          <Link href="/signup" className={buttonClasses({ size: "sm" })}>
            Try free
          </Link>
        </div>
        {/* Phones: About and Pricing don't fit beside Sign in and Try free, so they get a row of their own. */}
        <nav aria-label="Site" className="border-t border-sand/70 sm:hidden">
          <div className="mx-auto flex w-full max-w-280 items-center gap-1 px-2">
            <Link
              href="/about"
              className="flex h-11 flex-1 items-center justify-center rounded-xl text-label font-medium text-ink no-underline hover:bg-linen"
            >
              About
            </Link>
            <Link
              href="/#pricing"
              className="flex h-11 flex-1 items-center justify-center rounded-xl text-label font-medium text-ink no-underline hover:bg-linen"
            >
              Pricing
            </Link>
          </div>
        </nav>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-sand">
        <div className="mx-auto flex w-full max-w-280 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8 text-label text-muted">
          <span className="mr-auto inline-flex items-center gap-2 font-serif text-card-sm font-semibold text-ink">
            <LogoMark className="size-6" />
            {SITE_NAME}
          </span>
          <Link href="/about" className="text-muted">
            About
          </Link>
          <Link href="/#pricing" className="text-muted">
            Pricing
          </Link>
          <Link href="/privacy" className="text-muted">
            Privacy
          </Link>
          <Link href="/terms" className="text-muted">
            Terms
          </Link>
          <span>© {SITE_NAME}</span>
        </div>
      </footer>
    </div>
  );
}
