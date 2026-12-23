import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { AccessBadge, Section, Table, ago, cell, day, row } from "@/components/admin/admin-ui";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Input, Select } from "@/components/ui/input";
import { requireAdmin } from "@/lib/admin";
import { ADMIN_FEATURES, AUDIT_LABELS } from "@/lib/admin-features";
import { formatBytes } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { deleteCouple, deletePerson, endAccess, extendTrial, grantAccess } from "../../actions";

export const metadata: Metadata = { title: "Couple" };

type Detail = {
  couple: {
    id: string;
    name: string;
    stage: "dating" | "married";
    anniversary: string | null;
    time_zone: string;
    currency: string;
    created_at: string;
    access: string;
    paid: boolean;
    subscription_status: string;
    billing_interval: "month" | "year" | null;
    billing_stage: string | null;
    current_period_end: string | null;
    trial_ends_at: string;
    comp_until: string | null;
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    storage_used_bytes: number;
    storage_limit_bytes: number;
  };
  members: {
    id: string;
    display_name: string;
    email: string;
    country: string | null;
    role: "owner" | "partner";
    joined_at: string;
    signed_up_at: string;
    last_sign_in_at: string | null;
    email_confirmed_at: string | null;
    marketing_opt_in: boolean;
    admin_role: string | null;
  }[];
  usage: Record<string, { items: number; last_at: string | null }>;
  history: { at: string; admin_email: string; action: string; detail: Record<string, unknown> }[];
};

