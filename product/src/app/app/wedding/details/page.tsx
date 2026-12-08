import type { Metadata } from "next";
import { BackLink } from "@/components/app/back-link";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { CURRENCIES } from "@/lib/constants";
import { requireWedding } from "@/lib/queries/wedding";
import { saveWeddingDetails } from "../actions";

export const metadata: Metadata = { title: "Wedding details" };

export default async function WeddingDetailsPage({
  searchParams,
}: PageProps<"/app/wedding/details">) {
  const params = await searchParams;
  const w = await requireWedding();
  const currencies = CURRENCIES.includes(w.currency as (typeof CURRENCIES)[number])
    ? CURRENCIES
    : [w.currency, ...CURRENCIES];

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding">Wedding planner</BackLink>
      <h1 className="text-title">Wedding details</h1>
      <p className="text-muted">Guests see these on their invitation.</p>
      <FormNotice params={params} />
      <form action={saveWeddingDetails} className="flex flex-col gap-4">
        <Field id="wd-title" label="How your names appear" required>
          <Input id="wd-title" name="title" required maxLength={120} defaultValue={w.title} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wd-date" label="Wedding date">
            <Input id="wd-date" name="weddingDate" type="date" defaultValue={w.weddingDate ?? ""} />
          </Field>
          <Field id="wd-time" label="Ceremony time">
            <Input
              id="wd-time"
              name="ceremonyTime"
              type="time"
              defaultValue={w.ceremonyTime ?? ""}
            />
          </Field>
        </div>
        <Field id="wd-venue" label="Ceremony venue">
          <Input id="wd-venue" name="venue" maxLength={200} defaultValue={w.venue ?? ""} />
        </Field>
        <Field id="wd-addr" label="Ceremony address">
          <Input
            id="wd-addr"
            name="venueAddress"
            maxLength={300}
            defaultValue={w.venueAddress ?? ""}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wd-rvenue" label="Reception venue">
            <Input
              id="wd-rvenue"
              name="receptionVenue"
              maxLength={200}
              defaultValue={w.receptionVenue ?? ""}
            />
          </Field>
          <Field id="wd-rtime" label="Reception time">
            <Input
              id="wd-rtime"
              name="receptionTime"
              type="time"
              defaultValue={w.receptionTime ?? ""}
            />
          </Field>
        </div>
        <Field id="wd-raddr" label="Reception address">
          <Input
            id="wd-raddr"
            name="receptionAddress"
            maxLength={300}
            defaultValue={w.receptionAddress ?? ""}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wd-dress" label="Dress code">
            <Input
              id="wd-dress"
              name="dressCode"
              maxLength={120}
              defaultValue={w.dressCode ?? ""}
            />
          </Field>
          <Field id="wd-rsvp" label="Reply by" hint="Guests can't answer after this date.">
            <Input id="wd-rsvp" name="rsvpBy" type="date" defaultValue={w.rsvpBy ?? ""} />
          </Field>
        </div>
        <Field id="wd-msg" label="A message to your guests">
          <Textarea id="wd-msg" name="message" maxLength={1500} defaultValue={w.message ?? ""} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="wd-cur" label="Currency">
            <Select id="wd-cur" name="currency" defaultValue={w.currency}>
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field id="wd-budget" label="Total budget" hint="Optional.">
            <Input
              id="wd-budget"
              name="budgetTotal"
              inputMode="decimal"
              defaultValue={w.budgetTotal ?? ""}
            />
          </Field>
        </div>
        <SubmitButton className="self-start">Save details</SubmitButton>
      </form>
    </div>
  );
}
