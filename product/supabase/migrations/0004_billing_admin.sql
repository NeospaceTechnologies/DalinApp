-- 0004: billing (Stripe), account deletion and the owner's admin view. Run after 0003.
--
-- Billing columns are written only by apply_billing(), which the Stripe
-- webhook calls with a secret that lives only here and in the app's
-- environment (BILLING_SECRET). No service-role key in the app. Read it with:
--   select value from private.app_config where key = 'billing_secret';
--
-- Admins: add yourself after signing up, in the SQL Editor:
--   insert into private.admins (profile_id)
--   select id from auth.users where email = 'you@example.com';

insert into private.app_config (key, value)
values ('billing_secret', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

alter table public.couples
  add column stripe_customer_id text null unique check (stripe_customer_id is null or stripe_customer_id ~ '^cus_'),
  add column stripe_subscription_id text null unique check (stripe_subscription_id is null or stripe_subscription_id ~ '^sub_'),
  -- The plan being paid for (dating or married), as Stripe knows it.
  add column billing_stage public.relationship_stage null;

create function private.check_billing_secret(p_secret text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_secret is null
     or p_secret is distinct from (select value from private.app_config where key = 'billing_secret') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

/** Records a couple's subscription from a Stripe event. */
create function public.apply_billing(
  p_secret text,
  p_couple uuid,
  p_status public.subscription_status,
  p_interval public.billing_interval,
  p_period_end timestamptz,
  p_customer text,
  p_subscription text,
  p_stage public.relationship_stage
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.check_billing_secret(p_secret);
  update public.couples
    set subscription_status = p_status,
        billing_interval = p_interval,
        current_period_end = p_period_end,
        stripe_customer_id = coalesce(p_customer, stripe_customer_id),
        stripe_subscription_id = coalesce(p_subscription, stripe_subscription_id),
        billing_stage = coalesce(p_stage, billing_stage)
    where id = p_couple;
  return found;
end;
$$;

/** The couple a Stripe customer belongs to (for events that don't carry it). */
create function public.billing_couple_for_customer(p_secret text, p_customer text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.check_billing_secret(p_secret);
  return (select id from public.couples where stripe_customer_id = p_customer);
end;
$$;

/** Saves the Stripe customer made for a couple at checkout (before any subscription). */
create function public.set_stripe_customer(p_secret text, p_couple uuid, p_customer text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.check_billing_secret(p_secret);
  update public.couples set stripe_customer_id = p_customer
    where id = p_couple and stripe_customer_id is null;
end;
$$;

-- Account deletion -----------------------------------------------------------------------

/**
 * Deletes the signed-in person's account and everything that is theirs alone.
 * If they were the last member of their couple, the couple's whole space goes
 * too; otherwise the shared diary stays with their partner. Returns the couple
 * id when the couple was deleted (so the app can remove its files and cancel
 * its subscription), else null.
 */
create function public.delete_my_account()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  c uuid := public.my_couple_id();
  removed uuid := null;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  if c is not null and (select count(*) from public.couple_members where couple_id = c) = 1 then
    delete from public.couples where id = c;
    removed := c;
  end if;
  delete from auth.users where id = me;
  return removed;
end;
$$;

-- Owner admin --------------------------------------------------------------------------------

create table private.admins (
  profile_id uuid primary key references public.profiles (id) on delete cascade
);

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.admins where profile_id = auth.uid());
$$;

create function private.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

/** Headline numbers. No personal content. */
create function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform private.require_admin();
  select jsonb_build_object(
    'people', (select count(*) from public.profiles),
    'people_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'people_30d', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'without_couple', (select count(*) from public.profiles p
                       where not exists (select 1 from public.couple_members m where m.profile_id = p.id)),
    'couples', (select count(*) from public.couples),
    'couples_complete', (select count(*) from public.couples c
                         where (select count(*) from public.couple_members m where m.couple_id = c.id) = 2),
    'dating', (select count(*) from public.couples where stage = 'dating'),
    'married', (select count(*) from public.couples where stage = 'married'),
    'trialing', (select count(*) from public.couples c where public.couple_access(c.id) = 'trial'),
    'paying', (select count(*) from public.couples c
               where public.couple_access(c.id) = 'active'),
    'locked', (select count(*) from public.couples c where public.couple_access(c.id) = 'locked'),
    'paying_monthly_dating', (select count(*) from public.couples c where public.couple_access(c.id) = 'active'
                              and billing_interval = 'month' and coalesce(billing_stage, stage) = 'dating'),
    'paying_yearly_dating', (select count(*) from public.couples c where public.couple_access(c.id) = 'active'
                             and billing_interval = 'year' and coalesce(billing_stage, stage) = 'dating'),
    'paying_monthly_married', (select count(*) from public.couples c where public.couple_access(c.id) = 'active'
                               and billing_interval = 'month' and coalesce(billing_stage, stage) = 'married'),
    'paying_yearly_married', (select count(*) from public.couples c where public.couple_access(c.id) = 'active'
                              and billing_interval = 'year' and coalesce(billing_stage, stage) = 'married'),
    'marketing_opt_in', (select count(*) from public.profiles where marketing_opt_in),
    'waitlist', (select count(*) from private.waitlist),
    'storage_bytes', (select coalesce(sum(storage_used_bytes), 0) from public.couples),
    'entries', (select count(*) from public.entries),
    'photos', (select count(*) from public.photos)
  ) into result;
  return result;
end;
$$;

/** Couples for support: plan and usage only, never their diary. */
create function public.admin_couples(p_search text default null, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, name text, stage public.relationship_stage, created_at timestamptz, members bigint,
  emails text, access text, subscription_status public.subscription_status,
  billing_interval public.billing_interval, current_period_end timestamptz, trial_ends_at timestamptz,
  storage_used_bytes bigint, entries bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select c.id, c.name, c.stage, c.created_at,
      (select count(*) from public.couple_members m where m.couple_id = c.id),
      (select string_agg(u.email, ', ' order by m.joined_at)
         from public.couple_members m join auth.users u on u.id = m.profile_id
         where m.couple_id = c.id)::text,
      public.couple_access(c.id), c.subscription_status, c.billing_interval, c.current_period_end,
      c.trial_ends_at, c.storage_used_bytes,
      (select count(*) from public.entries e where e.couple_id = c.id)
    from public.couples c
    where p_search is null or p_search = ''
       or c.name ilike '%' || p_search || '%'
       or exists (select 1 from public.couple_members m join auth.users u on u.id = m.profile_id
                  where m.couple_id = c.id and u.email ilike '%' || p_search || '%')
    order by c.created_at desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

/** People who opted in to product news. Faith is never included. */
create function public.admin_marketing_list()
returns table (email text, display_name text, country text, stage public.relationship_stage,
               opted_in_at timestamptz, signed_up_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select u.email::text, p.display_name, p.country, c.stage, p.marketing_opt_in_at, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.couple_members m on m.profile_id = p.id
    left join public.couples c on c.id = m.couple_id
    where p.marketing_opt_in
    order by p.created_at desc;
end;
$$;

create function public.admin_waitlist()
returns table (email text, consent_at timestamptz, source text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query select w.email, w.consent_at, w.source from private.waitlist w order by w.consent_at desc;
end;
$$;

/** Support: give a couple more trial days (from now or from the current end, whichever is later). */
create function public.admin_extend_trial(p_couple uuid, p_days int)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  ends timestamptz;
begin
  perform private.require_admin();
  if p_days not between 1 and 60 then
    raise exception 'between 1 and 60 days';
  end if;
  update public.couples
    set trial_ends_at = greatest(trial_ends_at, now()) + make_interval(days => p_days)
    where id = p_couple and subscription_status in ('trialing', 'expired')
    returning trial_ends_at into ends;
  if ends is not null then
    update public.couples set subscription_status = 'trialing'
      where id = p_couple and subscription_status = 'expired';
  end if;
  return ends;
end;
$$;

revoke execute on function
  public.apply_billing(text, uuid, public.subscription_status, public.billing_interval, timestamptz, text, text, public.relationship_stage),
  public.billing_couple_for_customer(text, text), public.set_stripe_customer(text, uuid, text),
  public.delete_my_account(), public.is_admin(), public.admin_overview(),
  public.admin_couples(text, int, int), public.admin_marketing_list(), public.admin_waitlist(),
  public.admin_extend_trial(uuid, int)
  from public, anon;

-- The webhook has no user session: it calls these as anon, with the secret.
grant execute on function
  public.apply_billing(text, uuid, public.subscription_status, public.billing_interval, timestamptz, text, text, public.relationship_stage),
  public.billing_couple_for_customer(text, text), public.set_stripe_customer(text, uuid, text)
  to anon, authenticated;
grant execute on function
  public.delete_my_account(), public.is_admin(), public.admin_overview(),
  public.admin_couples(text, int, int), public.admin_marketing_list(), public.admin_waitlist(),
  public.admin_extend_trial(uuid, int)
  to authenticated;
