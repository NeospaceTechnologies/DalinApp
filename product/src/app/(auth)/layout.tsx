import Link from "next/link";
import { Suspense } from "react";
import { HolidayDecor, HolidayHat } from "@/components/marketing/holiday";
import { LogoMark } from "@/components/ui/logo-mark";
import { SITE_NAME } from "@/lib/constants";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <HolidayDecor />
      <header className="mx-auto w-full max-w-120 px-4 pt-6">
        <Link
          href="/"
          className="relative inline-flex items-center gap-2 font-serif text-card-sm font-semibold text-ink no-underline"
        >
          <HolidayHat />
          <LogoMark />
          {SITE_NAME}
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-120 flex-1 flex-col justify-center gap-6 px-4 py-10">
        <Suspense fallback={null}>{children}</Suspense>
      </main>
    </div>
  );
}
