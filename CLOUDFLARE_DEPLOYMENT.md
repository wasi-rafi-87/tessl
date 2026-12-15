# Opendora: Cloudflare deployment

Opendora is a Vite/React single-page application. It deploys as Cloudflare Workers Static Assets; Supabase remains the managed authentication, PostgreSQL and serverless-function backend.

## Cloudflare account setup

1. Sign in to Cloudflare and open **Workers & Pages**.
2. Enable the account's `workers.dev` subdomain if Cloudflare asks for one.
3. Open **Manage Account > Account API Tokens** and create an API token using Cloudflare's **Edit Cloudflare Workers** template, scoped to this Cloudflare account. Cloudflare documents this as the recommended Wrangler CI token. Do not use the Global API Key.
4. Copy the Cloudflare **Account ID** from the account overview.
5. In GitHub, open **wasi-rafi-87/tessl > Settings > Secrets and variables > Actions**. Add these repository secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`

Never commit or paste the API token into source files, issues or chat.

## Deployment behavior

The workflow `.github/workflows/cloudflare-workers.yml` runs lint, tests and the Vite production build before deploying.

- `opendora-launch-staging` deploys the test build as Worker `opendora-preview`.
- `feature/opendora-assessments-launch-audit` deploys production as Worker `opendora`.

The resulting hostnames follow this format after the first successful deployment:

- Production: `https://opendora.<your-workers-subdomain>.workers.dev`
- Preview: `https://opendora-preview.<your-workers-subdomain>.workers.dev`

The actual account subdomain is assigned by Cloudflare and cannot be inferred from this repository.

## Supabase Auth redirect allow-list

In the Supabase dashboard, open **Authentication > URL Configuration**. Add the production URL and the preview URL as allowed redirect URLs:

- `https://opendora.<your-workers-subdomain>.workers.dev/**`
- `https://opendora-preview.<your-workers-subdomain>.workers.dev/**`

Keep the production Site URL set to the production hostname. This is required for confirmation and password-reset links to return to the Cloudflare site. The app already constructs its callback URL from the current browser origin.

## Important operational notes

- The frontend uses only the Supabase project URL and publishable key. No service-role secret is shipped to the browser.
- The database, Auth and Edge Functions remain in Supabase; Cloudflare hosts the frontend assets. This avoids duplicating the backend or migrating customer data.
- Worker static asset requests are free under Cloudflare's Workers pricing. The Free Workers plan has a 100,000-request-per-day limit for Worker invocations, plus a 10 ms CPU limit for executed Worker code. Static asset requests do not consume that Worker invocation quota. Review current limits before adding server-side Worker routes.
- The free tier does not provide the same uptime/support commitments as a paid business plan. Do not treat it as an SLA-backed, business-critical hosting commitment.
- Add a custom domain after the account is connected and the domain is available. Update the Supabase Auth redirect allow-list and the CORS allow-list in Supabase Edge Functions when the final domain is selected.

## Current launch dependencies observed in the connected Supabase project

The linked project `opendora-prod` is currently on the Supabase Free organization plan. The database and four Edge Functions are active, but the Free project can be paused after a week of low activity. Supabase pricing currently positions Free for passion projects and simple websites. For a user-facing service that people must be able to rely on, move the organization to an appropriate paid production plan and enable the included backup/retention features.

Supabase Auth's default email sender is not production-ready: it only sends to team-member addresses and is limited to two emails per hour. Configure a custom SMTP provider (for example Resend, Postmark, AWS SES, SendGrid or Brevo), verify the sending domain with SPF/DKIM/DMARC, keep email confirmations enabled, and test signup confirmation and password recovery before inviting users.

Enable leaked-password protection in Supabase Auth password security settings. The current security advisor reported this control as disabled.

Before public release, configure the exact Cloudflare `workers.dev` production and preview hostnames in Supabase Authentication > URL Configuration. Set the production hostname as the Site URL. The four production Edge Functions have already been updated to accept the Opendora `workers.dev` hostnames, while retaining the prior Vercel origin for rollback.

## Current verified state (2026-12-15)

- GitHub Actions dependency installation, TypeScript lint, automated tests and the Vite production build succeeded on the staging branch.
- The deployment job then stopped at the credential preflight because `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are not configured as repository Actions secrets.
- Therefore, no Cloudflare Worker deployment or hostname has been created yet. Do not treat the hostname examples above as live URLs.
- Supabase production project: `ndsbjkxwybknujhnnwxw`; current project status is `ACTIVE_HEALTHY`; organization plan is Free.
- The app currently has six published opportunity records. Three are marked `needs_recheck`; the other three are marked `verified`. Recheck source pages and country eligibility before promoting the public launch. A talent-pool record is not an active vacancy and must remain described as a talent pool.
