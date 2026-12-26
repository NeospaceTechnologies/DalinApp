"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** A gift code with a button that copies it. */
export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="rounded-xl border-2 border-dashed border-accent bg-ivory px-4 py-2 font-sans text-card font-bold tracking-widest text-ink">
        {code}
      </span>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            // Clipboard blocked: the code is still on screen to type.
          }
        }}
        className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-label font-medium text-accent-dark hover:bg-linen"
      >
        {copied ? (
          <Check aria-hidden className="size-4" />
        ) : (
          <Copy aria-hidden className="size-4" />
        )}
        <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
      </button>
    </div>
  );
}
