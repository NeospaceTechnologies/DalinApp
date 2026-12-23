import type { Metadata } from "next";
import { Section, Table, ago, cell, day, row } from "@/components/admin/admin-ui";
import { DeleteButton, SubmitButton } from "@/components/app/form-kit";
import { FormNotice } from "@/components/app/form-notice";
import { Input, Select } from "@/components/ui/input";
import { requireSuperAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { removeAdmin, setAdmin } from "../actions";

export const metadata: Metadata = { title: "Team" };

type Admin = {
  profile_id: string;
  display_name: string;
  email: string;
  role: "super" | "support";
  added_at: string;
  last_sign_in_at: string | null;
};

export default async function TeamPage({ searchParams }: PageProps<"/admin/team">) {
  const { profile } = await requireSuperAdmin();
  const params = await searchParams;
  const db = await createClient();
  const { data, error } = await db.rpc("admin_team");
  if (error) throw new Error(error.message);
  const team = (data ?? []) as Admin[];

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-title">Team</h1>
        <p className="text-ink-soft">
          <strong className="font-semibold">Super admins</strong> can do everything here.{" "}
          <strong className="font-semibold">Support</strong> can see reports, couples and people,
          and extend trials; they can&rsquo;t give free access, delete, export or manage the team.
          No admin can read what couples write or upload.
        </p>
      </div>
      <FormNotice params={params} />

      <Section title="Admins">
        <Table head={["Person", "Role", "Added", "Last sign-in", ""]} minWidth="min-w-160">
          {team.map((a) => (
            <tr key={a.profile_id} className={row}>
              <td className={cell}>
                <div className="font-medium">
                  {a.display_name}
                  {a.profile_id === profile.id && (
                    <span className="text-caption font-normal text-muted"> (you)</span>
                  )}
                </div>
                <div className="text-caption break-all text-muted">{a.email}</div>
              </td>
              <td className={cell}>
                <form action={setAdmin} className="flex items-center gap-1">
                  <input type="hidden" name="email" value={a.email} />
                  <Select
                    name="role"
                    defaultValue={a.role}
                    aria-label={`Role for ${a.display_name}`}
                    className="h-10 w-32"
                  >
                    <option value="super">Super admin</option>
                    <option value="support">Support</option>
                  </Select>
                  <SubmitButton size="sm" variant="ghost">
                    Save
                  </SubmitButton>
                </form>
              </td>
              <td className={cell}>{day(a.added_at)}</td>
              <td className={cell}>{ago(a.last_sign_in_at)}</td>
              <td className={cell}>
                <DeleteButton
                  action={removeAdmin.bind(null, a.profile_id)}
                  label="Remove"
                  title={`Remove ${a.display_name} from the team?`}
                  description={
                    a.profile_id === profile.id
                      ? "You'll lose access to the admin console straight away. Their Dalin account isn't affected."
                      : "They'll lose access to the admin console. Their Dalin account isn't affected."
                  }
                />
              </td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section
        title="Add someone"
        note="They need a Dalin account first: ask them to sign up with this email."
      >
        <form action={setAdmin} className="flex flex-col gap-2 rounded-xl bg-linen p-4 sm:flex-row">
          <Input
            name="email"
            type="email"
            required
            placeholder="Their email"
            aria-label="Email"
            className="flex-1"
          />
          <Select name="role" defaultValue="support" aria-label="Role" className="sm:w-40">
            <option value="support">Support</option>
            <option value="super">Super admin</option>
          </Select>
          <SubmitButton>Add</SubmitButton>
        </form>
      </Section>
    </div>
  );
}
