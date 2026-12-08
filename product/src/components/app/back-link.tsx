import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/** "← Wedding planner" style link above a sub-page title. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-2 flex min-h-11 items-center gap-1.5 self-start px-2 text-label font-medium no-underline"
    >
      <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
      {children}
    </Link>
  );
}
