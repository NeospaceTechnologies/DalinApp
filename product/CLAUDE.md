# Dalin (the product): a private home for serious couples

The paid, multi-couple version of Dalin, at **dalin.app**. It lives in `product/` as its **own Next.js app, own Supabase project and own Vercel project** (Root Directory `product`). The repo root is the founders' personal diary; read the root `CLAUDE.md` for the shared design system and conventions.

**Status (Dec 2026):** feature-complete for launch. Migrations `0001`–`0008` are written and tested in PGlite (`75 passed`; 0007 super admin `27 passed`; 0008 gift codes `13 passed`, with and without 0007), but no product Supabase project, Stripe account or Vercel project exists yet (see Setup). Legal pages are drafts (`LEGAL.reviewed = false`).

---

## Non-negotiables

- **Never traceable to the founders.** No founder names, photos, stories or links anywhere in the product (code, copy, metadata, emails, seed data). Grep for the founders' names before shipping.
- **One space per couple.** Whoever signs up creates the couple and invites the partner with a code. A person belongs to at most one couple; a couple has at most two members (both enforced in the database).
- **Couples are separated by RLS.** Every couple-owned table has `couple_id default my_couple_id()` and policies built on `is_couple_member(couple_id)` (read) and `couple_can_write(couple_id)` (write). Cross-table links use composite foreign keys `(id, couple_id)` so a row can't point at another couple's data. Never rely on the UI or on query filters.
- **Plan-only features are enforced in the database too.** Married-only inserts check `couple_stage(couple_id) = 'married'`; only dating couples can create a wedding. Pages use `requireStage()`.
- **Ended trial or subscription = read-only, never deleted.** `couple_access()` returns `trial`, `active` or `locked`; writes need `couple_can_write()`. People can always read, export and delete their own data. Server Actions call `requireWriter()` (redirects to `/app/plan?locked=1`).
- **Billing columns are written only by the Stripe webhook**, through `apply_billing(secret, …)` with `BILLING_SECRET` (from `private.app_config`). Never the service-role key in the app.
- **Marketing consent is opt-in**, separate from the terms checkbox, stamped with a time. Unsubscribing is always possible in Settings.
- **Faith is sensitive data.** It only chooses which daily scripture a person sees. Never use it for marketing, analytics or segmentation; the owner's exports never include it.
- **Mobile first, 360px minimum.** Sticky, never fixed, bottom bars; 44px tap targets.
- **Strip EXIF/GPS** from every uploaded photo in the browser before upload.

## Plans and pricing (decided Dec 2026)

| Plan                             | Monthly  | Yearly | Storage | Notes                                          |
| -------------------------------- | -------- | ------ | ------- | ---------------------------------------------- |
| Dating (serious daters, engaged) | $1       | $10    | 3 GB    | Core + wedding planner                         |
| Married                          | $2       | $20    | 15 GB   | Core + married features                        |
| Singles                          | under $1 |        |         | "Coming soon"; waitlist only (`join_waitlist`) |

