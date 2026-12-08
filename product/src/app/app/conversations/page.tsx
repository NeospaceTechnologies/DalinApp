import { CheckCircle2, Circle, Lock } from "lucide-react";
import type { Metadata } from "next";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { requireMember } from "@/lib/auth";
import { CONVERSATIONS } from "@/lib/constants";
import { formatLongDate } from "@/lib/format";
import { getConversations } from "@/lib/queries/together";
import { saveAnswer, setDiscussed } from "./actions";

export const metadata: Metadata = { title: "Big conversations" };

export default async function ConversationsPage({ searchParams }: PageProps<"/app/conversations">) {
  const me = await requireMember();
  const params = await searchParams;
  const states = await getConversations(me.id);
  const partnerName = me.partner?.displayName ?? "your partner";
  const done = CONVERSATIONS.filter((c) => states.get(c.topic)?.discussedOn).length;

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Big conversations</h1>
        <p className="text-muted">
          The talks worth having before (and after) you say &ldquo;I do&rdquo;. Each of you writes
          your own answer first; you&rsquo;ll see {partnerName}&rsquo;s once you&rsquo;ve written
          yours. Then talk it through together.
        </p>
        <p className="text-label font-medium text-accent-dark">
          {done} of {CONVERSATIONS.length} talked through
        </p>
      </header>
      <FormNotice params={params} />

      <ol className="flex flex-col gap-4">
        {CONVERSATIONS.map((c) => {
          const s = states.get(c.topic);
          const discussed = Boolean(s?.discussedOn);
          return (
            <li key={c.topic} id={c.topic} className="scroll-mt-24">
              <details
                className="group rounded-xl border border-sand bg-ivory open:bg-linen/40"
                open={params.open === c.topic || undefined}
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3">
                  {discussed ? (
                    <CheckCircle2
                      aria-hidden
                      className="size-5 shrink-0 text-accent"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Circle aria-hidden className="size-5 shrink-0 text-stitch" strokeWidth={1.8} />
                  )}
                  <span className="flex-1 font-serif text-card-sm font-semibold">{c.title}</span>
                  <span className="text-caption text-muted">
                    {s?.mine ? "You've answered" : "Your turn"}
                    {" · "}
                    {s?.partnerAnswered
                      ? `${partnerName} has answered`
                      : `${partnerName} hasn't yet`}
                  </span>
                </summary>
                <div className="flex flex-col gap-4 px-4 pb-4">
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-ink-soft">
                    {c.questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                  <form action={saveAnswer} className="flex flex-col gap-3">
                    <input type="hidden" name="topic" value={c.topic} />
                    <Field id={`ans-${c.topic}`} label="Your thoughts">
                      <Textarea
                        id={`ans-${c.topic}`}
                        name="answer"
                        rows={5}
                        maxLength={3000}
                        required
                        defaultValue={s?.mine ?? ""}
                      />
                    </Field>
                    <SubmitButton size="sm" className="self-start">
                      {s?.mine ? "Update my answer" : "Save my answer"}
                    </SubmitButton>
                  </form>
                  <div className="flex flex-col gap-1 rounded-xl bg-ivory px-4 py-3">
                    <span className="text-caption font-medium tracking-[1px] text-muted uppercase">
                      {partnerName}
                    </span>
                    {s?.partner ? (
                      <p className="whitespace-pre-line text-ink-soft">{s.partner}</p>
                    ) : (
                      <p className="flex items-center gap-2 text-muted">
                        <Lock aria-hidden className="size-4" strokeWidth={1.8} />
                        {!s?.partnerAnswered
                          ? "Not answered yet."
                          : "Answered. Write yours to see it."}
                      </p>
                    )}
                  </div>
                  <form action={setDiscussed.bind(null, c.topic, !discussed)}>
                    <SubmitButton variant={discussed ? "ghost" : "secondary"} size="sm">
                      {discussed
                        ? `Talked through on ${formatLongDate(s!.discussedOn!)} · undo`
                        : "We've talked this through"}
                    </SubmitButton>
                  </form>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
