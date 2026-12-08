import { formatDistanceStrict, parseISO } from "date-fns";
import { Mail, Star } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/app/back-link";
import { ChildForm } from "@/components/app/child-form";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { requireCouple, requireStage } from "@/lib/auth";
import { formatLongDate, todayInDiary } from "@/lib/format";
import { getChild, listChildMoments } from "@/lib/queries/family";
import { addChildMoment, deleteChild, deleteChildMoment } from "../actions";

export const metadata: Metadata = { title: "Child" };

export default async function ChildPage({ params, searchParams }: PageProps<"/app/children/[id]">) {
  const me = await requireStage("married");
  const { id } = await params;
  const query = await searchParams;
  const child = await getChild(id);
  if (!child) notFound();
  const { couple } = await requireCouple();
  const moments = await listChildMoments(id);
  const today = todayInDiary(me.timeZone);
  const author = (pid: string | null) => couple.members.find((m) => m.id === pid)?.displayName;

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <BackLink href="/app/children">Children</BackLink>
      <header className="flex flex-col gap-1">
        <h1 className="text-title">{child.name}</h1>
        <p className="text-muted">
          {child.birthDate
            ? `Born ${formatLongDate(child.birthDate)} · ${formatDistanceStrict(parseISO(child.birthDate), parseISO(today))} old`
            : child.dueDate && `Due ${formatLongDate(child.dueDate)}`}
        </p>
        {child.note && <p className="whitespace-pre-line text-ink-soft">{child.note}</p>}
      </header>
      <FormNotice params={query} />

      <form
        action={addChildMoment.bind(null, child.id)}
        className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
      >
        <h2 className="font-serif text-card-sm font-semibold">Add a moment or a letter</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="cm-kind" label="Kind">
            <Select id="cm-kind" name="kind" defaultValue="milestone">
              <option value="milestone">A moment (first steps, first word …)</option>
              <option value="letter">A letter for later</option>
            </Select>
          </Field>
          <Field id="cm-date" label="Date" required>
            <Input id="cm-date" name="happenedOn" type="date" required defaultValue={today} />
          </Field>
        </div>
        <Field id="cm-title" label="Title" required>
          <Input id="cm-title" name="title" required maxLength={160} />
        </Field>
        <Field id="cm-body" label="Write it down">
          <Textarea id="cm-body" name="body" rows={5} maxLength={5000} />
        </Field>
        <Field
          id="cm-open"
          label="Letters: open on"
          hint="E.g. their 18th birthday. Leave empty for moments."
        >
          <Input id="cm-open" name="openOn" type="date" />
        </Field>
        <SubmitButton className="self-start">Save</SubmitButton>
      </form>

      {moments.length === 0 ? (
        <EmptyState icon={Star} title="Nothing written yet" />
      ) : (
        <ol className="flex flex-col gap-3">
          {moments.map((m) => {
            const sealed = m.kind === "letter" && m.openOn && m.openOn > today;
            return (
              <li key={m.id} className="flex flex-col gap-2 rounded-xl bg-linen px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="flex items-center gap-1.5 text-caption text-muted">
                      {m.kind === "letter" ? (
                        <Mail aria-hidden className="size-3.5" strokeWidth={1.8} />
                      ) : (
                        <Star aria-hidden className="size-3.5" strokeWidth={1.8} />
                      )}
                      {formatLongDate(m.happenedOn)}
                      {author(m.authorId) && ` · ${author(m.authorId)}`}
                    </span>
                    <span className="font-serif text-card-sm font-semibold">{m.title}</span>
                  </div>
                  <DeleteButton
                    iconOnly
                    label={`Delete ${m.title}`}
                    title="Delete this?"
                    description="It can't be brought back."
                    action={deleteChildMoment.bind(null, child.id, m.id)}
                  />
                </div>
                {m.body &&
                  (sealed ? (
                    <details>
                      <summary className="cursor-pointer text-label text-muted">
                        Sealed until {formatLongDate(m.openOn!)} · read anyway
                      </summary>
                      <p className="mt-2 whitespace-pre-line text-ink-soft">{m.body}</p>
                    </details>
                  ) : (
                    <p className="whitespace-pre-line text-ink-soft">{m.body}</p>
                  ))}
              </li>
            );
          })}
        </ol>
      )}

      <ChildForm child={child} />
      <DeleteButton
        title={`Delete ${child.name}?`}
        description="All their moments and letters are deleted too. This can't be undone."
        label="Delete"
        action={deleteChild.bind(null, child.id)}
      />
    </div>
  );
}
