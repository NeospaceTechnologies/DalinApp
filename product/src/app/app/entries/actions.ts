"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMember, requireWriter } from "@/lib/auth";
import { pushSoon } from "@/lib/push";
import {
  createUploadTicket,
  destroyAssets,
  photoIdFromPublicId,
  verifyUpload,
  type UploadTicket,
} from "@/lib/cloudinary";
import { PHOTO_COLUMNS, toPhotos, type Photo, type PhotoRow } from "@/lib/images";
import { sanitizeDoc } from "@/lib/rich-text-doc";
import { createClient } from "@/lib/supabase/server";
import { entrySchema, registerPhotoSchema, type EntryInput } from "@/lib/validation";

// Uploads -------------------------------------------------------------------------------

/** A one-time signed upload into the couple's own folder; the server picks the name. */
export async function getUploadTicket(): Promise<UploadTicket> {
  const me = await requireWriter();
  return createUploadTicket("photo", me.coupleId);
}

/**
 * Records an uploaded photo. Its size and bytes come from Cloudinary, not the
 * browser, and count toward the couple's storage. The row starts unattached
 * (entry_id null) until the entry is saved.
 */
export async function registerPhoto(input: unknown): Promise<{ photo?: Photo; error?: string }> {
  const me = await requireWriter();
  const parsed = registerPhotoSchema.safeParse(input);
  if (!parsed.success) return { error: "That upload couldn't be recorded." };
  const { publicId, takenAt, blurDataUrl } = parsed.data;

  const db = await createClient();
  const asset = await verifyUpload(publicId, "photo", me.coupleId);
  if (!asset) {
    const { count } = await db
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("storage_path", publicId);
    if (!count) await destroyAssets([publicId]);
    return { error: "That photo didn't upload correctly. Try again." };
  }

  const { data, error } = await db
    .from("photos")
    .insert({
      id: photoIdFromPublicId(publicId),
      storage_path: publicId,
      bytes: asset.bytes,
      width: asset.width,
      height: asset.height,
      taken_at: takenAt,
      blur_data_url: blurDataUrl,
    })
    .select(PHOTO_COLUMNS)
    .single();
  if (error || !data) {
    if (error?.code !== "23505") await destroyAssets([publicId]);
    if (error?.message.includes("storage_full")) {
      return {
        error:
          "Your photo space is full. Delete some photos, or move to the Married plan for 15 GB.",
      };
    }
    return { error: "That photo couldn't be saved. Try again." };
  }
  return { photo: toPhotos([data as PhotoRow])[0] };
}

/** Removes a photo that was uploaded but never saved into an entry. */
export async function discardPhoto(photoId: string) {
  await requireMember();
  if (!z.uuid().safeParse(photoId).success) return;
  const db = await createClient();
  const { data } = await db
    .from("photos")
    .delete()
    .eq("id", photoId)
    .is("entry_id", null)
    .select("storage_path");
  await destroyAssets((data ?? []).map((r) => r.storage_path));
}

// Entries -------------------------------------------------------------------------------

export type SaveEntryResult = {
  error?: string;
  fieldErrors?: Partial<Record<"title" | "entryDate" | "location" | "photos", string>>;
};

export async function saveEntry(input: EntryInput): Promise<SaveEntryResult> {
  await requireWriter();
  pushSoon();
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) {
    const f = z.flattenError(parsed.error).fieldErrors;
    return {
      error: "Check the highlighted fields.",
      fieldErrors: {
        title: f.title?.[0],
        entryDate: f.entryDate?.[0],
        location: f.location?.[0],
        photos: f.photos?.[0],
      },
    };
  }
  const d = parsed.data;
  const db = await createClient();

  let existingId: string | null = null;
  if (d.id) {
    const { data } = await db.from("entries").select("id").eq("id", d.id).maybeSingle();
    if (!data) return { error: "This entry no longer exists." };
    existingId = data.id;
  }

  // Photos must be new uploads or already belong to this entry.
  const photoIds = d.photos.map((p) => p.id);
  const { data: oldRows } = existingId
    ? await db.from("photos").select("id, storage_path").eq("entry_id", existingId)
    : { data: [] as { id: string; storage_path: string }[] };
  const old = oldRows ?? [];
  if (photoIds.length) {
    const { data: rows } = await db.from("photos").select("id, entry_id").in("id", photoIds);
    const ok =
      rows?.length === photoIds.length &&
      rows.every((r) => r.entry_id === null || r.entry_id === existingId);
    if (!ok) return { error: "Some photos couldn't be found. Remove them and try again." };
  }
  const removed = old.filter((p) => !photoIds.includes(p.id));

  const values = {
    title: d.title,
    entry_date: d.entryDate,
    location: d.location,
    mood: d.mood,
    category: d.category,
    body: sanitizeDoc(d.body),
    cover_photo_id:
      d.coverPhotoId && photoIds.includes(d.coverPhotoId) ? d.coverPhotoId : (photoIds[0] ?? null),
  };

  let entryId = existingId;
  if (existingId) {
    // The cover must point at a photo of this entry: attach photos first.
    const { error } = await db
      .from("entries")
      .update({ ...values, cover_photo_id: null })
      .eq("id", existingId);
    if (error) return { error: "Couldn't save the entry. Try again." };
  } else {
    const { data, error } = await db
      .from("entries")
      .insert({ ...values, cover_photo_id: null })
      .select("id")
      .single();
    if (error || !data) return { error: "Couldn't save the entry. Try again." };
    entryId = data.id;
  }

  // Attach photos in order with captions; caption doubles as alt text.
  const results = await Promise.all(
    d.photos.map((p, i) =>
      db
        .from("photos")
        .update({ entry_id: entryId, sort_order: i, caption: p.caption, alt_text: p.caption })
        .eq("id", p.id),
    ),
  );
  if (results.some((r) => r.error)) {
    return { error: "The entry was saved, but some photos weren't. Try saving again." };
  }
  if (values.cover_photo_id) {
    await db.from("entries").update({ cover_photo_id: values.cover_photo_id }).eq("id", entryId!);
  }

  if (removed.length) {
    await db
      .from("photos")
      .delete()
      .in(
        "id",
        removed.map((p) => p.id),
      );
    await destroyAssets(removed.map((p) => p.storage_path));
  }

  // The entry is saved, so its draft (if it had one) is done with.
  if (d.draftId) await db.from("drafts").delete().eq("id", d.draftId);

  redirect(`/app/entries/${entryId}`);
}

export async function deleteEntry(id: string) {
  await requireWriter();
  if (!z.uuid().safeParse(id).success) return;
  const db = await createClient();
  const { data: photos } = await db.from("photos").select("storage_path").eq("entry_id", id);
  const { error } = await db.from("entries").delete().eq("id", id);
  if (error) throw new Error("Couldn't delete the entry. Try again.");
  // Photo rows go with the entry (on delete cascade); remove their files too.
  await destroyAssets((photos ?? []).map((p) => p.storage_path));
  redirect("/app");
}
