import { Mail, MailCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/app/back-link";
import { ShareLink } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { GuestForm } from "@/components/app/guest-form";
import { Tag } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { requireCouple } from "@/lib/auth";
import { guestTotals, listGuests, requireWedding, type Guest } from "@/lib/queries/wedding";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { markInvited } from "../actions";

export const metadata: Metadata = { title: "Guests" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Waiting" },
  { key: "yes", label: "Coming" },
  { key: "no", label: "Can't come" },
  { key: "uninvited", label: "Not sent" },
] as const;

const RSVP_LABEL: Record<Guest["rsvp"], string> = {
  pending: "Waiting",
  yes: "Coming",
  no: "Can't come",
};

export default async function GuestsPage({ searchParams }: PageProps<"/app/wedding/guests">) {
  const params = await searchParams;
  const wedding = await requireWedding();
  const { couple } = await requireCouple();
  const guests = await listGuests();
  const people = couple.members.map((m) => ({ id: m.id, name: m.displayName }));
  const filter = FILTERS.find((f) => f.key === params.show)?.key ?? "all";
  const shown = guests.filter((g) =>
    filter === "all" ? true : filter === "uninvited" ? !g.invitedAt : g.rsvp === filter,
  );
  const t = guestTotals(guests);
  const base = siteUrl();

  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-5">
      <BackLink href="/app/wedding">Wedding planner</BackLink>
      <header className="flex flex-col gap-1">
        <h1 className="text-title">Guests</h1>
        <p className="text-muted">
          {t.invitations} invitations for {t.invited} people · {t.coming} coming · {t.declined}{" "}
          can&rsquo;t come · {t.pending} waiting
        </p>
        <p className="text-caption text-muted">
          Each invitation has its own private link. Send it by WhatsApp, text or email; the guest
          answers there and gets a QR access card for the door.
        </p>
      </header>
      <FormNotice params={params} />

      <nav aria-label="Filter guests" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "all" ? "/app/wedding/guests" : `/app/wedding/guests?show=${f.key}`}
            aria-current={filter === f.key ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-xl border px-3 text-label no-underline",
              filter === f.key
                ? "border-accent-dark bg-rose-tint text-accent-deep"
                : "border-line text-ink",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <EmptyState title={guests.length ? "No one here" : "No guests yet"} />
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((g) => (
            <li
              id={`g-${g.id}`}
              key={g.id}
              className="flex scroll-mt-24 flex-col gap-1 rounded-xl bg-linen px-4 py-3"
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/app/wedding/guests/${g.id}`}
                  className="flex flex-col text-ink no-underline"
                >
                  <span className="font-medium">{g.name}</span>
                  <span className="text-caption text-muted">
                    {[
                      `${g.partySize} seat${g.partySize === 1 ? "" : "s"}`,
                      people.find((p) => p.id === g.sideOf)?.name,
                      g.groupName,
                      g.tableName && `table ${g.tableName}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
                <Tag className={g.rsvp === "yes" ? "bg-rose-tint text-danger-text" : undefined}>
                  {RSVP_LABEL[g.rsvp]}
                  {g.rsvp === "yes" && g.rsvpCount ? ` · ${g.rsvpCount}` : ""}
                </Tag>
              </div>
              <div className="-ml-2 flex flex-wrap items-center gap-1">
                <ShareLink
                  url={`${base}/i/${g.token}`}
                  text={`You're invited to ${wedding.title}'s wedding. Please reply here:`}
                />
                <form action={markInvited.bind(null, g.id, !g.invitedAt)}>
                  <button
                    type="submit"
                    className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-[0.9375rem] font-medium hover:bg-sand/40"
                  >
                    {g.invitedAt ? (
                      <MailCheck aria-hidden className="size-4 text-accent" strokeWidth={1.8} />
                    ) : (
                      <Mail aria-hidden className="size-4" strokeWidth={1.8} />
                    )}
                    {g.invitedAt ? "Sent" : "Mark as sent"}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <GuestForm people={people} />
    </div>
  );
}
