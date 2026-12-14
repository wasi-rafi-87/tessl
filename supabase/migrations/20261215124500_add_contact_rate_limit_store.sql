create table if not exists public.contact_rate_limits (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null,
  submitted_at timestamptz not null default now()
);
create index if not exists contact_rate_limits_ip_time_idx on public.contact_rate_limits(ip_hash, submitted_at desc);
alter table public.contact_rate_limits enable row level security;
revoke all on table public.contact_rate_limits from public, anon, authenticated;
grant all on table public.contact_rate_limits to service_role;
