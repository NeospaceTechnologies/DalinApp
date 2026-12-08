import { format, parseISO } from "date-fns";
import {
  BOOK_STATUSES,
  CATEGORIES,
  MOODS,
  VISION_STATUSES,
  type BookStatus,
  type Category,
  type Mood,
  type VisionStatus,
} from "@/lib/constants";

/** "Sun 11 Oct 2026" from a yyyy-mm-dd date. */
export function formatEntryDate(date: string) {
  return format(parseISO(date), "EEE d MMM yyyy");
}

/** "11 October 2026" from a yyyy-mm-dd date. */
export function formatLongDate(date: string) {
  return format(parseISO(date), "d MMMM yyyy");
}

export function categoryLabel(category: Category) {
  return CATEGORIES.find((c) => c.value === category)?.label ?? "Other";
}

export function bookStatusLabel(status: BookStatus) {
  return BOOK_STATUSES.find((s) => s.value === status)?.label ?? "Reading now";
}

export function visionStatusLabel(status: VisionStatus) {
  return VISION_STATUSES.find((s) => s.value === status)?.label ?? "Dreaming of it";
}

/** "Started 3 Oct 2026 · Finished 1 Nov 2026", or "" without dates. */
export function bookDates(startedOn: string | null, finishedOn: string | null) {
  const short = (d: string) => format(parseISO(d), "d MMM yyyy");
  return [startedOn && `Started ${short(startedOn)}`, finishedOn && `Finished ${short(finishedOn)}`]
    .filter(Boolean)
    .join(" · ");
}

export function moodInfo(mood: Mood | null) {
  return mood ? (MOODS.find((m) => m.value === mood) ?? null) : null;
}

/** "Sun 11 Oct 2026 · Family" */
export function entryMeta(date: string, category: Category) {
  return `${formatEntryDate(date)} · ${categoryLabel(category)}`;
}

/** Today’s date (yyyy-mm-dd) in the couple’s time zone. */
export function todayInDiary(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: safeZone(timeZone) }).format(now);
}

/** "Wednesday 14 October" for now, in the diary's time zone. */
export function longTodayInDiary(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: safeZone(timeZone),
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
}

/** "Good morning" / "Good afternoon" / "Good evening" in the diary's time zone. */
export function greetingInDiary(timeZone: string, now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: safeZone(timeZone),
      hour: "numeric",
      hour12: false,
    }).format(now),
  );
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** A time zone the browser and server both understand, else UTC. */
export function safeZone(timeZone: string | null | undefined) {
  if (!timeZone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

/** "1,250.00 NGN" style money, in the given ISO currency. */
export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** "1.2 GB" from bytes. */
export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(0, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}
