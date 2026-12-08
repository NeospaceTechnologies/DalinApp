import { z } from "zod";
import {
  BOOK_STATUSES,
  CATEGORIES,
  MOODS,
  TASK_PRIORITIES,
  TASK_REPEATS,
  TASK_STATUSES,
  VISION_STATUSES,
  type BookStatus,
  type Category,
  type Mood,
  type TaskPriority,
  type TaskRepeat,
  type TaskStatus,
  type VisionStatus,
} from "@/lib/constants";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

const newPassword = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(72, "Keep it under 72 characters.");

const displayName = z
  .string()
  .trim()
  .min(1, "Tell us your first name.")
  .max(60, "Keep your name under 60 characters.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  displayName,
  email,
  password: newPassword,
  // Must tick: confirms both are adults in a serious relationship or marriage.
  terms: z.literal("on", { error: "Please accept the terms to continue." }),
  marketing: z.literal("on").optional(),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: "The two passwords don't match.",
    path: ["confirm"],
  });

const optionalDate = z
  .union([z.iso.date("Pick a valid date."), z.literal("")])
  .transform((v) => v || null);

export const createCoupleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give your couple a name, e.g. Ada & Tunde.")
    .max(80, "Keep it under 80 characters."),
  stage: z.enum(["dating", "married"], { error: "Choose dating or married." }),
  anniversary: optionalDate,
  faith: z.enum(["christian", "muslim", "none"], { error: "Choose one." }),
  timeZone: z.string().max(64).optional(),
});

export const inviteCodeSchema = z
  .string()
  .transform((v) => v.replace(/[^0-9a-z]/gi, "").toUpperCase())
  .pipe(
    z
      .string()
      .regex(/^[0-9A-F]{10}$/, "That code doesn't look right. It has 10 letters and numbers."),
  );

export const profileSchema = z.object({
  displayName,
  faith: z.enum(["christian", "muslim", "none"]),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-Z]{2}$/.test(v), "Choose a country.")
    .transform((v) => v || null),
  marketing: z.boolean(),
});

/** An IANA time zone the runtime knows, e.g. "Africa/Lagos". */
export const timeZoneSchema = z
  .string()
  .trim()
  .max(64)
  .refine((tz) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "Choose a time zone.");

export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Choose a currency.");

export const coupleSchema = z.object({
  name: createCoupleSchema.shape.name,
  stage: createCoupleSchema.shape.stage,
  anniversary: optionalDate,
  timeZone: timeZoneSchema,
  currency: currencySchema,
});

export const waitlistSchema = z.object({
  email,
  consent: z.literal("on", { error: "Please agree so we can email you." }),
});

// Diary ------------------------------------------------------------------------------------

const moodValues = MOODS.map((m) => m.value) as [Mood, ...Mood[]];
const categoryValues = CATEGORIES.map((c) => c.value) as [Category, ...Category[]];

/** What the entry editor sends to saveEntry. The body is cleaned separately. */
export const entrySchema = z.object({
  id: z.uuid().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Give the day a name.")
    .max(140, "Keep the title under 140 characters."),
  entryDate: z.iso.date("Pick the day it happened."),
  location: z
    .string()
    .trim()
    .max(120, "Keep the location under 120 characters.")
    .transform((v) => v || null),
  mood: z.enum(moodValues).nullable(),
  category: z.enum(categoryValues),
  body: z.unknown(),
  photos: z
    .array(
      z.object({
        id: z.uuid(),
        caption: z
          .string()
          .trim()
          .max(300)
          .transform((v) => v || null),
      }),
    )
    .max(60, "An entry can have up to 60 photos."),
  coverPhotoId: z.uuid().nullable(),
  /** The draft this entry was written in; deleted once the entry is saved. */
  draftId: z.uuid().optional(),
});

export type EntryInput = z.input<typeof entrySchema>;

/** After an upload: the public_id Cloudinary stored, plus browser-read extras. */
export const registerPhotoSchema = z.object({
  publicId: z.string().regex(/^dalin-app\/c\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/),
  takenAt: z.iso.datetime({ offset: true }).nullable(),
  blurDataUrl: z
    .string()
    .max(4000)
    .regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/)
    .nullable(),
});

const bookStatusValues = BOOK_STATUSES.map((s) => s.value) as [BookStatus, ...BookStatus[]];

/** Empty text → null, so optional fields clear in the database. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => v || null);

/** What the book form sends to saveBook. */
export const bookSchema = z
  .object({
    id: z.uuid().optional(),
    title: z
      .string()
      .trim()
      .min(1, "Add the book's title.")
      .max(200, "Keep the title under 200 characters."),
    author: z
      .string()
      .trim()
      .min(1, "Add the author.")
      .max(200, "Keep the author under 200 characters."),
    status: z.enum(bookStatusValues),
    startedOn: optionalDate,
    finishedOn: optionalDate,
    buyUrl: z
      .string()
      .trim()
      .max(500, "That link is too long.")
      .refine((v) => !v || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(v), "Use a full https:// link.")
      .transform((v) => v || null),
    quote: optionalText(400, "Keep the quote under 400 characters, a sentence or two."),
    reflection: optionalText(3000, "Keep it under 3,000 characters."),
  })
  .refine((b) => !b.startedOn || !b.finishedOn || b.finishedOn >= b.startedOn, {
    message: "The finish date can't be before the start date.",
    path: ["finishedOn"],
  });

