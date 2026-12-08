-- 0006: life together. Run after 0005.
--
-- Both plans: our story (milestones), big conversations, date ideas and
-- important dates. Married plan: children, the gratitude and prayer journal,
-- the monthly check-in and the household money plan (insert checks the stage;
-- rows stay readable if a couple's stage changes).

alter table public.couples
  add column currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$');
grant update (currency) on public.couples to authenticated;

-- Our story: milestones -------------------------------------------------------------------

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 160),
  happened_on date not null,
  kind text not null default 'other'
    check (kind in ('met', 'first_date', 'official', 'trip', 'family', 'proposal', 'engaged', 'wedding',
                    'home', 'baby', 'anniversary', 'other')),
  note text null check (note is null or length(note) <= 2000),
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index milestones_couple_idx on public.milestones (couple_id, happened_on);

-- Big conversations ------------------------------------------------------------------------
-- Topics are fixed in the app (CONVERSATIONS in constants). Each person writes
-- their own answer; the partner's answer stays hidden until you've written yours.

create table public.conversation_answers (
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  topic text not null check (topic ~ '^[a-z_]{2,40}$'),
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  answer text not null check (length(trim(answer)) between 1 and 3000),
  updated_at timestamptz not null default now(),
  primary key (couple_id, topic, profile_id)
);
create trigger conversation_answers_updated_at before update on public.conversation_answers
  for each row execute function public.set_updated_at();

create table public.conversation_status (
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  topic text not null check (topic ~ '^[a-z_]{2,40}$'),
  discussed_on date not null,
  primary key (couple_id, topic)
);

/** True when the signed-in person has answered this topic. Lets RLS reveal the partner's answer. */
create function public.answered_topic(c uuid, t text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.conversation_answers
                 where couple_id = c and topic = t and profile_id = auth.uid());
$$;

-- Date ideas -------------------------------------------------------------------------------

create table public.date_ideas (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 160),
  category text not null default 'other' check (category ~ '^[a-z_]{2,30}$'),
  note text null check (note is null or length(note) <= 1000),
  planned_for date null,
  done_on date null,
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index date_ideas_couple_idx on public.date_ideas (couple_id, done_on nulls first, planned_for);

-- Important dates (birthdays, anniversaries): yearly reminders ------------------------------

create table public.important_dates (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  kind text not null default 'other' check (kind in ('birthday', 'anniversary', 'other')),
  -- The first occurrence; it repeats every year on the same month and day.
  on_date date not null,
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index important_dates_couple_idx on public.important_dates (couple_id);

-- Children (married) ------------------------------------------------------------------------

create table public.children (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  birth_date date null,
  -- Expecting: no birth date yet, a due date instead.
  due_date date null,
  note text null check (note is null or length(note) <= 1000),
  created_at timestamptz not null default now(),
  unique (id, couple_id)
);

create table public.child_moments (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  child_id uuid not null,
  kind text not null default 'milestone' check (kind in ('milestone', 'letter')),
  title text not null check (length(trim(title)) between 1 and 160),
  body text null check (body is null or length(body) <= 5000),
  happened_on date not null,
  -- Letters: when the child may read it (e.g. their 18th birthday). For the parents' own planning.
  open_on date null,
  author_id uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (child_id, couple_id) references public.children (id, couple_id) on delete cascade
);
create index child_moments_child_idx on public.child_moments (child_id, happened_on desc);

-- Gratitude and prayer journal (married) ------------------------------------------------------

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  kind text not null check (kind in ('gratitude', 'prayer')),
  body text not null check (length(trim(body)) between 1 and 2000),
  -- Prayers: the day it was answered.
  answered_on date null,
  answer_note text null check (answer_note is null or length(answer_note) <= 1000),
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (answered_on is null or kind = 'prayer')
);
create index journal_couple_idx on public.journal_entries (couple_id, created_at desc);

-- Monthly check-in (married) ----------------------------------------------------------------
-- Each person rates a few areas 1 to 5 once a month. The partner's answers
-- show once you've done yours for the same month.

create table public.checkins (
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  scores jsonb not null check (jsonb_typeof(scores) = 'object' and pg_column_size(scores) <= 2000),
  grateful_for text null check (grateful_for is null or length(grateful_for) <= 1000),
  need text null check (need is null or length(need) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (couple_id, month, profile_id)
);
create trigger checkins_updated_at before update on public.checkins
  for each row execute function public.set_updated_at();

create function public.did_checkin(c uuid, m date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.checkins where couple_id = c and month = m and profile_id = auth.uid());
$$;

-- Household money plan (married) ---------------------------------------------------------------

create table public.money_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  kind text not null check (kind in ('income', 'expense', 'saving')),
  category text not null check (length(trim(category)) between 1 and 60),
  label text null check (label is null or length(label) <= 160),
  planned numeric(14, 2) not null default 0 check (planned >= 0),
  actual numeric(14, 2) null check (actual is null or actual >= 0),
  created_at timestamptz not null default now()
);
create index money_items_couple_month_idx on public.money_items (couple_id, month, kind);

