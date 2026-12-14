alter table public.analytics_events drop constraint if exists analytics_events_event_name_check;
alter table public.analytics_events add constraint analytics_events_event_name_check
  check (event_name in ('page_view','opportunity_view','apply_click','signup_started','signup_completed','assessment_completed'));

create or replace function public.get_admin_analytics()
returns table(event_name text, total_events bigint, last_7_days bigint, unique_network_addresses_7d bigint)
language sql
security definer
set search_path = public, auth
as $$
  with event_names(event_name) as (
    values ('page_view'),('opportunity_view'),('apply_click'),('signup_started'),('signup_completed'),('assessment_completed')
  ),
  event_counts as (
    select e.event_name, count(*) as total_events,
      count(*) filter (where e.created_at >= now() - interval '7 days') as last_7_days
    from public.analytics_events e
    group by e.event_name
  ),
  visitors as (
    select count(distinct ip_hash) as unique_network_addresses_7d
    from public.analytics_events
    where created_at >= now() - interval '7 days'
  )
  select n.event_name, coalesce(c.total_events,0), coalesce(c.last_7_days,0), v.unique_network_addresses_7d
  from event_names n
  left join event_counts c using(event_name)
  cross join visitors v
  where exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
  order by n.event_name;
$$;
revoke all on function public.get_admin_analytics() from public, anon;
grant execute on function public.get_admin_analytics() to authenticated;
