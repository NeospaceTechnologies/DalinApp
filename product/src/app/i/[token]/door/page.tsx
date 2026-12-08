import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/app/form-kit";
import { Input } from "@/components/ui/input";
import { getInvitation } from "../../invitation";
import { checkInAtDoor } from "../actions";

export const metadata: Metadata = { title: "Door check-in" };

const RESULTS: Record<string, { text: string; good: boolean }> = {
  checked_in: { text: "Checked in. Welcome!", good: true },
  already: { text: "This card was already used.", good: false },
  wrong_pin: { text: "Wrong PIN. Ask the couple or the planner for the door PIN.", good: false },
  locked: { text: "Too many wrong PINs. Wait 15 minutes and try again.", good: false },
  invalid: { text: "This card isn't valid.", good: false },
  error: { text: "Something went wrong. Try again.", good: false },
};

export default async function DoorPage({ params, searchParams }: PageProps<"/i/[token]/door">) {
  const { token } = await params;
  const query = await searchParams;
  const inv = await getInvitation(token);
  if (!inv) notFound();
  const result = typeof query.r === "string" ? RESULTS[query.r] : undefined;
  const already = Boolean(inv.checkedInAt);

  return (
    <div className="flex flex-col gap-6 text-center">
      <header className="flex flex-col gap-1">
        <span className="text-caption font-medium tracking-[2px] text-muted uppercase">
          Door check-in · {inv.title}
        </span>
        <h1 className="font-serif text-title">{inv.guestName}</h1>
        <p className="text-ink-soft">
          {inv.rsvp === "yes"
            ? `Said yes for ${inv.rsvpCount ?? 1} ${inv.rsvpCount === 1 ? "person" : "people"}`
            : inv.rsvp === "no"
              ? "Said they couldn't come"
              : "Hasn't replied"}
          {inv.tableName && ` · Table ${inv.tableName}`}
        </p>
      </header>

      {result && (
        <p
          role={result.good ? "status" : "alert"}
          className={
            result.good
              ? "rounded-xl bg-rose-tint px-4 py-4 font-serif text-section text-accent-deep"
              : "rounded-xl bg-rose-tint px-4 py-3 text-danger-text"
          }
        >
          {result.text}
        </p>
      )}

      {already ? (
        <p className="rounded-xl bg-linen px-4 py-3 text-ink-soft">
          Arrived at{" "}
          {new Date(inv.checkedInAt!).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
          {inv.checkedInCount ? ` with ${inv.checkedInCount}` : ""}.
        </p>
      ) : (
        <form action={checkInAtDoor.bind(null, token)} className="flex flex-col gap-4 text-left">
          <label className="flex flex-col gap-1.5">
            <span className="text-label font-medium">How many arrived?</span>
            <Input
              name="count"
              type="number"
              min={1}
              max={inv.partySize}
              defaultValue={inv.rsvpCount || 1}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-label font-medium">Door PIN</span>
            <Input
              name="pin"
              inputMode="numeric"
              autoComplete="off"
              pattern="\d{6}"
              maxLength={6}
              placeholder="6 digits (not needed if you're the couple)"
            />
          </label>
          <SubmitButton fullWidth size="lg">
            Check in
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
