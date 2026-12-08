import { differenceInCalendarDays, formatDistanceStrict, parseISO } from "date-fns";
import { Baby } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChildForm } from "@/components/app/child-form";
import { FormNotice } from "@/components/app/form-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { requireStage } from "@/lib/auth";
import { formatLongDate, todayInDiary } from "@/lib/format";
import { listChildren } from "@/lib/queries/family";

export const metadata: Metadata = { title: "Children" };

export default async function ChildrenPage({ searchParams }: PageProps<"/app/children">) {
  const me = await requireStage("married");
  const params = await searchParams;
  const children = await listChildren();
  const today = parseISO(todayInDiary(me.timeZone));

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Children</h1>
        <p className="text-muted">
          Their firsts, their funny sayings, and letters for them to open when they&rsquo;re older.
        </p>
      </header>
      <FormNotice params={params} />
      {children.length === 0 ? (
        <EmptyState
          icon={Baby}
          title="No one here yet"
          description="Add a child, or one you're expecting."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {children.map((c) => (
            <li key={c.id}>
              <Link
                href={`/app/children/${c.id}`}
                className="flex h-full flex-col gap-1 rounded-xl border border-sand bg-ivory px-4 py-4 text-ink no-underline hover:bg-linen"
              >
                <span className="font-serif text-card font-semibold">{c.name}</span>
                <span className="text-caption text-muted">
                  {c.birthDate
                    ? `${formatDistanceStrict(parseISO(c.birthDate), today)} old · born ${formatLongDate(c.birthDate)}`
                    : c.dueDate
                      ? `Due ${formatLongDate(c.dueDate)} (${Math.max(0, differenceInCalendarDays(parseISO(c.dueDate), today))} days)`
                      : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ChildForm />
    </div>
  );
}
