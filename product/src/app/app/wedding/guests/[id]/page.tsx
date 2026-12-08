import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/app/back-link";
import { DeleteButton, ShareLink, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { GuestForm } from "@/components/app/guest-form";
import { Input, Select } from "@/components/ui/input";
import { requireCouple } from "@/lib/auth";
import { getGuest, requireWedding } from "@/lib/queries/wedding";
import { siteUrl } from "@/lib/site";
import { deleteGuest, resetGuestLink, setRsvp } from "../../actions";

export const metadata: Metadata = { title: "Guest" };

export default async function GuestPage({
  params,
  searchParams,
}: PageProps<"/app/wedding/guests/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const wedding = await requireWedding();
  const { couple } = await requireCouple();
  const guest = await getGuest(id);
  if (!guest) notFound();
  const people = couple.members.map((m) => ({ id: m.id, name: m.displayName }));
  const link = `${siteUrl()}/i/${guest.token}`;

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding/guests">Guests</BackLink>
      <h1 className="text-title">{guest.name}</h1>
      <FormNotice params={query} />

      <section className="flex flex-col gap-2 rounded-xl bg-linen px-4 py-4">
        <h2 className="font-serif text-card-sm font-semibold">Invitation link</h2>
        <p className="text-caption break-all text-muted">{link}</p>
        <div className="-ml-2 flex flex-wrap items-center gap-1">
          <ShareLink
            url={link}
            text={`You're invited to ${wedding.title}'s wedding. Please reply here:`}
          />
          <Link
            href={`/i/${guest.token}`}
            target="_blank"
            className="flex min-h-11 items-center px-3 text-[0.9375rem] font-medium"
          >
            Preview
          </Link>
          <form action={resetGuestLink.bind(null, guest.id)}>
            <SubmitButton variant="ghost" size="sm">
              Make a new link
            </SubmitButton>
          </form>
        </div>
        <p className="text-caption text-muted">
          Anyone with the link can see this invitation and answer for it. If it was shared too
          widely, make a new one; the old link and QR card stop working.
        </p>
      </section>

      <form
        action={setRsvp.bind(null, guest.id)}
        className="flex flex-col gap-3 rounded-xl border border-sand p-4"
      >
        <h2 className="font-serif text-card-sm font-semibold">Answer</h2>
        <p className="text-caption text-muted">
          {guest.rsvpAt
            ? `Answered ${new Date(guest.rsvpAt).toLocaleDateString()}.`
            : "Record an answer given by phone or in person."}
          {guest.rsvpNote && ` Their note: “${guest.rsvpNote}”`}
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <Select name="rsvp" aria-label="Answer" defaultValue={guest.rsvp} className="h-11">
            <option value="pending">Waiting</option>
            <option value="yes">Coming</option>
            <option value="no">Can&rsquo;t come</option>
          </Select>
          <Input
            name="rsvpCount"
            type="number"
            min={0}
            max={guest.partySize}
            aria-label="How many are coming"
            placeholder="How many"
            defaultValue={guest.rsvpCount ?? ""}
            className="h-11 w-32"
          />
          <SubmitButton variant="secondary" size="sm">
            Save answer
          </SubmitButton>
        </div>
      </form>

      <GuestForm guest={guest} people={people} />

      <DeleteButton
        title={`Remove ${guest.name}?`}
        description="Their invitation link and QR card stop working."
        label="Remove guest"
        action={deleteGuest.bind(null, guest.id)}
      />
    </div>
  );
}
