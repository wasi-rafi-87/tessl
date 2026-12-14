-- Tighten direct table grants. RLS remains enabled, but anon should receive
-- only the privileges needed to submit public forms, not broad table grants.
revoke all privileges on table public.profiles from anon;
revoke all privileges on table public.business_inquiries from anon;
revoke all privileges on table public.data_subject_requests from anon;
revoke all privileges on table public.consent_records from anon;

grant select on table public.profiles to authenticated;
revoke all privileges on table public.business_inquiries from authenticated;
grant insert, select, update, delete on table public.business_inquiries to authenticated;
grant insert on table public.business_inquiries to anon;

revoke all privileges on table public.data_subject_requests from authenticated;
grant insert, select, update, delete on table public.data_subject_requests to authenticated;
grant insert on table public.data_subject_requests to anon;

revoke insert on table public.consent_records from authenticated;
grant select, update, delete on table public.consent_records to authenticated;
