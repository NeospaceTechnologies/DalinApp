import { format, parseISO } from "date-fns";
import type { Metadata } from "next";
import Link from "next/link";
import { Pager, Table, cell, row } from "@/components/admin/admin-ui";
import { requireSuperAdmin } from "@/lib/admin";
import { AUDIT_LABELS } from "@/lib/admin-features";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Audit log" };

const PAGE = 100;

type Entry = {
  id: number;
  at: string;
  admin_email: string;
  action: string;
  couple_id: string | null;
  target: string | null;
  detail: Record<string, unknown>;
};

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  await requireSuperAdmin();
  const params = await searchParams;
  const page = Math.max(0, Number(params.page) || 0);
  const db = await createClient();
  const { data, error } = await db.rpc("admin_audit_log", {
    p_couple: null,
    p_limit: PAGE,
    p_offset: page * PAGE,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Entry[];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-title">Audit log</h1>
        <p className="text-ink-soft">
          Every change made in the admin console, and every export, newest first. Emails of deleted
          accounts are shortened.
        </p>
      </div>
      {rows.length ? (
        <Table head={["When", "Who", "What", "About", "Details"]}>
          {rows.map((r) => (
            <tr key={r.id} className={row}>
              <td className={cell}>{format(parseISO(r.at), "d MMM yyyy, HH:mm")}</td>
              <td className={`${cell} break-all`}>{r.admin_email}</td>
              <td className={cell}>{AUDIT_LABELS[r.action] ?? r.action}</td>
              <td className={`${cell} break-all`}>
                {r.couple_id && !r.action.startsWith("delete") ? (
                  <Link href={`/admin/couples/${r.couple_id}`}>{r.target ?? "Couple"}</Link>
                ) : (
                  r.target
                )}
              </td>
              <td className={`${cell} text-caption text-muted`}>{details(r.detail)}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <p className="text-muted">Nothing yet.</p>
      )}
      <Pager base="/admin/audit" page={page} hasMore={rows.length === PAGE} />
    </div>
  );
}

const DETAIL_LABELS: Record<string, string> = {
  days: "days",
  months: "months",
  reason: "reason",
  role: "role",
  was: "was",
  until: "until",
  trial_ends_at: "trial ends",
  couple_deleted: "couple deleted",
  had_subscription: "had a subscription",
  stage: "stage",
};

function details(d: Record<string, unknown>) {
  return Object.entries(d)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => {
      const value =
        typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)
          ? format(parseISO(v), "d MMM yyyy")
          : typeof v === "boolean"
            ? v
              ? "yes"
              : "no"
            : String(v);
      return `${DETAIL_LABELS[k] ?? k}: ${value}`;
    })
    .join(" · ");
}
