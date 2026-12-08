import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";

/*
 * Small helpers for plain <form action={serverAction}> forms: read FormData,
 * validate with Zod, and send the person back with a message in the URL
 * (?error=… or ?ok=…), which <FormNotice> shows.
 */

/** FormData as an object of trimmed strings; repeated keys keep the last value. */
export function formObject(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of fd) if (typeof value === "string") out[key] = value.trim();
  return out;
}

/** Redirects to `path` with an error (or ok) message. */
export function back(path: string, message?: string, kind: "error" | "ok" = "error"): never {
  if (!message) redirect(path);
  const [base, hash] = path.split("#");
  const sep = base.includes("?") ? "&" : "?";
  redirect(`${base}${sep}${kind}=${encodeURIComponent(message)}${hash ? `#${hash}` : ""}`);
}

/** Parses the form with `schema`, or goes back with the first problem. */
export function parseForm<S extends z.ZodType>(schema: S, fd: FormData, path: string): z.output<S> {
  const parsed = schema.safeParse(formObject(fd));
  if (!parsed.success)
    back(path, parsed.error.issues[0]?.message ?? "Check the form and try again.");
  return parsed.data;
}

/** Turns a database error into a friendly message (locked space, plan, generic). */
export function dbMessage(error: { code?: string; message?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "42501")
    return "Your space is read-only, or this isn't part of your plan. See Plan & billing.";
  if (error.message?.includes("storage_full")) return "Your storage is full.";
  return fallback;
}

// Field builders ------------------------------------------------------------------------------

export const text = (label: string, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} can be up to ${max} characters.`);

export const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be up to ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : null));

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const date = (label: string) =>
  z.string({ error: `${label} is required.` }).regex(ISO_DATE, `${label} is required.`);

export const optionalDate = z
  .string()
  .optional()
  .transform((v) => (v && ISO_DATE.test(v) ? v : null));

export const optionalTime = z
  .string()
  .optional()
  .transform((v) => (v && /^\d{2}:\d{2}(:\d{2})?$/.test(v) ? v : null));

export const money = (label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? Number(v.replace(/,/g, "")) : 0))
    .refine((n) => Number.isFinite(n) && n >= 0 && n < 1e12, `${label} must be a number.`);

export const optionalMoney = (label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? Number(v.replace(/,/g, "")) : null))
    .refine(
      (n) => n === null || (Number.isFinite(n) && n >= 0 && n < 1e12),
      `${label} must be a number.`,
    );

export const uuid = z.uuid("Something went wrong. Reload and try again.");

export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");
