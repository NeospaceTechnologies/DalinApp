"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMember, requireWriter } from "@/lib/auth";
import { destroyAssets } from "@/lib/cloudinary";
import { createClient } from "@/lib/supabase/server";

export type PhotoActionResult = { error?: string };

const captionSchema = z.object({
  id: z.uuid(),
  caption: z
    .string()
    .trim()
    .max(300, "Keep the caption under 300 characters.")
    .transform((v) => v || null),
});

/** The caption (also used as alt text). */
export async function updateCaption(
  input: z.input<typeof captionSchema>,
): Promise<PhotoActionResult> {
  await requireWriter();
  const parsed = captionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Couldn't save that." };
  const { id, caption } = parsed.data;
  const db = await createClient();
  const { error } = await db.from("photos").update({ caption, alt_text: caption }).eq("id", id);
  if (error) return { error: "The caption couldn't be saved. Try again." };
  revalidatePath("/app/photos");
  return {};
}

/**
 * Deletes photos and their files, freeing space. Allowed even when the plan
 * has ended, so a couple can always make room.
 */
export async function deletePhotos(ids: string[]): Promise<PhotoActionResult> {
  await requireMember();
  const parsed = z.array(z.uuid()).min(1).max(200).safeParse(ids);
  if (!parsed.success) return { error: "Those photos couldn't be found." };
  const db = await createClient();
  const { data, error } = await db
    .from("photos")
    .delete()
    .in("id", parsed.data)
    .select("storage_path");
  if (error) return { error: "The photos couldn't be deleted. Try again." };
  await destroyAssets((data ?? []).map((r) => r.storage_path));
  revalidatePath("/app/photos");
  return {};
}
