"use client";

import { Check, Copy, RefreshCw, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { renewInvite } from "@/app/app/settings/actions";
import { Button } from "@/components/ui/button";

type InviteCardProps = {
  /** Formatted code, e.g. 3F9A1-C0B7E. Null when the invite expired or was never made. */
  code: string | null;
  link: string | null;
  expiresLabel: string | null;
};

/** Shows the partner invite with copy and share buttons, and a way to make a new code. */
export function InviteCard({ code, link, expiresLabel }: InviteCardProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  async function share() {
    if (!link) return;
    const text = `Join me on our private space: ${link} (code ${code})`;
    try {
      if (navigator.share) await navigator.share({ title: "Join me", text, url: link });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      // Share sheet dismissed: nothing to do.
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-linen p-5">
      <h2 className="text-card-sm">Invite your partner</h2>
      {code && link ? (
        <>
          <p className="text-ink-soft">
            Send them this link, or read out the code. Your subscription covers you both.
          </p>
          <p className="rounded-xl bg-ivory px-4 py-3 text-center font-serif text-[2rem] leading-none font-semibold tracking-[0.15em]">
            {code}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={share} size="sm">
              <Share2 aria-hidden className="size-4" strokeWidth={1.8} />
              Share invite
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
              }}
            >
              {copied ? (
                <Check aria-hidden className="size-4" strokeWidth={2} />
              ) : (
                <Copy aria-hidden className="size-4" strokeWidth={1.8} />
              )}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          {expiresLabel && <p className="text-caption text-muted">{expiresLabel}</p>}
        </>
      ) : (
        <p className="text-ink-soft">Your last invite expired. Make a new one to send.</p>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        pending={pending}
        onClick={() =>
          startTransition(async () => {
            setError(undefined);
            const res = await renewInvite();
            if (res.error) setError(res.error);
            setCopied(false);
            router.refresh();
          })
        }
      >
        {!pending && <RefreshCw aria-hidden className="size-4" strokeWidth={1.8} />}
        {code ? "Make a new code" : "Make an invite"}
      </Button>
      {error && <p className="text-caption text-danger-text">{error}</p>}
    </section>
  );
}
