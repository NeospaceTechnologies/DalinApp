import {
  addDays,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  format,
  parseISO,
} from "date-fns";
import { CalendarHeart, FilePen, Gem, ListChecks, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DailyWords } from "@/components/app/daily-word";
import { AdminEntryCard } from "@/components/app/entry-card";
import { InviteCard } from "@/components/app/invite-card";
import { NEW_ENTRY_HREF } from "@/components/app/nav-items";
import { NotesPanel } from "@/components/app/notes-panel";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCode, requireCouple, requireMember } from "@/lib/auth";
import { IMPORTANT_DATE_KINDS } from "@/lib/constants";
import { wordsForDay } from "@/lib/daily-words";
import { greetingInDiary, longTodayInDiary, todayInDiary } from "@/lib/format";
import { avatarSources } from "@/lib/images";
import { countDrafts, getDraft, getTargetDrafts } from "@/lib/queries/drafts";
import { listEntries, type EntryListItem } from "@/lib/queries/entries";
import { getDashboardNotes } from "@/lib/queries/notes";
import { listImportantDates, upcomingDates } from "@/lib/queries/together";
import { getWedding } from "@/lib/queries/wedding";
import { countMyWorkToday } from "@/lib/queries/work";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Home" };

/** How many entries Home shows before pointing to the Timeline. */
const LIMIT = 60;

