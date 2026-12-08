import {
  BookHeart,
  CalendarHeart,
  Camera,
  Gem,
  HeartHandshake,
  Lock,
  Mail,
  Sparkles,
  Sun,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeletedNotice } from "@/components/marketing/deleted-notice";
import { Pricing } from "@/components/marketing/pricing";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { buttonClasses } from "@/components/ui/button";
import { SINGLES_PRICE_NOTE, SITE_NAME, TAGLINE, TRIAL_DAYS } from "@/lib/constants";

export const metadata: Metadata = { title: { absolute: `${SITE_NAME}: ${TAGLINE}` } };

const CORE: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: BookHeart,
    title: "Your private diary",
    text: "Write about your days together, add photos, and look back on a timeline and calendar of your life as a couple.",
  },
  {
    icon: Mail,
    title: "Love notes that arrive on time",
    text: "Write a note today and choose the morning it appears for them. A small surprise that means a lot.",
  },
  {
    icon: Sun,
    title: "Daily words",
    text: "Each morning: a verse from the Bible or the Quran (or none, your choice), plus love, romance and encouragement.",
  },
  {
    icon: Camera,
    title: "Every photo, kept safe",
    text: "Private by default, with location data removed. Only the two of you can see them.",
  },
  {
    icon: Target,
    title: "Talk, plan and dream",
    text: "Big conversations about money, faith and family, a list of date ideas, and the milestones and birthdays that make up your story.",
  },
  {
    icon: Lock,
    title: "Just the two of you",
    text: "No feed, no followers, no ads. Your space is locked to your two accounts, and your words are never sold.",
  },
];