-- Access ------------------------------------------------------------------------------------------

revoke all on public.milestones, public.conversation_answers, public.conversation_status, public.date_ideas,
  public.important_dates, public.children, public.child_moments, public.journal_entries, public.checkins,
  public.money_items from anon, authenticated;

grant select, delete on public.milestones, public.conversation_answers, public.conversation_status,
  public.date_ideas, public.important_dates, public.children, public.child_moments, public.journal_entries,
  public.checkins, public.money_items to authenticated;

grant insert (title, happened_on, kind, note) on public.milestones to authenticated;
grant update (title, happened_on, kind, note) on public.milestones to authenticated;
grant insert (topic, answer) on public.conversation_answers to authenticated;
grant update (answer) on public.conversation_answers to authenticated;
grant insert (topic, discussed_on) on public.conversation_status to authenticated;
grant update (discussed_on) on public.conversation_status to authenticated;
grant insert (title, category, note, planned_for, done_on) on public.date_ideas to authenticated;
grant update (title, category, note, planned_for, done_on) on public.date_ideas to authenticated;
grant insert (title, kind, on_date) on public.important_dates to authenticated;
grant update (title, kind, on_date) on public.important_dates to authenticated;
grant insert (name, birth_date, due_date, note) on public.children to authenticated;
grant update (name, birth_date, due_date, note) on public.children to authenticated;
grant insert (child_id, kind, title, body, happened_on, open_on) on public.child_moments to authenticated;
grant update (kind, title, body, happened_on, open_on) on public.child_moments to authenticated;
grant insert (kind, body, answered_on, answer_note) on public.journal_entries to authenticated;
grant update (body, answered_on, answer_note) on public.journal_entries to authenticated;
grant insert (month, scores, grateful_for, need) on public.checkins to authenticated;
grant update (scores, grateful_for, need) on public.checkins to authenticated;
grant insert (month, kind, category, label, planned, actual) on public.money_items to authenticated;
grant update (kind, category, label, planned, actual) on public.money_items to authenticated;

alter table public.milestones enable row level security;
alter table public.conversation_answers enable row level security;
alter table public.conversation_status enable row level security;
alter table public.date_ideas enable row level security;
alter table public.important_dates enable row level security;
alter table public.children enable row level security;
alter table public.child_moments enable row level security;
alter table public.journal_entries enable row level security;
alter table public.checkins enable row level security;
alter table public.money_items enable row level security;

-- Shared tables, both plans.
create policy "Couple reads milestones" on public.milestones for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds milestones" on public.milestones for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and created_by = (select auth.uid()));
create policy "Couple edits milestones" on public.milestones for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes milestones" on public.milestones for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Own answers, and the partner's once you've answered" on public.conversation_answers
  for select to authenticated
  using ((select public.is_couple_member(couple_id))
         and (profile_id = (select auth.uid()) or public.answered_topic(couple_id, topic)));
create policy "People write their own answers" on public.conversation_answers for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and profile_id = (select auth.uid()));
create policy "People edit their own answers" on public.conversation_answers for update to authenticated
  using ((select public.couple_can_write(couple_id)) and profile_id = (select auth.uid()))
  with check ((select public.couple_can_write(couple_id)) and profile_id = (select auth.uid()));
create policy "People delete their own answers" on public.conversation_answers for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and profile_id = (select auth.uid()));

create policy "Couple reads conversation status" on public.conversation_status for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple marks conversations" on public.conversation_status for insert to authenticated
  with check ((select public.couple_can_write(couple_id)));
create policy "Couple edits conversation status" on public.conversation_status for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple clears conversation status" on public.conversation_status for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads date ideas" on public.date_ideas for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds date ideas" on public.date_ideas for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and created_by = (select auth.uid()));
create policy "Couple edits date ideas" on public.date_ideas for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes date ideas" on public.date_ideas for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads important dates" on public.important_dates for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds important dates" on public.important_dates for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and created_by = (select auth.uid()));
create policy "Couple edits important dates" on public.important_dates for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes important dates" on public.important_dates for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

-- Married plan.
create policy "Couple reads children" on public.children for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add children" on public.children for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married');
create policy "Couple edits children" on public.children for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes children" on public.children for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads child moments" on public.child_moments for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add child moments" on public.child_moments for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married'
              and author_id = (select auth.uid()));
