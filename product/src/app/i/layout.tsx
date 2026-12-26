import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/ui/logo-mark";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Your invitation",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Guest pages: no sign-in, reached by a private invitation link. */
export default function GuestLayout({ children }: LayoutProps<"/i">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <main className="mx-auto flex w-full max-w-130 flex-1 flex-col px-5 pt-10 pb-12">
        <Suspense fallback={<p className="text-center text-muted">Opening your invitation…</p>}>
          {children}
        </Suspense>
      </main>
      <footer className="px-5 pb-6 text-center text-caption text-muted">
        Invitation made with{" "}
        <Link href="/" className="inline-flex items-center gap-1 align-middle">
          <LogoMark className="size-4" />
          {SITE_NAME}
        </Link>
      </footer>
    </div>
  );
}
