-- 0002: the couple's private space. Run after 0001.
--
-- Every table here belongs to one couple (couple_id, filled in from the
-- signed-in person by default). RLS:
--   read   = is_couple_member(couple_id)
--   write  = couple_can_write(couple_id) (a member, and the trial or plan is live)
-- When a trial or plan ends the couple can still read everything (nothing is
-- deleted) but can't add or change. Links between rows use composite foreign
-- keys (id, couple_id), so one couple's rows can never point at another's.
-- Features for married couples only also check couple_stage() on insert.

-- Couple settings ---------------------------------------------------------------------

alter table public.couples
  add column time_zone text not null default 'UTC' check (length(time_zone) <= 64);

create function private.check_time_zone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.time_zone) then
    raise exception 'unknown time zone %', new.time_zone using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger couples_time_zone
  before insert or update of time_zone on public.couples
  for each row execute function private.check_time_zone();

grant update (time_zone) on public.couples to authenticated;

alter table public.profiles
  add column avatar_path text null
    check (avatar_path is null or avatar_path ~ '^dalin-app/avatars/[0-9a-f-]{36}$');
grant update (avatar_path) on public.profiles to authenticated;

/** "Today" where the couple lives. */
create function public.couple_today(c uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce((select time_zone from public.couples where id = c), 'UTC'))::date;
$$;

create function public.couple_stage(c uuid)
returns public.relationship_stage
language sql
stable
security definer
set search_path = ''
as $$
  select stage from public.couples where id = c;
$$;

/** The signed-in person's partner, or null while they haven't joined. */
create function public.partner_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select profile_id from public.couple_members
  where couple_id = public.my_couple_id() and profile_id <> auth.uid();
$$;

