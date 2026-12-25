-- Gift codes: a code that stretches a couple's free trial to a fixed date, for giveaways
-- (first one: DALINXMAS, Christmas 2026). Works with or without 0007.
--
-- A couple can use one code, once. Either partner can enter it, at sign-up (saved with the
-- account and applied when the space is created) or later on Plan & billing. A code only
-- lengthens a trial: couples with a paid (or once-paid) subscription are not changed, and
-- a trial that already runs past the code's date is kept.

create table private.gift_codes (
  code text primary key check (code ~ '^[A-Z0-9-]{3,24}$'),
  -- The trial ends here for couples who use the code.
  trial_until timestamptz not null,
  -- Last moment the code can be used.
  redeem_by timestamptz not null check (redeem_by <= trial_until),
  -- Null: no limit.
  max_uses int null check (max_uses > 0),
  note text null,
  created_at timestamptz not null default now()
);

create table private.gift_redemptions (
  -- One code per couple, ever.
  couple_id uuid primary key references public.couples (id) on delete cascade,
  code text not null references private.gift_codes (code),
  redeemed_by uuid null references public.profiles (id) on delete set null,
  redeemed_at timestamptz not null default now()
);

create index gift_redemptions_code on private.gift_redemptions (code);

-- Christmas 2026: sign up by the end of 4 January (Lagos time), free until the end of 7 January.
insert into private.gift_codes (code, trial_until, redeem_by, note)
values ('DALINXMAS', '2027-01-07 23:59:59+01', '2027-01-04 23:59:59+01', 'Christmas 2026 giveaway');

/**
 * Applies a gift code to the caller's couple. Returns 'applied', 'no_couple', 'invalid',
 * 'expired', 'used_up', 'already_used' or 'paid' (it doesn't raise, so the app can explain).
 */
create function public.redeem_gift_code(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  c uuid;
  g private.gift_codes;
  status public.subscription_status;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select couple_id into c from public.couple_members where profile_id = me;
  if c is null then
    return 'no_couple';
  end if;
  select * into g from private.gift_codes where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    return 'invalid';
  end if;
  if now() > g.redeem_by then
    return 'expired';
  end if;
  -- Lock the couple row so two quick tries can't both count.
  select subscription_status into status from public.couples where id = c for update;
  if exists (select 1 from private.gift_redemptions where couple_id = c) then
    return 'already_used';
  end if;
  if status <> 'trialing' then
    return 'paid';
  end if;
  if g.max_uses is not null
     and (select count(*) from private.gift_redemptions where code = g.code) >= g.max_uses then
    return 'used_up';
  end if;
  insert into private.gift_redemptions (couple_id, code, redeemed_by) values (c, g.code, me);
  update public.couples set trial_ends_at = greatest(trial_ends_at, g.trial_until) where id = c;
  return 'applied';
end;
$$;

revoke execute on function public.redeem_gift_code(text) from public, anon;
grant execute on function public.redeem_gift_code(text) to authenticated;
