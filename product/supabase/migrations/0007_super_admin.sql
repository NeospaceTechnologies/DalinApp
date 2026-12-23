-- 0007: the owner's admin becomes a super admin console. Run after 0006.
--
-- Two roles in private.admins:
--   super    everything: reports, couples, people, free access, deletions, exports,
--            the admin team and the audit log.
--   support  reports, couples and people (read), and extending trials.
-- Admins from 0004 become super. Add the first one by hand, as before:
--   insert into private.admins (profile_id, role)
--   select id, 'super' from auth.users where email = '<you>';
--
-- Admins see account details, plans and how much each feature is used. Never what
-- couples write or upload, and never anyone's faith. Every change is in the audit log.

-- Roles -------------------------------------------------------------------------------------

alter table private.admins
  add column role text not null default 'super' check (role in ('super', 'support')),
  add column added_at timestamptz not null default now(),
  add column added_by uuid null references public.profiles (id) on delete set null;

/** The signed-in person's admin role, or null. */
create function public.admin_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from private.admins where profile_id = auth.uid();
$$;

create function private.require_super()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.admin_role() is distinct from 'super' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- Audit log ---------------------------------------------------------------------------------

create table private.admin_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid null references public.profiles (id) on delete set null,
  admin_email text not null,
  action text not null,
  -- No foreign key: the log outlives deleted couples.
  couple_id uuid null,
  target text null,
  detail jsonb not null default '{}'
);
create index admin_audit_at on private.admin_audit (at desc);
create index admin_audit_couple on private.admin_audit (couple_id, at desc);

