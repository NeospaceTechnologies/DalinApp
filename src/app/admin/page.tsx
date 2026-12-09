import { addDays, differenceInCalendarMonths, format, parseISO } from "date-fns";
import { EyeOff, FilePen, GraduationCap, ListChecks, Plus } from "lucide-react";
import Link from "next/link";
import { DailyWords } from "@/components/admin/daily-word";
import { AdminEntryCard } from "@/components/admin/entry-card";
import { NEW_ENTRY_HREF } from "@/components/admin/nav-items";
import { NotesPanel } from "@/components/admin/notes-panel";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireMember } from "@/lib/auth";
import { signedSources } from "@/lib/cloudinary";
import { wordsForDay } from "@/lib/daily-words";
import { greetingInDiary, longTodayInDiary, todayInDiary } from "@/lib/format";
import { listAuthors, listEntries, type EntryListItem } from "@/lib/queries/entries";
import { countDrafts, getDraft, getTargetDrafts } from "@/lib/queries/drafts";
import { FOUNDATION_ENABLED } from "@/lib/foundation";
import { countNewApplications } from "@/lib/queries/foundation";
import { getDashboardNotes } from "@/lib/queries/notes";
import { getMomentsEnabled } from "@/lib/queries/settings";
import { countMyWorkToday } from "@/lib/queries/work";

