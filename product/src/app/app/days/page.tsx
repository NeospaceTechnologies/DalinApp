import { format, parseISO } from "date-fns";
import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { requireCouple } from "@/lib/auth";
import { IMPORTANT_DATE_KINDS } from "@/lib/constants";
import { todayInDiary } from "@/lib/format";
import { listImportantDates, nextYearly, type ImportantDate } from "@/lib/queries/together";
import { deleteDay, saveDay } from "./actions";

export const metadata: Metadata = { title: "Birthdays & anniversaries" };

export default async function DaysPage({ searchParams }: PageProps<"/app/days">) {
  const { couple } = await requireCouple();
  const params = await searchParams;
  const dates = await listImportantDates();
  const today = todayInDiary(couple.timeZone);
  const editing =
    typeof params.edit === "string" ? dates.find((d) => d.id === params.edit) : undefined;
  const rows = dates
    .map((d) => ({ d, ...nextYearly(d.onDate, today) }))
    .sort((a, b) => a.inDays - b.inDays);

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Birthdays &amp; anniversaries</h1>
        <p className="text-muted">
          The days you never want to forget. The ones coming up in the next month show on Home.
          {couple.anniversary && (
            <>
              {" "}
              Your {couple.stage === "married" ? "wedding" : "relationship"} anniversary (
              {format(parseISO(couple.anniversary), "d MMMM yyyy")}) is set in{" "}
              <Link href="/app/settings">Settings</Link>.
            </>
          )}
        </p>
      </header>
      <FormNotice params={params} />

      <DayForm key={editing?.id ?? "new"} day={editing} />

      {rows.length === 0 ? (
        <EmptyState
          title="No dates yet"
          description="Add both your birthdays, family birthdays, and the anniversaries you keep."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map(({ d, next, inDays, years }) => {
            const kind = IMPORTANT_DATE_KINDS.find((k) => k.value === d.kind);
            return (
              <li key={d.id} className="flex items-center gap-3 rounded-xl bg-linen px-4 py-3">
                <span aria-hidden className="text-card-sm">
                  {kind?.emoji}
                </span>
                <div className="flex flex-1 flex-col">
                  <span className="font-medium">{d.title}</span>
                  <span className="text-caption text-muted">
                    {format(parseISO(next), "EEEE d MMMM")}
                    {" · "}
                    {inDays === 0 ? "today" : inDays === 1 ? "tomorrow" : `in ${inDays} days`}
                    {years > 0 &&
                      ` · ${d.kind === "birthday" ? "turns" : ""} ${years}${d.kind === "birthday" ? "" : ` year${years === 1 ? "" : "s"}`}`}
                  </span>
                </div>
                <Link
                  href={`/app/days?edit=${d.id}#day-form`}
                  aria-label={`Edit ${d.title}`}
                  className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-sand/40"
                >
                  <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
                </Link>
                <DeleteButton
                  iconOnly
                  label={`Delete ${d.title}`}
                  title="Delete this date?"
                  description="It will be removed for both of you."
                  action={deleteDay.bind(null, d.id)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DayForm({ day }: { day?: ImportantDate }) {
  return (
    <form
      id="day-form"
      action={saveDay}
      className="flex scroll-mt-24 flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
    >
      <h2 className="font-serif text-card-sm font-semibold">{day ? "Edit date" : "Add a date"}</h2>
      {day && <input type="hidden" name="id" value={day.id} />}
      <Field id="day-title" label="Name" required>
        <Input
          id="day-title"
          name="title"
          required
          maxLength={120}
          defaultValue={day?.title}
          placeholder="Mum's birthday"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="day-kind" label="Kind">
          <Select id="day-kind" name="kind" defaultValue={day?.kind ?? "birthday"}>
            {IMPORTANT_DATE_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.emoji} {k.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="day-date" label="Date" required hint="The first one, e.g. the birth date.">
          <Input id="day-date" name="onDate" type="date" required defaultValue={day?.onDate} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{day ? "Save" : "Add"}</SubmitButton>
        {day && (
          <Link href="/app/days" className="flex min-h-11 items-center px-3 font-medium">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