/** "dan@example.com" → "d***@example.com": for deletions, where the full address must go. */
create function private.mask_email(e text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when e is null or position('@' in e) < 2 then e
              else left(e, 1) || '***' || substr(e, position('@' in e)) end;
$$;

create function private.audit(p_action text, p_couple uuid, p_target text, p_detail jsonb default '{}')
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.admin_audit (admin_id, admin_email, action, couple_id, target, detail)
  values (auth.uid(),
          coalesce((select email::text from auth.users where id = auth.uid()), 'unknown'),
          p_action, p_couple, p_target, coalesce(p_detail, '{}'));
$$;

-- Free access granted by an admin ------------------------------------------------------------

-- Written only by admin_grant_access / admin_end_access (couples can read it, not change it:
-- their update grant is limited to name, stage and anniversary).
alter table public.couples add column comp_until timestamptz null;

/** True while Stripe says the couple has paid (or is in its 3-day grace after a failed renewal). */
create function private.stripe_paid(x public.couples)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (x.subscription_status in ('active', 'canceled')
          and x.current_period_end is not null and x.current_period_end > now())
      or (x.subscription_status = 'past_due'
          and x.current_period_end is not null
          and x.current_period_end > now() - interval '3 days');
$$;

/** As in 0001, plus free access an admin granted. */
create or replace function public.couple_access(c uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when private.stripe_paid(x) then 'active'
    when x.comp_until is not null and x.comp_until > now() then 'active'
    when x.subscription_status = 'trialing' and x.trial_ends_at > now() then 'trial'
    else 'locked'
  end
  from public.couples x
  where x.id = c;
$$;

-- Feature usage -----------------------------------------------------------------------------

-- One row per thing a couple has made, by feature. Read only by the admin functions below.
-- Daily words and Our year are not stored, so they can't be counted.
create view private.feature_items as
  select 'entries'::text as feature, couple_id, created_at from public.entries
  union all select 'photos', couple_id, created_at from public.photos
  union all select 'comments', couple_id, created_at from public.comments
  union all select 'notes', couple_id, created_at from public.notes
  union all select 'drafts', couple_id, created_at from public.drafts
  union all select 'milestones', couple_id, created_at from public.milestones
  union all select 'conversations', couple_id, updated_at from public.conversation_answers
  union all select 'date_ideas', couple_id, created_at from public.date_ideas
  union all select 'important_dates', couple_id, created_at from public.important_dates
  union all select 'books', couple_id, created_at from public.books
  union all select 'book_notes', couple_id, created_at from public.book_notes
  union all select 'weddings', couple_id, created_at from public.weddings
  union all select 'wedding_guests', couple_id, created_at from public.wedding_guests
  union all select 'wedding_rsvps', couple_id, rsvp_at from public.wedding_guests where rsvp <> 'pending'
  union all select 'wedding_checkins', couple_id, checked_in_at from public.wedding_guests where checked_in_at is not null
  union all select 'wedding_budget', couple_id, created_at from public.wedding_budget_items
  union all select 'wedding_tasks', couple_id, created_at from public.wedding_tasks
  union all select 'wedding_gifts', couple_id, created_at from public.wedding_gifts
  union all select 'visions', couple_id, created_at from public.visions
  union all select 'tasks', couple_id, created_at from public.tasks
  union all select 'children', couple_id, created_at from public.children
  union all select 'child_moments', couple_id, created_at from public.child_moments
  union all select 'journal', couple_id, created_at from public.journal_entries
  union all select 'checkins', couple_id, created_at from public.checkins
  union all select 'money', couple_id, created_at from public.money_items
  union all select 'push_devices', m.couple_id, s.created_at
    from public.push_subscriptions s join public.couple_members m on m.profile_id = s.profile_id;

/** Per feature: couples using it, items in all, items made in the last 7 and 30 days, last use. */
create function public.admin_feature_usage()
returns table (feature text, couples bigint, items bigint, items_7d bigint, items_30d bigint,
               last_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select f.feature, count(distinct f.couple_id), count(*),
      count(*) filter (where f.created_at > now() - interval '7 days'),
      count(*) filter (where f.created_at > now() - interval '30 days'),
      max(f.created_at)
    from private.feature_items f
    group by f.feature;
end;
$$;

-- Dashboard ---------------------------------------------------------------------------------

drop function public.admin_overview();

/** Headline numbers, growth and billing health. No personal content, never faith. */
create function public.admin_dashboard()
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
  with c as (
    select x.*, public.couple_access(x.id) as access, private.stripe_paid(x) as paid,
      (select count(*) from public.couple_members m where m.couple_id = x.id) as members
    from public.couples x
  )
  select jsonb_build_object(
    'people', (select count(*) from public.profiles),
    'people_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'people_30d', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'unconfirmed', (select count(*) from auth.users where email_confirmed_at is null),
    'signed_in_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'signed_in_30d', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'without_couple', (select count(*) from public.profiles p
                       where not exists (select 1 from public.couple_members m where m.profile_id = p.id)),
    'couples', (select count(*) from c),
    'couples_30d', (select count(*) from c where created_at > now() - interval '30 days'),
    'couples_complete', (select count(*) from c where members = 2),
    'dating', (select count(*) from c where stage = 'dating'),
    'married', (select count(*) from c where stage = 'married'),
    'active_couples_7d', (select count(distinct couple_id) from private.feature_items
                          where feature <> 'push_devices' and created_at > now() - interval '7 days'),
    'active_couples_30d', (select count(distinct couple_id) from private.feature_items
                           where feature <> 'push_devices' and created_at > now() - interval '30 days'),
    'trialing', (select count(*) from c where access = 'trial'),
    'trials_ending_48h', (select count(*) from c where access = 'trial'
                          and trial_ends_at < now() + interval '48 hours'),
    'paying', (select count(*) from c where paid),
    'complimentary', (select count(*) from c where not paid and access = 'active'),
    'locked', (select count(*) from c where access = 'locked'),
    'past_due', (select count(*) from c where subscription_status = 'past_due'),
    'canceling', (select count(*) from c where subscription_status = 'canceled' and paid),
    'ever_subscribed', (select count(*) from c where stripe_subscription_id is not null),
    'trials_finished', (select count(*) from c where trial_ends_at < now()),
    'paying_monthly_dating', (select count(*) from c where paid and billing_interval = 'month'
                              and coalesce(billing_stage, stage) = 'dating'),
    'paying_yearly_dating', (select count(*) from c where paid and billing_interval = 'year'
                             and coalesce(billing_stage, stage) = 'dating'),
    'paying_monthly_married', (select count(*) from c where paid and billing_interval = 'month'
                               and coalesce(billing_stage, stage) = 'married'),
    'paying_yearly_married', (select count(*) from c where paid and billing_interval = 'year'
                              and coalesce(billing_stage, stage) = 'married'),
    'marketing_opt_in', (select count(*) from public.profiles where marketing_opt_in),
    'waitlist', (select count(*) from private.waitlist),
    'waitlist_30d', (select count(*) from private.waitlist where consent_at > now() - interval '30 days'),
    'storage_bytes', (select coalesce(sum(storage_used_bytes), 0) from c),
    'storage_limit_bytes', (select coalesce(sum(public.couple_storage_limit(id)), 0) from c),
    'countries', (select coalesce(jsonb_agg(jsonb_build_object('country', country, 'people', n)
                                            order by n desc, country), '[]')
                  from (select coalesce(country, '') as country, count(*) as n
                        from public.profiles group by 1 order by 2 desc, 1 limit 12) t),
    'daily', (select jsonb_agg(jsonb_build_object(
                'day', d::date,
                'people', (select count(*) from public.profiles
                           where created_at >= d and created_at < d + interval '1 day'),
                'couples', (select count(*) from c
                            where created_at >= d and created_at < d + interval '1 day'))
                order by d)
              from generate_series(date_trunc('day', now()) - interval '29 days',
                                   date_trunc('day', now()), interval '1 day') d)
  ) into result;
  return result;
end;
$$;

-- Couples -----------------------------------------------------------------------------------

drop function public.admin_couples(text, int, int);

/** Couples for support: plan and usage only, never their diary. p_access: trial | active | comp | locked. */
create function public.admin_couples(p_search text default null, p_access text default null,
                                     p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, name text, stage public.relationship_stage, created_at timestamptz, members bigint,
  emails text, access text, subscription_status public.subscription_status,
  billing_interval public.billing_interval, current_period_end timestamptz, trial_ends_at timestamptz,
  comp_until timestamptz, paid boolean, storage_used_bytes bigint, items bigint, last_active timestamptz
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
      c.trial_ends_at, c.comp_until, private.stripe_paid(c), c.storage_used_bytes,
      (select count(*) from private.feature_items f where f.couple_id = c.id),
      (select max(f.created_at) from private.feature_items f where f.couple_id = c.id)
    from public.couples c
    where (p_search is null or p_search = ''
           or c.name ilike '%' || p_search || '%'
           or exists (select 1 from public.couple_members m join auth.users u on u.id = m.profile_id
                      where m.couple_id = c.id and u.email ilike '%' || p_search || '%'))
      and (p_access is null or p_access = ''
           or (p_access = 'comp' and public.couple_access(c.id) = 'active' and not private.stripe_paid(c))
           or (p_access <> 'comp' and public.couple_access(c.id) = p_access))
    order by c.created_at desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

/** One couple for support: account, billing, members, counts per feature and admin history. */
create function public.admin_couple(p_couple uuid)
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
    'couple', jsonb_build_object(
      'id', c.id, 'name', c.name, 'stage', c.stage, 'anniversary', c.anniversary,
      'time_zone', c.time_zone, 'currency', c.currency, 'created_at', c.created_at,
      'access', public.couple_access(c.id), 'paid', private.stripe_paid(c),
      'subscription_status', c.subscription_status, 'billing_interval', c.billing_interval,
      'billing_stage', c.billing_stage, 'current_period_end', c.current_period_end,
      'trial_ends_at', c.trial_ends_at, 'comp_until', c.comp_until,
      'stripe_customer_id', c.stripe_customer_id, 'stripe_subscription_id', c.stripe_subscription_id,
      'storage_used_bytes', c.storage_used_bytes, 'storage_limit_bytes', public.couple_storage_limit(c.id)),
    'members', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'display_name', p.display_name, 'email', u.email, 'country', p.country,
        'role', m.role, 'joined_at', m.joined_at, 'signed_up_at', p.created_at,
        'last_sign_in_at', u.last_sign_in_at, 'email_confirmed_at', u.email_confirmed_at,
        'marketing_opt_in', p.marketing_opt_in,
        'admin_role', (select a.role from private.admins a where a.profile_id = p.id))
        order by m.joined_at), '[]')
      from public.couple_members m
      join public.profiles p on p.id = m.profile_id
      join auth.users u on u.id = p.id
      where m.couple_id = c.id),
    'usage', (select coalesce(jsonb_object_agg(f.feature, jsonb_build_object('items', f.n, 'last_at', f.last_at)), '{}')
      from (select feature, count(*) as n, max(created_at) as last_at
            from private.feature_items where couple_id = c.id group by feature) f),
    'history', (select coalesce(jsonb_agg(jsonb_build_object(
        'at', a.at, 'admin_email', a.admin_email, 'action', a.action, 'detail', a.detail)
        order by a.at desc), '[]')
      from (select * from private.admin_audit where couple_id = c.id order by at desc limit 30) a)
  ) into result
  from public.couples c
  where c.id = p_couple;
  return result;
