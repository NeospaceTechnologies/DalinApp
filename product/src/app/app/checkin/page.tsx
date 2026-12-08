import { format, parseISO } from "date-fns";
import { Lock } from "lucide-react";
import type { Metadata } from "next";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { requireStage } from "@/lib/auth";
import { CHECKIN_AREAS } from "@/lib/constants";
import { todayInDiary } from "@/lib/format";
import { checkinDoneBy, listCheckins, type Checkin } from "@/lib/queries/family";
import { saveCheckin } from "./actions";

export const metadata: Metadata = { title: "Monthly check-in" };

const SCALE = ["Struggling", "Not great", "Okay", "Good", "Wonderful"];

export default async function CheckinPage({ searchParams }: PageProps<"/app/checkin">) {
  const me = await requireStage("married");
  const params = await searchParams;
  const month = `${todayInDiary(me.timeZone).slice(0, 7)}-01`;
  const [all, doneBy] = await Promise.all([listCheckins(), checkinDoneBy(month)]);
  const mine = all.find((c) => c.month === month && c.profileId === me.id);
  const theirs = all.find((c) => c.month === month && c.profileId !== me.id);
  const partnerDone = doneBy.some((id) => id !== me.id);
  const partner = me.partner?.displayName ?? "Your partner";
  const past = [...new Set(all.filter((c) => c.month !== month).map((c) => c.month))];

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Monthly check-in</h1>
        <p className="text-muted">
          Five minutes, once a month: how are we really doing? You each answer on your own, then see
          each other&rsquo;s answers and talk about them.
        </p>
      </header>
      <FormNotice params={params} />

      <form
        action={saveCheckin}
        className="flex flex-col gap-5 rounded-xl border border-sand p-4 md:p-5"
      >
        <h2 className="font-serif text-card-sm font-semibold">
          {format(parseISO(month), "MMMM yyyy")}
          {mine && " · yours is done (you can still change it)"}
        </h2>
        {CHECKIN_AREAS.map((a) => (
          <fieldset key={a.key} className="flex flex-col gap-2">
            <legend className="mb-1 text-label font-medium">{a.label}</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {SCALE.map((label, i) => (
                <label
                  key={label}
                  className="flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl border border-line px-1 text-center text-micro has-checked:border-accent-dark has-checked:bg-rose-tint has-checked:text-accent-deep"
                >
                  <input
                    type="radio"
                    name={a.key}
                    value={i + 1}
                    required
                    defaultChecked={mine?.scores[a.key] === i + 1}
                    className="sr-only"
                  />
                  <span className="font-serif text-card-sm font-semibold">{i + 1}</span>
                  <span className="hidden sm:block">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <Field id="ci-grateful" label="This month I'm grateful for you because …">
          <Textarea
            id="ci-grateful"
            name="gratefulFor"
            rows={3}
            maxLength={1000}
            defaultValue={mine?.gratefulFor ?? ""}
          />
        </Field>
        <Field id="ci-need" label="Next month I'd love more of …">
          <Textarea
            id="ci-need"
            name="need"
            rows={3}
            maxLength={1000}
            defaultValue={mine?.need ?? ""}
          />
        </Field>
        <SubmitButton className="self-start">
          {mine ? "Update my check-in" : "Save my check-in"}
        </SubmitButton>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="text-section">{partner}</h2>
        {theirs ? (
          <Answers c={theirs} />
        ) : (
          <p className="flex items-center gap-2 rounded-xl bg-linen px-4 py-3 text-muted">
            <Lock aria-hidden className="size-4" strokeWidth={1.8} />
            {partnerDone
              ? "Done. Save yours to see their answers."
              : `${partner} hasn't checked in this month yet.`}
          </p>
        )}
      </section>

      {past.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-section">Earlier months</h2>
          <ul className="flex flex-col gap-2">
            {past.map((m) => {
              const rows = all.filter((c) => c.month === m);
              return (
                <li key={m}>
                  <details className="rounded-xl bg-linen px-4 py-3">
                    <summary className="flex min-h-8 cursor-pointer items-center justify-between">
                      <span className="font-medium">{format(parseISO(m), "MMMM yyyy")}</span>
                      <span className="text-caption text-muted">
                        {rows
                          .map((c) => `${c.profileId === me.id ? "You" : partner}: ${average(c)}`)
                          .join(" · ")}
                      </span>
                    </summary>
                    <div className="mt-3 flex flex-col gap-4">
                      {rows.map((c) => (
                        <div key={c.profileId} className="flex flex-col gap-1">
                          <span className="text-label font-medium">
                            {c.profileId === me.id ? "You" : partner}
                          </span>
                          <Answers c={c} />
                        </div>
                      ))}
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function average(c: Checkin) {
  const v = Object.values(c.scores);
  return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : "–";
}

function Answers({ c }: { c: Checkin }) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="grid gap-1 sm:grid-cols-2">
        {CHECKIN_AREAS.map((a) => (
          <li key={a.key} className="flex justify-between gap-2 text-label">
            <span className="text-ink-soft">{a.label}</span>
            <span className="font-medium">
              {c.scores[a.key] ?? "–"} · {SCALE[(c.scores[a.key] ?? 0) - 1] ?? ""}
            </span>
          </li>
        ))}
      </ul>
      {c.gratefulFor && (
        <p className="text-ink-soft">
          <span className="font-medium">Grateful for: </span>
          {c.gratefulFor}
        </p>
      )}
      {c.need && (
        <p className="text-ink-soft">
          <span className="font-medium">Would love more of: </span>
          {c.need}
        </p>
      )}
    </div>
  );
}
