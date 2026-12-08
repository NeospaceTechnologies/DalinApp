import { CalendarHeart, Check, Plus, RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Tag } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { requireMember } from "@/lib/auth";
import { DATE_CATEGORIES, DATE_IDEA_LIBRARY } from "@/lib/constants";
import { formatLongDate, todayInDiary } from "@/lib/format";
import { listDateIdeas, type DateIdea } from "@/lib/queries/together";
import { addIdea, addLibraryIdea, deleteIdea, markIdeaDone, planIdea } from "./actions";

export const metadata: Metadata = { title: "Date ideas" };

const categoryLabel = (v: string) => DATE_CATEGORIES.find((c) => c.value === v)?.label ?? "Other";

export default async function DatesPage({ searchParams }: PageProps<"/app/dates">) {
  const me = await requireMember();
  const params = await searchParams;
  const ideas = await listDateIdeas();
  const today = todayInDiary(me.timeZone);
  const planned = ideas
    .filter((i) => !i.doneOn && i.plannedFor)
    .sort((a, b) => a.plannedFor!.localeCompare(b.plannedFor!));
  const someday = ideas.filter((i) => !i.doneOn && !i.plannedFor);
  const done = ideas.filter((i) => i.doneOn);
  const have = new Set(ideas.map((i) => i.title.toLowerCase()));
  const suggestions = DATE_IDEA_LIBRARY.map((idea, index) => ({ ...idea, index })).filter(
    (i) => !have.has(i.title.toLowerCase()),
  );

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Date ideas</h1>
        <p className="text-muted">Keep a list, plan the next one, and remember the good ones.</p>
      </header>
      <FormNotice params={params} />

      <form
        action={addIdea}
        className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
      >
        <h2 className="font-serif text-card-sm font-semibold">Add an idea</h2>
        <Field id="idea-title" label="Idea" required>
          <Input
            id="idea-title"
            name="title"
            required
            maxLength={160}
            placeholder="Sunset picnic"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="idea-cat" label="Kind">
            <Select id="idea-cat" name="category" defaultValue="other">
              {DATE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="idea-date" label="Planned for" hint="Optional.">
            <Input id="idea-date" name="plannedFor" type="date" min={today} />
          </Field>
        </div>
        <Field id="idea-note" label="Note" hint="Optional.">
          <Textarea id="idea-note" name="note" rows={2} maxLength={1000} />
        </Field>
        <SubmitButton className="self-start">
          <Plus aria-hidden className="size-4.5" strokeWidth={2} />
          Add
        </SubmitButton>
      </form>

      <Section title="Coming up" items={planned} today={today} empty="Nothing planned yet." />
      <Section title="Someday" items={someday} today={today} empty="Add ideas above or below." />

      {suggestions.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-section">Need inspiration?</h2>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <li key={s.index}>
                <form action={addLibraryIdea.bind(null, s.index)}>
                  <button
                    type="submit"
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-left text-label hover:bg-linen"
                  >
                    <Plus aria-hidden className="size-4 shrink-0 text-accent" strokeWidth={2} />
                    {s.title}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {done.length > 0 && <Section title="Done together" items={done} today={today} empty="" />}
    </div>
  );
}

function Section({
  title,
  items,
  today,
  empty,
}: {
  title: string;
  items: DateIdea[];
  today: string;
  empty: string;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-section">{title}</h2>
      {items.length === 0 ? (
        <EmptyState title={empty} icon={CalendarHeart} />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((i) => (
            <IdeaRow key={i.id} idea={i} today={today} />
          ))}
        </ul>
      )}
    </section>
  );
}

function IdeaRow({ idea: i, today }: { idea: DateIdea; today: string }) {
  return (
    <li className="flex flex-col gap-2 rounded-xl bg-linen px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className={i.doneOn ? "text-muted line-through" : "font-medium"}>{i.title}</span>
          <span className="flex flex-wrap items-center gap-2 text-caption text-muted">
            <Tag>{categoryLabel(i.category)}</Tag>
            {i.doneOn
              ? `Done ${formatLongDate(i.doneOn)}`
              : i.plannedFor &&
                (i.plannedFor < today ? "Was planned for " : "Planned for ") +
                  formatLongDate(i.plannedFor)}
          </span>
        </div>
        <div className="flex shrink-0 items-center">
          <form action={markIdeaDone.bind(null, i.id, !i.doneOn)}>
            <button
              type="submit"
              aria-label={i.doneOn ? "Mark as not done" : "Mark as done"}
              className="flex size-11 items-center justify-center rounded-xl text-accent-dark hover:bg-sand/40"
            >
              {i.doneOn ? (
                <RotateCcw aria-hidden className="size-4.5" strokeWidth={1.8} />
              ) : (
                <Check aria-hidden className="size-5" strokeWidth={2} />
              )}
            </button>
          </form>
          <DeleteButton
            iconOnly
            label={`Delete ${i.title}`}
            title="Delete this idea?"
            description="It will be removed for both of you."
            action={deleteIdea.bind(null, i.id)}
          />
        </div>
      </div>
      {i.note && <p className="text-label whitespace-pre-line text-ink-soft">{i.note}</p>}
      {!i.doneOn && (
        <form action={planIdea.bind(null, i.id)} className="flex flex-wrap items-end gap-2">
          <label className="sr-only" htmlFor={`plan-${i.id}`}>
            Plan for
          </label>
          <Input
            id={`plan-${i.id}`}
            name="plannedFor"
            type="date"
            defaultValue={i.plannedFor ?? ""}
            className="h-11 w-auto"
          />
          <SubmitButton variant="ghost" size="sm">
            {i.plannedFor ? "Change date" : "Plan it"}
          </SubmitButton>
        </form>
      )}
    </li>
  );
}
