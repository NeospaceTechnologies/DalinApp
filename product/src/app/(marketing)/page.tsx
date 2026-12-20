import {
  Baby,
  BookHeart,
  CalendarHeart,
  Camera,
  ClipboardCheck,
  Download,
  Gem,
  Globe,
  HandHeart,
  HeartHandshake,
  Library,
  Lock,
  Mail,
  MessageCircleHeart,
  Milestone,
  Printer,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Users,
  Wallet,
  Wine,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeletedNotice } from "@/components/marketing/deleted-notice";
import { SeasonalBanner } from "@/components/marketing/seasonal-banner";
import { Pricing } from "@/components/marketing/pricing";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { buttonClasses } from "@/components/ui/button";
import {
  CUSTOM_DOMAIN,
  NEW_FEATURE_PROMISE,
  SINGLES_PRICE_NOTE,
  SITE_NAME,
  TAGLINE,
  TRIAL_DAYS,
} from "@/lib/constants";

export const metadata: Metadata = { title: { absolute: `${SITE_NAME}: ${TAGLINE}` } };

type Feature = { icon: LucideIcon; title: string; text: string };

/** The landing page's feature tour, in themed groups. Only list what is built. */
const GROUPS: { title: string; lead: string; features: Feature[] }[] = [
  {
    title: "Remember everything, together",
    lead: "The little moments are the ones you forget first: what you ate on your first date, the joke that still makes you laugh, the day you knew. Write them down while they're fresh.",
    features: [
      {
        icon: BookHeart,
        title: "A diary for two",
        text: "Either of you can write about your day in seconds from your phone: a title, a few lines, a mood, a place and photos. Your partner sees it, comments, and adds their side.",
      },
      {
        icon: CalendarHeart,
        title: "Timeline and calendar",
        text: "Scroll back through your life month by month, or open the calendar and tap any day to see what happened. Filter by who wrote it, mood or kind of day.",
      },
      {
        icon: Camera,
        title: "Every photo, kept safe",
        text: "A private photo library for the two of you, with location data removed before anything leaves your phone. Up to 15 GB, about 30,000 photos.",
      },
      {
        icon: Milestone,
        title: "Our story",
        text: "The milestones that made you: the day you met, your first trip, the proposal. Plus every birthday and anniversary, with a reminder on your home screen before it comes round.",
      },
    ],
  },
  {
    title: "Love each other on purpose",
    lead: "Busy weeks make it easy to drift. Dalin gives you small, daily ways to reach for each other.",
    features: [
      {
        icon: Mail,
        title: "Love notes that arrive on time",
        text: "Write a note tonight and choose the morning it appears on their phone. They can send one reply. Perfect for trips, hard weeks and ordinary Tuesdays.",
      },
      {
        icon: Sun,
        title: "Daily words",
        text: "Every morning, each of you gets a verse from the Bible or the Quran (or none, your choice) and a word of love, romance and encouragement. Never the same as your partner's.",
      },
      {
        icon: MessageCircleHeart,
        title: "Comments and notifications",
        text: "React to what your partner wrote, and get a gentle phone notification when they write about your day, leave you a note or reply.",
      },
      {
        icon: Wine,
        title: "Date ideas",
        text: "Keep a shared list of dates you want to go on, plan the next one, and tick them off as you go.",
      },
    ],
  },
  {
    title: "Grow closer, and talk about what matters",
    lead: "Strong couples talk about the big things before they become hard things.",
    features: [
      {
        icon: HeartHandshake,
        title: "Big conversations",
        text: "Twelve guided topics, from money and faith to children, family and roles at home. Each of you answers privately; your partner's answer only appears once you've given yours.",
      },
      {
        icon: Library,
        title: "A shared bookshelf",
        text: "Keep track of the books you read together, with a favourite line and private reading notes from each of you.",
      },
      {
        icon: ClipboardCheck,
        title: "Monthly check-in",
        text: "For married couples: once a month, each of you shares how you're really doing. Your partner's answers appear once you've given yours.",
      },
      {
        icon: HandHeart,
        title: "Gratitude and prayer journal",
        text: "For married couples: write what you're thankful for and what you're praying about, and look back on how those prayers were answered.",
      },
    ],
  },
  {
    title: "Plan your future, side by side",
    lead: "From the wedding to the family home, plan it together in the same place you keep your memories.",
    features: [
      {
        icon: Gem,
        title: "Wedding planner",
        text: "For dating couples: checklist, budget, vendors, a guest list with private invitations and online RSVP, QR access cards, door check-in on the day, and a record of every gift.",
      },
      {
        icon: Target,
        title: "Vision board",
        text: "For married couples: your dreams for faith, family, home, health and work, for each of you and for the family, from 'dreaming of it' to 'achieved'.",
      },
      {
        icon: Wallet,
        title: "Home, money and work",
        text: "For married couples: a monthly household money plan and a shared planner for home tasks and your businesses, so nothing falls between you.",
      },
      {
        icon: Baby,
        title: "Children",
        text: "For married couples: keep your children's milestones and write them sealed letters to open when they're grown.",
      },
    ],
  },
];

