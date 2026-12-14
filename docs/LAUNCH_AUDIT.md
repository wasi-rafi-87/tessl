# Opendora technical launch audit

**Audit date:** 14 December 2026  
**Application:** Vite, React, TypeScript, Supabase and Vercel  
**Production URL:** https://opendora.vercel.app

## Changes in this release

- Add an Opendora assessment menu directly under the clickable brand mark.
- Add four private, browser-only self-assessments: eligibility, skills readiness, application readiness and payment readiness.
- Add progress, one-question-at-a-time navigation, scoring, contextual next-step guidance and retake.
- Keep assessment responses out of Supabase. They are held only in component state and are not persisted.
- Add assessment calculation and rendered-screen tests covering the four entry points, answer gating, question navigation and hard eligibility stop conditions.
- Add failure handling for catalogue, opportunity, workspace, auth bootstrap, passport and contact requests.
- Add an admin operations inbox for business enquiries and privacy/data-rights requests, including status updates, response notes and an identity-verification guard before marking a privacy request completed.
- Restore the four source-linked first-release opportunity records and their evidence rows in the production database. All four remain marked **Needs rechecking**.
- Provision the verified Opendora owner profile as the initial administrator.
- Add missing foreign-key indexes to the production database and preserve their SQL migration in this repository.

## Database and access checks

- Supabase project status: ACTIVE_HEALTHY.
- All nine application tables have row-level security enabled.
- Public opportunity and article reads are limited to published rows.
- Saved opportunities, profiles and application records are owner-scoped.
- Public contact and data-rights forms permit inserts only with bounded required fields; their rows are readable and manageable only by an administrator.
- Administrative policies use the `private.is_admin()` helper in a non-exposed schema.
- Anonymous table privileges were tightened: public visitors can insert enquiries and data-rights requests but cannot directly select or update profiles, consent receipts, enquiries or data-rights requests. Authenticated users cannot insert their own consent receipts.
- Browser configuration contains the project URL and a publishable key only. No service-role key is configured in Vercel frontend variables.
- Production inventory: four source-linked opportunity records and four verification evidence records, each requiring rechecking.

## Remaining commercial launch gates

These cannot be honestly marked complete by a successful code build alone:

1. **Email verification and deliverability.** The current signup UI explicitly states that email ownership is not verified. Configure verified email confirmation, SMTP sender/domain authentication and recovery emails, then test sign-up, confirmation, resend, password reset and sign-in on the production domain.
2. **Legal review.** The Privacy Notice and Terms still identify themselves as first-version working drafts requiring Bangladesh-focused legal review, cross-border processing/transfer assessment, retention schedule and incident-response review.
3. **Auth hardening.** Supabase reports leaked-password protection disabled. Supabase documentation states this control is available on Pro and above. Enable it if the project plan supports it; otherwise document the plan limitation and use strong password rules and MFA where supported.
4. **Abuse controls.** Add and test rate limiting/CAPTCHA or another abuse-control mechanism for public contact and data-rights request endpoints before public campaigns.
5. **Operational procedures.** Confirm backups and a restore test, data export and deletion procedures, support response ownership and incident handling.
6. **Listing freshness.** Recheck each provider source, intake, country eligibility, assessment terms, pay unit, payout method and any deadlines before representing a record as currently actionable.
7. **Manual browser QA.** Test the live site on desktop and a real phone, including brand dropdown keyboard/outside-click behavior, all four assessment flows, signup and email callbacks, workspace persistence, admin publishing and contact forms. Vercel preview deployments are protected by SSO, so an external browser pass requires an authorized test session.

## Verification record

- Production Supabase database is reachable and ACTIVE_HEALTHY.
- RLS and policy definitions were inspected directly in Postgres.
- Rolled-back role-context transactions confirmed public form insert permissions, owner/admin recognition, and the absence of another user's saved items, applications and profile rows.
- Anonymous table grants were tightened and rechecked after the migration.
- Supabase security/performance/health advisors were run.
- Production Vercel environment variable names and scopes were inspected without decrypting credentials.
- Production Vercel deployment was READY and the canonical `opendora.vercel.app` alias mapped to it at the start of this audit.
- GitHub Actions passed lint, all Vitest tests (including rendered assessment flows), and the Vite production build on the assessment branch.
- Vercel built the latest assessment branch commit successfully and marked its preview deployment READY.
- The PR remains open against `opportunity-desk/launch-mvp`; the current public production alias still points to the earlier production deployment.
- A manual visual browser pass was not possible because preview deployments are protected by Vercel team SSO. The preview is available to an authorised team member.

## Release status

**Assessment and admin workflow implementation complete on the preview branch; not yet commercially launch-ready.** Production has not been switched to this branch. The remaining gates above require actual provider/domain/legal/operational configuration and an authorised visual browser pass.
