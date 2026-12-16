/** The product name. Never mention the founders anywhere a customer can see. */
export const SITE_NAME = "DaLin";

export const TAGLINE = "Your love story, kept together.";

/** Free trial length, no card needed (matches couples.trial_ends_at in migration 0001). */
export const TRIAL_DAYS = 3;

export const TIME_ZONE_FALLBACK = "UTC";

export type Stage = "dating" | "married";
export type Faith = "christian" | "muslim" | "none";

/** Prices in US dollars. Keep in step with the Stripe prices (STRIPE_PRICE_* env vars). */
export const PLANS: Record<
  Stage,
  { name: string; monthly: number; yearly: number; storageGb: number; blurb: string }
> = {
  dating: {
    name: "Dating",
    monthly: 1,
    yearly: 10,
    storageGb: 3,
    blurb: "For couples in a serious relationship, building toward marriage.",
  },
  married: {
    name: "Married",
    monthly: 2,
    yearly: 20,
    storageGb: 15,
    blurb: "Everything for your marriage, your home and your family.",
  },
};

/**
 * Optional add-on: the couple's own web address (for example amaandtunde.com) opening
 * their space. Set up by hand by the owner (buy the domain, add it in Vercel and to the
 * Supabase redirect URLs); requested by email, paid yearly.
 */
export const CUSTOM_DOMAIN = {
  price: 70,
  example: "amaandtunde.com",
  email: "hello@dalin.app",
};

/** Our public promise, shown on the landing and About pages. */
export const NEW_FEATURE_PROMISE = "At least one new feature every month, at no extra cost.";

/** Singles: announced on the landing page, not on sale yet. */
export const SINGLES_PRICE_NOTE = "under $1 a month";

export const STAGES: { value: Stage; label: string; hint: string }[] = [
  { value: "dating", label: "We're dating", hint: "Serious, engaged, or heading there." },
  { value: "married", label: "We're married", hint: "Husband and wife." },
];

export const FAITHS: { value: Faith; label: string; hint: string }[] = [
  { value: "christian", label: "Christian", hint: "A Bible verse each morning." },
  { value: "muslim", label: "Muslim", hint: "A verse of the Quran in English each morning." },
  { value: "none", label: "No scripture", hint: "Just the love, romance and encouragement." },
];

/** In every plan. */
export const SHARED_FEATURES = [
  "A private diary for the two of you, with photos",
  "Timeline and calendar of your days together",
  "Love notes that arrive on the morning you choose",
  "Daily words: scripture, love, romance and encouragement",
  "Comments on each other's entries, and phone notifications",
  "Our story: milestones, anniversaries and birthdays",
  "Big conversations: money, faith, children, family and roles",
  "Date ideas to plan and tick off",
  "A shared bookshelf with reading notes",
];

/** Dating plan only. */
export const DATING_FEATURES = [
  "Wedding planner: checklist, budget and vendors",
  "Guest list with invitations, online RSVP and QR access cards",
  "Door check-in on the day, and a record of every gift",
  "3 GB for photos (about 6,000)",
];

/** Married plan only. */
export const MARRIED_FEATURES = [
  "Vision board for each of you and for the family",
  "Household and work planner across your businesses and projects",
  "Children: milestones, and letters for when they grow up",
  "A monthly check-in on how you're both doing",
  "Gratitude and prayer journal",
  "Money: a monthly household plan",
  "Your year together, ready to print",
  "15 GB for photos (about 30,000)",
];

/**
 * The business behind the product, shown in the legal pages. Fill in before
 * launch and set reviewed once a lawyer has checked the privacy policy and terms.
 */
export const LEGAL = {
  entity: "the DaLin team",
  email: "hello@dalin.app",
  reviewed: false,
};

// Diary ------------------------------------------------------------------------------------

