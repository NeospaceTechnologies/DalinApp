-- 0001: couples. Run first, in the product's own Supabase project (never in
-- the personal diary's project).
--
-- One couple = two people and one subscription. Anyone may sign up; the
-- person who signs up creates the couple and invites their partner with a
-- code. Everything a couple writes later is tied to couple_id and readable
-- only by its two members (RLS). Plans: dating or married, a 3-day trial
-- with no card, then monthly or yearly billing.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.relationship_stage as enum ('dating', 'married');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');
create type public.billing_interval as enum ('month', 'year');
create type public.faith as enum ('christian', 'muslim', 'none');

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Profiles: one per person, created when they sign up ---------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  -- Chooses the daily scripture (Bible, Quran or none). Null until onboarding.
  -- Religious belief is sensitive data: used for the daily words only, never marketing.
  faith public.faith null,
  country text null check (country is null or country ~ '^[A-Z]{2}$'),
  -- Product news by email. Opt-in only, with the time it was given.
  marketing_opt_in boolean not null default false,
  marketing_opt_in_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create function private.stamp_marketing_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.marketing_opt_in is distinct from old.marketing_opt_in then
    new.marketing_opt_in_at := case when new.marketing_opt_in then now() else null end;
  end if;
  return new;
end;
$$;
create trigger profiles_marketing_consent
  before insert or update on public.profiles
  for each row execute function private.stamp_marketing_consent();

/** Creates the profile when someone signs up, from the sign-up form's metadata. */
create function private.on_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, marketing_opt_in)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
                  split_part(new.email, '@', 1), 'Me'), 60),
    coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false)
  );
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.on_auth_user_created();

-- Couples ----------------------------------------------------------------------------------

create table public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  stage public.relationship_stage not null,
  -- The day it started: first date (dating) or wedding day (married).
  anniversary date null,
  -- Kept when that person later deletes their account.
  created_by uuid null references public.profiles (id) on delete set null,
  trial_ends_at timestamptz not null default now() + interval '3 days',
  -- Billing: written only by the payment webhook (never by the app's users).
  subscription_status public.subscription_status not null default 'trialing',
  billing_interval public.billing_interval null,
  current_period_end timestamptz null,
  storage_used_bytes bigint not null default 0 check (storage_used_bytes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger couples_updated_at
  before update on public.couples
  for each row execute function public.set_updated_at();

create table public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  -- Unique: each person belongs to one couple at a time.
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'partner')),
  joined_at timestamptz not null default now(),
  primary key (couple_id, profile_id)
);

/** A couple is two people, never more. */
create function private.limit_couple_size()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.couple_members where couple_id = new.couple_id) >= 2 then
    raise exception 'a couple has two members';
  end if;
  return new;
end;
$$;
create trigger couple_members_limit
  before insert on public.couple_members
  for each row execute function private.limit_couple_size();

-- One live invite per couple until the partner joins.
create table public.couple_invites (
  couple_id uuid primary key references public.couples (id) on delete cascade,
  code text not null unique check (code ~ '^[0-9A-F]{10}$'),
  created_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);