- **Custom domain add-on: $70 a year** (`CUSTOM_DOMAIN`), the couple's own address (e.g. `amaandtunde.com`) opening their space. Requested by email from Plan & billing; set up by hand (buy the domain, add it to the Vercel project, add `https://<domain>/auth/confirm` to Supabase redirect URLs) and paid through a Stripe payment link.
- **Public promise:** at least one new feature every month (`NEW_FEATURE_PROMISE`), shown on the landing and About pages. Keep it true.
- **Gift codes** (`src/lib/gift.ts`, migration 0008): entered at sign-up (`?code=` fills it in; saved as `gift_code` in the account's metadata and applied when the space is created) or on Plan & billing. They only lengthen a trial, never touch paying couples. New giveaway: insert a row into `private.gift_codes` and update `CURRENT_GIFT`. Uses: `select code, count(*) from private.gift_redemptions group by code;`
- **3-day free trial, no card**, from couple creation (`trial_ends_at`). The owner can extend trials at `/admin`.
- Prices live in `src/lib/constants.ts` (`PLANS`, feature lists `SHARED_FEATURES`, `DATING_FEATURES`, `MARRIED_FEATURES`) and must match the Stripe prices.
- **Stripe** (`src/lib/billing.ts`): Checkout (keeps the remaining trial), Customer Portal, webhook at `/api/stripe/webhook`. Stripe `trialing`/`active` map to our `active`; `past_due` gets 3 days' grace; canceled stays active until `current_period_end`. Switching dating → married in Settings moves the subscription to the married price **from the next renewal** (no proration).
- Storage: `couples.storage_used_bytes`, kept by photo triggers; an upload past `couple_storage_limit()` fails with `storage_full`.

## Features

- **Both plans:** diary with photos, timeline, calendar, entry comments, drafts, love notes for a chosen morning (one reply), daily words, notifications + web push, Photos library with storage meter, Our story (milestones), Big conversations (12 topics; your partner's answer shows once you've answered yours), Date ideas, Birthdays & anniversaries (upcoming on Home), Bookshelf with reading notes (no book files, ever).
- **Dating only:** Wedding planner `/app/wedding`: details, checklist (seeded from `WEDDING_CHECKLIST`), budget, guests with private invitation links `/i/<token>` (RSVP, QR access card), door check-in (`/i/<token>/door` with a 6-digit PIN for door staff; members don't need it) and gifts. Wedding records stay readable after marrying.
- **Married only:** Vision board, Planner (work/home tasks), Children (moments and sealed letters), Monthly check-in (hidden until you've done yours), Gratitude & prayer journal, Money (monthly plan), Our year (printable year book).
- **Account:** Settings (profile, faith, country, avatar, push, couple name/stage/anniversary/time zone/currency, invite, JSON data export, delete account), Plan & billing.

## Daily words by faith

`src/lib/daily-words.ts`. `profiles.faith`: `christian` → **World English Bible** (public domain); `muslim` → **Pickthall, The Meaning of the Glorious Koran (1930)** (public domain); `none`/unset → no scripture and no faith messages. Love, romance and encouragement for everyone. Deterministic per date; the second member starts half-way round each list, so partners never see the same word. Proofread new verses against the source text before adding.

## Time zones

Each couple has `couples.time_zone` (set from the browser at onboarding, editable in Settings). "Today" is `couple_today()` in SQL and `todayInDiary(timeZone)` in TS; client components use `useTimeZone()` / `dtf()`. Scheduled note pushes go out from 07:00 couple time (hourly cron).

## Database

Migrations in `supabase/migrations/`, tested with PGlite (scratchpad test `test-product.mjs`):

- `0001_couples`: profiles, couples, members, invites, waitlist, access helpers.
- `0002_diary`: entries, photos (`storage_path = 'dalin-app/c/<couple>/<id>'`, metered), comments, notes, drafts, books, book_notes, visions, work_*, tasks.
- `0003_notifications`: notifications (written by triggers, to the partner), push subscriptions, `claim_pushes(secret)`.
- `0004_billing_admin`: Stripe columns, billing RPCs, `delete_my_account()`, owner admin (`private.admins`, `is_admin()`, `admin_*`).
- `0005_wedding`: weddings, guests, budget, checklist, gifts, guest RPCs (`get_invitation`, `submit_rsvp`, `check_in_guest` with PIN rate limit, `reset_guest_token`).
- `0006_together`: milestones, conversations (+ `conversation_progress()`), date ideas, important dates, children, child moments, journal, check-ins (+ `checkin_progress()`), money.
- `0007_super_admin`: admin roles (`super`, `support`) in `private.admins`, `admin_role()`, audit log (`private.admin_audit`), free access (`couples.comp_until`, honoured by `couple_access()`), feature usage (`private.feature_items` view), and the `admin_*` RPCs for the console.
- `0008_gift_codes`: gift codes that stretch a couple's free trial to a fixed date (`private.gift_codes`, one per couple in `private.gift_redemptions`, `redeem_gift_code()`); seeds **DALINXMAS** (use by 4 Jan 2027, free until 7 Jan, Lagos time). Doesn't need 0007.

Functions used in policies must be in `public` (authenticated can't reach `private`). Every new public function: `revoke execute … from public, anon`, then grant.

## Photos

Same Cloudinary account as the personal site (decided Dec 2026: switch only when needed), folder `dalin-app/`: photos `dalin-app/c/<couple_id>/<photo_id>`, avatars `dalin-app/avatars/<uuid>`. Private `authenticated` assets; the server signs URLs only for rows it just read through RLS. Deleting a photo, entry or couple destroys the files.

## Routes

- Marketing: `/`, `/about` (no founder story, ever), `/privacy`, `/terms`. Auth: `/signup`, `/login`, `/check-email`, `/forgot-password`, `/reset-password`, `/auth/confirm`. `/onboarding`, `/join/[code]`.
- App: `/app/**` (see `src/components/app/nav-items.ts`). Guests: `/i/[token]`, `/i/[token]/door` (public, noindex). Admin console: `/admin` (overview), `/admin/features`, `/admin/couples` (+ `/[id]`), `/admin/people`, `/admin/team`, `/admin/audit`, `/admin/export?list=marketing|waitlist`; 404 unless in `private.admins` (see Admin console).
- `src/proxy.ts` sends signed-out visitors on `/app`, `/admin` or `/onboarding` to `/login?next=…`; `safeNext()` allows only internal paths.
- API: `/api/stripe/webhook`, `/api/cron/push` (Vercel Cron, hourly, `CRON_SECRET`).

## Setup (once)

1. **Supabase:** new project; run `0001`…`0008` in order in the SQL Editor. Auth: sign-ups on, email confirmation on, Site URL `https://dalin.app`, redirect URLs `https://dalin.app/auth/confirm` and `http://localhost:3000/auth/confirm`; custom SMTP. Read the secrets: `select key, value from private.app_config;` (`billing_secret`, `push_secret`). Make yourself super admin: `insert into private.admins (profile_id, role) select id, 'super' from auth.users where email = '<you>';` (everyone else is added at `/admin/team`)
2. **Stripe:** two products (Dating, Married), each with a monthly and yearly USD price → `STRIPE_PRICE_*`. Webhook to `https://dalin.app/api/stripe/webhook` with `checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.paid`, `invoice.payment_failed` → `STRIPE_WEBHOOK_SECRET`. Turn on the Customer Portal (cancel, update card, invoices).
3. **Push:** `npx web-push generate-vapid-keys`.
4. **Vercel:** new project from this repo, Root Directory `product`, env vars from `.env.local.example`. Hourly cron needs the Pro plan (also required for commercial use). Add the domain `dalin.app` and set its DNS at the registrar as Vercel shows.
5. Root `vercel.json` has an `ignoreCommand` so changes only in `product/` don't redeploy the personal site.

## Admin console

`/admin`, for the product owner and support staff (migration 0007; `src/lib/admin.ts`). Two roles: **super** (everything) and **support** (reports, couples, people, extend trials). Anyone else gets a 404. The database checks the role in every `admin_*` RPC, and every change and export goes to the audit log (`/admin/audit`); deleted people appear there with masked emails.

- **Overview:** needs attention (trials ending, failing payments, cancellations, couples waiting for a partner), money (MRR estimate, plan mix, trial → paid), growth with a 30-day sign-up chart, engagement (active couples = added something), storage, countries, exports (super).
- **Features:** per feature, couples using it, uptake on their plan, items in all, last 7 and 30 days, last used. Counts only (`private.feature_items`).
- **Couples / couple page:** search and filter by access; account, billing, Stripe link, members, counts per feature, admin history. Actions: extend trial (1–60 days), give free access (1–24 months, with a reason; `comp_until`, shown to the couple as a gift), end free access, delete an account or the whole couple (cancels Stripe, deletes files). Couples with an admin in them can't be deleted; there is always at least one super admin.
- **Never in the console:** anything couples write or upload, and faith.

## Legal

`/privacy` and `/terms` are drafts (`LEGAL.reviewed = false` shows a notice). Before taking payments: fill in the business entity in `LEGAL`, and have both pages reviewed for the countries served (NDPA for Nigeria, GDPR if serving the EU).

## Later

Singles tier; video (higher tiers only, if ever); moving photos to storage with expiring URLs when Cloudinary's free plan runs out.

## Conventions

Same as the root `CLAUDE.md`: Server Components by default, Server Actions validated with Zod, typed read helpers in `src/lib/queries/`. Simple forms post straight to Server Actions and come back with `?error=`/`?ok=` (`src/lib/forms.ts`, `FormNotice`). Next 16 cache components are on: anything reading cookies, `params` or `searchParams` must sit inside `<Suspense>` (the `/app` layout already wraps its pages).