-- Plain text of a Tiptap JSON document (for search and excerpts).
create function public.tiptap_text(doc jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(regexp_replace(string_agg(t #>> '{}', ' '), '\s+', ' ', 'g'), '')
  from jsonb_path_query(doc, 'strict $.**.text', '{}', true) as t
  where jsonb_typeof(t) = 'string';
$$;

-- Diary entries -------------------------------------------------------------------------

create type public.entry_category as enum (
  'everyday', 'date_night', 'travel', 'milestone', 'food', 'family', 'wedding', 'other'
);
create type public.entry_mood as enum (
  'loved', 'happy', 'calm', 'excited', 'funny', 'tired', 'bittersweet', 'sad'
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  entry_date date not null,
  location text null check (location is null or length(location) <= 200),
  mood public.entry_mood null,
  category public.entry_category not null default 'everyday',
  body jsonb not null default '{}' check (pg_column_size(body) <= 300000),
  body_text text not null default '',
  -- Kept (as null) if the author later deletes their account: the diary is shared.
  author_id uuid null default auth.uid() references public.profiles (id) on delete set null,
  cover_photo_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', body_text), 'B')
  ) stored,
  unique (id, couple_id)
);

create index entries_couple_date_idx on public.entries (couple_id, entry_date desc);
create index entries_search_idx on public.entries using gin (search);

create function private.sync_entry_body_text()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.body_text := public.tiptap_text(new.body);
  return new;
end;
$$;
create trigger entries_body_text
  before insert or update of body on public.entries
  for each row execute function private.sync_entry_body_text();
create trigger entries_updated_at
  before update on public.entries
  for each row execute function public.set_updated_at();

-- Photos ----------------------------------------------------------------------------------
-- Files are private Cloudinary assets at dalin-app/c/<couple id>/<photo id>.
-- bytes counts toward the couple's storage allowance.

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  storage_path text not null unique,
  bytes bigint not null default 0 check (bytes between 0 and 20971520),
  entry_id uuid null,
  sort_order int not null default 0,
  caption text null check (caption is null or length(caption) <= 300),
  alt_text text null check (alt_text is null or length(alt_text) <= 300),
  width int not null check (width > 0),
  height int not null check (height > 0),
  blur_data_url text null check (blur_data_url is null or length(blur_data_url) <= 4000),
  taken_at timestamptz null,
  uploaded_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (storage_path = 'dalin-app/c/' || couple_id::text || '/' || id::text),
  unique (id, couple_id),
  foreign key (entry_id, couple_id) references public.entries (id, couple_id) on delete cascade
);

create index photos_entry_idx on public.photos (entry_id, sort_order);
create index photos_couple_created_idx on public.photos (couple_id, created_at desc);

alter table public.entries
  add constraint entries_cover_photo_fk foreign key (cover_photo_id, couple_id)
  references public.photos (id, couple_id) on delete set null (cover_photo_id);

/** Keeps couples.storage_used_bytes in step, and refuses uploads past the allowance. */
create function private.photo_storage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  used bigint;
begin
  if tg_op = 'INSERT' then
    select storage_used_bytes into used from public.couples where id = new.couple_id for update;
    if used + new.bytes > public.couple_storage_limit(new.couple_id) then
      raise exception 'storage_full' using errcode = 'P0001';
    end if;
    update public.couples set storage_used_bytes = used + new.bytes where id = new.couple_id;
    return new;
  end if;
  update public.couples
    set storage_used_bytes = greatest(0, storage_used_bytes - old.bytes)
    where id = old.couple_id;
  return old;
end;
$$;
create trigger photos_storage_insert
  before insert on public.photos
  for each row execute function private.photo_storage();
create trigger photos_storage_delete
  after delete on public.photos
  for each row execute function private.photo_storage();

-- Comments --------------------------------------------------------------------------------

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  entry_id uuid not null,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (entry_id, couple_id) references public.entries (id, couple_id) on delete cascade
);
create index comments_entry_created_idx on public.comments (entry_id, created_at);
create trigger comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- Love notes --------------------------------------------------------------------------------
-- Written for the partner, shown from the morning chosen (deliver_on, the
-- couple's local date). The recipient can't see it before then. One final reply.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  message text not null check (length(trim(message)) between 1 and 1000),
  deliver_on date not null,
  reply text null check (reply is null or length(trim(reply)) between 1 and 1000),
  replied_at timestamptz null,
  created_at timestamptz not null default now(),
  check (author_id <> recipient_id)
);
create index notes_recipient_idx on public.notes (recipient_id, deliver_on desc);
create index notes_author_idx on public.notes (author_id, deliver_on desc);

create function private.guard_note_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if new.reply is distinct from old.reply then
    if me is distinct from old.recipient_id then
      raise exception 'Only the recipient can reply to a note' using errcode = '42501';
    end if;
    if old.reply is not null then
      raise exception 'This note already has a reply' using errcode = '23514';
    end if;
    if new.message is distinct from old.message or new.deliver_on is distinct from old.deliver_on then
      raise exception 'A reply can''t change the note' using errcode = '42501';
    end if;
    new.replied_at := now();
  else
    if me is distinct from old.author_id then
      raise exception 'Only the author can change a note' using errcode = '42501';
    end if;
    if old.reply is not null then
      raise exception 'A note with a reply can''t be changed' using errcode = '23514';
    end if;
    new.replied_at := old.replied_at;
  end if;
  return new;
end;
$$;
create trigger notes_guard_update
  before update on public.notes
  for each row execute function private.guard_note_update();

-- Drafts (autosave, private to their author) -------------------------------------------------

create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('entry', 'note', 'comment', 'note_reply', 'book_note')),
  target_id uuid null,
  payload jsonb not null default '{}' check (pg_column_size(payload) <= 300000),
  preview text not null default '' check (length(preview) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind in ('entry', 'note')) = (target_id is null))
);
create unique index drafts_one_per_target on public.drafts (author_id, kind, target_id)
  where target_id is not null;
create index drafts_author_updated_idx on public.drafts (author_id, updated_at desc);
create trigger drafts_updated_at
  before update on public.drafts
  for each row execute function public.set_updated_at();

-- Bookshelf ---------------------------------------------------------------------------------
-- Records the books a couple reads, never the books themselves.

create type public.book_status as enum ('reading', 'finished', 'want_to_read');