-- Failed invite-code guesses, to stop anyone trying codes until one works.
create table private.invite_attempts (
  profile_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index invite_attempts_idx on private.invite_attempts (profile_id, attempted_at);

-- Helpers for policies -------------------------------------------------------------------------

/** The signed-in person's couple, or null before onboarding. */
create function public.my_couple_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select couple_id from public.couple_members where profile_id = auth.uid();
$$;

create function public.is_couple_member(c uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.couple_members where couple_id = c and profile_id = auth.uid()
  );
$$;

/**
 * 'trial', 'active' or 'locked'. Locked couples can still read everything
 * (nothing is deleted when a trial or subscription ends) but can't add or change.
 * A failed renewal keeps working for 3 days while the card is retried.
 */
create function public.couple_access(c uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when x.subscription_status in ('active', 'canceled')
         and x.current_period_end is not null and x.current_period_end > now() then 'active'
    when x.subscription_status = 'past_due'
         and x.current_period_end is not null
         and x.current_period_end > now() - interval '3 days' then 'active'
    when x.subscription_status = 'trialing' and x.trial_ends_at > now() then 'trial'
    else 'locked'
  end
  from public.couples x
  where x.id = c;
$$;

/** True when the signed-in person is in couple c and the couple can write. */
create function public.couple_can_write(c uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_couple_member(c) and coalesce(public.couple_access(c), 'locked') <> 'locked';
$$;

/** Storage allowance in bytes: 3 GB dating, 15 GB married. */
create function public.couple_storage_limit(c uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select case stage when 'married' then 15 else 3 end * 1024::bigint * 1024 * 1024
  from public.couples where id = c;
$$;

-- Onboarding -------------------------------------------------------------------------------------

create function private.new_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
$$;

/** Creates the signed-in person's couple, makes them its owner and opens an invite. */
create function public.create_couple(p_name text, p_stage public.relationship_stage, p_anniversary date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  new_id uuid;
begin
  if me is null or not exists (select 1 from public.profiles where id = me) then
    raise exception 'not signed in';
  end if;
  if exists (select 1 from public.couple_members where profile_id = me) then
    raise exception 'already in a couple';
  end if;
  insert into public.couples (name, stage, anniversary, created_by)
  values (trim(p_name), p_stage, p_anniversary, me)
  returning id into new_id;
  insert into public.couple_members (couple_id, profile_id, role) values (new_id, me, 'owner');
  insert into public.couple_invites (couple_id, code, created_by) values (new_id, private.new_code(), me);
  return new_id;
end;
$$;

/**
 * Joins the couple that owns this invite code. Returns 'joined', 'invalid',
 * 'expired', 'full', 'already_in_couple' or 'too_many_attempts' (it doesn't
 * raise, so failed attempts are recorded).
 */
create function public.accept_invite(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  clean text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  inv public.couple_invites;
begin
  if me is null or not exists (select 1 from public.profiles where id = me) then
    return 'invalid';
  end if;
  if exists (select 1 from public.couple_members where profile_id = me) then
    return 'already_in_couple';
  end if;
  if (select count(*) from private.invite_attempts
      where profile_id = me and attempted_at > now() - interval '1 hour') >= 10 then
    return 'too_many_attempts';
  end if;

  select * into inv from public.couple_invites where code = clean;
  if not found then
    insert into private.invite_attempts (profile_id) values (me);
    return 'invalid';
  end if;
  if inv.expires_at <= now() then
    return 'expired';
  end if;
  if (select count(*) from public.couple_members where couple_id = inv.couple_id) >= 2 then
    return 'full';
  end if;

  insert into public.couple_members (couple_id, profile_id, role)
  values (inv.couple_id, me, 'partner');
  delete from public.couple_invites where couple_id = inv.couple_id;
  return 'joined';
end;
$$;

/** A fresh invite code for my couple, while my partner hasn't joined yet. */
create function public.renew_invite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  c uuid := public.my_couple_id();
  fresh text := private.new_code();
begin
  if c is null then
    raise exception 'no couple';
  end if;
  if (select count(*) from public.couple_members where couple_id = c) >= 2 then
    raise exception 'your partner has already joined';
  end if;
  insert into public.couple_invites (couple_id, code, created_by)
  values (c, fresh, me)
  on conflict (couple_id) do update
    set code = excluded.code, created_by = excluded.created_by,
        expires_at = now() + interval '14 days', created_at = now();
  return fresh;
end;
$$;

-- Singles waitlist ----------------------------------------------------------------------------
-- Stored privately (no API access); read it in the Supabase dashboard.

create table private.waitlist (
  email text primary key check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  consent_at timestamptz not null default now(),
  source text null check (source is null or length(source) <= 40)
);

/** Adds an email to the singles waitlist. Consent is required; at most 1,000 sign-ups a day. */
create function public.join_waitlist(p_email text, p_consent boolean, p_source text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_consent is not true then
    raise exception 'consent required';
  end if;
  if (select count(*) from private.waitlist where consent_at > now() - interval '1 day') >= 1000 then
    raise exception 'try again tomorrow';
  end if;
  insert into private.waitlist (email, source)
  values (lower(trim(p_email)), left(p_source, 40))
  on conflict (email) do nothing;
end;
$$;

-- Access -------------------------------------------------------------------------------------

revoke all on public.profiles, public.couples, public.couple_members, public.couple_invites
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, faith, country, marketing_opt_in) on public.profiles to authenticated;
grant select on public.couples to authenticated;
grant update (name, stage, anniversary) on public.couples to authenticated;
grant select on public.couple_members to authenticated;
grant select on public.couple_invites to authenticated;

alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.couple_invites enable row level security;

create policy "People read themselves and their partner" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select profile_id from public.couple_members
              where couple_id = (select public.my_couple_id()))
  );

create policy "People edit their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Members read their couple" on public.couples
  for select to authenticated
  using ((select public.is_couple_member(id)));

create policy "Members edit their couple while it can write" on public.couples
  for update to authenticated
  using ((select public.couple_can_write(id)))
  with check ((select public.couple_can_write(id)));

create policy "Members see who is in their couple" on public.couple_members
  for select to authenticated
  using (couple_id = (select public.my_couple_id()));

create policy "Members see their invite" on public.couple_invites
  for select to authenticated
  using (couple_id = (select public.my_couple_id()));

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.my_couple_id(), public.is_couple_member(uuid), public.couple_access(uuid),
  public.couple_can_write(uuid), public.couple_storage_limit(uuid),
  public.create_couple(text, public.relationship_stage, date), public.accept_invite(text),
  public.renew_invite()
  to authenticated;
grant execute on function public.join_waitlist(text, boolean, text) to anon, authenticated;
