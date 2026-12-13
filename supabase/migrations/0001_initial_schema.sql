-- Supabase Data API exposure note:
-- Supabase projects may require explicitly exposing public tables in
-- Dashboard > Integrations > Data API. Grants define role privileges; RLS
-- defines row-level access. Never expose service_role or secret keys in a browser.
-- Opendora: initial schema and row-level security.
-- Apply through the Supabase SQL editor. Never expose the service-role key to the browser.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (consent_type in ('privacy_notice','terms')),
  version text not null,
  accepted_at timestamptz not null,
  source text not null default 'signup',
  created_at timestamptz not null default now(),
  unique(user_id, consent_type, version)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  country text not null default '' check (char_length(country) <= 80),
  languages text[] not null default '{}',
  skills text[] not null default '{}',
  experience text not null default '',
  work_preferences jsonb not null default '{}'::jsonb,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name',''))
  on conflict (id) do nothing;

  if coalesce(new.raw_user_meta_data ->> 'privacy_notice_version','') <> ''
     and coalesce(new.raw_user_meta_data ->> 'privacy_consent_at','') <> '' then
    insert into public.consent_records (user_id, consent_type, version, accepted_at)
    values (new.id, 'privacy_notice', new.raw_user_meta_data ->> 'privacy_notice_version',
            now())
    on conflict (user_id, consent_type, version) do nothing;
  end if;

  if coalesce(new.raw_user_meta_data ->> 'terms_version','') <> ''
     and coalesce(new.raw_user_meta_data ->> 'terms_accepted_at','') <> '' then
    insert into public.consent_records (user_id, consent_type, version, accepted_at)
    values (new.id, 'terms', new.raw_user_meta_data ->> 'terms_version',
            now())
    on conflict (user_id, consent_type, version) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 4 and 180),
  organisation text not null check (char_length(organisation) between 2 and 180),
  category text not null,
  work_type text not null default 'Not stated',
  arrangement text not null default 'Not stated',
  summary text not null default '',
  description text not null default '',
  region text not null default 'Not stated',
  eligible_countries text[] not null default '{}',
  excluded_countries text[] not null default '{}',
  skills text[] not null default '{}',
  compensation_min numeric,
  compensation_max numeric,
  currency text,
  payment_unit text,
  deadline date,
  source_url text not null,
  application_url text,
  verification_status text not null default 'unconfirmed'
    check (verification_status in ('verified','needs_recheck','unconfirmed')),
  publication_status text not null default 'draft'
    check (publication_status in ('draft','published','archived')),
  last_verified_at timestamptz,
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (compensation_min is null or compensation_min >= 0),
  check (compensation_max is null or compensation_max >= 0),
  check (compensation_min is null or compensation_max is null or compensation_max >= compensation_min)
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 4 and 180),
  category text not null,
  excerpt text not null default '',
  body text not null default '',
  source_references jsonb not null default '[]'::jsonb,
  publication_status text not null default 'draft'
    check (publication_status in ('draft','published','archived')),
  published_at timestamptz,
  reviewed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, opportunity_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  status text not null default 'interested'
    check (status in ('interested','preparing','applied','assessment','interview','accepted','rejected','closed')),
  notes text not null default '' check (char_length(notes) <= 5000),
  applied_at timestamptz,
  next_follow_up date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, opportunity_id)
);

