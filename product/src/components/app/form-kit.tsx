"use client";

import { Check, Copy, Share2, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

/** Submit button that shows a spinner while its form's Server Action runs. */
export function SubmitButton({
  children,
  variant,
  size,
  fullWidth,
  className,
  name,
  value,
}: {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      pending={pending}
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      className={className}
      name={name}
      value={value}
    >
      {children}
    </Button>
  );
}

/** A delete button with a confirmation dialog; `action` is a bound Server Action. */
export function DeleteButton({
  action,
  title,
  description,
  label = "Delete",
  iconOnly = false,
}: {
  action: () => Promise<void>;
  title: string;
  description: ReactNode;
  label?: string;
  iconOnly?: boolean;
}) {
  return (
    <ConfirmDialog
      title={title}
      description={description}
      onConfirm={action}
      trigger={(open) =>
        iconOnly ? (
          <Button variant="ghost" size="icon" onClick={open} aria-label={label}>
            <Trash2 aria-hidden className="size-4.5 text-muted" strokeWidth={1.8} />
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={open} className="text-danger-text">
            <Trash2 aria-hidden className="size-4" strokeWidth={1.8} />
            {label}
          </Button>
        )
      }
    />
  );
}

/** Copy and (on phones) share buttons for a link, e.g. a guest's invitation. */
export function ShareLink({
  url,
  text,
  label = "Copy link",
}: {
  url: string;
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  // After hydration only, so the server and first client render match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setCanShare("share" in navigator), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }
  async function share() {
    try {
      await navigator.share({ text, url });
    } catch {
      // Cancelled, or sharing isn't available: nothing to do.
    }
  }
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Button variant="ghost" size="sm" onClick={copy}>
        {copied ? (
          <Check aria-hidden className="size-4" strokeWidth={2} />
        ) : (
          <Copy aria-hidden className="size-4" strokeWidth={1.8} />
        )}
        {copied ? "Copied" : label}
      </Button>
      {canShare && (
        <Button variant="ghost" size="sm" onClick={share}>
          <Share2 aria-hidden className="size-4" strokeWidth={1.8} />
          Share
        </Button>
      )}
    </span>
  );
}
