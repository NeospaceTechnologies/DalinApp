import { LEGAL } from "@/lib/constants";

/** Shown until a lawyer has reviewed the policy and LEGAL.reviewed is set. */
export function LegalDraftNotice() {
  if (LEGAL.reviewed) return null;
  return (
    <p className="rounded-xl bg-rose-tint px-4 py-3 text-label text-danger-text">
      Draft: this text has not yet been reviewed and will be finalised before launch.
    </p>
  );
}