export default async function CouplePage({
  params,
  searchParams,
}: PageProps<"/admin/couples/[id]">) {
  const { role } = await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createClient();
  const { data, error } = await db.rpc("admin_couple", { p_couple: id });
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const { couple: c, members, usage, history } = data as Detail;
  const isSuper = role === "super";
  const hasAdmin = members.some((m) => m.admin_role);
  const shownAccess = c.access === "active" && !c.paid ? "comp" : c.access;
  const freeActive = c.comp_until && new Date(c.comp_until) > new Date();
  const features = ADMIN_FEATURES.filter(
    (f) => f.plan === "all" || f.plan === c.stage || usage[f.key],
  );
  const path = `/admin/couples/${c.id}`;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <Link href="/admin/couples" className="text-label">
          ← Couples
        </Link>
        <h1 className="text-title">{c.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-label text-muted">
          <AccessBadge access={shownAccess} />
          <span>
            {c.stage} · joined {day(c.created_at)} · {members.length}/2 members · {c.time_zone} ·{" "}
            {c.currency}
          </span>
        </div>
      </div>
      <FormNotice params={sp} />

      <Section title="Plan and billing">
        <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-sand p-4 text-label sm:grid-cols-2">
          <Item label="Status">{c.subscription_status}</Item>
          <Item label="Billing">
            {c.billing_interval
              ? `${c.billing_stage ?? c.stage}, ${c.billing_interval}ly`
              : "Never subscribed"}
          </Item>
          <Item label="Trial ends">{day(c.trial_ends_at)}</Item>
          <Item label="Paid until">{day(c.current_period_end)}</Item>
          <Item label="Free access until">{day(c.comp_until)}</Item>
          <Item label="Storage">
            {formatBytes(c.storage_used_bytes)} of {formatBytes(c.storage_limit_bytes)}
          </Item>
          {c.stripe_customer_id && (
            <Item label="Stripe">
              <a
                href={`https://dashboard.stripe.com/customers/${c.stripe_customer_id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1"
              >
                Open customer <ExternalLink aria-hidden className="size-3.5" />
              </a>
            </Item>
          )}
        </dl>

        <div className="grid gap-3 md:grid-cols-2">
          {!c.paid && (
            <form
              action={extendTrial.bind(null, c.id)}
              className="flex flex-col gap-2 rounded-xl bg-linen p-4"
            >
              <h3 className="font-medium">Extend the trial</h3>
              <p className="text-caption text-muted">
                Adds days from today or from the current end, whichever is later.
              </p>
              <div className="flex gap-2">
                <Input
                  name="days"
                  type="number"
                  min={1}
                  max={60}
                  defaultValue={7}
                  aria-label="Days"
                  className="w-24"
                />
                <SubmitButton variant="secondary">Add days</SubmitButton>
              </div>
            </form>
          )}
          {isSuper && (
            <form
              action={grantAccess.bind(null, c.id)}
              className="flex flex-col gap-2 rounded-xl bg-linen p-4"
            >
              <h3 className="font-medium">Give free access</h3>
              <p className="text-caption text-muted">
                Full access without paying, e.g. for partners, testers or a goodwill gesture. Adds
                to any free time left.
              </p>
              <div className="flex flex-wrap gap-2">
                <Select name="months" defaultValue="3" aria-label="Months" className="w-36">
                  {[1, 3, 6, 12, 24].map((m) => (
                    <option key={m} value={m}>
                      {m} month{m === 1 ? "" : "s"}
                    </option>
                  ))}
                </Select>
                <Input
                  name="reason"
                  required
                  minLength={3}
                  maxLength={200}
                  placeholder="Reason (kept in the audit log)"
                  aria-label="Reason"
                  className="min-w-48 flex-1"
                />
              </div>
              <div>
                <SubmitButton variant="secondary">Give access</SubmitButton>
              </div>
            </form>
          )}
          {isSuper && freeActive && (
            <form
              action={endAccess.bind(null, c.id)}
              className="flex flex-col gap-2 rounded-xl bg-linen p-4"
            >
              <h3 className="font-medium">End free access</h3>
              <p className="text-caption text-muted">
                Ends it now. A paid plan or running trial isn&rsquo;t affected.
              </p>
              <div>
                <SubmitButton variant="ghost">End free access</SubmitButton>
              </div>
            </form>
          )}
        </div>
      </Section>

      <Section title="Members">
        <Table head={["Person", "Country", "Signed up", "Last sign-in", "Email", ""]}>
          {members.map((m) => (
            <tr key={m.id} className={row}>
              <td className={cell}>
                <div className="font-medium">
                  {m.display_name}{" "}
                  <span className="text-caption font-normal text-muted">({m.role})</span>
                </div>
                <div className="text-caption break-all text-muted">{m.email}</div>
                {m.admin_role && (
                  <div className="text-caption text-accent-dark">{m.admin_role} admin</div>
                )}
              </td>
              <td className={cell}>{m.country ?? "—"}</td>
              <td className={cell}>{day(m.signed_up_at)}</td>
              <td className={cell}>{ago(m.last_sign_in_at)}</td>
              <td className={cell}>
                {m.email_confirmed_at ? "Confirmed" : "Not confirmed"}
                <div className="text-caption text-muted">
                  {m.marketing_opt_in ? "Gets news" : "No news"}
                </div>
              </td>
              <td className={cell}>
                {isSuper && !m.admin_role && (
                  <DeleteButton
                    action={deletePerson.bind(null, m.id, c.id, path)}
                    label="Delete account"
                    title={`Delete ${m.display_name}'s account?`}
                    description={
                      members.length > 1
                        ? "Their account goes now. The shared space stays with their partner. This can't be undone."
                        : "They're alone in this couple, so the whole space, its photos and any subscription go too. This can't be undone."
                    }
                  />
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Feature usage" note="Counts only. What they write and upload is never shown.">
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {features.map((f) => (
            <li key={f.key} className="flex flex-col rounded-xl border border-sand p-3">
              <span className="text-caption text-muted">{f.label}</span>
              <span className="font-serif text-card-sm font-semibold">
                {usage[f.key]?.items ?? 0}{" "}
                <span className="font-sans text-caption font-normal text-muted">{f.unit}</span>
              </span>
              <span className="text-caption text-muted">
                {usage[f.key] ? `last ${ago(usage[f.key].last_at)}` : "not used"}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Admin history">
        {history.length ? (
          <ul className="flex flex-col divide-y divide-divider rounded-xl border border-sand">
            {history.map((h, i) => (
              <li key={i} className="flex flex-col px-4 py-2 text-label">
                <span>
                  {AUDIT_LABELS[h.action] ?? h.action}
                  {describe(h.detail)}
                </span>
                <span className="text-caption text-muted">
                  {day(h.at)} by {h.admin_email}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No admin changes yet.</p>
        )}
      </Section>

      {isSuper && (
        <Section title="Delete this couple">
          <div className="flex flex-col gap-3 rounded-xl border border-danger/40 p-4">
            <p className="text-label text-ink-soft">
              Deletes the couple, everything in it, its photo files, both accounts, and cancels any
              Stripe subscription at once. Use it for deletion requests from people who can&rsquo;t
              sign in, or for abuse. It can&rsquo;t be undone.
            </p>
            {hasAdmin ? (
              <p className="text-caption text-muted">
                This couple includes an admin. Remove them from the team first.
              </p>
            ) : (
              <div>
                <DeleteButton
                  action={deleteCouple.bind(null, c.id)}
                  label="Delete couple and accounts"
                  title={`Delete ${c.name} for good?`}
                  description="Their diary, photos, plans and both accounts will be deleted, and any subscription cancelled. This can't be undone."
                />
              </div>
            )}
          </div>
        </Section>
      )}
    </div>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-caption text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** ": 7 days", ": 6 months (Launch partner)". */
function describe(d: Record<string, unknown>) {
  if (typeof d.days === "number") return `: ${d.days} days`;
  if (typeof d.months === "number")
    return `: ${d.months} month${d.months === 1 ? "" : "s"}${d.reason ? ` (${String(d.reason)})` : ""}`;
  return "";
}