// Labels for the entry_mood and entry_category enums (migration 0002), in picker order.
export const MOODS = [
  { value: "loved", label: "Loved", emoji: "🥰" },
  { value: "happy", label: "Happy", emoji: "😊" },
  { value: "calm", label: "Calm", emoji: "😌" },
  { value: "excited", label: "Excited", emoji: "🤩" },
  { value: "funny", label: "Funny", emoji: "😂" },
  { value: "tired", label: "Tired", emoji: "😴" },
  { value: "bittersweet", label: "Bittersweet", emoji: "🥲" },
  { value: "sad", label: "Sad", emoji: "😢" },
] as const;

export const CATEGORIES = [
  { value: "everyday", label: "Everyday" },
  { value: "date_night", label: "Date night" },
  { value: "travel", label: "Travel" },
  { value: "milestone", label: "Milestone" },
  { value: "food", label: "Food" },
  { value: "family", label: "Family" },
  { value: "wedding", label: "Wedding" },
  { value: "other", label: "Other" },
] as const;

export type Mood = (typeof MOODS)[number]["value"];
export type Category = (typeof CATEGORIES)[number]["value"];

export const BOOK_STATUSES = [
  { value: "reading", label: "Reading now" },
  { value: "finished", label: "Finished" },
  { value: "want_to_read", label: "Up next" },
] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number]["value"];

// Vision board (married) ---------------------------------------------------------------------

export const VISION_STATUSES = [
  { value: "dreaming", label: "Dreaming of it" },
  { value: "working", label: "Working on it" },
  { value: "achieved", label: "Achieved" },
] as const;
export type VisionStatus = (typeof VISION_STATUSES)[number]["value"];

/** Starting suggestions only: a vision's area is free text and can be anything. */
export const VISION_AREA_SUGGESTIONS = [
  "Faith",
  "Marriage",
  "Family",
  "Health",
  "Finances",
  "Career",
  "Business",
  "Education",
  "Home",
  "Travel",
  "Giving",
  "Friendships",
  "Personal growth",
  "Fun",
];

// Planner (married) -----------------------------------------------------------------------------

export const TASK_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number]["value"];

export const TASK_PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number]["value"];
export const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export const TASK_REPEATS = [
  { value: "none", label: "Doesn't repeat" },
  { value: "daily", label: "Every day" },
  { value: "weekdays", label: "Every weekday (Mon–Fri)" },
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
] as const;
export type TaskRepeat = (typeof TASK_REPEATS)[number]["value"];

/** Business colours (work_companies.color is the index). Written out so Tailwind sees them. */
export const COMPANY_COLORS = [
  "bg-co-1",
  "bg-co-2",
  "bg-co-3",
  "bg-co-4",
  "bg-co-5",
  "bg-co-6",
  "bg-co-7",
  "bg-co-8",
] as const;

// Our story ----------------------------------------------------------------------------------

export const MILESTONE_KINDS = [
  { value: "met", label: "We met", emoji: "✨" },
  { value: "first_date", label: "First date", emoji: "🌹" },
  { value: "official", label: "Made it official", emoji: "💞" },
  { value: "trip", label: "A trip", emoji: "✈️" },
  { value: "family", label: "Met the family", emoji: "👨‍👩‍👧" },
  { value: "proposal", label: "The proposal", emoji: "💍" },
  { value: "engaged", label: "Engaged", emoji: "💍" },
  { value: "wedding", label: "Our wedding", emoji: "💒" },
  { value: "home", label: "A new home", emoji: "🏡" },
  { value: "baby", label: "A baby", emoji: "👶" },
  { value: "anniversary", label: "An anniversary", emoji: "🥂" },
  { value: "other", label: "Something else", emoji: "⭐" },
] as const;
export type MilestoneKind = (typeof MILESTONE_KINDS)[number]["value"];

export const IMPORTANT_DATE_KINDS = [
  { value: "birthday", label: "Birthday", emoji: "🎂" },
  { value: "anniversary", label: "Anniversary", emoji: "🥂" },
  { value: "other", label: "Other", emoji: "📅" },
] as const;
export type ImportantDateKind = (typeof IMPORTANT_DATE_KINDS)[number]["value"];

// Big conversations ------------------------------------------------------------------------------
// The topic keys are stored in the database: never rename one, only add.

