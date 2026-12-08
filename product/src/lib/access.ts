import { differenceInCalendarDays, differenceInHours, format, parseISO } from "date-fns";
import type { Couple } from "@/lib/auth";

/** A short line about the trial or plan, for banners. */
export function accessSummary(
  couple: Pick<Couple, "access" | "trialEndsAt" | "currentPeriodEnd">,
  now = new Date(),
) {
  if (couple.access === "trial") {
    const ends = parseISO(couple.trialEndsAt);
    const hours = Math.max(0, differenceInHours(ends, now));
    const days = differenceInCalendarDays(ends, now);
    const left =
      hours < 24 ? `${hours} hour${hours === 1 ? "" : "s"}` : `${days} day${days === 1 ? "" : "s"}`;
    return { tone: hours < 24 ? "urgent" : "info", text: `Free trial: ${left} left.` } as const;
  }
  if (couple.access === "locked") {
    return {
      tone: "urgent",
      text: "Your space is read-only. Nothing is lost: choose a plan to keep adding.",
    } as const;
  }
  return {
    tone: "ok",
    text: couple.currentPeriodEnd
      ? `Your plan renews on ${format(parseISO(couple.currentPeriodEnd), "d MMM yyyy")}.`
      : "Your plan is active.",
  } as const;
}
