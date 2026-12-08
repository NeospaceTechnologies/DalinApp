import { format, parseISO } from "date-fns";
import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/app/print-button";
import { requireCouple, requireStage } from "@/lib/auth";
import { CHECKIN_AREAS, MILESTONE_KINDS } from "@/lib/constants";
import { categoryLabel, todayInDiary } from "@/lib/format";
import { listBooks } from "@/lib/queries/books";
import { listEntries } from "@/lib/queries/entries";
import { listCheckins, listJournal } from "@/lib/queries/family";
import { listDateIdeas, listMilestones } from "@/lib/queries/together";
import { listVisions } from "@/lib/queries/visions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Our year" };

export default async function YearPage({ searchParams }: PageProps<"/app/year">) {
  const me = await requireStage("married");
  const { couple } = await requireCouple();
  const params = await searchParams;
  const thisYear = Number(todayInDiary(me.timeZone).slice(0, 4));
  const year =
    typeof params.y === "string" && /^\d{4}$/.test(params.y) ? Number(params.y) : thisYear;
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const inYear = (d: string | null | undefined) => !!d && d >= from && d <= to;

  const [{ entries, hasMore }, milestones, { books }, { visions }, journal, checkins, dates] =
    await Promise.all([
      listEntries({ from, to, limit: 1000 }),
      listMilestones(),
      listBooks(),
      listVisions(),
      listJournal(),
      listCheckins(),
      listDateIdeas(),
    ]);
  const ms = milestones.filter((m) => inYear(m.happenedOn));
  const finished = books.filter((b) => inYear(b.finishedOn));
  const achieved = visions.filter((v) => inYear(v.achievedOn));
  const answered = journal.filter((j) => inYear(j.answeredOn));
  const grateful = journal.filter(
    (j) => j.kind === "gratitude" && inYear(j.createdAt.slice(0, 10)),
  );
  const datesDone = dates.filter((d) => inYear(d.doneOn));
  const yearCheckins = checkins.filter((c) => inYear(c.month));
  const byMonth = new Map<string, typeof entries>();
  for (const e of [...entries].reverse()) {
    const k = e.entryDate.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), e]);
  }
  const areaAverage = (key: string) => {
    const v = yearCheckins
      .map((c) => c.scores[key])
      .filter((n): n is number => typeof n === "number");
    return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null;
  };

  return (
    <article className="mx-auto flex w-full max-w-180 flex-col gap-8 print:max-w-none">
      <nav
        aria-label="Year"
        className="flex flex-wrap items-center justify-between gap-2 print:hidden"
      >
        <div className="flex gap-1">
          {[year - 1, year, year + 1]
            .filter((y) => y <= thisYear)
            .map((y) => (
              <Link
                key={y}
                href={`/app/year?y=${y}`}
                aria-current={y === year ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-xl px-3 no-underline",
                  y === year ? "bg-rose-tint font-semibold text-accent-deep" : "text-ink",
                )}
              >
                {y}
              </Link>
            ))}
        </div>
        <PrintButton />
      </nav>

      <header className="flex flex-col items-center gap-2 py-6 text-center">
        <span className="text-caption font-medium tracking-[2px] text-muted uppercase">
          Our year
        </span>
        <h1 className="font-serif text-title-lg leading-none">{year}</h1>
        <p className="font-serif text-section italic">{couple.name}</p>
      </header>

      <section aria-label="The year in numbers" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat n={hasMore ? `${entries.length}+` : entries.length} label="diary entries" />
        <Stat n={ms.length} label="milestones" />
        <Stat n={datesDone.length} label="dates together" />
        <Stat n={finished.length} label="books finished" />
        <Stat n={achieved.length} label="dreams achieved" />
        <Stat n={answered.length} label="prayers answered" />
        <Stat n={grateful.length} label="thank-yous written" />
        <Stat n={yearCheckins.length} label="check-ins" />
      </section>

      {ms.length > 0 && (
        <Section title="Milestones">
          <ul className="flex flex-col gap-2">
            {ms.map((m) => (
              <li key={m.id}>
                <span className="text-muted">{format(parseISO(m.happenedOn), "d MMM")} · </span>
                {MILESTONE_KINDS.find((k) => k.value === m.kind)?.emoji} {m.title}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {byMonth.size > 0 && (
        <Section title="Month by month">
          <div className="flex flex-col gap-5">
            {[...byMonth].map(([ym, list]) => (
              <div key={ym} className="break-inside-avoid">
                <h3 className="mb-1 font-serif text-card-sm font-semibold">
                  {format(parseISO(`${ym}-01`), "MMMM")}
                </h3>
                <ul className="flex flex-col gap-0.5">
                  {list.map((e) => (
                    <li key={e.id} className="text-ink-soft">
                      <span className="text-muted">{format(parseISO(e.entryDate), "d")} · </span>
                      {e.title}
                      <span className="text-caption text-muted">
                        {" "}
                        · {categoryLabel(e.category)} · {e.authorName}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>
      )}

      {datesDone.length > 0 && (
        <Section title="Dates we went on">
          <ul className="list-disc pl-5">
            {datesDone.map((d) => (
              <li key={d.id}>{d.title}</li>
            ))}
          </ul>
        </Section>
      )}

      {achieved.length > 0 && (
        <Section title="Dreams we reached">
          <ul className="list-disc pl-5">
            {achieved.map((v) => (
              <li key={v.id}>{v.title}</li>
            ))}
          </ul>
        </Section>
      )}

      {answered.length > 0 && (
        <Section title="Answered prayers">
          <ul className="flex flex-col gap-2">
            {answered.map((j) => (
              <li key={j.id} className="break-inside-avoid">
                {j.body}
                {j.answerNote && <span className="text-muted"> · {j.answerNote}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {finished.length > 0 && (
        <Section title="Books we finished">
          <ul className="list-disc pl-5">
            {finished.map((b) => (
              <li key={b.id}>
                {b.title} <span className="text-muted">by {b.author}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {yearCheckins.length > 0 && (
        <Section title="How we did (average check-in, out of 5)">
          <ul className="grid gap-1 sm:grid-cols-2">
            {CHECKIN_AREAS.map((a) => (
              <li key={a.key} className="flex justify-between gap-2">
                <span className="text-ink-soft">{a.label}</span>
                <span className="font-medium">{areaAverage(a.key) ?? "–"}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <p className="pb-6 text-center font-serif text-quote text-muted italic">
        Here&rsquo;s to the next one.
      </p>
    </article>
  );
}

function Stat({ n, label }: { n: number | string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-xl bg-linen p-3 text-center print:border print:border-sand print:bg-transparent">
      <span className="font-serif text-section font-semibold">{n}</span>
      <span className="text-caption text-muted">{label}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex break-inside-avoid-page flex-col gap-3">
      <h2 className="border-b border-sand pb-1 text-section">{title}</h2>
      {children}
    </section>
  );
}