const TRUST: Feature[] = [
  {
    icon: Lock,
    title: "Just the two of you",
    text: "No feed, no followers, no ads. Your space opens only for your two accounts, and that's enforced by the database itself, not just the app.",
  },
  {
    icon: ShieldCheck,
    title: "Your words are never sold",
    text: "We don't use what you write or upload for advertising, and your faith choice is used for nothing but your daily verse.",
  },
  {
    icon: Download,
    title: "Yours to keep",
    text: "Download everything you've written at any time. If a subscription ends, nothing is deleted: your space simply becomes read-only.",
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
    q: "Can we have our own web address?",
    a: `Yes. For $${CUSTOM_DOMAIN.price} a year we register an address with your names, like ${CUSTOM_DOMAIN.example}, and set it up so your space opens there. It stays private: only the two of you can sign in. Ask from Plan & billing once you've signed up.`,
  },
  {
    q: "Will it keep getting better?",
    a: `Yes. ${NEW_FEATURE_PROMISE} New features arrive in your space automatically; there's nothing to install.`,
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

      <SeasonalBanner />

      {/* Feature tour */}
      <section aria-labelledby="core" className="bg-linen/60">
        <div className="mx-auto flex max-w-280 flex-col gap-14 px-4 py-16 md:gap-20 md:py-24">
          <div className="flex max-w-180 flex-col gap-4">
            <h2 id="core" className="text-section md:text-section-lg">
              Everything you share, in one quiet place
            </h2>
            <p className="text-lead text-ink-soft">
              Your photos are on one phone, your plans in a group chat, your dreams in a notebook,
              and the story of how you fell in love mostly in your heads. {SITE_NAME} brings it all
              into one private home that belongs to the two of you: somewhere to remember together,
              love each other on purpose, talk about what matters and plan the life you&rsquo;re
              building.
            </p>
          </div>
          {GROUPS.map((group, i) => (
            <div key={group.title} className="flex flex-col gap-6">
              <div className="flex max-w-180 flex-col gap-2">
                <span className="text-caption font-semibold tracking-wide text-accent-dark uppercase">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-card md:text-section">{group.title}</h3>
                <p className="text-ink-soft">{group.lead}</p>
              </div>
              <FeatureGrid features={group.features} columns={2} />
            </div>
          ))}
        </div>
      </section>

      {/* Legacy */}
      <section aria-labelledby="legacy">
        <div className="mx-auto grid max-w-280 gap-10 px-4 py-16 md:grid-cols-[1.1fr_1fr] md:items-center md:py-24">
          <div className="flex flex-col gap-4">
            <Printer aria-hidden className="size-8 text-accent" strokeWidth={1.5} />
            <h2 id="legacy" className="text-section md:text-section-lg">
              A legacy you&rsquo;ll be glad you kept
            </h2>
            <p className="text-lead text-ink-soft">
              One day you&rsquo;ll want to remember exactly how it felt: the nervous first dates,
              the arguments you worked through, the prayers that were answered, the morning your
              first child was born.
            </p>
            <p className="text-ink-soft">
              Every entry, note, photo and milestone you keep here adds up to the story of your
              love, told by the two people who lived it. Read it together on your tenth anniversary.
              Print your year as a book. Leave sealed letters for your children to open when
              they&rsquo;re grown. Someday, it may be the most precious thing your family owns.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {[
              ["Year one", "The dates, the trips, the day you knew."],
              ["The wedding", "Every plan, every guest, every gift, kept for good."],
              ["The first home", "Your vision board, your budget, your first big dreams."],
              ["The children", "Their first steps, and letters waiting for them."],
              ["Year twenty", "A whole life together, in your own words."],
            ].map(([title, text]) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-sand bg-ivory p-5">
                <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-accent" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-serif text-card-sm font-semibold">{title}</span>
                  <span className="text-ink-soft">{text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Trust */}
      <section aria-labelledby="trust" className="bg-linen/60">
        <div className="mx-auto flex max-w-280 flex-col gap-8 px-4 py-16 md:py-24">
          <h2 id="trust" className="max-w-160 text-section md:text-section-lg">
            Private by design, and always yours
          </h2>
          <FeatureGrid features={TRUST} columns={3} />
        </div>
      </section>

      {/* Always growing */}
      <section aria-labelledby="growing" className="bg-rose-tint/40">
        <div className="mx-auto flex max-w-200 flex-col items-center gap-4 px-4 py-16 text-center md:py-20">
          <Rocket aria-hidden className="size-8 text-accent" strokeWidth={1.5} />
          <h2 id="growing" className="text-section md:text-section-lg">
            Always growing with you
          </h2>
          <p className="max-w-140 text-lead text-ink-soft">
            {NEW_FEATURE_PROMISE} We build {SITE_NAME} around what couples ask for, and every new
            feature lands in your space automatically, on the same plan.
          </p>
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
      <section
        id="pricing"
        aria-labelledby="pricing-title"
        className="scroll-mt-32 sm:scroll-mt-20"
      >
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
          <aside
            aria-labelledby="custom-domain"
            className="flex flex-col gap-3 rounded-2xl border border-sand bg-linen/60 p-6 sm:flex-row sm:items-center sm:gap-6"
          >
            <Globe aria-hidden className="size-8 shrink-0 text-accent" strokeWidth={1.5} />
            <div className="flex flex-col gap-1">
              <h3 id="custom-domain" className="text-card-sm">
                Add-on: your own web address, ${CUSTOM_DOMAIN.price} a year
              </h3>
              <p className="text-ink-soft">
                Open your space at an address with your names, like {CUSTOM_DOMAIN.example}. We
                register the domain and set it all up for you. Still private: only the two of you
                can sign in. Ask for it from Plan &amp; billing.
              </p>
            </div>
          </aside>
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

function FeatureGrid({ features, columns }: { features: Feature[]; columns: 2 | 3 }) {
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
      {features.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex flex-col gap-2 rounded-2xl bg-ivory p-6">
          <Icon aria-hidden className="size-6 text-accent" strokeWidth={1.6} />
          <h4 className="text-card-sm">{title}</h4>
          <p className="text-ink-soft">{text}</p>
        </li>
      ))}
    </ul>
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
