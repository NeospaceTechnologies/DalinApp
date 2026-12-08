import { cn } from "@/lib/utils";

type Params = Record<string, string | string[] | undefined>;

/** Shows ?error=… or ?ok=… set by `back()` after a form submits. */
export function FormNotice({ params, className }: { params: Params; className?: string }) {
  const error = typeof params.error === "string" ? params.error : null;
  const ok = typeof params.ok === "string" ? params.ok : null;
  if (!error && !ok) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "rounded-xl px-4 py-3 text-label",
        error ? "bg-rose-tint text-danger-text" : "bg-linen text-ink-soft",
        className,
      )}
    >
      {error ?? ok}
    </p>
  );
}
