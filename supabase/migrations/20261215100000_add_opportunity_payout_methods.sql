alter table public.opportunities
  add column if not exists payout_methods text[] not null default '{}'::text[];

comment on column public.opportunities.payout_methods is
  'Payout methods explicitly confirmed for this opportunity. Empty means not confirmed; do not infer from a platform-wide policy.';
