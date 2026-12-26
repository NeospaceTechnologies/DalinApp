import { Gift } from "lucide-react";
import type { CSSProperties } from "react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { CURRENT_GIFT, giftIsOn } from "@/lib/gift";
import { holidayIsOn } from "@/lib/holiday";

/*
 * Christmas and New Year decorations for the public pages. Each reads the date inside a
 * short cache, so the website goes back to its usual look by itself (src/lib/holiday.ts).
 */

const FLAKE_COLOURS = ["#c8463f", "#2f6b4f", "#d9a441", "#5b8db8", "#b9776b", "#8e6bb0"];

/** 36 flakes, spread by fixed sums (no randomness, so server and browser agree). */
const FLAKES = Array.from({ length: 36 }, (_, i) => {
  const duration = 9 + ((i * 7) % 10);
  return {
    left: (i * 37 + 11) % 100,
    size: 14 + ((i * 5) % 15),
    // Where it rests when the visitor asks for less motion.
    top: (i * 29 + 7) % 96,
    duration,
    delay: -((i * 13) % duration),
    drift: ((i % 5) - 2) * 30,
    colour: FLAKE_COLOURS[i % FLAKE_COLOURS.length],
    opacity: 0.7 + ((i * 3) % 4) * 0.1,
  };
});

function Flake({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={colour} strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5" />
    </svg>
  );
}

/** Colourful snow falling over the page; still flakes when the visitor asks for less motion. */
function Snowfall() {
  return (
    <div aria-hidden className="snowfall">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
              "--rest": `${f.top}vh`,
            } as CSSProperties
          }
        >
          <Flake colour={f.colour} />
        </span>
      ))}
    </div>
  );
}

/** A greeting ribbon at the very top, with the gift code while it can be used. */
function Ribbon({ showCode }: { showCode: boolean }) {
  return (
    <div className="bg-[#1e3a2f] text-ivory">
      <div className="mx-auto flex min-h-11 w-full max-w-280 flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-label">
        <Gift aria-hidden className="size-5 shrink-0 text-[#e9c98b]" strokeWidth={1.8} />
        <span>Merry Christmas and a happy new year from {SITE_NAME}!</span>
        {showCode && (
          <Link
            href={`/signup?code=${CURRENT_GIFT.code}`}
            className="font-semibold text-[#e9c98b] underline-offset-4 hover:text-ivory"
          >
            Use code {CURRENT_GIFT.code}: free until {CURRENT_GIFT.until}
          </Link>
        )}
      </div>
    </div>
  );
}

/** The ribbon and snowfall, or nothing once the holidays are over. */
export async function HolidayDecor() {
  "use cache";
  cacheLife("minutes");
  if (!holidayIsOn()) return null;
  return (
    <>
      <Ribbon showCode={giftIsOn()} />
      <Snowfall />
    </>
  );
}

/** A small Santa hat for the logo, placed over the top left of the wordmark. */
export async function HolidayHat() {
  "use cache";
  cacheLife("minutes");
  if (!holidayIsOn()) return null;
  return (
    <svg
      aria-hidden
      viewBox="0 0 58 46"
      className="pointer-events-none absolute -top-3.5 -left-3 h-5 w-6 -rotate-18"
    >
      <path d="M6 36 C14 14 30 4 44 6 C48 16 50 26 50 36 Z" fill="#c8463f" />
      <rect x="2" y="32" width="52" height="12" rx="6" fill="#ffffff" stroke="#e4d7c5" />
      <circle cx="45" cy="6" r="6" fill="#ffffff" stroke="#e4d7c5" />
    </svg>
  );
}
