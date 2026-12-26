import { cn } from "@/lib/utils";

/**
 * The Dalin logo: a white heart on a brown rounded square, the same as the app and tab
 * icons. Drawn inline so it stays sharp at any size. Decorative: the wordmark beside
 * it carries the name.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 512 512"
      className={cn("size-7 shrink-0", className)}
      focusable="false"
    >
      <rect width="512" height="512" rx="112" fill="#9C5F54" />
      <path
        d="M256 392 C 172 324 132 288 132 234 C 132 194 162 166 199 166 C 225 166 245 181 256 201 C 267 181 287 166 313 166 C 350 166 380 194 380 234 C 380 288 340 324 256 392 Z"
        fill="#FBF8F3"
      />
    </svg>
  );
}
