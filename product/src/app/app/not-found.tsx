import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function AppNotFound() {
  return (
    <section className="flex flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-section-lg">Not found</h1>
      <p className="max-w-80 text-ink-soft">It may have been deleted, or the link is wrong.</p>
      <Link href="/app" className={buttonClasses({ className: "mt-2" })}>
        Back home
      </Link>
    </section>
  );
}
