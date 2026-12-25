"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { giftCodeSchema } from "@/lib/gift";
import { siteUrl, safeNext } from "@/lib/site";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation";

export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string | undefined>;
  values?: Record<string, string>;
};

const NOT_CONFIGURED = "Sign-in isn't set up yet: the Supabase keys are missing.";

function firstErrors(error: z.ZodError) {
  const fields = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v?.[0]]));
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    displayName: String(formData.get("displayName") ?? ""),
    email: String(formData.get("email") ?? ""),
    giftCode: String(formData.get("giftCode") ?? ""),
  };
  const gift = giftCodeSchema.safeParse(values.giftCode);
  if (!gift.success) return { values, fieldErrors: { giftCode: gift.error.issues[0]?.message } };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: formData.get("password"),
    terms: formData.get("terms") ?? undefined,
    marketing: formData.get("marketing") ?? undefined,
  });
  if (!parsed.success) return { values, fieldErrors: firstErrors(parsed.error) };
  if (!getSupabaseEnv()) return { values, error: NOT_CONFIGURED };

  const next = safeNext(formData.get("next"), "/onboarding");
  const db = await createClient();
  const { data, error } = await db.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
      data: {
        display_name: parsed.data.displayName,
        marketing_opt_in: parsed.data.marketing === "on",
        // Applied when they create their space (onboarding), checked by the database.
        ...(gift.data ? { gift_code: gift.data } : {}),
      },
    },
  });
  if (error) {
    if (error.status === 429)
      return { values, error: "Too many attempts. Wait a minute and try again." };
    if (error.code === "weak_password")
      return { values, fieldErrors: { password: "Choose a stronger password." } };
    if (error.code === "email_address_invalid")
      return { values, fieldErrors: { email: "Use an email address you can open." } };
    if (error.code === "user_already_exists" || error.code === "email_exists")
      return { values, error: "There's already an account with that email. Sign in instead." };
    if (error.code === "signup_disabled")
      return { values, error: "New sign-ups are paused right now. Please try again later." };
    // Shows in the Vercel logs; never log the email or password.
    console.error("signUp failed", {
      status: error.status,
      code: error.code,
      message: error.message,
    });
    if (error.code === "email_address_not_authorized" || /sending .*email/i.test(error.message))
      return {
        values,
        error: "We couldn't send your confirmation email. Please try again in a few minutes.",
      };
    return { values, error: "Couldn't create your account. Check your details and try again." };
  }
  // With email confirmation on (recommended), there's no session until they click the link.
  if (!data.session) redirect(`/check-email?email=${encodeURIComponent(parsed.data.email)}`);
  redirect(next);
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = signInSchema.safeParse({ ...values, password: formData.get("password") });
  if (!parsed.success) return { values, fieldErrors: firstErrors(parsed.error) };
  if (!getSupabaseEnv()) return { values, error: NOT_CONFIGURED };

  const db = await createClient();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.status === 429)
      return { values, error: "Too many attempts. Wait a minute and try again." };
    if (error.code === "email_not_confirmed")
      return { values, error: "Confirm your email first: open the link we sent you." };
    return { values, error: "Email or password is incorrect." };
  }
  redirect(safeNext(formData.get("next")));
}

export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { values, fieldErrors: firstErrors(parsed.error) };
  if (!getSupabaseEnv()) return { values, error: NOT_CONFIGURED };

  const db = await createClient();
  // Same answer whether or not the account exists, so emails can't be probed.
  await db.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password`,
  });
  redirect(`/check-email?email=${encodeURIComponent(parsed.data.email)}&reset=1`);
}

/** Sets a new password for the signed-in person (after a reset link, or from Settings). */
export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error) };
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  if (!data?.claims?.sub) return { error: "Your reset link has expired. Ask for a new one." };
  const { error } = await db.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password")
      return { fieldErrors: { password: "Choose a different password from your current one." } };
    return { error: "Couldn't change your password. Try again." };
  }
  // Sign out other devices, so an old password or session stops working everywhere else.
  await db.auth.signOut({ scope: "others" });
  redirect("/app?password=changed");
}

export async function signOut() {
  if (getSupabaseEnv()) {
    const db = await createClient();
    await db.auth.signOut({ scope: "local" });
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
