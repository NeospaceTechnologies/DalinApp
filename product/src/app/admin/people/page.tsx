import type { Metadata } from "next";
import Link from "next/link";
import { FilterChips, Pager, Table, ago, cell, day, row } from "@/components/admin/admin-ui";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { deletePerson } from "../actions";

export const metadata: Metadata = { title: "People" };

const PAGE = 50;
const FILTERS = ["no_couple", "unconfirmed", "inactive"];

type Person = {
  id: string;
  display_name: string;
  email: string;
  country: string | null;
  signed_up_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  marketing_opt_in: boolean;
  couple_id: string | null;
  couple_name: string | null;
  couple_members: number;
  admin_role: string | null;
};

export default async function PeoplePage({ searchParams }: PageProps<"/admin/people">) {
  const { role } = await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const filter =
    typeof params.filter === "string" && FILTERS.includes(params.filter) ? params.filter : "";
  const page = Math.max(0, Number(params.page) || 0);
  const db = await createClient();
  const { data, error } = await db.rpc("admin_people", {
    p_search: q || null,
    p_filter: filter || null,
    p_limit: PAGE,
    p_offset: page * PAGE,
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Person[];
  const keep = { ...(q && { q }), ...(filter && { filter }) };
  const here = `/admin/people${Object.keys(keep).length ? `?${new URLSearchParams(keep)}` : ""}`;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-title">People</h1>
      <FormNotice params={params} />
      <form className="flex gap-2" role="search">
        {filter && <input type="hidden" name="filter" value={filter} />}
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by name or email"
          aria-label="Search people"
        />
        <SubmitButton variant="secondary">Search</SubmitButton>
      </form>
      <FilterChips
        base="/admin/people"
        param="filter"
        current={filter}
        keep={q ? { q } : {}}
        options={[
          { value: "", label: "Everyone" },
          { value: "no_couple", label: "No couple yet" },
          { value: "unconfirmed", label: "Email not confirmed" },
          { value: "inactive", label: "Away 30+ days" },
        ]}
      />

      {rows.length ? (
        <Table head={["Person", "Couple", "Signed up", "Last sign-in", "Email", ""]}>
          {rows.map((p) => (
            <tr key={p.id} className={row}>
              <td className={cell}>
                <div className="font-medium">{p.display_name}</div>
                <div className="text-caption break-all text-muted">{p.email}</div>
                <div className="text-caption text-muted">
                  {p.country ?? "No country"}
                  {p.admin_role && (
                    <span className="text-accent-dark"> · {p.admin_role} admin</span>
                  )}
                </div>
              </td>
              <td className={cell}>
                {p.couple_id ? (
                  <Link href={`/admin/couples/${p.couple_id}`}>{p.couple_name}</Link>
                ) : (
                  <span className="text-muted">None yet</span>
                )}
              </td>
              <td className={cell}>{day(p.signed_up_at)}</td>
              <td className={cell}>{ago(p.last_sign_in_at)}</td>
              <td className={cell}>
                {p.email_confirmed_at ? "Confirmed" : "Not confirmed"}
                <div className="text-caption text-muted">
                  {p.marketing_opt_in ? "Gets news" : "No news"}
                </div>
              </td>
              <td className={cell}>
                {role === "super" && !p.admin_role && (
                  <DeleteButton
                    iconOnly
                    action={deletePerson.bind(null, p.id, p.couple_id, here)}
                    label={`Delete ${p.display_name}'s account`}
                    title={`Delete ${p.display_name}'s account?`}
                    description={
                      !p.couple_id
                        ? "They haven't joined a couple, so only their account goes. This can't be undone."
                        : Number(p.couple_members) > 1
                          ? "Their account goes now. The shared space stays with their partner. This can't be undone."
                          : "They're alone in their couple, so the whole space, its photos and any subscription go too. This can't be undone."
                    }
                  />
                )}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <p className="text-muted">No one matches.</p>
      )}
      <Pager base="/admin/people" page={page} hasMore={rows.length === PAGE} keep={keep} />
    </div>
  );
}
