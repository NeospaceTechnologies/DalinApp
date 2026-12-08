import "server-only";
import { requireMember } from "@/lib/auth";
import { PHOTO_COLUMNS, toPhotos, type Photo, type PhotoRow } from "@/lib/images";
import { createClient } from "@/lib/supabase/server";

export type LibraryPhoto = Photo & {
  bytes: number;
  createdAt: string;
  entry: { id: string; title: string } | null;
};

/** Up to this many photos per page, newest first. */
const PAGE = 120;

/** The couple's photos with the entry each belongs to. */
export async function getPhotoLibrary(
  page = 0,
): Promise<{ photos: LibraryPhoto[]; hasMore: boolean }> {
  await requireMember();
  const db = await createClient();
  const from = Math.max(0, page) * PAGE;
  const { data, error } = await db
    .from("photos")
    .select(
      `${PHOTO_COLUMNS}, bytes, created_at, entry:entries!photos_entry_id_couple_id_fkey(id, title)`,
    )
    .order("created_at", { ascending: false })
    .range(from, from + PAGE);
  if (error) throw new Error(`Couldn't load photos: ${error.message}`);

  type Row = PhotoRow & {
    bytes: number;
    created_at: string;
    entry: LibraryPhoto["entry"] | LibraryPhoto["entry"][];
  };
  const rows = ((data ?? []) as Row[]).slice(0, PAGE);
  const signed = toPhotos(rows);
  return {
    hasMore: (data ?? []).length > PAGE,
    photos: rows.map((r, i) => ({
      ...signed[i],
      bytes: Number(r.bytes),
      createdAt: r.created_at,
      entry: (Array.isArray(r.entry) ? r.entry[0] : r.entry) ?? null,
    })),
  };
}