create table public.books (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  author text not null check (length(trim(author)) between 1 and 200),
  status public.book_status not null default 'reading',
  started_on date null,
  finished_on date null,
  buy_url text null check (buy_url is null or (buy_url ~ '^https://' and length(buy_url) <= 500)),
  quote text null check (quote is null or length(quote) <= 400),
  reflection text null check (reflection is null or length(reflection) <= 3000),
  added_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (finished_on is null or started_on is null or finished_on >= started_on),
  unique (id, couple_id)
);
create index books_couple_idx on public.books (couple_id, created_at desc);
create trigger books_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create table public.book_notes (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  book_id uuid not null,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  chapter text null check (chapter is null or length(chapter) <= 80),
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (book_id, couple_id) references public.books (id, couple_id) on delete cascade
);
create index book_notes_book_idx on public.book_notes (book_id, created_at);
create trigger book_notes_updated_at
  before update on public.book_notes
  for each row execute function public.set_updated_at();

-- Vision board (married) ------------------------------------------------------------------------
-- A vision is one person's (owner_id) or the family's (owner_id null).

create type public.vision_status as enum ('dreaming', 'working', 'achieved');

create table public.visions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 200),
  area text not null check (length(trim(area)) between 1 and 60),
  owner_id uuid null references public.profiles (id) on delete cascade,
  description text null check (description is null or length(description) <= 5000),
  target_date date null,
  status public.vision_status not null default 'dreaming',
  achieved_on date null,
  photo_id uuid null,
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (achieved_on is null or status = 'achieved'),
  foreign key (photo_id, couple_id) references public.photos (id, couple_id) on delete set null (photo_id)
);
create index visions_couple_idx on public.visions (couple_id, created_at desc);
create trigger visions_updated_at
  before update on public.visions
  for each row execute function public.set_updated_at();

-- Planner (married): businesses, projects and tasks ------------------------------------------------

create type public.task_status as enum ('pending', 'in_progress', 'done');
create type public.task_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.task_repeat as enum ('none', 'daily', 'weekdays', 'weekly', 'monthly');

create table public.work_companies (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  color smallint not null default 0 check (color between 0 and 7),
  archived boolean not null default false,
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, couple_id)
);
create unique index work_companies_name_idx on public.work_companies (couple_id, lower(trim(name)));

create table public.work_projects (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  company_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 80),
  archived boolean not null default false,
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, couple_id),
  foreign key (company_id, couple_id) references public.work_companies (id, couple_id) on delete cascade
);
create unique index work_projects_name_idx on public.work_projects (company_id, lower(trim(name)));

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 300),
  notes text null check (notes is null or length(notes) <= 5000),
  company_id uuid null,
  project_id uuid null,
  assignee_id uuid null references public.profiles (id) on delete set null,
  status public.task_status not null default 'pending',
  priority public.task_priority not null default 'normal',
  due_date date null,
  repeat public.task_repeat not null default 'none',
  checklist jsonb not null default '[]'
    check (jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 50),
  done_at timestamptz null,
  done_by uuid null references public.profiles (id) on delete set null,
  created_by uuid null default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (company_id, couple_id) references public.work_companies (id, couple_id) on delete set null (company_id),
  foreign key (project_id, couple_id) references public.work_projects (id, couple_id) on delete set null (project_id)
);
create index tasks_open_idx on public.tasks (couple_id, due_date) where status <> 'done';
create index tasks_done_idx on public.tasks (couple_id, done_at desc) where status = 'done';
create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create function private.prepare_task()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.project_id is not null then
    new.company_id := (select company_id from public.work_projects where id = new.project_id);
  end if;
  if new.status = 'done' then
    if tg_op = 'INSERT' or old.status is distinct from 'done' then
      new.done_at := now();
      new.done_by := auth.uid();
    end if;
  else
    new.done_at := null;
    new.done_by := null;
  end if;
  return new;
end;
$$;
create trigger tasks_prepare
  before insert or update on public.tasks
  for each row execute function private.prepare_task();

-- People named on a row must be in that couple ------------------------------------------------

