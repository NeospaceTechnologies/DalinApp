-- 0003: notifications (the bell) and phone push. Run after 0002.
--
-- Written by triggers, always to the partner, never the person who acted.
-- Things guests do (RSVPs) notify both members. A love note's notification
-- stays hidden until the morning it's due.
--
-- Push: the server calls claim_pushes() with a secret that lives only here
-- (private.app_config) and in the app's environment (PUSH_SECRET). Read it with:
--   select value from private.app_config where key = 'push_secret';

create table if not exists private.app_config (
  key text primary key,
  value text not null
);
insert into private.app_config (key, value)
values ('push_secret', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid null references public.profiles (id) on delete set null,
  kind text not null,
  title text not null,
  body text not null default '',
  href text not null default '/app',
  -- What it's about; deleting that thing deletes its notifications.
  entry_id uuid null references public.entries (id) on delete cascade,
  note_id uuid null references public.notes (id) on delete cascade,
  book_id uuid null references public.books (id) on delete cascade,
  vision_id uuid null references public.visions (id) on delete cascade,
  task_id uuid null references public.tasks (id) on delete cascade,
  -- Anything else (wedding guests, milestones …): used only to merge repeats.
  ref_id uuid null,
  visible_from date not null,
  created_at timestamptz not null default now(),
  read_at timestamptz null,
  pushed_at timestamptz null
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unpushed_idx on public.notifications (visible_from) where pushed_at is null;

revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
alter table public.notifications enable row level security;

create policy "Recipients read their notifications once due" on public.notifications
  for select to authenticated
  using (recipient_id = (select auth.uid()) and visible_from <= public.couple_today(couple_id));
create policy "Recipients mark notifications read" on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
create policy "Recipients clear notifications" on public.notifications
  for delete to authenticated
  using (recipient_id = (select auth.uid()));

-- Devices ------------------------------------------------------------------------------

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  user_agent text null check (user_agent is null or length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
alter table public.push_subscriptions enable row level security;
create policy "People see their own devices" on public.push_subscriptions
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "People remove their own devices" on public.push_subscriptions
  for delete to authenticated using (profile_id = (select auth.uid()));

create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'not allowed';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (profile_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300));
end;
$$;

-- Writing notifications -------------------------------------------------------------------

/**
 * Notifies the signed-in person's partner (or p_recipient, who must be in the
 * same couple). With p_dedupe, an unread notice of the same kind about the same
 * thing from the last p_dedupe is refreshed instead of repeated.
 */
create function private.notify(
  p_kind text,
  p_title text,
  p_body text,
  p_href text,
  p_entry uuid default null,
  p_note uuid default null,
  p_book uuid default null,
  p_recipient uuid default null,
  p_visible date default null,
  p_dedupe interval default null,
  p_vision uuid default null,
  p_task uuid default null,
  p_ref uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  c uuid := public.my_couple_id();
  r uuid;
begin
  if actor is null or c is null then
    return;
  end if;
  for r in
    select profile_id from public.couple_members
    where couple_id = c and profile_id <> actor and (p_recipient is null or profile_id = p_recipient)
  loop
    if p_dedupe is not null then
      update public.notifications
        set title = left(p_title, 200), body = left(p_body, 300), created_at = now()
        where recipient_id = r and actor_id = actor and kind = p_kind and read_at is null
          and entry_id is not distinct from p_entry and note_id is not distinct from p_note
          and book_id is not distinct from p_book and vision_id is not distinct from p_vision
          and task_id is not distinct from p_task and ref_id is not distinct from p_ref
          and created_at > now() - p_dedupe;
      if found then
        continue;
      end if;
    end if;
    insert into public.notifications
      (couple_id, recipient_id, actor_id, kind, title, body, href, entry_id, note_id, book_id,
       vision_id, task_id, ref_id, visible_from)
    values
      (c, r, actor, p_kind, left(p_title, 200), left(p_body, 300), p_href, p_entry, p_note, p_book,
       p_vision, p_task, p_ref, coalesce(p_visible, public.couple_today(c)));
  end loop;
end;
$$;

/** Notifies both members of couple c about something a guest did (no actor). */
create function private.notify_couple(
  c uuid, p_kind text, p_title text, p_body text, p_href text, p_ref uuid default null,
  p_dedupe interval default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r uuid;
begin
  for r in select profile_id from public.couple_members where couple_id = c loop
    if p_dedupe is not null then
      update public.notifications
        set title = left(p_title, 200), body = left(p_body, 300), created_at = now()
        where recipient_id = r and actor_id is null and kind = p_kind and read_at is null
          and ref_id is not distinct from p_ref and created_at > now() - p_dedupe;
      if found then
        continue;
      end if;
    end if;
    insert into public.notifications (couple_id, recipient_id, kind, title, body, href, ref_id, visible_from)
    values (c, r, p_kind, left(p_title, 200), left(p_body, 300), p_href, p_ref, public.couple_today(c));
  end loop;
end;
$$;

create function private.actor_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select display_name from public.profiles where id = auth.uid()), 'Your partner');
$$;

create function private.snippet(t text, n int default 140)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when length(t) > n then rtrim(left(t, n - 1)) || '…' else coalesce(t, '') end;
$$;

-- Triggers --------------------------------------------------------------------------------

create function private.on_entry_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify('entry_created', private.actor_name() || ' wrote a new entry',
      new.title, '/app/entries/' || new.id, p_entry => new.id);
  elsif (old.title, old.body, old.entry_date, old.location, old.mood, old.category)
        is distinct from (new.title, new.body, new.entry_date, new.location, new.mood, new.category) then
    perform private.notify('entry_updated', private.actor_name() || ' edited an entry',
      new.title, '/app/entries/' || new.id, p_entry => new.id, p_dedupe => interval '1 hour');
  end if;
  return null;
end;
$$;
create trigger entries_notify after insert or update on public.entries
  for each row execute function private.on_entry_change();

create function private.on_comment_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := (select title from public.entries where id = new.entry_id);
begin
  perform private.notify('comment',
    private.actor_name() || ' commented on “' || private.snippet(t, 60) || '”',
    private.snippet(new.body), '/app/entries/' || new.entry_id || '#comments', p_entry => new.entry_id);
  return null;
end;
$$;
create trigger comments_notify after insert on public.comments
  for each row execute function private.on_comment_insert();

create function private.on_note_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify('note_received', private.actor_name() || ' left you a note',
      'Open Dalin to read it.', '/app#note-' || new.id,
      p_note => new.id, p_recipient => new.recipient_id, p_visible => new.deliver_on);
  elsif old.reply is null and new.reply is not null then
    perform private.notify('note_reply', private.actor_name() || ' replied to your note',
      private.snippet(new.reply), '/app', p_note => new.id, p_recipient => new.author_id);
  elsif old.deliver_on is distinct from new.deliver_on then
    update public.notifications set visible_from = new.deliver_on
      where note_id = new.id and kind = 'note_received' and pushed_at is null;
  end if;
  return null;
end;
$$;
create trigger notes_notify after insert or update on public.notes
  for each row execute function private.on_note_change();

create function private.on_book_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify('book_added', private.actor_name() || ' added a book to your bookshelf',
      new.title || ' by ' || new.author, '/app/books/' || new.id, p_book => new.id);
  elsif new.status = 'finished' and old.status is distinct from 'finished' then
    perform private.notify('book_finished',
      private.actor_name() || ' finished “' || private.snippet(new.title, 60) || '”',
      new.title || ' by ' || new.author, '/app/books/' || new.id, p_book => new.id);
  elsif (old.title, old.author, old.status, old.started_on, old.finished_on, old.buy_url, old.quote, old.reflection)
        is distinct from
        (new.title, new.author, new.status, new.started_on, new.finished_on, new.buy_url, new.quote, new.reflection) then
    perform private.notify('book_updated', private.actor_name() || ' updated a book',
      new.title, '/app/books/' || new.id, p_book => new.id, p_dedupe => interval '1 hour');
  end if;
  return null;
end;
$$;
create trigger books_notify after insert or update on public.books
  for each row execute function private.on_book_change();

create function private.on_book_note_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := (select title from public.books where id = new.book_id);
begin
  perform private.notify('book_note',
    private.actor_name() || ' wrote a reading note on “' || private.snippet(t, 60) || '”',
    private.snippet(coalesce(new.chapter || ': ', '') || new.body), '/app/books/' || new.book_id || '#notes',
    p_book => new.book_id);
  return null;
end;
$$;
create trigger book_notes_notify after insert on public.book_notes
  for each row execute function private.on_book_note_insert();

create function private.on_vision_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify('vision_added',
      private.actor_name() || case when new.owner_id is null then ' added a family vision' else ' added a vision' end,
      new.title, '/app/vision/' || new.id, p_vision => new.id);
  elsif new.status = 'achieved' and old.status is distinct from 'achieved' then
    perform private.notify('vision_achieved', private.actor_name() || ' marked a vision as achieved',
      new.title, '/app/vision/' || new.id, p_vision => new.id);
  elsif (old.title, old.area, old.owner_id, old.description, old.target_date, old.status, old.achieved_on, old.photo_id)
        is distinct from
        (new.title, new.area, new.owner_id, new.description, new.target_date, new.status, new.achieved_on, new.photo_id) then
    perform private.notify('vision_updated', private.actor_name() || ' updated a vision',
      new.title, '/app/vision/' || new.id, p_vision => new.id, p_dedupe => interval '1 hour');
  end if;
  return null;
end;
$$;
create trigger visions_notify after insert or update on public.visions
  for each row execute function private.on_vision_change();

create function private.on_task_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if new.assignee_id is not null and new.assignee_id <> actor
     and (tg_op = 'INSERT' or old.assignee_id is distinct from new.assignee_id) then
    perform private.notify('task_assigned', private.actor_name() || ' gave you a task',
      new.title, '/app/work/' || new.id, p_recipient => new.assignee_id, p_task => new.id);
  elsif tg_op = 'UPDATE' and new.status = 'done' and old.status is distinct from 'done'
        and (new.assignee_id is distinct from actor or new.created_by is distinct from actor) then
    perform private.notify('task_done', private.actor_name() || ' finished a task',
      new.title, '/app/work/' || new.id, p_task => new.id);
  end if;
  return null;
end;
$$;
create trigger tasks_notify after insert or update on public.tasks
  for each row execute function private.on_task_change();

/** The partner joining is news for the person who invited them. */
create function private.on_member_join()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role = 'partner' then
    perform private.notify('partner_joined', private.actor_name() || ' joined your space',
      'You can now write, plan and remember together.', '/app');
  end if;
  return null;
end;
$$;
create trigger couple_members_notify after insert on public.couple_members
  for each row execute function private.on_member_join();

-- Sending pushes --------------------------------------------------------------------------

create function public.claim_pushes(p_secret text)
returns table (notification_id uuid, title text, body text, href text, endpoint text, p256dh text, auth text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null
     or p_secret is distinct from (select value from private.app_config where key = 'push_secret') then
    raise exception 'not allowed';
  end if;
  return query
    with due as (
      update public.notifications n
        set pushed_at = now()
        where n.pushed_at is null
          and n.visible_from <= public.couple_today(n.couple_id)
          and n.visible_from > public.couple_today(n.couple_id) - 3
          -- Scheduled ones (notes for a chosen morning) wait until 07:00 in the couple's time zone;
          -- everything else goes straight away.
          and (n.created_at::date >= n.visible_from
               or extract(hour from now() at time zone
                          (select c.time_zone from public.couples c where c.id = n.couple_id)) >= 7)
        returning n.id, n.recipient_id, n.title, n.body, n.href
    )
    select due.id, due.title, due.body, due.href, s.endpoint, s.p256dh, s.auth
    from due join public.push_subscriptions s on s.profile_id = due.recipient_id;
end;
$$;

create function public.drop_push_subscriptions(p_secret text, p_endpoints text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null
     or p_secret is distinct from (select value from private.app_config where key = 'push_secret') then
    raise exception 'not allowed';
  end if;
  delete from public.push_subscriptions where endpoint = any (p_endpoints);
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text),
  public.claim_pushes(text), public.drop_push_subscriptions(text, text[]) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.claim_pushes(text), public.drop_push_subscriptions(text, text[])
  to anon, authenticated;
