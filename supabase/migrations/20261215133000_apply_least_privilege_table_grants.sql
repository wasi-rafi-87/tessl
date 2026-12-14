-- Remove broad default grants and re-apply only the privileges required by the application.
revoke all privileges on all tables in schema public from anon, authenticated;

-- Public catalogue reads. RLS continues to expose published rows only.
grant select on public.opportunities, public.articles to anon, authenticated;

-- Member-owned workspace data. RLS scopes every row to auth.uid().
grant select, insert, update, delete on public.applications to authenticated;
grant select, insert, delete on public.saved_opportunities to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, country, languages, skills, experience, work_preferences)
  on public.profiles to authenticated;
grant select on public.consent_records to authenticated;
grant select on public.user_notifications to authenticated;
grant update (read_at) on public.user_notifications to authenticated;

-- Admin workflows remain available through existing admin-only RLS policies.
grant insert, update, delete on public.opportunities, public.articles to authenticated;
grant select, update, delete on public.business_inquiries, public.data_subject_requests to authenticated;
grant select, update, delete on public.consent_records to authenticated;
grant select, insert, update, delete on public.verification_events to authenticated;

-- Analytics events are written only by the trusted Edge Function.
revoke all privileges on public.analytics_events from anon, authenticated;
grant all privileges on public.analytics_events to service_role;
