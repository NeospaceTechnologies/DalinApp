import { HandHeart, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { dtfServer } from "@/components/app/server-dates";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/input";
import { requireStage } from "@/lib/auth";
import { formatLongDate } from "@/lib/format";
import { listJournal } from "@/lib/queries/family";
import { cn } from "@/lib/utils";
import { addJournalEntry, deleteJournalEntry, markAnswered } from "./actions";

export const metadata: Metadata = { title: "Gratitude & prayer" };

const TABS = [
  { key: "all", label: "Everything" },
  { key: "gratitude", label: "Gratitude" },
  { key: "prayer", label: "Prayers" },
  { key: "answered", label: "Answered" },
] as const;

export default async function JournalPage({ searchParams }: PageProps<"/app/journal">) {
  const me = await requireStage("married");
  const params = await searchParams;
  const tab = TABS.find((t) => t.key === params.show)?.key ?? "all";
  const all = await listJournal();
  const shown = all.filter((e) =>
    tab === "all"
      ? true
      : tab === "answered"
        ? e.kind === "prayer" && e.answeredOn
        : e.kind === tab,
  );
  const name = (id: string) =>
    id === me.id ? "You" : me.partner?.id === id ? me.partner.displayName : "";
  const when = dtfServer(me.timeZone);
  const answered = all.filter((e) => e.answeredOn).length;

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Gratitude &amp; prayer</h1>
        <p className="text-muted">
          Write down what you&rsquo;re thankful for and what you&rsquo;re praying about, then mark
          the prayers that are answered. {answered > 0 && `${answered} answered so far.`}
        </p>
      </header>
      <FormNotice params={params} />

      <form
        action={addJournalEntry}
        className="flex flex-col gap-3 rounded-xl border border-sand p-4 md:p-5"
      >
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Kind</legend>
          {(
            [
              ["gratitude", "I'm grateful for", Sparkles],
              ["prayer", "We're praying for", HandHeart],
            ] as const
          ).map(([value, label, Icon]) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line px-3 text-label font-medium has-checked:border-accent-dark has-checked:bg-rose-tint has-checked:text-accent-deep"
            >
              <input
                type="radio"
                name="kind"
                value={value}
                required
                defaultChecked={
                  value === (tab === "prayer" || tab === "answered" ? "prayer" : "gratitude")
                }
                className="sr-only"
              />
              <Icon aria-hidden className="size-4" strokeWidth={1.8} />
              {label}
            </label>
          ))}
        </fieldset>
        <Textarea name="body" rows={3} required maxLength={2000} aria-label="Entry" />
        <SubmitButton className="self-start">Save</SubmitButton>
      </form>

      <nav aria-label="Show" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "all" ? "/app/journal" : `/app/journal?show=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-xl border px-3 text-label no-underline",
              tab === t.key
                ? "border-accent-dark bg-rose-tint text-accent-deep"
                : "border-line text-ink",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <EmptyState icon={Sparkles} title="Nothing here yet" />
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((e) => (
            <li
              id={`j-${e.id}`}
              key={e.id}
              className="flex scroll-mt-24 flex-col gap-2 rounded-xl bg-linen px-4 py-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-1.5 text-caption text-muted">
                  {e.kind === "prayer" ? (
                    <HandHeart aria-hidden className="size-3.5" strokeWidth={1.8} />
                  ) : (
                    <Sparkles aria-hidden className="size-3.5" strokeWidth={1.8} />
                  )}
                  {name(e.authorId)} · {when(e.createdAt)}
                </span>
                {e.authorId === me.id && (
                  <DeleteButton
                    iconOnly
                    label="Delete entry"
                    title="Delete this entry?"
                    description="It can't be brought back."
                    action={deleteJournalEntry.bind(null, e.id)}
                  />
                )}
              </div>
              <p className="whitespace-pre-line">{e.body}</p>
              {e.kind === "prayer" &&
                (e.answeredOn ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-ivory px-3 py-2">
                    <span className="flex-1 text-label text-accent-dark">
                      Answered {formatLongDate(e.answeredOn)}
                      {e.answerNote && `: ${e.answerNote}`}
                    </span>
                    <form action={markAnswered.bind(null, e.id, false)}>
                      <SubmitButton variant="ghost" size="sm">
                        Undo
                      </SubmitButton>
                    </form>
                  </div>
                ) : (
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center text-label font-medium text-accent-dark">
                      Mark as answered
                    </summary>
                    <form
                      action={markAnswered.bind(null, e.id, true)}
                      className="flex flex-wrap gap-2"
                    >
                      <Input
                        name="answerNote"
                        maxLength={1000}
                        placeholder="How? (optional)"
                        className="h-11 flex-1"
                      />
                      <SubmitButton size="sm">Answered</SubmitButton>
                    </form>
                  </details>
                ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