/** How many entries the dashboard shows before pointing to the Timeline. */
const LIMIT = 500;

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const member = await requireMember();
  const { draft: draftParam } = await searchParams;
  const [
    { entries, hasMore },
    notes,
    momentsEnabled,
    draftCount,
    noteDraft,
    newApplications,
    work,
  ] = await Promise.all([
    listEntries({ limit: LIMIT }),
    getDashboardNotes(),
    getMomentsEnabled(),
    countDrafts(),
    // Reopening a note draft from /admin/drafts: ?draft=<id>.
    typeof draftParam === "string" ? getDraft(draftParam, "note") : null,
    FOUNDATION_ENABLED ? countNewApplications() : 0,
    countMyWorkToday(),
  ]);
  const replyDrafts = await getTargetDrafts(
    "note_reply",
    [...notes.today, ...notes.earlier].filter((n) => !n.reply).map((n) => n.id),
  );
  // The second of us (by account age) gets the other half of each list.
  const authors = await listAuthors();
  const viewer = authors.findIndex((a) => a.id === member.id) === 1 ? 1 : 0;

  const now = new Date();
  const today = todayInDiary(now);
  const tomorrow = format(addDays(parseISO(today), 1), "yyyy-MM-dd");
  const thisMonth = today.slice(0, 7);
  const inMonth = entries.filter((e) => e.entryDate.startsWith(thisMonth)).length;
  const shared = entries.filter((e) => e.visibility === "public").length;
  const memories = onThisDay(entries, today);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-caption text-muted">{longTodayInDiary(now)}</span>
          <h1 className="text-section-lg leading-tight">
            {greetingInDiary(now)}, {member.displayName}
          </h1>
        </div>
        <Avatar
          name={member.displayName}
          size="md"
          image={member.avatarPath ? signedSources(member.avatarPath, 256) : null}
        />
      </header>

      {!momentsEnabled && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-rose-tint px-4 py-3 text-label text-danger-text"
        >
          <EyeOff aria-hidden className="size-4.5 shrink-0" strokeWidth={1.8} />
          <span className="flex-1">
            Moments is hidden from visitors, so public entries don&rsquo;t show on the site.
          </span>
          <Link href="/admin/settings" className="font-semibold text-danger-text underline">
            Turn it on in Settings
          </Link>
        </div>
      )}

      <section aria-label="For you today" className="flex flex-col gap-3">
        <DailyWords words={wordsForDay(today, viewer)} />
        <NotesPanel
          key={noteDraft?.id}
          notes={notes}
          today={today}
          tomorrow={tomorrow}
          replyDrafts={Object.fromEntries(
            [...replyDrafts].map(([noteId, d]) => [noteId, { id: d.id, reply: d.payload.reply }]),
          )}
          noteDraft={noteDraft && { id: noteDraft.id, ...noteDraft.payload }}
        />
        {notes.setupNeeded && (
          <p className="text-caption text-muted">
            Personal notes switch on once migrations 0006 and 0008 have been run in Supabase.
          </p>
        )}
      </section>

      <Link
        href={NEW_ENTRY_HREF}
        className={buttonClasses({ size: "lg", fullWidth: true, className: "h-14" })}
      >
        <Plus aria-hidden className="size-5" strokeWidth={2} />
        New entry
      </Link>

      {work.due > 0 && (
        <Link
          href="/admin/work"
          className="-mt-5 flex min-h-11 items-center justify-center gap-2 self-center text-label font-medium"
        >
          <ListChecks aria-hidden className="size-4.5" strokeWidth={1.8} />
          {work.due === 1 ? "1 task for today" : `${work.due} tasks for today`}
          {work.overdue > 0 && ` (${work.overdue} overdue)`}
        </Link>
      )}

      {newApplications > 0 && (
        <Link
          href="/admin/foundation?status=new"
          className="-mt-5 flex min-h-11 items-center justify-center gap-2 self-center text-label font-medium"
        >
          <GraduationCap aria-hidden className="size-4.5" strokeWidth={1.8} />
          {newApplications === 1
            ? "1 new foundation application"
            : `${newApplications} new foundation applications`}
        </Link>
      )}

      {draftCount > 0 && (
        <Link
          href="/admin/drafts"
          className="-mt-5 flex min-h-11 items-center justify-center gap-2 self-center text-label font-medium"
        >
          <FilePen aria-hidden className="size-4.5" strokeWidth={1.8} />
          {draftCount === 1
            ? "You have 1 unfinished draft"
            : `You have ${draftCount} unfinished drafts`}
        </Link>
      )}

      <section aria-label="Counts" className="grid grid-cols-3 gap-3">
        <Stat value={inMonth} label={`in ${format(parseISO(`${thisMonth}-01`), "MMMM")}`} />
        <Stat value={shared} label="shared publicly" />
        <Stat value={hasMore ? `${LIMIT}+` : entries.length} label="entries in all" />
      </section>

      {memories.length > 0 && (
        <section aria-labelledby="on-this-day" className="flex flex-col gap-3">
          <h2 id="on-this-day" className="text-section">
            On this day
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {memories.map(({ entry, ago }, i) => (
              <AdminEntryCard key={entry.id} entry={entry} index={i} note={ago} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="all-entries" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="all-entries" className="text-section">
            All our entries
          </h2>
          <Link
            href="/admin/timeline"
            className="flex min-h-11 items-center text-[0.9375rem] font-medium no-underline"
          >
            Search &amp; filter
          </Link>
        </div>
        {entries.length === 0 ? (
          <EmptyState title="No entries yet" description="Your first page is waiting." />
        ) : (
          <>
            <p className="text-caption text-muted">
              Private and public. Tap a photo to view and zoom; tap the title to open the entry.
            </p>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry, i) => (
                <AdminEntryCard key={entry.id} entry={entry} index={i} />
              ))}
            </div>
            {hasMore && (
              <Link
                href="/admin/timeline"
                className={buttonClasses({ variant: "secondary", className: "self-center" })}
              >
                See older entries in the Timeline
              </Link>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-linen p-3 md:p-4">
      <span className="font-serif text-title leading-none font-semibold">{value}</span>
      <span className="text-caption leading-tight text-muted">{label}</span>
    </div>
  );
}

/** Earlier entries from the same day of the month: "1 year ago", "3 months ago". */
function onThisDay(entries: EntryListItem[], today: string) {
  const day = today.slice(8);
  return entries
    .filter((e) => e.entryDate < today && e.entryDate.slice(8) === day)
    .slice(0, 6)
    .map((entry) => {
      const months = differenceInCalendarMonths(parseISO(today), parseISO(entry.entryDate));
      const years = months / 12;
      const ago = Number.isInteger(years)
        ? `${years} year${years === 1 ? "" : "s"} ago`
        : `${months} month${months === 1 ? "" : "s"} ago`;
      return { entry, ago: `${ago} · ${format(parseISO(entry.entryDate), "d MMM yyyy")}` };
    });
}
