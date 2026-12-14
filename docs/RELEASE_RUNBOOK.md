# Opendora release and recovery runbook

## Release checks

1. Confirm the target Git commit is the intended release commit.
2. Require the GitHub Actions checks to pass: TypeScript lint, Vitest tests and production Vite build.
3. Confirm all required Supabase migrations are applied before releasing the client bundle.
4. Confirm the required Edge Functions are active: `delete-account`, `track-event`, `analytics-summary` and `submit-contact`.
5. Create a Vercel production deployment and wait for the deployment state to become `READY`.
6. Confirm the canonical alias `opendora.vercel.app` is assigned to that deployment.
7. Smoke-test the homepage, opportunity index, opportunity detail, fit assessment, sign-in, password recovery, passport, workspace, contact and admin routes.
8. Review Vercel runtime errors and Supabase security warnings after release.

## Current known production baseline

- Project: `opendora`
- Canonical domain: `https://opendora.vercel.app`
- Last verified READY deployment: `dpl_3Ah66UiTweNwL5ax8s29j4wnyLDv`
- Last verified production source commit: `3377b4bb55676fe84774e56d9817a0a23fea1563`

The newer feature branch is not considered production until its deployment is independently verified as READY and the canonical domain points to it.

## Vercel rollback

1. Open the Opendora project in Vercel and open Deployments.
2. Identify the last known-good deployment by commit SHA and READY state.
3. Use Vercel's Promote / Rollback control for that deployment.
4. Verify `opendora.vercel.app` resolves to the restored deployment.
5. Smoke-test sign-in, opportunity listing and detail, workspace and admin.
6. Record the failed deployment ID, commit SHA and runtime/build error before attempting another release.

Do not delete the failed deployment or its logs during incident review.

## Database recovery

- Do not roll back production data with destructive SQL as a first response.
- Prefer a forward-fix migration for schema or data defects.
- Take/confirm a database backup before any destructive repair.
- Test the forward fix against a safe copy or isolated environment where available.
- Verify row-level security and function permissions again after the repair.

## Hosting-plan gate

- Vercel Hobby is restricted to personal or non-commercial use under Vercel's current Terms of Service. Do not use this plan for a commercial Opendora launch. Confirm an eligible commercial plan or move to a host whose terms permit the intended use before public commercial release.

## Incident notes

- Vercel deployment API may enforce daily deployment limits. If it rejects a deployment, keep the current READY deployment live and retry only after the provider's stated reset window. Do not claim that source changes are live until deployment metadata confirms it.
- Physical iOS/Android and cross-browser interaction testing must be recorded separately; a successful build is not a substitute for device QA.
