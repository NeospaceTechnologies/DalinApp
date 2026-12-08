import { format } from "date-fns";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/admin";
import { PLANS } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { extendTrial } from "./actions";

export const metadata: Metadata = { title: "Overview" };

type Overview = Record<string, number>;
type CoupleRow = {
  id: string;
  name: string;
  stage: "dating" | "married";
  created_at: string;
  members: number;
  emails: string | null;
  access: string;
  subscription_status: string;
  billing_interval: "month" | "year" | null;
  current_period_end: string | null;
  trial_ends_at: string;
  storage_used_bytes: number;
  entries: number;
};

export default function AdminPage(props: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Admin {...props} />
    </Suspense>
  );
}

async function Admin({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.max(0, Number(params.page) || 0);
  const db = await createClient();
  const [overview, couples] = await Promise.all([
    db.rpc("admin_overview"),
    db.rpc("admin_couples", { p_search: q || null, p_limit: 50, p_offset: page * 50 }),
  ]);
  if (overview.error) throw new Error(overview.error.message);
  const o = overview.data as Overview;
  const rows = (couples.data ?? []) as CoupleRow[];
  const mrr =
    o.paying_monthly_dating * PLANS.dating.monthly +
    o.paying_monthly_married * PLANS.married.monthly +
    (o.paying_yearly_dating * PLANS.dating.yearly +
      o.paying_yearly_married * PLANS.married.yearly) /
      12;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-title">Overview</h1>
      <FormNotice params={params} />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          label="People"
          value={o.people}
          sub={`+${o.people_7d} this week · +${o.people_30d} in 30 days`}
        />
        <Stat label="Couples" value={o.couples} sub={`${o.couples_complete} with both partners`} />
        <Stat label="Dating / married" value={`${o.dating} / ${o.married}`} />
        <Stat label="Without a couple" value={o.without_couple} />
        <Stat label="On trial" value={o.trialing} />
        <Stat
          label="Paying"
          value={o.paying}
          sub={`${o.couples ? Math.round((o.paying / o.couples) * 100) : 0}% of couples`}
        />
        <Stat label="Read-only (lapsed)" value={o.locked} />
        <Stat
          label="Monthly revenue (est.)"
          value={`$${mrr.toFixed(2)}`}
          sub="Before Stripe fees"
        />
        <Stat
          label="Dating monthly / yearly"
          value={`${o.paying_monthly_dating} / ${o.paying_yearly_dating}`}
        />
        <Stat
          label="Married monthly / yearly"
          value={`${o.paying_monthly_married} / ${o.paying_yearly_married}`}
        />
        <Stat
          label="Storage used"
          value={formatBytes(o.storage_bytes)}
          sub={`${o.photos} photos · ${o.entries} entries`}
        />
        <Stat
          label="Marketing opt-ins"
          value={o.marketing_opt_in}
          sub={`${o.waitlist} on the singles waitlist`}
        />
      </section>

      <section className="flex flex-wrap gap-2">
        <a
          href="/admin/export?list=marketing"
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <Download aria-hidden className="size-4" strokeWidth={1.8} />
          Marketing list (opted in only, CSV)
        </a>
        <a
          href="/admin/export?list=waitlist"
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <Download aria-hidden className="size-4" strokeWidth={1.8} />
          Singles waitlist (CSV)
        </a>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-section">Couples</h2>
        <p className="text-caption text-muted">
          Plan and usage only. Their diaries, photos and messages are private and not shown here.
        </p>
        <form className="flex gap-2" role="search">
          <Input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search by couple name or email"
            aria-label="Search couples"
          />
          <SubmitButton variant="secondary">Search</SubmitButton>
        </form>
        <div className="overflow-x-auto rounded-xl border border-sand">
          <table className="w-full min-w-200 text-left text-label">
            <thead className="bg-linen text-caption text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Couple</th>
                <th className="px-3 py-2 font-medium">Plan</th>
                <th className="px-3 py-2 font-medium">Access</th>
                <th className="px-3 py-2 font-medium">Usage</th>
                <th className="px-3 py-2 font-medium">Trial</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-divider align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-caption break-all text-muted">{c.emails}</div>
                    <div className="text-caption text-muted">
                      Joined {format(new Date(c.created_at), "d MMM yyyy")} · {c.members}/2
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {c.stage}
                    {c.billing_interval && ` · ${c.billing_interval}ly`}
                    <div className="text-caption text-muted">{c.subscription_status}</div>
                  </td>
                  <td className="px-3 py-2">
                    {c.access}
                    {c.current_period_end && (
                      <div className="text-caption text-muted">
                        until {format(new Date(c.current_period_end), "d MMM yyyy")}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {formatBytes(c.storage_used_bytes)}
                    <div className="text-caption text-muted">{c.entries} entries</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="text-caption text-muted">
                      ends {format(new Date(c.trial_ends_at), "d MMM yyyy")}
                    </div>
                    {c.access !== "active" && (
                      <form
                        action={extendTrial.bind(null, c.id)}
                        className="mt-1 flex items-center gap-1"
                      >
                        <input type="hidden" name="q" value={q} />
                        <Input
                          name="days"
                          type="number"
                          min={1}
                          max={60}
                          defaultValue={7}
                          aria-label="Days"
                          className="h-10 w-16 px-2"
                        />
                        <SubmitButton size="sm" variant="ghost">
                          Extend
                        </SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-between">
          {page > 0 ? (
            <a href={`/admin?${new URLSearchParams({ ...(q && { q }), page: String(page - 1) })}`}>
              Newer
            </a>
          ) : (
            <span />
          )}
          {rows.length === 50 && (
            <a href={`/admin?${new URLSearchParams({ ...(q && { q }), page: String(page + 1) })}`}>
              Older
            </a>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-linen p-3 md:p-4">
      <span className="text-caption text-muted">{label}</span>
      <span className="font-serif text-section leading-none font-semibold">{value}</span>
      {sub && <span className="text-caption text-muted">{sub}</span>}
    </div>
  );
}
