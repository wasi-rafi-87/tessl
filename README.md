# The Opportunity Desk

A Bangladesh-first AI-work discovery, verification and application-management platform.

## Product direction

The Opportunity Desk helps people discover real AI-work opportunities, understand country eligibility and compensation conditions, and manage their applications. It links users to the original employer or platform. It does not promise employment, acceptance or income.

The visual direction is an original editorial interpretation of immersive product storytelling: oversized typography, warm orange/ink palette, large abstract opportunity artwork, scroll-led reveals, full-screen navigation, expandable information and horizontal related-content rails. Third-party brand assets, copy and proprietary artwork are not reused.

## Stack

- Vite + React + TypeScript
- Supabase Auth + PostgreSQL + Row Level Security
- GSAP / Lenis / Swiper for motion and carousels
- Vitest for unit tests
- GitHub Actions for build checks

## Local setup

1. Install Node.js 22 or newer.
2. Run npm install.
3. Copy .env.example to .env.local.
4. Add the Supabase project URL and public anon/publishable key.
5. Run the SQL migration in supabase/migrations/0001_initial_schema.sql using the Supabase SQL editor.
6. Run npm run dev.

Never place a Supabase service-role key in browser variables or commit credentials. Only VITE_ public values belong in the frontend, and those values are intentionally public.

## Supabase configuration

Required client variables: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.

The migration creates profiles, opportunities, articles, saved opportunities, application tracking, verification events and business enquiries. Row Level Security is enabled. Public visitors can read only published opportunities and articles. Users can access only their own profile, saved opportunities and applications. Administrator privileges are managed outside the public signup flow.

### Creating the first administrator

1. Create your own user account through the app.
2. In Supabase, open Authentication and copy your user UUID.
3. In the SQL editor, execute: update public.profiles set role = 'admin' where id = 'YOUR-AUTH-USER-UUID';

Only a project owner with database access should perform this step. The public application cannot grant admin privileges to itself.

## Data integrity

A listing is not considered verified merely because it exists. Published records must retain their source URL, application URL, country eligibility, compensation unit, verification state and last-checked timestamp. Expired or stale records must be reviewed or archived. Sample records must never be represented as real openings.

## Launch checklist

- [ ] Supabase project provisioned and migration applied
- [ ] Email authentication and confirmation settings tested
- [ ] First administrator provisioned securely
- [ ] Privacy, terms, contact and data deletion procedures reviewed
- [ ] Real opportunities independently checked and published
- [ ] Reporting, correction and recheck workflow tested
- [ ] Desktop/mobile and reduced-motion QA passed
- [ ] Production hosting and custom domain approved
- [ ] Backup and restore plan enabled before handling business-critical user data

The first month can be developed within free allowances, but free services have quotas and availability limitations. A public paid service should not rely on a free database without a backup and continuity plan.
