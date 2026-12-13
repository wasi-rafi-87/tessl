-- Opendora production index hardening.
-- These indexes support foreign-key joins and parent-row maintenance.
create index if not exists applications_opportunity_id_idx
  on public.applications (opportunity_id);
create index if not exists articles_created_by_idx
  on public.articles (created_by);
create index if not exists business_inquiries_user_id_idx
  on public.business_inquiries (user_id);
create index if not exists data_subject_requests_user_id_idx
  on public.data_subject_requests (user_id);
create index if not exists opportunities_created_by_idx
  on public.opportunities (created_by);
create index if not exists saved_opportunities_opportunity_id_idx
  on public.saved_opportunities (opportunity_id);
create index if not exists verification_events_reviewer_id_idx
  on public.verification_events (reviewer_id);
