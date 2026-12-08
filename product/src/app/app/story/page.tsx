import { format, parseISO } from "date-fns";
import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { requireMember } from "@/lib/auth";
import { MILESTONE_KINDS } from "@/lib/constants";
import { todayInDiary } from "@/lib/format";
import { listMilestones, type Milestone } from "@/lib/queries/together";
import { deleteMilestone, saveMilestone } from "./actions";

export const metadata: Metadata = { title: "Our story" };

export default async function StoryPage({ searchParams }: PageProps<"/app/story">) {
  const me = await requireMember();
  const params = await searchParams;
  const milestones = await listMilestones();
  const editing =
    typeof params.edit === "string" ? milestones.find((m) => m.id === params.edit) : undefined;
  const years = groupByYear(milestones);

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Our story</h1>
        <p className="text-muted">
          The moments that made you two: the day you met, the first date, the trips, the yes.
        </p>
      </header>
      <FormNotice params={params} />

      <MilestoneForm
        key={editing?.id ?? "new"}
        milestone={editing}
        today={todayInDiary(me.timeZone)}
      />

      {milestones.length === 0 ? (
        <EmptyState
          title="Your story starts here"
          description="Add the day you met, and build from there."
        />
      ) : (
        <ol className="flex flex-col gap-8">
          {years.map(([year, items]) => (
            <li key={year} className="flex flex-col gap-3">
              <h2 className="font-serif text-section">{year}</h2>
              <ol className="flex flex-col gap-3 border-l-2 border-sand pl-5">
                {items.map((m) => (
                  <MilestoneItem key={m.id} milestone={m} />
                ))}
              </ol>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function MilestoneItem({ milestone: m }: { milestone: Milestone }) {
  const kind = MILESTONE_KINDS.find((k) => k.value === m.kind);
  return (
    <li className="relative flex flex-col gap-1 rounded-xl bg-linen px-4 py-3">
      <span
        aria-hidden
        className="absolute top-4 -left-[1.6rem] size-3 rounded-full border-2 border-ivory bg-accent"
      />
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-caption text-muted">
            {format(parseISO(m.happenedOn), "d MMMM yyyy")} · {kind?.emoji} {kind?.label}
          </span>
          <span className="font-serif text-card-sm font-semibold">{m.title}</span>
        </div>
        <div className="flex shrink-0">
          <Link
            href={`/app/story?edit=${m.id}#moment-form`}
            aria-label={`Edit ${m.title}`}
            className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-sand/40"
          >
            <Pencil aria-hidden className="size-4.5" strokeWidth={1.8} />
          </Link>
          <DeleteButton
            iconOnly
            label={`Delete ${m.title}`}
            title="Delete this moment?"
            description="It will be removed from your story for both of you."
            action={deleteMilestone.bind(null, m.id)}
          />
        </div>
      </div>
      {m.note && <p className="whitespace-pre-line text-ink-soft">{m.note}</p>}
    </li>
  );
}

function MilestoneForm({ milestone, today }: { milestone?: Milestone; today: string }) {
  return (
    <form
      id="moment-form"
      action={saveMilestone}
      className="flex scroll-mt-24 flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
    >
      <h2 className="font-serif text-card-sm font-semibold">
        {milestone ? "Edit this moment" : "Add a moment"}
      </h2>
      {milestone && <input type="hidden" name="id" value={milestone.id} />}
      <Field id="ms-title" label="What happened" required>
        <Input
          id="ms-title"
          name="title"
          required
          maxLength={160}
          defaultValue={milestone?.title}
          placeholder="Our first date at the lake"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ms-date" label="When" required>
          <Input
            id="ms-date"
            name="happenedOn"
            type="date"
            required
            max={today}
            defaultValue={milestone?.happenedOn}
          />
        </Field>
        <Field id="ms-kind" label="Kind">
          <Select id="ms-kind" name="kind" defaultValue={milestone?.kind ?? "other"}>
            {MILESTONE_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.emoji} {k.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="ms-note" label="The story" hint="Optional.">
        <Textarea id="ms-note" name="note" maxLength={2000} defaultValue={milestone?.note ?? ""} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{milestone ? "Save" : "Add to our story"}</SubmitButton>
        {milestone && (
          <Link href="/app/story" className="flex min-h-11 items-center px-3 font-medium">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}

function groupByYear(items: Milestone[]): [string, Milestone[]][] {
  const map = new Map<string, Milestone[]>();
  for (const m of items) {
    const y = m.happenedOn.slice(0, 4);
    map.set(y, [...(map.get(y) ?? []), m]);
  }
  return [...map];
}
