import { requireCouple } from "@/lib/auth";
import { signedSources } from "@/lib/cloudinary";
import { createClient } from "@/lib/supabase/server";

/*
 * "Download everything": one JSON file with what this person can see in their
 * couple's space. It runs with their own session, so RLS decides: drafts and
 * unanswered conversation answers of the partner are left out, as in the app.
 * Photo links are signed full-size URLs for saving the files.
 */

const TABLES = [
  "entries",
  "comments",
  "notes",
  "drafts",
  "books",
  "book_notes",
  "visions",
  "work_companies",
  "work_projects",
  "tasks",
  "milestones",
  "conversation_answers",
  "conversation_status",
  "date_ideas",
  "important_dates",
  "children",
  "child_moments",
  "journal_entries",
  "checkins",
  "money_items",
  "weddings",
  "wedding_guests",
  "wedding_budget_items",
  "wedding_tasks",
  "wedding_gifts",
] as const;

export async function GET() {
  const { profile, couple } = await requireCouple("/app/settings");
  const db = await createClient();

  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    you: {
      email: profile.email,
      display_name: profile.displayName,
      faith: profile.faith,
      country: profile.country,
      marketing_opt_in: profile.marketingOptIn,
    },
    couple: {
      name: couple.name,
      stage: couple.stage,
      anniversary: couple.anniversary,
      time_zone: couple.timeZone,
      currency: couple.currency,
      members: couple.members.map((m) => ({ name: m.displayName, role: m.role })),
      subscription_status: couple.subscriptionStatus,
      billing_interval: couple.billingInterval,
      current_period_end: couple.currentPeriodEnd,
    },
  };

  for (const table of TABLES) {
    const { data, error } = await db.from(table).select("*").limit(50_000);
    out[table] = error ? [] : (data ?? []).map(withoutTokens(table));
  }

  const { data: photos } = await db
    .from("photos")
    .select("id, entry_id, caption, width, height, taken_at, created_at, storage_path")
    .limit(50_000);
  out.photos = (photos ?? []).map(({ storage_path, ...p }) => ({
    ...p,
    url: signedSources(storage_path, p.width).at(-1)?.url ?? null,
  }));

  const name = `dalin-export-${new Date().toISOString().slice(0, 10)}.json`;
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}

/** Guests' invitation tokens are live links: leave them out of the file. */
function withoutTokens(table: string) {
  return (row: Record<string, unknown>) => {
    if (table !== "wedding_guests") return row;
    const { token: _token, ...rest } = row;
    void _token;
    return rest;
  };
}
