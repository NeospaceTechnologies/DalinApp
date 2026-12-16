import { Heart, Lock, Rocket, Sprout, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { CUSTOM_DOMAIN, LEGAL, NEW_FEATURE_PROMISE, SITE_NAME, TRIAL_DAYS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About",
  description: `Why ${SITE_NAME} exists: a private home where serious couples keep their story, together.`,
};

// Never name or describe the founders here (see product/CLAUDE.md).
const VALUES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Heart,
    title: "Made for commitment",
    text: `${SITE_NAME} is for two people who have already chosen each other: serious daters, engaged couples and married couples. There's no browsing, no matching and no audience.`,
  },
  {
    icon: Lock,
    title: "Private, always",
    text: "Your space opens only for your two accounts, enforced by the database itself. No ads, no feed, and we never use what you write for marketing.",
  },
  {
    icon: Sprout,
    title: "Built to last decades",
    text: "A love story isn't a weekend project. We design for the long run: your words are yours to download at any time, and nothing is deleted if a payment lapses.",
  },
  {
    icon: Rocket,
    title: "Always improving",
    text: `${NEW_FEATURE_PROMISE} We listen to the couples who use ${SITE_NAME} and build what helps them most.`,
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto flex max-w-200 flex-col gap-6 px-4 pt-16 pb-12 md:pt-24">
        <span className="text-caption font-semibold tracking-wide text-accent-dark uppercase">
          About {SITE_NAME}
        </span>
        <h1 className="text-title md:text-title-lg">Every love story deserves to be kept</h1>
        <p className="text-lead text-ink-soft">
          Most couples have thousands of photos and almost no record of what those days actually
          felt like. The jokes, the first apartment, the hard season you came through, the prayers
          you prayed together: they fade, scattered across phones, chats and memory.
        </p>
        <p className="text-ink-soft">
          {SITE_NAME} is a private home for the two of you. A diary you both write in, love notes
          that arrive on the morning you choose, a daily word of scripture and encouragement, honest
          conversations about the big things, and the tools to plan a wedding, a home and a family.
          All in one quiet place that belongs to you, not to a feed.
        </p>
        <p className="text-ink-soft">
          We believe that couples who remember together, talk openly and plan side by side grow
          closer. And that the story you write along the way becomes a legacy: something to read on
          your anniversaries, print as a book, and one day pass on to your children.
        </p>
      </section>

      <section aria-labelledby="values" className="bg-linen/60">
        <div className="mx-auto flex max-w-280 flex-col gap-8 px-4 py-16 md:py-20">
          <h2 id="values" className="text-section md:text-section-lg">
            What we stand for
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-2 rounded-2xl bg-ivory p-6">
                <Icon aria-hidden className="size-6 text-accent" strokeWidth={1.6} />
                <h3 className="text-card-sm">{title}</h3>
                <p className="text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto flex max-w-200 flex-col gap-4 px-4 py-16 md:py-20">
        <h2 className="text-section md:text-section-lg">Fair and simple pricing</h2>
        <p className="text-ink-soft">
          One subscription covers both of you, from $1 a month, with a {TRIAL_DAYS}-day free trial
          and no card needed. If you&rsquo;d like your space at your own address, like{" "}
          {CUSTOM_DOMAIN.example}, we can set that up for ${CUSTOM_DOMAIN.price} a year.
        </p>
        <p className="text-ink-soft">
          Questions, ideas or a feature you&rsquo;d love to see? Write to us at{" "}
          <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. We read every message.
        </p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Link href="/signup" className={buttonClasses({ size: "lg" })}>
            Start your {TRIAL_DAYS}-day free trial
          </Link>
          <Link href="/#pricing" className={buttonClasses({ variant: "secondary", size: "lg" })}>
            See pricing
          </Link>
        </div>
      </section>
    </>
  );
}
