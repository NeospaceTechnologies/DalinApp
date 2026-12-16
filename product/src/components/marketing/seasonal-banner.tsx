import { Gift, Heart, Sparkles, type LucideIcon } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { PLANS } from "@/lib/constants";

type Season = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string[];
  cta: string;
  note: string;
};

const yearly = `Yearly from $${PLANS.dating.yearly} for both of you.`;

/**
 * Seasonal campaigns on the landing page, by date (UTC). Month is 1–12.
 * Only promise what the app does: there are no gift cards, so "giving" means
 * setting up the space, paying for the year and inviting the partner.
 */
const SEASONS: { from: [number, number]; to: [number, number]; season: Season }[] = [
  {
    from: [11, 20],
    to: [12, 25],
    season: {
      icon: Gift,
      eyebrow: "This Christmas",
      title: "Give a gift that grows every year",
      body: [
        "This year, give your spouse or partner something that won't be forgotten by January: a private home for your love story, and a legacy for your marriage, your children and your future.",
        "Set up your space, choose a yearly plan, and give them the invitation on Christmas morning. Then start the new year on a fresh note, writing your story together from its very first day.",
      ],
      cta: "Start your gift",
      note: `${yearly} Free for 3 days while you set it up.`,
    },
  },
  {
    from: [12, 26],
    to: [12, 31],
    season: newYear(),
  },
  {
    from: [1, 1],
    to: [1, 15],
    season: newYear(),
  },
  {
    from: [1, 16],
    to: [2, 14],
    season: {
      icon: Heart,
      eyebrow: "Valentine's Day, 14 February",
      title: "This Valentine's, give more than flowers",
      body: [
        "Flowers fade by the weekend. Give your partner a home for your love story that lasts for years: a diary of your life together, every photo kept safe, and the dreams you're building.",
        "Set it up now, invite them before the day, and write a love note that appears on their phone on Valentine's morning.",
      ],
      cta: "Start your Valentine's gift",
      note: `${yearly} Free for 3 days, no card needed.`,
    },
  },
];

function newYear(): Season {
  return {
    icon: Sparkles,
    eyebrow: "New year, fresh page",
    title: "Start the year on a fresh note, together",
    body: [
      "Make this the year you keep your story. Write down your hopes for the year ahead, plan your dates, have the big conversations, and capture the everyday moments as they happen.",
      "Next December, you'll have a whole year of your love to look back on. A gift to each other, and to your future.",
    ],
    cta: "Start your year together",
    note: `${yearly} Free for 3 days, no card needed.`,
  };
}

function currentSeason(now: Date): Season | null {
  const key = (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
  const hit = SEASONS.find(
    ({ from, to }) => key >= from[0] * 100 + from[1] && key <= to[0] * 100 + to[1],
  );
  return hit?.season ?? null;
}

/** A seasonal call to action under the hero; renders nothing outside a campaign. */
export async function SeasonalBanner() {
  "use cache";
  cacheLife("hours");
  const season = currentSeason(new Date());
  if (!season) return null;
  const { icon: Icon, eyebrow, title, body, cta, note } = season;

  return (
    <section aria-labelledby="season" className="px-4 pb-16 md:pb-24">
      <div className="mx-auto flex max-w-240 flex-col gap-5 rounded-2xl border border-accent/40 bg-rose-tint/50 p-6 md:flex-row md:items-center md:gap-10 md:p-10">
        <Icon aria-hidden className="size-12 shrink-0 text-accent-dark" strokeWidth={1.4} />
        <div className="flex flex-1 flex-col gap-3">
          <span className="text-caption font-semibold tracking-wide text-accent-dark uppercase">
            {eyebrow}
          </span>
          <h2 id="season" className="text-section md:text-section-lg">
            {title}
          </h2>
          {body.map((p) => (
            <p key={p} className="text-ink-soft">
              {p}
            </p>
          ))}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <Link href="/signup" className={buttonClasses({ size: "lg" })}>
              {cta}
            </Link>
            <Link href="/#pricing" className={buttonClasses({ variant: "secondary", size: "lg" })}>
              See yearly plans
            </Link>
          </div>
          <p className="text-caption text-muted">{note}</p>
        </div>
      </div>
    </section>
  );
}
