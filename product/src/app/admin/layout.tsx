import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/ui/logo-mark";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/admin";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: { default: "Admin", template: `%s · ${SITE_NAME} admin` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <header className="border-b border-sand">
        <div className="mx-auto flex max-w-300 flex-col gap-2 px-5 pt-3 pb-2">
          <div className="flex h-11 items-center justify-between gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 font-serif text-card-sm font-semibold text-ink no-underline"
            >
              <LogoMark />
              {SITE_NAME} · admin
            </Link>
            <Link href="/app" className="text-label">
              Back to the app
            </Link>
          </div>
          <Suspense fallback={<div className="h-11" />}>
            <Nav />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-300 flex-1 px-5 py-8">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Nav() {
  const { role } = await requireAdmin();
  return (
    <div className="flex items-center justify-between gap-3">
      <AdminNav role={role} />
      <span className="hidden shrink-0 text-caption text-muted sm:block">
        {role === "super" ? "Super admin" : "Support"}
      </span>
    </div>
  );
}
