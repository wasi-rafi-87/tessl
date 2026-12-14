create or replace function public.notify_eligible_users_for_opportunity()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  notice_type text;
begin
  if new.publication_status <> 'published' then return new; end if;
  if tg_op = 'INSERT' or old.publication_status <> 'published' then
    notice_type := 'new_opportunity';
  elsif old.title is distinct from new.title
     or old.summary is distinct from new.summary
     or old.description is distinct from new.description
     or old.deadline is distinct from new.deadline
     or old.eligible_countries is distinct from new.eligible_countries then
    notice_type := 'opportunity_updated';
  else return new;
  end if;

  insert into public.user_notifications(user_id, opportunity_id, notification_type, title, body)
  select p.id, new.id, notice_type,
    case when notice_type = 'new_opportunity' then 'A new opportunity may fit your profile' else 'An opportunity you may want to revisit has changed' end,
    left(new.organisation || ' · ' || new.title, 500)
  from public.profiles p
  where coalesce(nullif(p.country,''), p.work_preferences->'opportunity_fit'->>'country') = any(new.eligible_countries)
    and case
      when notice_type = 'new_opportunity' then coalesce((p.work_preferences->'notification_preferences'->>'new_opportunities')::boolean, true)
      else coalesce((p.work_preferences->'notification_preferences'->>'opportunity_updates')::boolean, true)
    end
  on conflict (user_id, opportunity_id, notification_type) do nothing;
  return new;
end;
$$;