create function public.in_couple(p uuid, c uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p is null or exists (select 1 from public.couple_members where profile_id = p and couple_id = c);
$$;

-- Access ------------------------------------------------------------------------------------------

revoke all on public.entries, public.photos, public.comments, public.notes, public.drafts,
  public.books, public.book_notes, public.visions, public.work_companies, public.work_projects,
  public.tasks from anon, authenticated;

grant select, delete on public.entries, public.photos, public.comments, public.notes, public.drafts,
  public.books, public.book_notes, public.visions, public.work_companies, public.work_projects,
  public.tasks to authenticated;

grant insert (title, entry_date, location, mood, category, body, cover_photo_id) on public.entries to authenticated;
grant update (title, entry_date, location, mood, category, body, cover_photo_id) on public.entries to authenticated;
grant insert (id, storage_path, bytes, width, height, blur_data_url, taken_at, caption, alt_text)
  on public.photos to authenticated;
grant update (entry_id, sort_order, caption, alt_text) on public.photos to authenticated;
grant insert (entry_id, body) on public.comments to authenticated;
grant update (body) on public.comments to authenticated;
grant insert (recipient_id, message, deliver_on) on public.notes to authenticated;
grant update (message, deliver_on, reply) on public.notes to authenticated;
grant insert (id, kind, target_id, payload, preview) on public.drafts to authenticated;
grant update (payload, preview) on public.drafts to authenticated;
grant insert (title, author, status, started_on, finished_on, buy_url, quote, reflection) on public.books to authenticated;
grant update (title, author, status, started_on, finished_on, buy_url, quote, reflection) on public.books to authenticated;
grant insert (book_id, chapter, body) on public.book_notes to authenticated;
grant update (chapter, body) on public.book_notes to authenticated;
grant insert (title, area, owner_id, description, target_date, status, achieved_on, photo_id) on public.visions to authenticated;
grant update (title, area, owner_id, description, target_date, status, achieved_on, photo_id) on public.visions to authenticated;
grant insert (name, color, archived) on public.work_companies to authenticated;
grant update (name, color, archived) on public.work_companies to authenticated;
grant insert (company_id, name, archived) on public.work_projects to authenticated;
grant update (name, archived) on public.work_projects to authenticated;
grant insert (title, notes, company_id, project_id, assignee_id, status, priority, due_date, repeat, checklist)
  on public.tasks to authenticated;
grant update (title, notes, company_id, project_id, assignee_id, status, priority, due_date, repeat, checklist)
  on public.tasks to authenticated;

alter table public.entries enable row level security;
alter table public.photos enable row level security;
alter table public.comments enable row level security;
alter table public.notes enable row level security;
alter table public.drafts enable row level security;
alter table public.books enable row level security;
alter table public.book_notes enable row level security;
alter table public.visions enable row level security;
alter table public.work_companies enable row level security;
alter table public.work_projects enable row level security;
alter table public.tasks enable row level security;

-- Shared couple tables: both read; both write while the couple can write.
create policy "Couple reads entries" on public.entries for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds entries as themselves" on public.entries for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Couple edits entries" on public.entries for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes entries" on public.entries for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads photos" on public.photos for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds photos as themselves" on public.photos for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and uploaded_by = (select auth.uid()));
create policy "Couple edits photos" on public.photos for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
-- Deleting is allowed even when read-only, so a couple can always free space.
create policy "Couple deletes photos" on public.photos for delete to authenticated
  using ((select public.is_couple_member(couple_id)));

create policy "Couple reads comments" on public.comments for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Members comment as themselves" on public.comments for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Authors edit their comments" on public.comments for update to authenticated
  using ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()))
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Authors delete their comments" on public.comments for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and author_id = (select auth.uid()));

create policy "Authors read notes; recipients from the morning chosen" on public.notes for select to authenticated
  using (
    (select public.is_couple_member(couple_id))
    and (author_id = (select auth.uid())
         or (recipient_id = (select auth.uid()) and deliver_on <= public.couple_today(couple_id)))
  );