export type BookInput = z.input<typeof bookSchema>;

export const bookNoteSchema = z.object({
  chapter: optionalText(80, "Keep the chapter under 80 characters."),
  body: z
    .string()
    .trim()
    .min(1, "Write something first.")
    .max(2000, "Keep it under 2,000 characters."),
});

// Vision board ----------------------------------------------------------

const visionStatusValues = VISION_STATUSES.map((s) => s.value) as [VisionStatus, ...VisionStatus[]];

export const visionSchema = z.object({
  id: z.uuid().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Describe the vision.")
    .max(200, "Keep it under 200 characters; the details can go below."),
  // Free text on purpose: a vision can be about any area of life.
  area: z
    .string()
    .trim()
    .min(1, "Name the area of life, in any words you like.")
    .max(60, "Keep the area under 60 characters."),
  forWhom: z.enum(["family", "me"]),
  description: optionalText(5000, "Keep it under 5,000 characters."),
  targetDate: optionalDate,
  status: z.enum(visionStatusValues),
  achievedOn: optionalDate,
  photoId: z.uuid().nullable(),
});

export type VisionInput = z.input<typeof visionSchema>;

// Planner ----------------------------------------------------------

const values = <T extends string>(list: readonly { value: T }[]) =>
  list.map((x) => x.value) as [T, ...T[]];

export const taskStatusSchema = z.enum(values<TaskStatus>(TASK_STATUSES));

export const checklistSchema = z
  .array(
    z.object({
      text: z
        .string()
        .trim()
        .min(1, "Checklist steps can't be empty.")
        .max(200, "Keep each step under 200 characters."),
      done: z.boolean(),
    }),
  )
  .max(50, "Keep the checklist to 50 steps.");

const nameSchema = (what: string) =>
  z
    .string()
    .trim()
    .min(1, `Name the ${what}.`)
    .max(80, `Keep the ${what} name under 80 characters.`);

export const taskSchema = z.object({
  id: z.uuid().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Say what needs doing.")
    .max(300, "Keep it under 300 characters; details can go in the notes."),
  notes: optionalText(5000, "Keep the notes under 5,000 characters."),
  companyId: z.uuid().nullable(),
  projectId: z.uuid().nullable(),
  assigneeId: z.uuid().nullable(),
  status: taskStatusSchema,
  priority: z.enum(values<TaskPriority>(TASK_PRIORITIES)),
  dueDate: optionalDate,
  repeat: z.enum(values<TaskRepeat>(TASK_REPEATS)),
  checklist: checklistSchema,
});
export type TaskInput = z.input<typeof taskSchema>;

export const companySchema = z.object({
  id: z.uuid().optional(),
  name: nameSchema("business"),
  color: z.number().int().min(0).max(7),
});
export type CompanyInput = z.input<typeof companySchema>;

export const projectSchema = z.object({
  id: z.uuid().optional(),
  companyId: z.uuid(),
  name: nameSchema("project"),
});
export type ProjectInput = z.input<typeof projectSchema>;

// Drafts ----------------------------------------------------------------
// Drafts hold unfinished work, so nothing is required; only sizes are limited.

export const DRAFT_KINDS = ["entry", "note", "comment", "note_reply", "book_note"] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

/** Kinds tied to something that already exists (an entry, a note, a book). */
export const TARGETED_DRAFT_KINDS: readonly DraftKind[] = ["comment", "note_reply", "book_note"];

const draftText = (max: number) => z.string().max(max).catch("");
const draftDate = z.union([z.iso.date(), z.literal("")]).catch("");

export const draftPayloadSchemas = {
  entry: z.object({
    title: draftText(140),
    entryDate: draftDate,
    location: draftText(120),
    mood: z.enum(moodValues).nullable().catch(null),
    category: z.enum(categoryValues).catch("everyday"),
    body: z.unknown(),
    photos: z.array(z.object({ id: z.uuid(), caption: draftText(300) })).max(60),
    coverPhotoId: z.uuid().nullable().catch(null),
  }),
  note: z.object({ message: draftText(1000), deliverOn: draftDate }),
  comment: z.object({ body: draftText(2000) }),
  note_reply: z.object({ reply: draftText(1000) }),
  book_note: z.object({ chapter: draftText(80), body: draftText(2000) }),
} satisfies Record<DraftKind, z.ZodType>;

export type DraftPayload<K extends DraftKind> = z.output<(typeof draftPayloadSchemas)[K]>;