export const CONVERSATIONS = [
  {
    topic: "faith",
    title: "Faith",
    questions: [
      "What part does faith play in your daily life?",
      "How would we practise our faith together as a family?",
      "How will we raise our children in faith?",
    ],
  },
  {
    topic: "money",
    title: "Money",
    questions: [
      "What did money look like in the home you grew up in?",
      "Should we keep joint accounts, separate accounts, or both?",
      "How much debt do we each have, and how will we handle it?",
      "How much should we save, give and spend each month?",
    ],
  },
  {
    topic: "children",
    title: "Children",
    questions: [
      "Do you want children? How many, and when?",
      "How would we discipline and teach them?",
      "What if children don't come easily?",
    ],
  },
  {
    topic: "family",
    title: "Family and in-laws",
    questions: [
      "How involved should our parents and siblings be in our decisions?",
      "How will we support our families financially?",
      "Where will we spend holidays?",
    ],
  },
  {
    topic: "roles",
    title: "Roles at home",
    questions: [
      "Who does what at home: cooking, cleaning, bills, repairs?",
      "What did you see your parents do that you'd keep, and what would you change?",
    ],
  },
  {
    topic: "career",
    title: "Work and ambition",
    questions: [
      "Where do you see your career in five years?",
      "Would you move city or country for work?",
      "What would we do if one of us wanted to stop working for a while?",
    ],
  },
  {
    topic: "conflict",
    title: "Disagreements",
    questions: [
      "How do you behave when you're hurt or angry?",
      "What helps you calm down and talk again?",
      "Who would we turn to for counsel if we got stuck?",
    ],
  },
  {
    topic: "intimacy",
    title: "Love and intimacy",
    questions: [
      "What makes you feel most loved: words, time, gifts, help or touch?",
      "What are your expectations about intimacy in marriage?",
    ],
  },
  {
    topic: "home",
    title: "Where we'll live",
    questions: ["Where would we live after the wedding?", "Rent or buy? City or quieter place?"],
  },
  {
    topic: "health",
    title: "Health",
    questions: [
      "Is there anything about your health I should know?",
      "Would we both do medical tests before marriage (e.g. genotype, blood group)?",
    ],
  },
  {
    topic: "past",
    title: "Our past",
    questions: [
      "Is there anything from past relationships that still affects you?",
      "Is there anything you've never told anyone that I should know?",
    ],
  },
  {
    topic: "dreams",
    title: "Dreams",
    questions: [
      "What would you love us to have done together in ten years?",
      "Where in the world would you love to go with me?",
    ],
  },
] as const;
export type ConversationTopic = (typeof CONVERSATIONS)[number]["topic"];

// Date ideas -------------------------------------------------------------------------------------

export const DATE_CATEGORIES = [
  { value: "at_home", label: "At home" },
  { value: "out", label: "Going out" },
  { value: "outdoors", label: "Outdoors" },
  { value: "budget", label: "Free or cheap" },
  { value: "growth", label: "Grow together" },
  { value: "adventure", label: "Adventure" },
  { value: "other", label: "Other" },
] as const;
export type DateCategory = (typeof DATE_CATEGORIES)[number]["value"];

/** Ideas to add with one tap. */
export const DATE_IDEA_LIBRARY: { title: string; category: DateCategory }[] = [
  { title: "Cook a new recipe together", category: "at_home" },
  { title: "Movie night with a blanket fort", category: "at_home" },
  { title: "Write each other letters and read them aloud", category: "at_home" },
  { title: "Look through old photos and tell the stories", category: "at_home" },
  { title: "Board games or cards, loser makes breakfast", category: "at_home" },
  { title: "Dinner at a restaurant neither of you has tried", category: "out" },
  { title: "Live music or a comedy show", category: "out" },
  { title: "Dessert crawl: three places, one sweet each", category: "out" },
  { title: "Picnic in the park", category: "outdoors" },
  { title: "Watch the sunrise together", category: "outdoors" },
  { title: "A long walk somewhere new", category: "outdoors" },
  { title: "Stargazing", category: "outdoors" },
  { title: "Window-shop and pick gifts for each other under a small budget", category: "budget" },
  { title: "Visit a free museum or gallery", category: "budget" },
  { title: "Volunteer together for a morning", category: "growth" },
  { title: "Read the same book and discuss it over coffee", category: "growth" },
  { title: "Take a class together: dance, cooking, pottery", category: "growth" },
  { title: "Plan a dream trip, even if it's years away", category: "growth" },
  { title: "Day trip to a town you've never visited", category: "adventure" },
  { title: "Try something neither of you has done before", category: "adventure" },
];

