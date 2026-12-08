import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntryForm } from "@/components/app/entry-form";
import { requireMember } from "@/lib/auth";
import { todayInDiary } from "@/lib/format";
import { getEntry } from "@/lib/queries/entries";

export const metadata: Metadata = { title: "Edit entry" };

export default async function EditEntryPage({ params }: PageProps<"/app/entries/[id]/edit">) {
  const { id } = await params;
  const me = await requireMember();
  const entry = await getEntry(id);
  if (!entry) notFound();
  return <EntryForm entry={entry} today={todayInDiary(me.timeZone)} />;
}
