import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: { default: "Owner", template: `%s · ${SITE_NAME} owner` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <header className="border-b border-sand">
        <div className="mx-auto flex h-14 max-w-300 items-center justify-between px-5">
          <Link
            href="/admin"
            className="font-serif text-card-sm font-semibold text-ink no-underline"
          >
            {SITE_NAME} · owner
          </Link>
          <Link href="/app" className="text-label">
            Back to the app
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-300 flex-1 px-5 py-8">{children}</main>
    </div>
  );
}
