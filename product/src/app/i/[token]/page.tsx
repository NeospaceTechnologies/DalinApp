import { format, parseISO } from "date-fns";
import { CalendarDays, Clock, MapPin, Shirt } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { SubmitButton } from "@/components/app/form-kit";
import { Input, Textarea } from "@/components/ui/input";
import { siteUrl } from "@/lib/site";
import { getInvitation, type Invitation } from "../invitation";
import { answerInvitation } from "./actions";

export const metadata: Metadata = { title: "Your invitation" };

const ERRORS: Record<string, string> = {
  choose: "Choose whether you can come.",
  closed: "Replies are closed for this wedding. Please contact the couple directly.",
  later: "Something went wrong. Please try again in a moment.",
};

export default async function InvitationPage({ params, searchParams }: PageProps<"/i/[token]">) {
  const { token } = await params;
  const query = await searchParams;
  const inv = await getInvitation(token);
  if (!inv) notFound();
  const error = typeof query.e === "string" ? ERRORS[query.e] : undefined;
  const qr =
    inv.rsvp === "yes"
      ? await QRCode.toString(`${siteUrl()}/i/${token}/door`, {
          type: "svg",
          margin: 1,
          color: { dark: "#2E2A27", light: "#FBF8F3" },
        })
      : null;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col items-center gap-2 text-center">
        <span className="text-caption font-medium tracking-[2px] text-muted uppercase">
          Dear {inv.guestName}
        </span>
        <p className="text-ink-soft">you are warmly invited to the wedding of</p>
        <h1 className="font-serif text-title leading-tight md:text-title-lg">{inv.title}</h1>
        {inv.weddingDate && (
          <p className="font-serif text-section text-accent-dark">
            {format(parseISO(inv.weddingDate), "EEEE d MMMM yyyy")}
          </p>
        )}
      </header>

      {inv.message && (
        <p className="text-center font-serif text-quote whitespace-pre-line italic">
          {inv.message}
        </p>
      )}

      <Details inv={inv} />

      {qr && (
        <section
          aria-labelledby="card"
          className="flex flex-col items-center gap-3 rounded-xl border border-sand bg-white px-5 py-6 text-center"
        >
          <h2 id="card" className="font-serif text-card-sm font-semibold">
            Your access card
          </h2>
          <p className="text-label text-muted">
            Show this at the door. Admits {inv.rsvpCount ?? 1}
            {inv.tableName && ` · Table ${inv.tableName}`}.
          </p>
          {/* An inline data URL: next/image adds nothing here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`}
            alt="QR code for the door"
            width={220}
            height={220}
            className="size-55"
          />
          <p className="text-caption text-muted">
            Tip: take a screenshot so it works without internet.
          </p>
          {inv.checkedInAt && (
            <p className="font-medium text-accent-dark">Checked in. Enjoy the day!</p>
          )}
        </section>
      )}

      <section id="answer" aria-labelledby="rsvp" className="flex scroll-mt-6 flex-col gap-4">
        <h2 id="rsvp" className="text-center font-serif text-section">
          {inv.rsvp === "pending" ? "Will you come?" : "Your answer"}
        </h2>
        {query.saved && (
          <p
            role="status"
            className="rounded-xl bg-rose-tint px-4 py-3 text-center text-accent-deep"
          >
            {inv.rsvp === "yes"
              ? "Thank you! We can't wait to celebrate with you."
              : "Thank you for letting us know. You'll be missed."}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-rose-tint px-4 py-3 text-center text-danger-text"
          >
            {error}
          </p>
        )}
        {inv.rsvp !== "pending" && (
          <p className="text-center text-ink-soft">
            {inv.rsvp === "yes"
              ? `You said yes${inv.rsvpCount && inv.rsvpCount > 1 ? ` for ${inv.rsvpCount} people` : ""}.`
              : "You said you can't make it."}
            {inv.rsvpOpen && " You can change your answer below."}
          </p>
        )}
        {inv.rsvpOpen ? (
          <RsvpForm token={token} inv={inv} />
        ) : (
          inv.rsvp === "pending" && (
            <p className="text-center text-muted">
              Replies are closed. Please contact the couple directly.
            </p>
          )
        )}
        {inv.rsvpBy && inv.rsvpOpen && (
          <p className="text-center text-caption text-muted">
            Please reply by {format(parseISO(inv.rsvpBy), "d MMMM yyyy")}.
          </p>
        )}
      </section>
    </div>
  );
}

function Details({ inv }: { inv: Invitation }) {
  const rows = [
    inv.weddingDate && {
      icon: CalendarDays,
      label: "Date",
      text: format(parseISO(inv.weddingDate), "EEEE d MMMM yyyy"),
    },
    (inv.venue || inv.ceremonyTime) && {
      icon: Clock,
      label: "Ceremony",
      text: [inv.ceremonyTime, inv.venue].filter(Boolean).join(" · "),
      sub: inv.venueAddress,
    },
    (inv.receptionVenue || inv.receptionTime) && {
      icon: MapPin,
      label: "Reception",
      text: [inv.receptionTime, inv.receptionVenue].filter(Boolean).join(" · "),
      sub: inv.receptionAddress,
    },
    inv.dressCode && { icon: Shirt, label: "Dress code", text: inv.dressCode },
  ].filter(Boolean) as { icon: typeof Clock; label: string; text: string; sub?: string | null }[];
  if (!rows.length) return null;
  return (
    <ul className="flex flex-col gap-3 rounded-xl bg-linen px-5 py-4">
      {rows.map(({ icon: Icon, label, text, sub }) => (
        <li key={label} className="flex gap-3">
          <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.8} />
          <div className="flex flex-col">
            <span className="text-caption text-muted">{label}</span>
            <span className="font-medium">{text}</span>
            {sub && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sub)}`}
                target="_blank"
                rel="noreferrer"
                className="text-label"
              >
                {sub}
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function RsvpForm({ token, inv }: { token: string; inv: Invitation }) {
  return (
    <form action={answerInvitation.bind(null, token)} className="flex flex-col gap-4">
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">Can you come?</legend>
        {(
          [
            ["yes", "Joyfully yes"],
            ["no", "Sadly no"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-13 cursor-pointer items-center justify-center rounded-xl border border-line px-3 text-center font-medium has-checked:border-accent-dark has-checked:bg-rose-tint has-checked:text-accent-deep"
          >
            <input
              type="radio"
              name="attending"
              value={value}
              required
              defaultChecked={inv.rsvp === value}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </fieldset>
      {inv.partySize > 1 && (
        <label className="flex flex-col gap-1.5">
          <span className="text-label font-medium">
            How many of you are coming? (up to {inv.partySize})
          </span>
          <Input
            name="count"
            type="number"
            min={1}
            max={inv.partySize}
            defaultValue={inv.rsvpCount || inv.partySize}
          />
        </label>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-label font-medium">A note for the couple (optional)</span>
        <Textarea name="note" rows={3} maxLength={500} defaultValue={inv.rsvpNote ?? ""} />
      </label>
      <SubmitButton fullWidth size="lg">
        Send my answer
      </SubmitButton>
    </form>
  );
}
