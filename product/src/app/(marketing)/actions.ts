"use server";

import { z } from "zod";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { waitlistSchema } from "@/lib/validation";

export type WaitlistState = { error?: string; done?: boolean; email?: string };

/** Adds an email to the singles waitlist (consent required). */
export async function joinWaitlist(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  const email = String(formData.get("email") ?? "");
  const parsed = waitlistSchema.safeParse({ email, consent: formData.get("consent") ?? undefined });
  if (!parsed.success)
    return {
      email,
      error: z.flattenError(parsed.error).formErrors[0] ?? parsed.error.issues[0]?.message,
    };
  if (!getSupabaseEnv()) return { email, error: "The waitlist isn't open yet." };
  const db = await createClient();
  const { error } = await db.rpc("join_waitlist", {
    p_email: parsed.data.email,
    p_consent: true,
    p_source: "landing",
  });
  if (error) return { email, error: "Couldn't add you right now. Try again later." };
  return { done: true };
}
