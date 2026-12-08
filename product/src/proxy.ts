import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page request: refreshes the session cookie, sends
 * signed-out visitors from the app to /login, and signed-in people away from
 * the sign-in pages. A first gate only: pages and Server Actions check again.
 */
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  const isPrivate = /^\/(app|admin|onboarding)(\/|$)/.test(pathname);
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (isPrivate && !userId) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return redirectWithCookies(url, response());
  }
  if (isAuthPage && userId) {
    const next = request.nextUrl.searchParams.get("next");
    const target = next && /^\/(app|admin|onboarding|join)(\/|$)/.test(next) ? next : "/app";
    return redirectWithCookies(new URL(target, request.url), response());
  }
  return response();
}

function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