create table if not exists public.verification_events (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  reviewer_id uuid references public.profiles(id) on delete set null,
  result text not null check (result in ('verified','needs_recheck','unconfirmed')),
  checks jsonb not null default '{}'::jsonb,
  evidence_notes text not null default '',
  evidence_url text,
  reviewed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.business_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null default auth.uid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 254),
  organisation text not null default '' check (char_length(organisation) <= 160),
  inquiry_type text not null default 'partnership',
  message text not null check (char_length(message) between 20 and 3000),
  status text not null default 'new' check (status in ('new','in_review','responded','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.data_subject_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  requester_name text not null check (char_length(requester_name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 254),
  request_type text not null check (request_type in ('access','portability','correction','withdraw_consent','deletion')),
  message text not null check (char_length(message) between 20 and 3000),
  status text not null default 'new' check (status in ('new','in_review','completed','declined')),
  response_notes text not null default '',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists opportunities_status_published_idx on public.opportunities(publication_status, published_at desc);
create index if not exists opportunities_category_idx on public.opportunities(category);
create index if not exists applications_user_updated_idx on public.applications(user_id, updated_at desc);
create index if not exists saved_opportunities_user_idx on public.saved_opportunities(user_id, created_at desc);
create index if not exists verification_events_opportunity_idx on public.verification_events(opportunity_id, reviewed_at desc);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
drop trigger if exists opportunities_updated_at on public.opportunities;
create trigger opportunities_updated_at before update on public.opportunities for each row execute procedure public.set_updated_at();
drop trigger if exists articles_updated_at on public.articles;
create trigger articles_updated_at before update on public.articles for each row execute procedure public.set_updated_at();
drop trigger if exists applications_updated_at on public.applications;
create trigger applications_updated_at before update on public.applications for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.consent_records enable row level security;
alter table public.data_subject_requests enable row level security;
alter table public.opportunities enable row level security;
alter table public.articles enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.verification_events enable row level security;
alter table public.business_inquiries enable row level security;

-- Consent receipts: users may view their own receipts; only the signup trigger writes them.
drop policy if exists "consent_records_select_own" on public.consent_records;
create policy "consent_records_select_own" on public.consent_records for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "consent_records_admin_all" on public.consent_records;
create policy "consent_records_admin_all" on public.consent_records for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Data-rights requests: visitors may submit requests; only admins may read or process them.
drop policy if exists "data_requests_public_insert" on public.data_subject_requests;
create policy "data_requests_public_insert" on public.data_subject_requests for insert to anon, authenticated with check (
  (user_id is null or user_id = auth.uid()) and
  char_length(trim(requester_name)) >= 2 and
  char_length(trim(email)) >= 5 and
  char_length(trim(message)) >= 20
);
drop policy if exists "data_requests_admin_all" on public.data_subject_requests;
create policy "data_requests_admin_all" on public.data_subject_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profiles: authenticated users can read and update only their own safe fields.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (full_name,country,languages,skills,experience,work_preferences) on public.profiles to authenticated;

-- Opportunities: only published records are visible publicly; admins manage all records.
drop policy if exists "opportunities_public_read" on public.opportunities;
create policy "opportunities_public_read" on public.opportunities for select to anon, authenticated using (publication_status = 'published' or public.is_admin());

drop policy if exists "opportunities_admin_all" on public.opportunities;
create policy "opportunities_admin_all" on public.opportunities for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Articles: only published articles are public.
drop policy if exists "articles_public_read" on public.articles;
create policy "articles_public_read" on public.articles for select to anon, authenticated using (publication_status = 'published' or public.is_admin());

drop policy if exists "articles_admin_all" on public.articles;
create policy "articles_admin_all" on public.articles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Saved opportunities: a person can only manage their own saved records.
drop policy if exists "saved_select_own" on public.saved_opportunities;
create policy "saved_select_own" on public.saved_opportunities for select to authenticated using (user_id = auth.uid());
drop policy if exists "saved_insert_own" on public.saved_opportunities;
create policy "saved_insert_own" on public.saved_opportunities for insert to authenticated with check (
  user_id = auth.uid() and exists (
    select 1 from public.opportunities o
    where o.id = opportunity_id and o.publication_status = 'published'
  )
);
drop policy if exists "saved_delete_own" on public.saved_opportunities;
create policy "saved_delete_own" on public.saved_opportunities for delete to authenticated using (user_id = auth.uid());

-- Application tracker: private to its owner.
drop policy if exists "applications_select_own" on public.applications;
create policy "applications_select_own" on public.applications for select to authenticated using (user_id = auth.uid());
drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own" on public.applications for insert to authenticated with check (
  user_id = auth.uid() and exists (
    select 1 from public.opportunities o
    where o.id = opportunity_id and o.publication_status = 'published'
  )
);
drop policy if exists "applications_update_own" on public.applications;
create policy "applications_update_own" on public.applications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "applications_delete_own" on public.applications;
create policy "applications_delete_own" on public.applications for delete to authenticated using (user_id = auth.uid());

-- Verification evidence is private to authorised administrators.
drop policy if exists "verification_admin_all" on public.verification_events;
create policy "verification_admin_all" on public.verification_events for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public enquiries may be submitted, but can only be read/managed by administrators.
drop policy if exists "inquiries_public_insert" on public.business_inquiries;
create policy "inquiries_public_insert" on public.business_inquiries for insert to anon, authenticated with check (
  (user_id is null or user_id = auth.uid()) and
  char_length(trim(name)) >= 2 and
  char_length(trim(email)) >= 5 and
  char_length(trim(message)) >= 20
);
drop policy if exists "inquiries_admin_all" on public.business_inquiries;
create policy "inquiries_admin_all" on public.business_inquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.opportunities, public.articles to anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.consent_records to authenticated;
grant insert on public.data_subject_requests to anon, authenticated;
grant select, update on public.data_subject_requests to authenticated;
grant select, insert, delete on public.saved_opportunities to authenticated;
grant insert, update, delete on public.opportunities, public.articles to authenticated;
grant select, insert, update, delete on public.applications to authenticated;
grant insert on public.business_inquiries to anon, authenticated;
grant select, update, delete on public.business_inquiries to authenticated;
grant select, insert, update, delete on public.verification_events to authenticated;
grant select, insert, update, delete on public.consent_records to authenticated;
grant select, insert, update, delete on public.data_subject_requests to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
