"use client";

import { useSearchParams } from "next/navigation";

/** Shown on the home page after someone deletes their account (/?deleted=1). */
export function DeletedNotice() {
  const params = useSearchParams();
  if (params.get("deleted") !== "1") return null;
  return (
    <p role="status" className="rounded-xl bg-linen px-4 py-3 text-ink-soft">
      Your account and everything in it have been deleted. Thank you for the time you spent with us.
    </p>
  );
}