// Wedding planner ----------------------------------------------------------------------------------

/** Starting checklist, by how long before the wedding. Couples edit it freely. */
export const WEDDING_CHECKLIST: { phase: string; items: string[] }[] = [
  {
    phase: "12+ months before",
    items: [
      "Agree the budget together",
      "Pick a rough date and season",
      "Draft the guest list",
      "Choose and book the venue",
      "Meet with your pastor, imam or officiant",
    ],
  },
  {
    phase: "9 months before",
    items: [
      "Book the photographer and videographer",
      "Book the caterer",
      "Choose the wedding party",
      "Start looking for the dress and suits",
    ],
  },
  {
    phase: "6 months before",
    items: [
      "Send save-the-dates",
      "Book music: band, DJ or choir",
      "Book decor and flowers",
      "Plan the honeymoon",
      "Start pre-marriage counselling",
    ],
  },
  {
    phase: "3 months before",
    items: [
      "Send invitations",
      "Order the cake",
      "Buy the rings",
      "Plan the programme and order of service",
      "Book hair and make-up",
    ],
  },
  {
    phase: "1 month before",
    items: [
      "Chase RSVPs",
      "Final dress and suit fittings",
      "Plan the seating",
      "Confirm every vendor and their arrival times",
      "Get the marriage licence and documents",
    ],
  },
  {
    phase: "Week of the wedding",
    items: [
      "Share the day's timeline with the wedding party",
      "Pay final balances",
      "Pack for the honeymoon",
      "Rest, and pray together",
    ],
  },
];

export const WEDDING_BUDGET_CATEGORIES = [
  "Venue",
  "Catering",
  "Photo and video",
  "Attire",
  "Rings",
  "Decor and flowers",
  "Music",
  "Cake",
  "Hair and make-up",
  "Stationery",
  "Transport",
  "Officiant",
  "Honeymoon",
  "Gifts and souvenirs",
  "Other",
];

// Married: check-in, journal, money -------------------------------------------------------------------

export const CHECKIN_AREAS = [
  { key: "connection", label: "Feeling close" },
  { key: "communication", label: "Talking and listening" },
  { key: "fun", label: "Fun together" },
  { key: "intimacy", label: "Intimacy" },
  { key: "money", label: "Money" },
  { key: "faith", label: "Faith and purpose" },
  { key: "home", label: "Home and chores" },
] as const;
export type CheckinArea = (typeof CHECKIN_AREAS)[number]["key"];

export const MONEY_KINDS = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Spending" },
  { value: "saving", label: "Saving and giving" },
] as const;
export type MoneyKind = (typeof MONEY_KINDS)[number]["value"];

export const MONEY_CATEGORY_SUGGESTIONS: Record<MoneyKind, string[]> = {
  income: ["Salary", "Business", "Side income", "Gifts"],
  expense: [
    "Rent or mortgage",
    "Food",
    "Transport",
    "Utilities",
    "Phone and internet",
    "School fees",
    "Health",
    "Family support",
    "Fun",
    "Other",
  ],
  saving: ["Emergency fund", "Tithe or zakat", "Charity", "Investments", "Big goal"],
};

/** Currencies offered in pickers (any ISO code is valid in the database). */
export const CURRENCIES = [
  "USD",
  "NGN",
  "GHS",
  "KES",
  "ZAR",
  "GBP",
  "EUR",
  "CAD",
  "AUD",
  "XOF",
  "XAF",
  "EGP",
  "MAD",
  "UGX",
  "TZS",
  "RWF",
  "ETB",
  "INR",
  "AED",
  "SAR",
];
