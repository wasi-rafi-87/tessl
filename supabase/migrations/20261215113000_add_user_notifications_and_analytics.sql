create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (event_name in ('page_view','opportunity_view','apply_click','signup_started','assessment_completed')),
  path text not null check (char_length(path) <= 300),
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_created_at_idx on public.analytics_events(created_at desc);
create index if not exists analytics_events_event_created_idx on public.analytics_events(event_name, created_at desc);
create index if not exists analytics_events_ip_created_idx on public.analytics_events(ip_hash, created_at desc);
alter table public.analytics_events enable row level security;
revoke all on table public.analytics_events from anon, authenticated;
grant all on table public.analytics_events to service_role;

create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete cascade,
  notification_type text not null check (notification_type in ('new_opportunity','opportunity_updated')),
  title text not null check (char_length(title) <= 180),
  body text not null check (char_length(body) <= 500),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, opportunity_id, notification_type)
);
create index if not exists user_notifications_user_created_idx on public.user_notifications(user_id, created_at desc);
alter table public.user_notifications enable row level security;
revoke all on table public.user_notifications from anon;
grant select, update on table public.user_notifications to authenticated;
drop policy if exists "Users can read their own notifications" on public.user_notifications;
create policy "Users can read their own notifications" on public.user_notifications
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can mark their own notifications read" on public.user_notifications;
create policy "Users can mark their own notifications read" on public.user_notifications
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.notify_eligible_users_for_opportunity()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  notice_type text;
begin
  if new.publication_status <> 'published' then
    return new;
  end if;

  if tg_op = 'INSERT' or old.publication_status <> 'published' then
    notice_type := 'new_opportunity';
  elsif old.title is distinct from new.title
     or old.summary is distinct from new.summary
     or old.description is distinct from new.description
     or old.deadline is distinct from new.deadline
     or old.eligible_countries is distinct from new.eligible_countries then
    notice_type := 'opportunity_updated';
  else
    return new;
  end if;

  insert into public.user_notifications(user_id, opportunity_id, notification_type, title, body)
  select p.id, new.id, notice_type,
    case when notice_type = 'new_opportunity' then 'A new opportunity may fit your profile' else 'An opportunity you may want to revisit has changed' end,
    left(new.organisation || ' · ' || new.title, 500)
  from public.profiles p
  where p.country = any(new.eligible_countries)
    and case
      when notice_type = 'new_opportunity' then coalesce((p.work_preferences->'notification_preferences'->>'new_opportunities')::boolean, true)
      else coalesce((p.work_preferences->'notification_preferences'->>'opportunity_updates')::boolean, true)
    end
  on conflict (user_id, opportunity_id, notification_type) do nothing;

  return new;
end;
$$;

drop trigger if exists opportunities_notify_users on public.opportunities;
create trigger opportunities_notify_users
after insert or update of publication_status, title, summary, description, deadline, eligible_countries
on public.opportunities
for each row execute function public.notify_eligible_users_for_opportunity();

revoke all on function public.notify_eligible_users_for_opportunity() from public, anon, authenticated;
