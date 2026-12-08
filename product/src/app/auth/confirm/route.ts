import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

/**
 * Where the links in sign-up and password-reset emails land. Handles both the
 * token_hash links (recommended email template, works on any device) and the
 * default ?code= links (only in the browser that asked for them).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNext(searchParams.get("next"), "/app");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const db = await createClient();
  let ok = false;
  if (tokenHash && type) {
    ok = !(await db.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  } else if (code) {
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
  }

  const target = ok
    ? next === "/app" && type === "recovery"
      ? "/reset-password"
      : next
    : "/login?error=link";
  return NextResponse.redirect(new URL(target, request.url));
}
