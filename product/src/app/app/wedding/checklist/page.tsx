import { CheckCircle2, Circle } from "lucide-react";
import type { Metadata } from "next";
import { BackLink } from "@/components/app/back-link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { requireCouple } from "@/lib/auth";
import { WEDDING_CHECKLIST } from "@/lib/constants";
import { formatLongDate, todayInDiary } from "@/lib/format";
import { listWeddingTasks, requireWedding, type WeddingTask } from "@/lib/queries/wedding";
import {
  addWeddingTask,
  assignWeddingTask,
  deleteWeddingTask,
  toggleWeddingTask,
} from "../actions";

export const metadata: Metadata = { title: "Wedding checklist" };

export default async function ChecklistPage({ searchParams }: PageProps<"/app/wedding/checklist">) {
  const params = await searchParams;
  await requireWedding();
  const { couple } = await requireCouple();
  const tasks = await listWeddingTasks();
  const today = todayInDiary(couple.timeZone);
  const people = couple.members.map((m) => ({ id: m.id, name: m.displayName }));
  const phases = [...new Set(tasks.map((t) => t.phase ?? "Anytime"))];
  const done = tasks.filter((t) => t.done).length;

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding">Wedding planner</BackLink>
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Checklist</h1>
        <p className="text-muted">
          {done} of {tasks.length} done. Change anything: it&rsquo;s your wedding.
        </p>
      </header>
      <FormNotice params={params} />

      {phases.map((phase) => (
        <section key={phase} className="flex flex-col gap-2">
          <h2 className="font-serif text-card-sm font-semibold">{phase}</h2>
          <ul className="flex flex-col gap-2">
            {tasks
              .filter((t) => (t.phase ?? "Anytime") === phase)
              .map((t) => (
                <TaskRow key={t.id} task={t} people={people} today={today} />
              ))}
          </ul>
        </section>
      ))}

      <form
        action={addWeddingTask}
        className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
      >
        <h2 className="font-serif text-card-sm font-semibold">Add a task</h2>
        <Field id="wt-title" label="Task" required>
          <Input id="wt-title" name="title" required maxLength={200} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="wt-phase" label="When">
            <Select id="wt-phase" name="phase" defaultValue="">
              <option value="">Anytime</option>
              {WEDDING_CHECKLIST.map((p) => (
                <option key={p.phase}>{p.phase}</option>
              ))}
            </Select>
          </Field>
          <Field id="wt-due" label="Due">
            <Input id="wt-due" name="dueDate" type="date" />
          </Field>
          <Field id="wt-who" label="Who">
            <Select id="wt-who" name="assigneeId" defaultValue="">
              <option value="">Both of us</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <SubmitButton className="self-start">Add</SubmitButton>
      </form>
    </div>
  );
}

function TaskRow({
  task: t,
  people,
  today,
}: {
  task: WeddingTask;
  people: { id: string; name: string }[];
  today: string;
}) {
  const who = people.find((p) => p.id === t.assigneeId)?.name;
  const late = !t.done && t.dueDate && t.dueDate < today;
  return (
    <li id={`t-${t.id}`} className="scroll-mt-24 rounded-xl bg-linen">
      <div className="flex items-center gap-1 pr-1">
        <form action={toggleWeddingTask.bind(null, t.id, !t.done)}>
          <button
            type="submit"
            aria-label={t.done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
            className="flex size-12 items-center justify-center"
          >
            {t.done ? (
              <CheckCircle2 aria-hidden className="size-5.5 text-accent-dark" strokeWidth={1.8} />
            ) : (
              <Circle aria-hidden className="size-5.5 text-stitch" strokeWidth={1.8} />
            )}
          </button>
        </form>
        <details className="group flex-1 py-2">
          <summary className="flex cursor-pointer list-none flex-col">
            <span className={t.done ? "text-muted line-through" : ""}>{t.title}</span>
            {(who || t.dueDate) && (
              <span className={late ? "text-caption text-danger-text" : "text-caption text-muted"}>
                {[who, t.dueDate && `due ${formatLongDate(t.dueDate)}`].filter(Boolean).join(" · ")}
              </span>
            )}
          </summary>
          <form
            action={assignWeddingTask.bind(null, t.id)}
            className="mt-2 flex flex-wrap items-end gap-2"
          >
            <Select
              name="assigneeId"
              defaultValue={t.assigneeId ?? ""}
              aria-label="Who"
              className="h-11"
            >
              <option value="">Both of us</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Input
              name="dueDate"
              type="date"
              aria-label="Due"
              defaultValue={t.dueDate ?? ""}
              className="h-11 w-auto"
            />
            <SubmitButton variant="secondary" size="sm">
              Save
            </SubmitButton>
          </form>
        </details>
        <DeleteButton
          iconOnly
          label={`Delete "${t.title}"`}
          title="Delete this task?"
          description="It will be removed from your checklist."
          action={deleteWeddingTask.bind(null, t.id)}
        />
      </div>
    </li>
  );
}