create policy "Members write notes for their partner" on public.notes for insert to authenticated
  with check (
    (select public.couple_can_write(couple_id))
    and author_id = (select auth.uid())
    and recipient_id <> (select auth.uid())
    and public.in_couple(recipient_id, couple_id)
  );
create policy "Authors edit notes; recipients reply once delivered" on public.notes for update to authenticated
  using (
    (select public.couple_can_write(couple_id))
    and (author_id = (select auth.uid())
         or (recipient_id = (select auth.uid()) and deliver_on <= public.couple_today(couple_id)))
  )
  with check ((select public.couple_can_write(couple_id)));
create policy "Authors delete their notes" on public.notes for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and author_id = (select auth.uid()));

create policy "Authors read their drafts" on public.drafts for select to authenticated
  using ((select public.is_couple_member(couple_id)) and author_id = (select auth.uid()));
create policy "Authors save drafts" on public.drafts for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Authors update drafts" on public.drafts for update to authenticated
  using ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()))
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Authors discard drafts" on public.drafts for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and author_id = (select auth.uid()));

create policy "Couple reads books" on public.books for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Couple adds books" on public.books for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and added_by = (select auth.uid()));
create policy "Couple edits books" on public.books for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes books" on public.books for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads reading notes" on public.book_notes for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Members write reading notes" on public.book_notes for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Authors edit reading notes" on public.book_notes for update to authenticated
  using ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()))
  with check ((select public.couple_can_write(couple_id)) and author_id = (select auth.uid()));
create policy "Authors delete reading notes" on public.book_notes for delete to authenticated
  using ((select public.is_couple_member(couple_id)) and author_id = (select auth.uid()));

create policy "Couple reads visions" on public.visions for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add family visions or their own" on public.visions for insert to authenticated
  with check (
    (select public.couple_can_write(couple_id))
    and public.couple_stage(couple_id) = 'married'
    and created_by = (select auth.uid())
    and (owner_id is null or owner_id = (select auth.uid()))
  );
create policy "Members edit family visions or their own" on public.visions for update to authenticated
  using ((select public.couple_can_write(couple_id)) and (owner_id is null or owner_id = (select auth.uid())))
  with check ((select public.couple_can_write(couple_id)) and (owner_id is null or owner_id = (select auth.uid())));
create policy "Members delete family visions or their own" on public.visions for delete to authenticated
  using ((select public.couple_can_write(couple_id)) and (owner_id is null or owner_id = (select auth.uid())));

create policy "Couple reads businesses" on public.work_companies for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add businesses" on public.work_companies for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married'
              and created_by = (select auth.uid()));
create policy "Couple edits businesses" on public.work_companies for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes businesses" on public.work_companies for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads projects" on public.work_projects for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add projects" on public.work_projects for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married'
              and created_by = (select auth.uid()));
create policy "Couple edits projects" on public.work_projects for update to authenticated
  using ((select public.couple_can_write(couple_id))) with check ((select public.couple_can_write(couple_id)));
create policy "Couple deletes projects" on public.work_projects for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

create policy "Couple reads tasks" on public.tasks for select to authenticated
  using ((select public.is_couple_member(couple_id)));
create policy "Married couples add tasks" on public.tasks for insert to authenticated
  with check ((select public.couple_can_write(couple_id)) and public.couple_stage(couple_id) = 'married'
              and created_by = (select auth.uid()) and public.in_couple(assignee_id, couple_id));
create policy "Couple edits tasks" on public.tasks for update to authenticated
  using ((select public.couple_can_write(couple_id)))
  with check ((select public.couple_can_write(couple_id)) and public.in_couple(assignee_id, couple_id));
create policy "Couple deletes tasks" on public.tasks for delete to authenticated
  using ((select public.couple_can_write(couple_id)));

revoke execute on function public.couple_today(uuid), public.couple_stage(uuid), public.partner_id(),
  public.tiptap_text(jsonb), public.in_couple(uuid, uuid) from public, anon;
grant execute on function public.couple_today(uuid), public.couple_stage(uuid), public.partner_id(),
  public.tiptap_text(jsonb), public.in_couple(uuid, uuid) to authenticated;
