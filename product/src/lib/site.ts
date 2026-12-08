/** Absolute base URL: NEXT_PUBLIC_SITE_URL, else Vercel's production domain, else local dev. */
export function siteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  );
}

/** Only same-site paths inside the app are allowed after sign-in. */
export function safeNext(next: unknown, fallback = "/app") {
  return typeof next === "string" &&
    /^\/(app|admin|onboarding|join|reset-password)(?:[/?#]|$)/.test(next) &&
    !next.startsWith("//")
    ? next
    : fallback;
}
