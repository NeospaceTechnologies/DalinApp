import { Heart, HeartOff } from "lucide-react";
import type { Metadata } from "next";
import { BackLink } from "@/components/app/back-link";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatLongDate } from "@/lib/format";
import { listGifts, requireWedding } from "@/lib/queries/wedding";
import { addGift, deleteGift, setThanked } from "../actions";

export const metadata: Metadata = { title: "Wedding gifts" };

export default async function GiftsPage({ searchParams }: PageProps<"/app/wedding/gifts">) {
  const params = await searchParams;
  await requireWedding();
  const gifts = await listGifts();
  const toThank = gifts.filter((g) => !g.thanked).length;

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding">Wedding planner</BackLink>
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Gifts</h1>
        <p className="text-muted">
          Who gave what, and whether you&rsquo;ve said thank you.
          {toThank > 0 && ` ${toThank} still to thank.`}
        </p>
      </header>
      <FormNotice params={params} />

      <form
        action={addGift}
        className="flex flex-col gap-4 rounded-xl border border-sand p-4 md:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="g-from" label="From" required>
            <Input id="g-from" name="fromName" required maxLength={160} />
          </Field>
          <Field id="g-on" label="Received">
            <Input id="g-on" name="receivedOn" type="date" />
          </Field>
        </div>
        <Field id="g-desc" label="Gift" required>
          <Input id="g-desc" name="description" required maxLength={300} />
        </Field>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="thanked" className="size-5 accent-accent-dark" />
          Already thanked
        </label>
        <SubmitButton className="self-start">Record gift</SubmitButton>
      </form>

      {gifts.length === 0 ? (
        <EmptyState title="No gifts recorded yet" />
      ) : (
        <ul className="flex flex-col gap-2">
          {gifts.map((g) => (
            <li
              id={`gift-${g.id}`}
              key={g.id}
              className="flex items-center gap-2 rounded-xl bg-linen px-4 py-3"
            >
              <div className="flex flex-1 flex-col">
                <span className="font-medium">{g.description}</span>
                <span className="text-caption text-muted">
                  From {g.fromName}
                  {g.receivedOn && ` · ${formatLongDate(g.receivedOn)}`}
                  {g.thanked ? " · thanked" : ""}
                </span>
              </div>
              <form action={setThanked.bind(null, g.id, !g.thanked)}>
                <button
                  type="submit"
                  aria-label={g.thanked ? "Mark as not thanked yet" : "Mark as thanked"}
                  className="flex size-11 items-center justify-center rounded-xl hover:bg-sand/40"
                >
                  {g.thanked ? (
                    <Heart
                      aria-hidden
                      className="size-5 fill-accent text-accent"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <HeartOff aria-hidden className="size-5 text-muted" strokeWidth={1.8} />
                  )}
                </button>
              </form>
              <DeleteButton
                iconOnly
                label={`Delete gift from ${g.fromName}`}
                title="Delete this gift?"
                description="It will be removed from your list."
                action={deleteGift.bind(null, g.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
