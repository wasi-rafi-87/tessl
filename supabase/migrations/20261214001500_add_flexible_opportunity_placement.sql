-- Flexible opportunity placement controls.
alter table public.opportunities
  add column if not exists is_featured boolean not null default false,
  add column if not exists show_on_homepage boolean not null default true,
  add column if not exists display_order integer not null default 1000;

alter table public.opportunities
  drop constraint if exists opportunities_display_order_range;
alter table public.opportunities
  add constraint opportunities_display_order_range
  check (display_order between 0 and 100000);

create index if not exists opportunities_home_placement_idx
  on public.opportunities (publication_status, show_on_homepage, is_featured desc, display_order asc, published_at desc);

comment on column public.opportunities.is_featured is
  'Admin-controlled feature flag; featured opportunities are sorted before standard records.';
comment on column public.opportunities.show_on_homepage is
  'Admin-controlled visibility on the homepage opportunity section.';
comment on column public.opportunities.display_order is
  'Admin-controlled placement order. Lower numbers appear earlier within a placement group.';