const FAQ = [
  {
    q: "Who is it for?",
    a: `Couples in a serious relationship, and married couples. ${SITE_NAME} isn't a dating app: there's no browsing or matching, just a private space for two people who've already chosen each other.`,
  },
  {
    q: "Do we both need to pay?",
    a: "No. One subscription covers both of you. Whoever signs up first invites the other with a link or code.",
  },
  {
    q: "How does the free trial work?",
    a: `You get ${TRIAL_DAYS} days of the full plan with no card. When it ends, nothing is deleted: your space becomes read-only until you choose a plan.`,
  },
  {
    q: "What happens when we get married?",
    a: "Switch your space to Married in Settings. Everything you've written, including your wedding plans and records, comes with you, and you get the married features.",
  },
  {
    q: "Can anyone else see our diary?",
    a: "No. Only your two accounts can open your space, and that's enforced by our database, not just by the app. We never use what you write for advertising.",
  },
  {
    q: "Which Bible and Quran do you quote?",
    a: "The World English Bible and Marmaduke Pickthall's English Quran, both in the public domain. Each of you chooses Bible, Quran or no scripture in Settings; it's used for nothing else.",
  },
  {
    q: "Can we take our memories with us?",
    a: "Yes. Download everything you've written, with links to your photos, from Settings at any time. If you delete your account, your files are deleted too.",
  },
  {
    q: "How do we pay?",
    a: "By card through Stripe, monthly or yearly, for both of you together. Cancel any time from Plan & billing; your space stays open until the end of the period you paid for.",
  },
  {
    q: "Is it an app I install?",
    a: "It works in any phone or computer browser, and you can add it to your home screen so it opens like an app, with notifications.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 size-[44rem] -translate-x-1/2 rounded-full bg-rose-tint/70 blur-3xl"
        />
        <div className="relative mx-auto flex max-w-200 flex-col items-center gap-6 px-4 pt-16 pb-20 text-center md:pt-24 md:pb-28">
          <Suspense>
            <DeletedNotice />
          </Suspense>
          <span className="flex items-center gap-2 rounded-full border border-sand bg-ivory px-3 py-1 text-caption font-medium text-ink-soft">
            <HeartHandshake aria-hidden className="size-4 text-accent" strokeWidth={1.8} />
            For serious couples and married couples
          </span>
          <h1 className="text-title md:text-title-lg">{TAGLINE}</h1>
          <p className="max-w-160 text-lead text-ink-soft">
            A private home for the two of you: your diary and photos, love notes, daily words,
            dreams and plans. From your first &ldquo;us&rdquo; to your wedding day, and every year
            after.
          </p>
          <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/signup"
              className={buttonClasses({ size: "lg", className: "w-full sm:w-auto" })}
            >
              Start your {TRIAL_DAYS}-day free trial
            </Link>
            <Link
              href="#pricing"
              className={buttonClasses({
                variant: "secondary",
                size: "lg",
                className: "w-full sm:w-auto",
              })}
            >
              See pricing
            </Link>
          </div>
          <p className="text-caption text-muted">
            No card needed. From $1 a month for both of you.
          </p>
        </div>
      </section>

      {/* Core */}
      <section aria-labelledby="core" className="bg-linen/60">
        <div className="mx-auto flex max-w-280 flex-col gap-10 px-4 py-16 md:py-24">
          <div className="flex max-w-160 flex-col gap-3">
            <h2 id="core" className="text-section md:text-section-lg">
              Everything you share, in one quiet place
            </h2>
            <p className="text-ink-soft">
              The little moments are the ones you forget first. Keep them, together.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CORE.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col gap-2 rounded-2xl bg-ivory p-6">
                <Icon aria-hidden className="size-6 text-accent" strokeWidth={1.6} />
                <h3 className="text-card-sm">{title}</h3>
                <p className="text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Two journeys */}
      <section aria-labelledby="journeys">
        <div className="mx-auto flex max-w-280 flex-col gap-10 px-4 py-16 md:py-24">
          <h2 id="journeys" className="max-w-160 text-section md:text-section-lg">
            Made for where you are
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Journey
              icon={Gem}
              title="Dating, and serious about it"
              text="Talk through the big questions before the big day, keep your story as it unfolds, and plan your wedding in one place: budget, guests, invitations with RSVP, and QR access cards for the door."
            />
            <Journey
              icon={Users}
              title="Married, and building a life"
              text="Dream as a family on your vision board, run your home, money and businesses side by side, check in on each other every month, keep your children's milestones and letters, and print your year together."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how" className="bg-linen/60">
        <div className="mx-auto flex max-w-280 flex-col gap-10 px-4 py-16 md:py-24">
          <h2 id="how" className="text-section md:text-section-lg">
            Ready in two minutes
          </h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {[
              [
                "Sign up",
                "Tell us whether you're dating or married, and choose your daily scripture.",
              ],
              [
                "Invite your partner",
                "Send a link or read out a code. One subscription covers you both.",
              ],
              ["Start your story", `Use everything free for ${TRIAL_DAYS} days. No card needed.`],
            ].map(([title, text], i) => (
              <li key={title} className="flex flex-col gap-2 rounded-2xl bg-ivory p-6">
                <span className="font-serif text-[2.5rem] leading-none font-semibold text-accent">
                  {i + 1}
                </span>
                <h3 className="text-card-sm">{title}</h3>
                <p className="text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20">
        <div className="mx-auto flex max-w-240 flex-col gap-10 px-4 py-16 md:py-24">
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 id="pricing-title" className="text-section md:text-section-lg">
              Less than a cup of coffee, for both of you
            </h2>
            <p className="max-w-140 text-ink-soft">
              Both plans include the full core: diary, photos, love notes, daily words, comments,
              bookshelf and notifications.
            </p>
          </div>
          <Pricing />
        </div>
      </section>

      {/* Singles */}
      <section aria-labelledby="singles" className="bg-linen/60">
        <div className="mx-auto flex max-w-200 flex-col gap-5 px-4 py-16 text-center md:py-24">
          <Sparkles aria-hidden className="mx-auto size-8 text-accent" strokeWidth={1.5} />
          <h2 id="singles" className="text-section md:text-section-lg">
            Single, and serious about it? You&rsquo;re next.
          </h2>
          <p className="mx-auto max-w-140 text-ink-soft">
            A space to write your journey toward love and marriage: your hopes, your growth, and the
            story you&rsquo;ll one day share. It carries over when you meet your person. Coming
            soon, for {SINGLES_PRICE_NOTE}.
          </p>
          <div className="mx-auto w-full max-w-120 text-left">
            <WaitlistForm />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq">
        <div className="mx-auto flex max-w-200 flex-col gap-6 px-4 py-16 md:py-24">
          <h2 id="faq" className="text-section md:text-section-lg">
            Questions
          </h2>
          <div className="flex flex-col divide-y divide-sand border-y border-sand">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group py-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q}
                  <span
                    aria-hidden
                    className="text-accent transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-3 text-ink-soft">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="bg-ink text-ivory">
        <div className="mx-auto flex max-w-200 flex-col items-center gap-5 px-4 py-16 text-center md:py-20">
          <CalendarHeart aria-hidden className="size-8 text-accent-light" strokeWidth={1.5} />
          <h2 className="text-section text-ivory md:text-section-lg">
            Start keeping your story today
          </h2>
          <Link href="/signup" className={buttonClasses({ size: "lg" })}>
            Try {SITE_NAME} free for {TRIAL_DAYS} days
          </Link>
        </div>
      </section>
    </>
  );
}

function Journey({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-sand p-6 md:p-8">
      <Icon aria-hidden className="size-7 text-accent" strokeWidth={1.5} />
      <h3 className="text-card">{title}</h3>
      <p className="text-ink-soft">{text}</p>
    </article>
  );
}
