import type { Metadata } from "next";
import { Section, Table, ago, cell, pct, row } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin";
import { ADMIN_FEATURES, PLAN_GROUP_LABELS, type FeaturePlan } from "@/lib/admin-features";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Features" };

type Usage = {
  feature: string;
  couples: number;
  items: number;
  items_7d: number;
  items_30d: number;
  last_at: string | null;
};

export default async function FeaturesReport() {
  await requireAdmin();
  const db = await createClient();
  const [usage, dash] = await Promise.all([
    db.rpc("admin_feature_usage"),
    db.rpc("admin_dashboard"),
  ]);
  if (usage.error) throw new Error(usage.error.message);
  if (dash.error) throw new Error(dash.error.message);
  const byKey = new Map(
    ((usage.data ?? []) as Usage[]).map((u) => [
      u.feature,
      {
        ...u,
        couples: Number(u.couples),
        items: Number(u.items),
        items_7d: Number(u.items_7d),
        items_30d: Number(u.items_30d),
      },
    ]),
  );
  const d = dash.data as Record<string, number>;
  const eligible: Record<FeaturePlan, number> = {
    all: d.couples,
    dating: d.dating,
    married: d.married,
  };

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-title">Features</h1>
        <p className="text-ink-soft">
          How much each feature is used. Counts only: what couples write and upload is never shown.
          Uptake is the share of couples on that plan who have used it at least once.
        </p>
      </div>

      {(["all", "dating", "married"] as const).map((plan) => {
        const features = ADMIN_FEATURES.filter((f) => f.plan === plan)
          .map((f) => ({ f, u: byKey.get(f.key) }))
          .sort((a, b) => (b.u?.couples ?? 0) - (a.u?.couples ?? 0));
        return (
          <Section
            key={plan}
            title={PLAN_GROUP_LABELS[plan]}
            note={`${eligible[plan]} couple${eligible[plan] === 1 ? "" : "s"} can use these.`}
          >
            <Table
              head={[
                "Feature",
                "Couples using it",
                "Uptake",
                "In all",
                "Last 7 days",
                "Last 30 days",
                "Last used",
              ]}
            >
              {features.map(({ f, u }) => (
                <tr key={f.key} className={row}>
                  <td className={cell}>
                    <div className="font-medium">{f.label}</div>
                    <div className="text-caption text-muted">{f.unit}</div>
                  </td>
                  <td className={cell}>{u?.couples ?? 0}</td>
                  <td className={cell}>
                    <UptakeBar value={u?.couples ?? 0} of={eligible[plan]} />
                  </td>
                  <td className={cell}>{u?.items ?? 0}</td>
                  <td className={cell}>{u?.items_7d ?? 0}</td>
                  <td className={cell}>{u?.items_30d ?? 0}</td>
                  <td className={cell}>{ago(u?.last_at)}</td>
                </tr>
              ))}
            </Table>
          </Section>
        );
      })}

      <p className="text-caption text-muted">
        Daily words and Our year aren&rsquo;t stored, so they can&rsquo;t be counted. Wedding
        records stay after a couple marries, so dating-plan uptake can pass 100% of current dating
        couples.
      </p>
    </div>
  );
}

/** Share of eligible couples, as a number and a thin bar. */
function UptakeBar({ value, of }: { value: number; of: number }) {
  const share = of ? Math.min(100, (value / of) * 100) : 0;
  return (
    <div className="flex min-w-24 items-center gap-2">
      <div className="h-2 flex-1 rounded-full bg-track" aria-hidden>
        <div
          className="h-full rounded-full bg-accent-dark"
          style={{ width: value ? `max(4px, ${share}%)` : 0 }}
        />
      </div>
      <span className="w-10 text-right text-caption text-muted">{pct(value, of)}</span>
    </div>
  );
}
