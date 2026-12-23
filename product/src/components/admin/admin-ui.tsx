import { format, parseISO } from "date-fns";
import Link from "next/link";
import type { ReactNode } from "react";
import { ACCESS_LABELS } from "@/lib/admin-features";
import { cn } from "@/lib/utils";

/** A headline number. `tone` flags numbers that need attention. */
export function Stat({
  label,
  value,
  sub,
  tone,
  href,
}: {
  label: string;
  value: number | string;
  sub?: ReactNode;
  tone?: "warn";
  href?: string;
}) {
  const body = (
    <>
      <span className="text-caption text-muted">{label}</span>
      <span
        className={cn(
          "font-serif text-section leading-none font-semibold",
          tone === "warn" && "text-danger-text",
        )}
      >
        {value}
      </span>
      {sub && <span className="text-caption text-muted">{sub}</span>}
    </>
  );
  const cls = "flex flex-col gap-1 rounded-xl bg-linen p-3 md:p-4";
  return href ? (
    <Link href={href} className={cn(cls, "text-ink no-underline hover:bg-track")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>;
}

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-section">{title}</h2>
      {note && <p className="text-caption text-muted">{note}</p>}
      {children}
    </section>
  );
}

/** A table that scrolls sideways on phones. */
export function Table({
  head,
  children,
  minWidth = "min-w-200",
}: {
  head: string[];
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-sand">
      <table className={cn("w-full text-left text-label", minWidth)}>
        <thead className="bg-linen text-caption text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const cell = "px-3 py-2 align-top";
export const row = "border-t border-divider";

/** Links that set one search param, e.g. ?access=trial. The current one is highlighted. */
export function FilterChips({
  base,
  param,
  current,
  options,
  keep = {},
}: {
  base: string;
  param: string;
  current: string;
  options: { value: string; label: string }[];
  keep?: Record<string, string>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const qs = new URLSearchParams({ ...keep, ...(o.value && { [param]: o.value }) });
        const active = o.value === current;
        return (
          <Link
            key={o.value || "all"}
            href={`${base}${qs.size ? `?${qs}` : ""}`}
            aria-current={active ? "true" : undefined}
            className={cn(
              "flex h-11 items-center rounded-full border px-4 text-label no-underline",
              active
                ? "border-accent-dark bg-rose-tint text-accent-deep"
                : "border-line text-ink hover:bg-linen",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}

export function Pager({
  base,
  page,
  hasMore,
  keep = {},
}: {
  base: string;
  page: number;
  hasMore: boolean;
  keep?: Record<string, string>;
}) {
  const href = (p: number) => {
    const qs = new URLSearchParams({ ...keep, ...(p > 0 && { page: String(p) }) });
    return `${base}${qs.size ? `?${qs}` : ""}`;
  };
  if (page === 0 && !hasMore) return null;
  return (
    <div className="flex justify-between text-label">
      {page > 0 ? <Link href={href(page - 1)}>Newer</Link> : <span />}
      {hasMore && <Link href={href(page + 1)}>Older</Link>}
    </div>
  );
}

/** trial / active / comp / locked as a small label. */
export function AccessBadge({ access }: { access: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-caption font-medium",
        access === "locked" ? "bg-rose-tint text-danger-text" : "bg-linen text-ink-soft",
      )}
    >
      {ACCESS_LABELS[access] ?? access}
    </span>
  );
}

/** "3 Dec 2026", or "never" / "—" for nothing. */
export function day(iso: string | null | undefined, empty = "—") {
  return iso ? format(parseISO(iso), "d MMM yyyy") : empty;
}

/** "today", "3 days ago", "5 Nov 2026". */
export function ago(iso: string | null | undefined, empty = "never") {
  if (!iso) return empty;
  const days = Math.floor((Date.now() - parseISO(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return day(iso);
}

export function pct(part: number, whole: number) {
  return whole ? `${Math.round((part / whole) * 100)}%` : "—";
}

type DailyPoint = { day: string; people: number; couples: number };

/**
 * Sign-ups per day as bars (one series, so no legend). Each day's column is its
 * hover target and shows a tooltip; the table below gives the same numbers.
 */
export function SignupChart({ daily }: { daily: DailyPoint[] }) {
  const max = Math.max(1, ...daily.map((d) => d.people));
  const total = daily.reduce((s, d) => s + d.people, 0);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-label font-medium">New people per day, last 30 days</span>
        <span className="text-caption text-muted">{total} in all</span>
      </figcaption>
      <div className="relative pt-5">
        <span className="absolute top-0 left-0 text-micro text-muted">{max}</span>
        <div className="absolute inset-x-0 top-5 border-t border-dashed border-divider" />
        <div
          className="flex h-36 items-end gap-0.5 border-b border-sand"
          role="img"
          aria-label={`New people per day for the last 30 days: ${total} in all, at most ${max} in one day.`}
        >
          {daily.map((d, i) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t-[4px] bg-accent-dark group-hover:bg-accent-deep"
                style={{ height: d.people ? `max(2px, ${(d.people / max) * 100}%)` : 0 }}
              />
              <span
                className={cn(
                  "pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-ink px-2 py-1 text-micro whitespace-nowrap text-white group-hover:block",
                  i < 5 ? "left-0" : i > daily.length - 6 ? "right-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                {format(parseISO(d.day), "EEE d MMM")}: {d.people}{" "}
                {d.people === 1 ? "person" : "people"}, {d.couples}{" "}
                {d.couples === 1 ? "couple" : "couples"}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-micro text-muted">
          <span>{daily[0] && format(parseISO(daily[0].day), "d MMM")}</span>
          <span>Today</span>
        </div>
      </div>
      <details className="text-label">
        <summary className="cursor-pointer text-caption text-muted">Show as a table</summary>
        <Table head={["Day", "People", "Couples"]} minWidth="min-w-0">
          {[...daily].reverse().map((d) => (
            <tr key={d.day} className={row}>
              <td className={cell}>{format(parseISO(d.day), "EEE d MMM")}</td>
              <td className={cell}>{d.people}</td>
              <td className={cell}>{d.couples}</td>
            </tr>
          ))}
        </Table>
      </details>
    </figure>
  );
}
