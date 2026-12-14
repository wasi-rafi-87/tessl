drop function if exists public.get_admin_analytics();
create or replace view public.analytics_summary as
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
select n.event_name, coalesce(c.total_events,0) as total_events,
  coalesce(c.last_7_days,0) as last_7_days, v.unique_network_addresses_7d
from event_names n
left join event_counts c using(event_name)
cross join visitors v;
revoke all on public.analytics_summary from public, anon, authenticated;
grant select on public.analytics_summary to service_role;
