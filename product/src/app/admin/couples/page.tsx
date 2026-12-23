import type { Metadata } from "next";
import Link from "next/link";
import {
  AccessBadge,
  FilterChips,
  Pager,
  Table,
  ago,
  cell,
  day,
  row,
} from "@/components/admin/admin-ui";
import { SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/admin";
import { formatBytes } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Couples" };

const PAGE = 50;
const ACCESS = ["trial", "active", "comp", "locked"];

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
  comp_until: string | null;
  paid: boolean;
  storage_used_bytes: number;
  items: number;
  last_active: string | null;
};

export default async function CouplesPage({ searchParams }: PageProps<"/admin/couples">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const access =
    typeof params.access === "string" && ACCESS.includes(params.access) ? params.access : "";
  const page = Math.max(0, Number(params.page) || 0);
  const db = await createClient();
  const { data, error } = await db.rpc("admin_couples", {
    p_search: q || null,
    p_access: access || null,
    p_limit: PAGE,
    p_offset: page * PAGE,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as CoupleRow[];
  const keep = { ...(q && { q }), ...(access && { access }) };

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-title">Couples</h1>
      <FormNotice params={params} />
      <p className="text-caption text-muted">
        Plans and usage only. Diaries, photos and messages are private and never shown here.
      </p>
      <form className="flex gap-2" role="search">
        {access && <input type="hidden" name="access" value={access} />}
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by couple name or email"
          aria-label="Search couples"
        />
        <SubmitButton variant="secondary">Search</SubmitButton>
      </form>
      <FilterChips
        base="/admin/couples"
        param="access"
        current={access}
        keep={q ? { q } : {}}
        options={[
          { value: "", label: "All" },
          { value: "trial", label: "On trial" },
          { value: "active", label: "Active" },
          { value: "comp", label: "Free access" },
          { value: "locked", label: "Read-only" },
        ]}
      />

      {rows.length ? (
        <Table head={["Couple", "Plan", "Access", "Usage", "Last active"]}>
          {rows.map((c) => (
            <tr key={c.id} className={row}>
              <td className={cell}>
                <Link href={`/admin/couples/${c.id}`} className="font-medium">
                  {c.name}
                </Link>
                <div className="text-caption break-all text-muted">{c.emails}</div>
                <div className="text-caption text-muted">
                  Joined {day(c.created_at)} · {c.members}/2
                </div>
              </td>
              <td className={cell}>
                {c.stage}
                {c.billing_interval && ` · ${c.billing_interval}ly`}
                <div className="text-caption text-muted">{c.subscription_status}</div>
              </td>
              <td className={cell}>
                <AccessBadge access={c.access === "active" && !c.paid ? "comp" : c.access} />
                <div className="text-caption text-muted">
                  {c.access === "trial"
                    ? `trial ends ${day(c.trial_ends_at)}`
                    : c.access === "active"
                      ? c.paid
                        ? `until ${day(c.current_period_end)}`
                        : `free until ${day(c.comp_until)}`
                      : null}
                </div>
              </td>
              <td className={cell}>
                {formatBytes(c.storage_used_bytes)}
                <div className="text-caption text-muted">{Number(c.items)} items</div>
              </td>
              <td className={cell}>{ago(c.last_active)}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <p className="text-muted">No couples match.</p>
      )}
      <Pager base="/admin/couples" page={page} hasMore={rows.length === PAGE} keep={keep} />
    </div>
  );
}
