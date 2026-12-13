-- Move the administrator predicate out of the exposed public API schema.
create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- Consent receipts.
drop policy if exists "consent_records_select_own" on public.consent_records;
drop policy if exists "consent_records_admin_all" on public.consent_records;
create policy "consent_records_select_own"
  on public.consent_records for select to authenticated
  using (user_id = auth.uid() or private.is_admin());
create policy "consent_records_admin_all"
  on public.consent_records for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- Data subject requests: public insert only, administrator review.
drop policy if exists "data_requests_public_insert" on public.data_subject_requests;
drop policy if exists "data_requests_admin_all" on public.data_subject_requests;
create policy "data_requests_public_insert"
  on public.data_subject_requests for insert to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and char_length(trim(requester_name)) >= 2
    and char_length(trim(email)) >= 5
    and char_length(trim(message)) >= 20
  );
create policy "data_requests_admin_all"
  on public.data_subject_requests for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- Profiles.
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (id = auth.uid() or private.is_admin());
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Published opportunities and admin management.
drop policy if exists "opportunities_public_read" on public.opportunities;
drop policy if exists "opportunities_admin_all" on public.opportunities;
create policy "opportunities_public_read"
  on public.opportunities for select to anon, authenticated
  using (publication_status = 'published' or private.is_admin());
create policy "opportunities_admin_all"
  on public.opportunities for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- Published articles and admin management.
drop policy if exists "articles_public_read" on public.articles;
drop policy if exists "articles_admin_all" on public.articles;
create policy "articles_public_read"
  on public.articles for select to anon, authenticated
  using (publication_status = 'published' or private.is_admin());
create policy "articles_admin_all"
  on public.articles for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- User-owned saved opportunities and application tracking.
drop policy if exists "saved_select_own" on public.saved_opportunities;
drop policy if exists "saved_insert_own" on public.saved_opportunities;
drop policy if exists "saved_delete_own" on public.saved_opportunities;
create policy "saved_select_own"
  on public.saved_opportunities for select to authenticated
  using (user_id = auth.uid());
create policy "saved_insert_own"
  on public.saved_opportunities for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.opportunities o
      where o.id = opportunity_id and o.publication_status = 'published'
    )
  );
create policy "saved_delete_own"
  on public.saved_opportunities for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "applications_select_own" on public.applications;
drop policy if exists "applications_insert_own" on public.applications;
drop policy if exists "applications_update_own" on public.applications;
drop policy if exists "applications_delete_own" on public.applications;
create policy "applications_select_own"
  on public.applications for select to authenticated
  using (user_id = auth.uid());
create policy "applications_insert_own"
  on public.applications for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.opportunities o
      where o.id = opportunity_id and o.publication_status = 'published'
    )
  );
create policy "applications_update_own"
  on public.applications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "applications_delete_own"
  on public.applications for delete to authenticated
  using (user_id = auth.uid());

-- Verification evidence is administrator-only.
drop policy if exists "verification_admin_all" on public.verification_events;
create policy "verification_admin_all"
  on public.verification_events for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

-- Public enquiry insertion; administrator-only review.
drop policy if exists "inquiries_public_insert" on public.business_inquiries;
drop policy if exists "inquiries_admin_all" on public.business_inquiries;
create policy "inquiries_public_insert"
  on public.business_inquiries for insert to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and char_length(trim(name)) >= 2
    and char_length(trim(email)) >= 5
    and char_length(trim(message)) >= 20
  );
create policy "inquiries_admin_all"
  on public.business_inquiries for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop function if exists public.is_admin();
