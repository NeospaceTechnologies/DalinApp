import { differenceInCalendarDays, parseISO } from "date-fns";
import { ClipboardCheck, DoorOpen, Gift, Settings2, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { requireMember } from "@/lib/auth";
import { formatLongDate, formatMoney, todayInDiary } from "@/lib/format";
import {
  getWedding,
  guestTotals,
  listBudget,
  listGifts,
  listGuests,
  listWeddingTasks,
} from "@/lib/queries/wedding";
import { startWedding } from "./actions";

export const metadata: Metadata = { title: "Wedding planner" };

export default async function WeddingPage({ searchParams }: PageProps<"/app/wedding">) {
  const me = await requireMember();
  const params = await searchParams;
  const wedding = await getWedding();

  if (!wedding) {
    if (me.stage === "married")
      return (
        <div className="mx-auto flex w-full max-w-180 flex-col gap-4">
          <h1 className="text-title">Wedding planner</h1>
          <p className="text-muted">
            The planner is for couples getting ready to marry. Your story and diary keep the
            memories of your day.
          </p>
        </div>
      );
    return (
      <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-title">Plan your wedding</h1>
          <p className="text-muted">
            Checklist, budget, guest list, invitations with RSVP, QR access cards for the door, and
            a record of gifts, all in one place for the two of you.
          </p>
        </header>
        <FormNotice params={params} />
        <form
          action={startWedding}
          className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
        >
          <Field
            id="w-title"
            label="How your names appear"
            required
            hint="On invitations, e.g. Ada & Tobi."
          >
            <Input id="w-title" name="title" required maxLength={120} placeholder="Ada & Tobi" />
          </Field>
          <Field id="w-date" label="Wedding date" hint="Optional; you can set it later.">
            <Input id="w-date" name="weddingDate" type="date" min={todayInDiary(me.timeZone)} />
          </Field>
          <SubmitButton className="self-start">Start planning</SubmitButton>
        </form>
      </div>
    );
  }

  const [guests, budget, tasks, gifts] = await Promise.all([
    listGuests(),
    listBudget(),
    listWeddingTasks(),
    listGifts(),
  ]);
  const today = todayInDiary(me.timeZone);
  const daysLeft = wedding.weddingDate
    ? differenceInCalendarDays(parseISO(wedding.weddingDate), parseISO(today))
    : null;
  const totals = guestTotals(guests);
  const planned = budget.reduce((n, b) => n + (b.actual ?? b.estimated), 0);
  const paid = budget.reduce((n, b) => n + b.paid, 0);
  const done = tasks.filter((t) => t.done).length;
  const money = (n: number) => formatMoney(n, wedding.currency);

  const cards = [
    {
      href: "/app/wedding/checklist",
      icon: ClipboardCheck,
      title: "Checklist",
      line: `${done} of ${tasks.length} done`,
    },
    {
      href: "/app/wedding/budget",
      icon: Wallet,
      title: "Budget",
      line: wedding.budgetTotal
        ? `${money(planned)} of ${money(wedding.budgetTotal)} · ${money(paid)} paid`
        : `${money(planned)} planned · ${money(paid)} paid`,
    },
    {
      href: "/app/wedding/guests",
      icon: Users,
      title: "Guests & invitations",
      line: `${totals.invitations} invitations · ${totals.coming} coming · ${totals.pending} waiting`,
    },
    {
      href: "/app/wedding/checkin",
      icon: DoorOpen,
      title: "Door check-in",
      line: totals.arrived ? `${totals.arrived} arrived` : "QR access cards and the door list",
    },
    {
      href: "/app/wedding/gifts",
      icon: Gift,
      title: "Gifts",
      line: `${gifts.length} recorded · ${gifts.filter((g) => !g.thanked).length} to thank`,
    },
    {
      href: "/app/wedding/details",
      icon: Settings2,
      title: "Wedding details",
      line: "Date, venues, dress code, RSVP date, currency",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1 text-center">
        <span className="text-caption font-medium tracking-[1px] text-muted uppercase">
          Wedding planner
        </span>
        <h1 className="font-serif text-title md:text-title-lg">{wedding.title}</h1>
        {wedding.weddingDate ? (
          <p className="text-ink-soft">
            {formatLongDate(wedding.weddingDate)}
            {wedding.venue && ` · ${wedding.venue}`}
          </p>
        ) : (
          <p className="text-muted">
            <Link href="/app/wedding/details">Set the date</Link> to start the countdown.
          </p>
        )}
        {daysLeft !== null && daysLeft >= 0 && (
          <p className="mt-2 font-serif text-section text-accent-dark">
            {daysLeft === 0
              ? "Today is the day!"
              : `${daysLeft.toLocaleString()} day${daysLeft === 1 ? "" : "s"} to go`}
          </p>
        )}
      </header>
      <FormNotice params={params} />

      <ul className="grid gap-3 sm:grid-cols-2">
        {cards.map(({ href, icon: Icon, title, line }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full items-start gap-3 rounded-xl border border-sand bg-ivory px-4 py-4 text-ink no-underline hover:bg-linen"
            >
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.8} />
              <span className="flex flex-col gap-0.5">
                <span className="font-serif text-card-sm font-semibold">{title}</span>
                <span className="text-caption text-muted">{line}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
