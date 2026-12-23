import { Download } from "lucide-react";
import type { Metadata } from "next";
import { Section, SignupChart, Stat, StatGrid, pct } from "@/components/admin/admin-ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin";
import { PLANS } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Overview" };

type Dashboard = Record<string, number> & {
  countries: { country: string; people: number }[];
  daily: { day: string; people: number; couples: number }[];
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => {
  if (!code) return "Not set";
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
};

export default async function AdminOverview() {
  const { role } = await requireAdmin();
  const db = await createClient();
  const { data, error } = await db.rpc("admin_dashboard");
  if (error) throw new Error(error.message);
  const o = data as Dashboard;

  const mrr =
    o.paying_monthly_dating * PLANS.dating.monthly +
    o.paying_monthly_married * PLANS.married.monthly +
    (o.paying_yearly_dating * PLANS.dating.yearly +
      o.paying_yearly_married * PLANS.married.yearly) /
      12;
  const waitingForPartner = o.couples - o.couples_complete;

  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-title">Overview</h1>

      <Section title="Needs attention">
        <StatGrid>
          <Stat
            label="Trials ending in 48 hours"
            value={o.trials_ending_48h}
            href="/admin/couples?access=trial"
          />
          <Stat
            label="Payment failing"
            value={o.past_due}
            tone={o.past_due ? "warn" : undefined}
            sub="Card declined, in 3-day grace"
          />
          <Stat label="Cancelling" value={o.canceling} sub="Active until their period ends" />
          <Stat
            label="Waiting for a partner"
            value={waitingForPartner}
            sub="Couples with one member"
          />
        </StatGrid>
      </Section>

      <Section title="Money">
        <StatGrid>
          <Stat
            label="Monthly revenue (est.)"
            value={`$${mrr.toFixed(2)}`}
            sub="Before Stripe fees"
          />
          <Stat label="Yearly run rate" value={`$${(mrr * 12).toFixed(0)}`} />
          <Stat
            label="Paying couples"
            value={o.paying}
            sub={`${pct(o.paying, o.couples)} of couples`}
            href="/admin/couples?access=active"
          />
          <Stat
            label="Trial → paid"
            value={pct(o.ever_subscribed, o.trials_finished)}
            sub={`${o.ever_subscribed} subscribed of ${o.trials_finished} finished trials`}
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
            label="Free access"
            value={o.complimentary}
            sub="Given by an admin"
            href="/admin/couples?access=comp"
          />
          <Stat
            label="Read-only"
            value={o.locked}
            sub="Trial or plan ended"
            href="/admin/couples?access=locked"
          />
        </StatGrid>
      </Section>

      <Section title="Growth">
        <StatGrid>
          <Stat
            label="People"
            value={o.people}
            sub={`+${o.people_7d} this week · +${o.people_30d} in 30 days`}
            href="/admin/people"
          />
          <Stat
            label="Couples"
            value={o.couples}
            sub={`+${o.couples_30d} in 30 days · ${o.couples_complete} with both partners`}
            href="/admin/couples"
          />
          <Stat label="Dating / married" value={`${o.dating} / ${o.married}`} />
          <Stat label="On trial" value={o.trialing} href="/admin/couples?access=trial" />
          <Stat
            label="Signed up, no couple yet"
            value={o.without_couple}
            href="/admin/people?filter=no_couple"
          />
          <Stat
            label="Email not confirmed"
            value={o.unconfirmed}
            href="/admin/people?filter=unconfirmed"
          />
          <Stat label="Singles waitlist" value={o.waitlist} sub={`+${o.waitlist_30d} in 30 days`} />
          <Stat
            label="Opted in to news"
            value={o.marketing_opt_in}
            sub={pct(o.marketing_opt_in, o.people)}
          />
        </StatGrid>
        <div className="rounded-xl border border-sand p-4">
          <SignupChart daily={o.daily} />
        </div>
      </Section>

      <Section
        title="Engagement"
        note="Active means the couple added something (an entry, photo, note, plan…) in that time."
      >
        <StatGrid>
          <Stat
            label="Active couples, 7 days"
            value={o.active_couples_7d}
            sub={`${pct(o.active_couples_7d, o.couples)} of couples`}
          />
          <Stat
            label="Active couples, 30 days"
            value={o.active_couples_30d}
            sub={`${pct(o.active_couples_30d, o.couples)} of couples`}
          />
          <Stat
            label="Signed in, 7 days"
            value={o.signed_in_7d}
            sub={`${pct(o.signed_in_7d, o.people)} of people`}
          />
          <Stat
            label="Signed in, 30 days"
            value={o.signed_in_30d}
            sub={`${pct(o.signed_in_30d, o.people)} of people`}
          />
          <Stat
            label="Storage used"
            value={formatBytes(o.storage_bytes)}
            sub={`${pct(o.storage_bytes, o.storage_limit_bytes)} of all allowances`}
          />
        </StatGrid>
      </Section>

      <Section title="Where people are">
        {o.countries.length ? (
          <ul className="flex flex-col divide-y divide-divider rounded-xl border border-sand">
            {o.countries.map((c) => (
              <li key={c.country || "none"} className="flex justify-between px-4 py-2 text-label">
                <span>{countryName(c.country)}</span>
                <span className="text-muted">
                  {c.people} · {pct(c.people, o.people)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No one yet.</p>
        )}
      </Section>

      {role === "super" && (
        <Section
          title="Exports"
          note="Only people who opted in to news are in the marketing list. Faith is never exported. Every export is logged."
        >
          <div className="flex flex-wrap gap-2">
            <a
              href="/admin/export?list=marketing"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <Download aria-hidden className="size-4" strokeWidth={1.8} />
              Marketing list (CSV)
            </a>
            <a
              href="/admin/export?list=waitlist"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <Download aria-hidden className="size-4" strokeWidth={1.8} />
              Singles waitlist (CSV)
            </a>
          </div>
        </Section>
      )}
    </div>
  );
}
