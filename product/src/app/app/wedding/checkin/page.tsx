import { CheckCircle2, RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { BackLink } from "@/components/app/back-link";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Input } from "@/components/ui/input";
import { guestTotals, listGuests, requireWedding } from "@/lib/queries/wedding";
import { checkInGuest, newCheckinPin, undoCheckIn } from "../actions";

export const metadata: Metadata = { title: "Door check-in" };

export default async function CheckinPage({ searchParams }: PageProps<"/app/wedding/checkin">) {
  const params = await searchParams;
  const wedding = await requireWedding();
  const all = await listGuests();
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const guests = all
    .filter((g) => g.rsvp !== "no")
    .filter(
      (g) => !q || g.name.toLowerCase().includes(q) || g.tableName?.toLowerCase().includes(q),
    );
  const t = guestTotals(all);

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding">Wedding planner</BackLink>
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Door check-in</h1>
        <p className="text-muted">
          {t.arrived} of {t.coming} expected guests have arrived.
        </p>
      </header>
      <FormNotice params={params} />

      <section className="flex flex-col gap-2 rounded-xl bg-linen px-4 py-4">
        <h2 className="font-serif text-card-sm font-semibold">How the door works</h2>
        <p className="text-ink-soft">
          Every guest who says yes gets a QR access card on their invitation page. The people at the
          door scan it with any phone camera and type this PIN to check them in. You two don&rsquo;t
          need the PIN while signed in, and can also check people in by name below.
        </p>
        <p
          className="font-serif text-title tracking-[0.2em]"
          aria-label={`Door PIN ${wedding.checkinPin.split("").join(" ")}`}
        >
          {wedding.checkinPin}
        </p>
        <form action={newCheckinPin}>
          <SubmitButton variant="ghost" size="sm" className="-ml-2">
            Change the PIN
          </SubmitButton>
        </form>
      </section>

      <form className="flex gap-2" role="search">
        <Input
          name="q"
          type="search"
          placeholder="Find a guest or table"
          defaultValue={q}
          aria-label="Find a guest"
        />
        <SubmitButton variant="secondary">Find</SubmitButton>
      </form>

      <ul className="flex flex-col gap-2">
        {guests.map((g) => (
          <li
            id={`g-${g.id}`}
            key={g.id}
            className="flex scroll-mt-24 items-center gap-2 rounded-xl bg-linen px-4 py-3"
          >
            <div className="flex flex-1 flex-col">
              <span className="font-medium">{g.name}</span>
              <span className="text-caption text-muted">
                {[
                  g.rsvp === "yes" ? `${g.rsvpCount ?? g.partySize} coming` : "No answer yet",
                  g.tableName && `table ${g.tableName}`,
                  g.checkedInAt &&
                    `arrived ${new Date(g.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
            {g.checkedInAt ? (
              <form action={undoCheckIn.bind(null, g.id)} className="flex items-center gap-1">
                <CheckCircle2 aria-hidden className="size-5 text-accent-dark" strokeWidth={1.8} />
                <span className="text-label font-medium">{g.checkedInCount}</span>
                <button
                  type="submit"
                  aria-label={`Undo check-in for ${g.name}`}
                  className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-sand/40"
                >
                  <RotateCcw aria-hidden className="size-4.5" strokeWidth={1.8} />
                </button>
              </form>
            ) : (
              <form action={checkInGuest.bind(null, g.id)} className="flex items-center gap-2">
                <Input
                  name="count"
                  type="number"
                  min={1}
                  max={20}
                  defaultValue={g.rsvpCount || g.partySize}
                  aria-label={`How many arrived with ${g.name}`}
                  className="h-11 w-16 px-2 text-center"
                />
                <SubmitButton size="sm">Arrived</SubmitButton>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