create policy "Couple edits child moments" on public.child_moments for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes child moments" on public.child_moments for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads the journal" on public.journal_entries for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples write in the journal" on public.journal_entries for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married'
              and author_id = (select auth.uid()));
create policy "Couple updates journal entries" on public.journal_entries for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Authors delete journal entries" on public.journal_entries for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and author_id = (select auth.uid()));

create policy "Own check-ins, and the partner's once you've done yours" on public.checkins
  for select to authenticated
  using ((select public.is_couple_member(couple_id))
         and (profile_id = (select auth.uid()) or public.did_checkin(couple_id, month)));
create policy "Married people check in" on public.checkins for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married'
              and profile_id = (select auth.uid()));
create policy "People edit their check-in" on public.checkins for update to authenticated
  using ((select public.couple_can_write(couple_id)) and profile_id = (select auth.uid()))
  with check ((select public.couple_can_write(couple_id)) and profile_id = (select auth.uid()));
create policy "People delete their check-in" on public.checkins for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and profile_id = (select auth.uid()));

create policy "Couple reads the money plan" on public.money_items for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add to the money plan" on public.money_items for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married');
create policy "Couple edits the money plan" on public.money_items for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes from the money plan" on public.money_items for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

-- Notifications ----------------------------------------------------------------------------

create function private.on_milestone_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify('milestone', private.actor_name() || ' added to your story',
    new.title, '/app/story', p_ref => new.id);
  return null;
end;
$$;
create trigger milestones_notify after insert on public.milestones
  for each row execute function private.on_milestone_insert();

create function private.on_answer_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify('conversation', private.actor_name() || ' answered a big conversation',
    'Write your answer to see theirs.', '/app/conversations?open=' || new.topic || '#' || new.topic,
    p_dedupe => interval '1 hour');
  return null;
end;
$$;
create trigger conversation_answers_notify after insert on public.conversation_answers
  for each row execute function private.on_answer_change();

create function private.on_child_moment_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  n text := (select name from public.children where id = new.child_id);
begin
  perform private.notify('child_moment',
    private.actor_name() || case when new.kind = 'letter' then ' wrote a letter to ' else ' added a moment for ' end || n,
    case when new.kind = 'letter' then 'Sealed until ' || coalesce(to_char(new.open_on, 'DD Mon YYYY'), 'later') || '.'
         else new.title end,
    '/app/children/' || new.child_id, p_ref => new.id);
  return null;
end;
$$;
create trigger child_moments_notify after insert on public.child_moments
  for each row execute function private.on_child_moment_insert();

create function private.on_journal_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify('journal',
      private.actor_name() || case when new.kind = 'prayer' then ' added a prayer' else ' is grateful' end,
      private.snippet(new.body), '/app/journal', p_ref => new.id);
  elsif new.answered_on is not null and old.answered_on is null then
    perform private.notify('prayer_answered', private.actor_name() || ' marked a prayer answered',
      private.snippet(new.body), '/app/journal', p_ref => new.id);
  end if;
  return null;
end;
$$;
create trigger journal_notify after insert or update on public.journal_entries
  for each row execute function private.on_journal_change();

create function private.on_checkin_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify('checkin', private.actor_name() || ' did this month''s check-in',
    case when exists (select 1 from public.checkins where couple_id = new.couple_id and month = new.month
                      and profile_id <> new.profile_id)
         then 'You can both see each other''s answers now.'
         else 'Do yours to see their answers.' end,
    '/app/checkin', p_ref => null);
  return null;
end;
$$;
create trigger checkins_notify after insert on public.checkins
  for each row execute function private.on_checkin_insert();

revoke execute on function public.answered_topic(uuid, text), public.did_checkin(uuid, date) from public, anon;
grant execute on function public.answered_topic(uuid, text), public.did_checkin(uuid, date) to authenticated;

-- Progress without content: who has answered which topic, and who has done a month's check-in,
-- so the app can say "waiting for you" while RLS still hides the partner's words.

create function public.conversation_progress()
returns table (topic text, profile_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select a.topic, a.profile_id from public.conversation_answers a
  where a.couple_id = public.my_couple_id();
$$;

create function public.checkin_progress(p_month date)
returns table (profile_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select c.profile_id from public.checkins c
  where c.couple_id = public.my_couple_id() and c.month = p_month;
$$;

revoke execute on function public.conversation_progress(), public.checkin_progress(date) from public, anon;
grant execute on function public.conversation_progress(), public.checkin_progress(date) to authenticated;
