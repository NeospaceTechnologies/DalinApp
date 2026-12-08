-- 0005: wedding planner (for dating and engaged couples). Run after 0004.
--
-- One wedding per couple, started while dating; after the wedding it stays as
-- the couple's record (they can keep editing it once married).
-- Guests never sign in. Each guest has an unguessable token: their invitation
-- link and the QR code on their access card both point at /i/<token>.
-- Visitors reach wedding data only through the functions at the bottom, which
-- return one guest's invitation for one valid token. At the door, whoever
-- scans the card checks the guest in with the couple's 6-digit door PIN
-- (members signed in don't need it).

create function private.new_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select rtrim(translate(encode(extensions.gen_random_bytes(16), 'base64'), '+/', '-_'), '=');
$$;

create table public.weddings (
  couple_id uuid primary key default public.my_couple_id() references public.couples (id) on delete cascade,
  -- How the couple appear on the invitation, e.g. "Ada & Tobi".
  title text not null check (length(trim(title)) between 1 and 120),
  wedding_date date null,
  ceremony_time time null,
  venue text null check (venue is null or length(venue) <= 200),
  venue_address text null check (venue_address is null or length(venue_address) <= 300),
  reception_venue text null check (reception_venue is null or length(reception_venue) <= 200),
  reception_address text null check (reception_address is null or length(reception_address) <= 300),
  reception_time time null,
  dress_code text null check (dress_code is null or length(dress_code) <= 120),
  message text null check (message is null or length(message) <= 1500),
  rsvp_by date null,
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  budget_total numeric(14, 2) null check (budget_total is null or budget_total >= 0),
  checkin_pin text not null default lpad((floor(random() * 1000000))::int::text, 6, '0')
    check (checkin_pin ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger weddings_updated_at before update on public.weddings
  for each row execute function public.set_updated_at();

create table public.wedding_guests (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.weddings (couple_id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  phone text null check (phone is null or length(phone) <= 40),
  email text null check (email is null or (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+$')),
  -- Whose guest (one of the couple), or null for both.
  side_of uuid null references public.profiles (id) on delete set null,
  group_name text null check (group_name is null or length(group_name) <= 60),
  -- Seats on this invitation (the guest plus anyone they may bring).
  party_size smallint not null default 1 check (party_size between 1 and 20),
  token text not null unique default private.new_token(),
  invited_at timestamptz null,
  rsvp text not null default 'pending' check (rsvp in ('pending', 'yes', 'no')),
  rsvp_count smallint null check (rsvp_count is null or rsvp_count between 0 and 20),
  rsvp_note text null check (rsvp_note is null or length(rsvp_note) <= 500),
  rsvp_at timestamptz null,
  table_name text null check (table_name is null or length(table_name) <= 60),
  checked_in_at timestamptz null,
  checked_in_count smallint null check (checked_in_count is null or checked_in_count between 0 and 20),
  notes text null check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wedding_guests_couple_idx on public.wedding_guests (couple_id, name);
create trigger wedding_guests_updated_at before update on public.wedding_guests
  for each row execute function public.set_updated_at();

create table public.wedding_budget_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.weddings (couple_id) on delete cascade,
  category text not null check (length(trim(category)) between 1 and 60),
  item text not null check (length(trim(item)) between 1 and 160),
  vendor text null check (vendor is null or length(vendor) <= 160),
  contact text null check (contact is null or length(contact) <= 200),
  estimated numeric(14, 2) not null default 0 check (estimated >= 0),
  actual numeric(14, 2) null check (actual is null or actual >= 0),
  paid numeric(14, 2) not null default 0 check (paid >= 0),
  due_date date null,
  notes text null check (notes is null or length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wedding_budget_couple_idx on public.wedding_budget_items (couple_id, category);
create trigger wedding_budget_updated_at before update on public.wedding_budget_items
  for each row execute function public.set_updated_at();

create table public.wedding_tasks (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.weddings (couple_id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  -- Rough timing from the checklist template, e.g. "6 months before".
  phase text null check (phase is null or length(phase) <= 40),
  due_date date null,
  assignee_id uuid null references public.profiles (id) on delete set null,
  done boolean not null default false,
  done_at timestamptz null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index wedding_tasks_couple_idx on public.wedding_tasks (couple_id, done, sort_order);

create function private.stamp_wedding_task()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.done and (tg_op = 'INSERT' or not old.done) then
    new.done_at := now();
  elsif not new.done then
    new.done_at := null;
  end if;
  return new;
end;
$$;
create trigger wedding_tasks_stamp before insert or update on public.wedding_tasks
  for each row execute function private.stamp_wedding_task();

create table public.wedding_gifts (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.weddings (couple_id) on delete cascade,
  from_name text not null check (length(trim(from_name)) between 1 and 160),
  description text not null check (length(trim(description)) between 1 and 300),
  received_on date null,
  thanked boolean not null default false,
  created_at timestamptz not null default now()
);
create index wedding_gifts_couple_idx on public.wedding_gifts (couple_id, created_at desc);

-- Access --------------------------------------------------------------------------------

revoke all on public.weddings, public.wedding_guests, public.wedding_budget_items,
  public.wedding_tasks, public.wedding_gifts from anon, authenticated;

grant select, delete on public.weddings, public.wedding_guests, public.wedding_budget_items,
  public.wedding_tasks, public.wedding_gifts to authenticated;
grant insert (title, wedding_date, ceremony_time, venue, venue_address, reception_venue, reception_address,
              reception_time, dress_code, message, rsvp_by, currency, budget_total)
  on public.weddings to authenticated;
grant update (title, wedding_date, ceremony_time, venue, venue_address, reception_venue, reception_address,
              reception_time, dress_code, message, rsvp_by, currency, budget_total, checkin_pin)
  on public.weddings to authenticated;
grant insert (name, phone, email, side_of, group_name, party_size, table_name, notes)
  on public.wedding_guests to authenticated;
grant update (name, phone, email, side_of, group_name, party_size, table_name, notes, invited_at,
              rsvp, rsvp_count, rsvp_note, checked_in_at, checked_in_count)
  on public.wedding_guests to authenticated;
grant insert (category, item, vendor, contact, estimated, actual, paid, due_date, notes)
  on public.wedding_budget_items to authenticated;
grant update (category, item, vendor, contact, estimated, actual, paid, due_date, notes)
  on public.wedding_budget_items to authenticated;
grant insert (title, phase, due_date, assignee_id, done, sort_order) on public.wedding_tasks to authenticated;
grant update (title, phase, due_date, assignee_id, done, sort_order) on public.wedding_tasks to authenticated;
grant insert (from_name, description, received_on, thanked) on public.wedding_gifts to authenticated;
grant update (from_name, description, received_on, thanked) on public.wedding_gifts to authenticated;

alter table public.weddings enable row level security;
alter table public.wedding_guests enable row level security;
alter table public.wedding_budget_items enable row level security;
alter table public.wedding_tasks enable row level security;
alter table public.wedding_gifts enable row level security;

create policy "Couple reads their wedding" on public.weddings for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Dating couples start a wedding" on public.weddings for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'dating');
create policy "Couple edits their wedding" on public.weddings for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes their wedding" on public.weddings for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads guests" on public.wedding_guests for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds guests" on public.wedding_guests for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.in_couple(side_of, couple_id));
create policy "Couple edits guests" on public.wedding_guests for update to authenticated
  using ((select public.couple_can_write(couple_id)))
  with check ((select public.couple_can_write(couple_id)) and public.in_couple(side_of, couple_id));
create policy "Couple removes guests" on public.wedding_guests for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads budget" on public.wedding_budget_items for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds budget items" on public.wedding_budget_items for insert to authenticated
  with check ((select public.couple_can_write(couple_id)));
create policy "Couple edits budget items" on public.wedding_budget_items for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes budget items" on public.wedding_budget_items for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads checklist" on public.wedding_tasks for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds checklist items" on public.wedding_tasks for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.in_couple(assignee_id, couple_id));
create policy "Couple edits checklist" on public.wedding_tasks for update to authenticated
  using ((select public.couple_can_write(couple_id)))
  with check ((select public.couple_can_write(couple_id)) and public.in_couple(assignee_id, couple_id));
create policy "Couple deletes checklist items" on public.wedding_tasks for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads gifts" on public.wedding_gifts for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds gifts" on public.wedding_gifts for insert to authenticated
  with check ((select public.couple_can_write(couple_id)));
create policy "Couple edits gifts" on public.wedding_gifts for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes gifts" on public.wedding_gifts for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

/** A new token for a guest whose link was shared too widely (the old link stops working). */
create function public.reset_guest_token(p_guest uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  fresh text := private.new_token();
begin
  update public.wedding_guests set token = fresh
    where id = p_guest and public.couple_can_write(couple_id);
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return fresh;
end;
$$;

-- Guests (no sign-in) -----------------------------------------------------------------------

/** One guest's invitation, or null for an unknown token. */
create function public.get_invitation(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'guest_name', g.name,
    'party_size', g.party_size,
    'rsvp', g.rsvp,
    'rsvp_count', g.rsvp_count,
    'rsvp_note', g.rsvp_note,
    'table_name', g.table_name,
    'checked_in_at', g.checked_in_at,
    'checked_in_count', g.checked_in_count,
    'title', w.title,
    'wedding_date', w.wedding_date,
    'ceremony_time', w.ceremony_time,
    'venue', w.venue,
    'venue_address', w.venue_address,
    'reception_venue', w.reception_venue,
    'reception_address', w.reception_address,
    'reception_time', w.reception_time,
    'dress_code', w.dress_code,
    'message', w.message,
    'rsvp_by', w.rsvp_by,
    'today', public.couple_today(w.couple_id),
    'rsvp_open', (w.rsvp_by is null or public.couple_today(w.couple_id) <= w.rsvp_by)
                 and (w.wedding_date is null or public.couple_today(w.couple_id) <= w.wedding_date)
                 and public.couple_access(w.couple_id) <> 'locked'
  )
  from public.wedding_guests g
  join public.weddings w on w.couple_id = g.couple_id
  where length(p_token) between 20 and 40 and g.token = p_token;
$$;

/** A guest answers their invitation. Returns 'saved', 'closed' or 'invalid'. */
create function public.submit_rsvp(p_token text, p_attending boolean, p_count int, p_note text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.wedding_guests;
  inv jsonb := public.get_invitation(p_token);
  seats int;
begin
  if inv is null or p_attending is null then
    return 'invalid';
  end if;
  if not (inv ->> 'rsvp_open')::boolean then
    return 'closed';
  end if;
  select * into g from public.wedding_guests where token = p_token;
  seats := case when p_attending then least(greatest(coalesce(p_count, 1), 1), g.party_size) else 0 end;
  update public.wedding_guests
    set rsvp = case when p_attending then 'yes' else 'no' end,
        rsvp_count = seats,
        rsvp_note = nullif(left(trim(coalesce(p_note, '')), 500), ''),
        rsvp_at = now()
    where id = g.id;
  perform private.notify_couple(g.couple_id, 'rsvp',
    g.name || case when p_attending then ' is coming' || case when seats > 1 then ' (' || seats || ' people)' else '' end
                   else ' can''t make it' end,
    coalesce(nullif(left(trim(coalesce(p_note, '')), 140), ''), 'RSVP received.'),
    '/app/wedding/guests/' || g.id, p_ref => g.id, p_dedupe => interval '1 hour');
  return 'saved';
end;
$$;

-- Wrong door PINs, to stop guessing.
create table private.checkin_attempts (
  couple_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index checkin_attempts_idx on private.checkin_attempts (couple_id, attempted_at);

/**
 * Checks a guest in at the door. Members of the couple don't need the PIN.
 * Returns 'checked_in', 'already', 'wrong_pin', 'locked' (too many wrong PINs)
 * or 'invalid'.
 */
create function public.check_in_guest(p_token text, p_pin text, p_count int)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.wedding_guests;
  w public.weddings;
begin
  if length(p_token) not between 20 and 40 then
    return 'invalid';
  end if;
  select * into g from public.wedding_guests where token = p_token;
  if not found then
    return 'invalid';
  end if;
  select * into w from public.weddings where couple_id = g.couple_id;
  if not public.is_couple_member(g.couple_id) then
    if (select count(*) from private.checkin_attempts
        where couple_id = g.couple_id and attempted_at > now() - interval '15 minutes') >= 20 then
      return 'locked';
    end if;
    if p_pin is distinct from w.checkin_pin then
      insert into private.checkin_attempts (couple_id) values (g.couple_id);
      return 'wrong_pin';
    end if;
  end if;
  if g.checked_in_at is not null then
    return 'already';
  end if;
  update public.wedding_guests
    set checked_in_at = now(),
        checked_in_count = least(greatest(coalesce(p_count, g.rsvp_count, 1), 1), g.party_size)
    where id = g.id;
  return 'checked_in';
end;
$$;

revoke execute on function public.reset_guest_token(uuid), public.get_invitation(text),
  public.submit_rsvp(text, boolean, int, text), public.check_in_guest(text, text, int) from public, anon;
grant execute on function public.reset_guest_token(uuid) to authenticated;
grant execute on function public.get_invitation(text), public.submit_rsvp(text, boolean, int, text),
  public.check_in_guest(text, text, int) to anon, authenticated;