end;
$$;

-- People ------------------------------------------------------------------------------------

/** Everyone with an account. p_filter: no_couple | unconfirmed | inactive (no sign-in for 30 days). */
create function public.admin_people(p_search text default null, p_filter text default null,
                                    p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, display_name text, email text, country text, signed_up_at timestamptz,
  last_sign_in_at timestamptz, email_confirmed_at timestamptz, marketing_opt_in boolean,
  couple_id uuid, couple_name text, couple_members bigint, admin_role text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select p.id, p.display_name, u.email::text, p.country, p.created_at, u.last_sign_in_at,
      u.email_confirmed_at, p.marketing_opt_in, m.couple_id, c.name,
      (select count(*) from public.couple_members x where x.couple_id = m.couple_id),
      (select a.role from private.admins a where a.profile_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.couple_members m on m.profile_id = p.id
    left join public.couples c on c.id = m.couple_id
    where (p_search is null or p_search = ''
           or u.email ilike '%' || p_search || '%' or p.display_name ilike '%' || p_search || '%')
      and (p_filter is null or p_filter = ''
           or (p_filter = 'no_couple' and m.couple_id is null)
           or (p_filter = 'unconfirmed' and u.email_confirmed_at is null)
           or (p_filter = 'inactive' and coalesce(u.last_sign_in_at, p.created_at) < now() - interval '30 days'))
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

-- Actions (each one is written to the audit log) ---------------------------------------------

/** As in 0004 (support may use it), now logged. */
create or replace function public.admin_extend_trial(p_couple uuid, p_days int)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  ends timestamptz;
  n text;
begin
  perform private.require_admin();
  if p_days not between 1 and 60 then
    raise exception 'between 1 and 60 days';
  end if;
  update public.couples
    set trial_ends_at = greatest(trial_ends_at, now()) + make_interval(days => p_days)
    where id = p_couple and subscription_status in ('trialing', 'expired')
    returning trial_ends_at, name into ends, n;
  if ends is not null then
    update public.couples set subscription_status = 'trialing'
      where id = p_couple and subscription_status = 'expired';
    perform private.audit('extend_trial', p_couple, n,
                          jsonb_build_object('days', p_days, 'trial_ends_at', ends));
  end if;
  return ends;
end;
$$;

/** Free access for 1–24 months (gifts, partners, testers), on top of any free access left. */
create function public.admin_grant_access(p_couple uuid, p_months int, p_reason text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  ends timestamptz;
  n text;
begin
  perform private.require_super();
  if p_months not between 1 and 24 then
    raise exception 'between 1 and 24 months';
  end if;
  if p_reason is null or length(trim(p_reason)) not between 3 and 200 then
    raise exception 'give a reason (3 to 200 characters)';
  end if;
  update public.couples
    set comp_until = greatest(coalesce(comp_until, now()), now()) + make_interval(months => p_months)
    where id = p_couple
    returning comp_until, name into ends, n;
  if ends is not null then
    perform private.audit('grant_access', p_couple, n,
                          jsonb_build_object('months', p_months, 'until', ends, 'reason', trim(p_reason)));
  end if;
  return ends;
end;
$$;

/** Ends free access now. A paid subscription or a running trial is not affected. */
create function public.admin_end_access(p_couple uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  n text;
begin
  perform private.require_super();
  update public.couples set comp_until = null
    where id = p_couple and comp_until is not null
    returning name into n;
  if n is not null then
    perform private.audit('end_access', p_couple, n);
  end if;
  return n is not null;
end;
$$;

/**
 * Deletes a couple, everything in it and both members' accounts. Refused for a couple
 * with an admin in it (remove them from the team first). Returns the avatar paths so
 * the app can delete those files too; the app cancels any subscription beforehand and
 * deletes the couple's photo folder afterwards.
 */
create function public.admin_delete_couple(p_couple uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.couples;
  avatars jsonb;
  emails text;
begin
  perform private.require_super();
  select * into c from public.couples where id = p_couple;
  if c.id is null then
    raise exception 'no such couple';
  end if;
  if exists (select 1 from public.couple_members m join private.admins a on a.profile_id = m.profile_id
             where m.couple_id = p_couple) then
    raise exception 'this couple includes an admin' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(p.avatar_path) filter (where p.avatar_path is not null), '[]'),
         string_agg(private.mask_email(u.email::text), ', ')
    into avatars, emails
    from public.couple_members m
    join public.profiles p on p.id = m.profile_id
    join auth.users u on u.id = p.id
    where m.couple_id = p_couple;
  delete from auth.users where id in (select profile_id from public.couple_members where couple_id = p_couple);
  delete from public.couples where id = p_couple;
  perform private.audit('delete_couple', p_couple, emails,
                        jsonb_build_object('stage', c.stage, 'had_subscription', c.stripe_subscription_id is not null));
  return jsonb_build_object('avatars', avatars);
end;
$$;

/**
 * Deletes one person's account, as if they did it in Settings: if their partner is
 * still there, the shared space stays with the partner; if they were alone, the couple
 * goes too. Refused for admins and for yourself. Returns the avatar path and the couple
 * id when the couple was deleted, for the app to remove the files.
 */
create function public.admin_delete_person(p_profile uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c uuid;
  avatar text;
  email text;
  removed uuid := null;
begin
  perform private.require_super();
  if p_profile = auth.uid() or exists (select 1 from private.admins where profile_id = p_profile) then
    raise exception 'remove them from the admin team first' using errcode = '42501';
  end if;
  select p.avatar_path, u.email::text, m.couple_id into avatar, email, c
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.couple_members m on m.profile_id = p.id
    where p.id = p_profile;
  if email is null then
    raise exception 'no such person';
  end if;
  if c is not null and (select count(*) from public.couple_members where couple_id = c) = 1 then
    delete from public.couples where id = c;
    removed := c;
  end if;
  delete from auth.users where id = p_profile;
  perform private.audit('delete_person', c, private.mask_email(email),
                        jsonb_build_object('couple_deleted', removed is not null));
  return jsonb_build_object('avatar', avatar, 'couple_removed', removed);
end;
$$;

-- Admin team --------------------------------------------------------------------------------

create function public.admin_team()
returns table (profile_id uuid, display_name text, email text, role text, added_at timestamptz,
               last_sign_in_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_super();
  return query
    select a.profile_id, p.display_name, u.email::text, a.role, a.added_at, u.last_sign_in_at
    from private.admins a
    join public.profiles p on p.id = a.profile_id
    join auth.users u on u.id = a.profile_id
    order by a.role = 'super' desc, a.added_at;
end;
$$;

/** Adds someone (they must have a Dalin account) or changes their role. */
create function public.admin_set_admin(p_email text, p_role text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  who uuid;
  was text;
begin
  perform private.require_super();
  if p_role not in ('super', 'support') then
    raise exception 'role is super or support';
  end if;
  select id into who from auth.users where lower(email) = lower(trim(p_email));
  if who is null then
    raise exception 'no account with that email' using errcode = 'P0002';
  end if;
  select role into was from private.admins where profile_id = who;
  if was = 'super' and p_role <> 'super'
     and (select count(*) from private.admins where role = 'super') = 1 then
    raise exception 'there must be at least one super admin';
  end if;
  insert into private.admins (profile_id, role, added_by) values (who, p_role, auth.uid())
    on conflict (profile_id) do update set role = excluded.role;
  perform private.audit(case when was is null then 'add_admin' else 'change_admin' end, null,
                        lower(trim(p_email)), jsonb_build_object('role', p_role, 'was', was));
  return who;
end;
$$;

create function public.admin_remove_admin(p_profile uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  was text;
  email text;
begin
  perform private.require_super();
  select a.role, u.email::text into was, email
    from private.admins a join auth.users u on u.id = a.profile_id
    where a.profile_id = p_profile;
  if was is null then
    return false;
  end if;
  if was = 'super' and (select count(*) from private.admins where role = 'super') = 1 then
    raise exception 'there must be at least one super admin';
  end if;
  delete from private.admins where profile_id = p_profile;
  perform private.audit('remove_admin', null, email, jsonb_build_object('role', was));
  return true;
end;
$$;

/** The audit log, newest first; one couple's when p_couple is given. */
create function public.admin_audit_log(p_couple uuid default null, p_limit int default 100, p_offset int default 0)
returns table (id bigint, at timestamptz, admin_email text, action text, couple_id uuid,
               target text, detail jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_super();
  return query
    select a.id, a.at, a.admin_email, a.action, a.couple_id, a.target, a.detail
    from private.admin_audit a
    where p_couple is null or a.couple_id = p_couple
    order by a.at desc
    limit least(greatest(p_limit, 1), 500) offset greatest(p_offset, 0);
end;
$$;

-- Exports of personal data are for super admins only.

create or replace function public.admin_marketing_list()
returns table (email text, display_name text, country text, stage public.relationship_stage,
               opted_in_at timestamptz, signed_up_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_super();
  perform private.audit('export', null, 'marketing list');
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

create or replace function public.admin_waitlist()
returns table (email text, consent_at timestamptz, source text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_super();
  perform private.audit('export', null, 'singles waitlist');
  return query select w.email, w.consent_at, w.source from private.waitlist w order by w.consent_at desc;
end;
$$;

-- Grants ------------------------------------------------------------------------------------

revoke execute on function
  public.admin_role(), public.admin_feature_usage(), public.admin_dashboard(),
  public.admin_couples(text, text, int, int), public.admin_couple(uuid),
  public.admin_people(text, text, int, int), public.admin_grant_access(uuid, int, text),
  public.admin_end_access(uuid), public.admin_delete_couple(uuid), public.admin_delete_person(uuid),
  public.admin_team(), public.admin_set_admin(text, text), public.admin_remove_admin(uuid),
  public.admin_audit_log(uuid, int, int)
  from public, anon;
grant execute on function
  public.admin_role(), public.admin_feature_usage(), public.admin_dashboard(),
  public.admin_couples(text, text, int, int), public.admin_couple(uuid),
  public.admin_people(text, text, int, int), public.admin_grant_access(uuid, int, text),
  public.admin_end_access(uuid), public.admin_delete_couple(uuid), public.admin_delete_person(uuid),
  public.admin_team(), public.admin_set_admin(text, text), public.admin_remove_admin(uuid),
  public.admin_audit_log(uuid, int, int)
  to authenticated;