export default async function HomePage({ searchParams }: PageProps<"/app">) {
  const [member, { couple }] = await Promise.all([requireMember(), requireCouple()]);
  const params = await searchParams;
  const { welcome, joined, password, gift, draft: draftParam } = params;
  const married = couple.stage === "married";

  const [{ entries, hasMore }, notes, draftCount, noteDraft, dates, wedding, work] =
    await Promise.all([
      listEntries({ limit: LIMIT }),
      getDashboardNotes(),
      countDrafts(),
      // Reopening a note draft from /app/drafts: ?draft=<id>.
      typeof draftParam === "string" ? getDraft(draftParam, "note") : null,
      listImportantDates(),
      married ? null : getWedding(),
      married ? countMyWorkToday() : null,
    ]);
  const replyDrafts = await getTargetDrafts(
    "note_reply",
    [...notes.today, ...notes.earlier].filter((n) => !n.reply).map((n) => n.id),
  );

  // The second member gets the other half of each list, so the words differ.
  const viewer = couple.members.findIndex((m) => m.id === member.id) === 1 ? 1 : 0;
  const faith = member.faith ?? "none";

  const now = new Date();
  const today = todayInDiary(couple.timeZone, now);
  const tomorrow = format(addDays(parseISO(today), 1), "yyyy-MM-dd");
  const thisMonth = today.slice(0, 7);
  const inMonth = entries.filter((e) => e.entryDate.startsWith(thisMonth)).length;
  const memories = onThisDay(entries, today);
  const together = couple.anniversary
    ? differenceInCalendarDays(parseISO(today), parseISO(couple.anniversary))
    : null;
  const upcoming = upcomingDates(
    dates,
    today,
    30,
    couple.anniversary
      ? [
          {
            title: married ? "Your wedding anniversary" : "Your anniversary",
            kind: "anniversary",
            onDate: couple.anniversary,
          },
        ]
      : [],
  );
  const weddingIn =
    wedding?.weddingDate != null
      ? differenceInCalendarDays(parseISO(wedding.weddingDate), parseISO(today))
      : null;
  const invite = couple.invite && parseISO(couple.invite.expiresAt) > now ? couple.invite : null;

  return (
    <div className="flex flex-col gap-8">
      {(welcome || joined || password) && (
        <p role="status" className="rounded-xl bg-rose-tint px-4 py-3 text-accent-deep">
          {password
            ? "Your password is changed. Other devices have been signed out."
            : joined
              ? `You've joined ${couple.name}. Welcome!`
              : gift
                ? `Your space is ready, and your gift code is on: Dalin is free until ${format(parseISO(couple.trialEndsAt), "d MMMM")}. Now invite your partner.`
                : "Your space is ready. Now invite your partner."}
        </p>
      )}

      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-caption text-muted">{longTodayInDiary(couple.timeZone, now)}</span>
          <h1 className="text-section-lg leading-tight">
            {greetingInDiary(couple.timeZone, now)}, {member.displayName}
          </h1>
          {together !== null && together >= 0 && (
            <p className="text-ink-soft">
              {married ? "Married" : "Together"} for {together.toLocaleString()} day
              {together === 1 ? "" : "s"}.
            </p>
          )}
        </div>
        <Avatar name={member.displayName} size="md" image={avatarSources(member.avatarPath)} />
      </header>

      {!member.partner && (
        <InviteCard
          code={invite ? formatCode(invite.code) : null}
          link={invite ? `${siteUrl()}/join/${invite.code}` : null}
          expiresLabel={
            invite
              ? `This invite works until ${format(parseISO(invite.expiresAt), "d MMMM")}.`
              : null
          }
        />
      )}

      {weddingIn !== null && weddingIn >= 0 && (
        <Link
          href="/app/wedding"
          className="flex items-center gap-3 rounded-xl bg-rose-tint px-4 py-3 text-accent-deep no-underline"
        >
          <Gem aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
          <span className="flex-1 font-medium">
            {weddingIn === 0
              ? "Today is your wedding day!"
              : `${weddingIn.toLocaleString()} day${weddingIn === 1 ? "" : "s"} until ${wedding!.title}`}
          </span>
        </Link>
      )}

      <section aria-label="For you today" className="flex flex-col gap-3">
        <DailyWords words={wordsForDay(today, viewer, faith)} faith={faith} />
        {!member.faith && (
          <p className="text-caption text-muted">
            Want a daily Bible or Quran verse too? Choose it in{" "}
            <Link href="/app/settings">Settings</Link>.
          </p>
        )}
        {member.partner && (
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
        )}
      </section>

      <Link
        href={NEW_ENTRY_HREF}
        className={buttonClasses({ size: "lg", fullWidth: true, className: "h-14" })}
      >
        <Plus aria-hidden className="size-5" strokeWidth={2} />
        New entry
      </Link>

      {work && work.due > 0 && (
        <Link
          href="/app/work"
          className="-mt-5 flex min-h-11 items-center justify-center gap-2 self-center text-label font-medium"
        >
          <ListChecks aria-hidden className="size-4.5" strokeWidth={1.8} />
          {work.due === 1 ? "1 task for today" : `${work.due} tasks for today`}
          {work.overdue > 0 && ` (${work.overdue} overdue)`}
        </Link>
      )}

      {draftCount > 0 && (
        <Link
          href="/app/drafts"
          className="-mt-5 flex min-h-11 items-center justify-center gap-2 self-center text-label font-medium"
        >
          <FilePen aria-hidden className="size-4.5" strokeWidth={1.8} />
          {draftCount === 1
            ? "You have 1 unfinished draft"
            : `You have ${draftCount} unfinished drafts`}
        </Link>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="coming-up" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="coming-up" className="text-section">
              Coming up
            </h2>
            <Link href="/app/days" className="flex min-h-11 items-center font-medium no-underline">
              All dates
            </Link>
          </div>
          <ul className="flex flex-col gap-2">
            {upcoming.map((d) => (
              <li key={d.key} className="flex items-center gap-3 rounded-xl bg-linen px-4 py-3">
                <span aria-hidden className="text-card-sm">
                  {IMPORTANT_DATE_KINDS.find((k) => k.value === d.kind)?.emoji ?? (
                    <CalendarHeart className="size-5" />
                  )}
                </span>
                <span className="flex-1 font-medium">{d.title}</span>
                <span className="text-caption text-muted">
                  {d.inDays === 0
                    ? "Today"
                    : d.inDays === 1
                      ? "Tomorrow"
                      : format(parseISO(d.next), "EEE d MMM")}
                  {d.years ? ` · ${d.years}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Counts" className="grid grid-cols-2 gap-3">
        <Stat value={inMonth} label={`in ${format(parseISO(`${thisMonth}-01`), "MMMM")}`} />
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

      <section aria-labelledby="recent" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="recent" className="text-section">
            Recent entries
          </h2>
          <Link
            href="/app/timeline"
            className="flex min-h-11 items-center text-[0.9375rem] font-medium no-underline"
          >
            Search &amp; filter
          </Link>
        </div>
        {entries.length === 0 ? (
          <EmptyState
            title="No entries yet"
            description="Your first page is waiting. Write about today, or a day you never want to forget."
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry, i) => (
                <AdminEntryCard key={entry.id} entry={entry} index={i} />
              ))}
            </div>
            {hasMore && (
              <Link
                href="/app/timeline"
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
