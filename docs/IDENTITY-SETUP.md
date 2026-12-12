# Identity and Google sign-in setup

ZYVORYN uses Supabase Auth as the session authority. Google sign-in is deliberately limited to identity scopes: `openid email profile`. Gmail sending and YouTube channel access must be separate, optional authorization flows with their own consent, token storage and disconnect controls.

## Required project configuration

1. Create or select a dedicated Supabase project for ZYVORYN.
2. In Supabase Authentication → URL Configuration, set the production Site URL to the public ZYVORYN domain and add:
   - `https://YOUR-ZYVORYN-DOMAIN/auth/callback`
   - `https://YOUR-VERCEL-PREVIEW-DOMAIN/auth/callback` (only if preview sign-in is needed)
3. In Supabase Authentication → Providers → Google, enable Google and enter the OAuth client ID and secret from the ZYVORYN Google Cloud project.
4. In Google Cloud Console, configure the OAuth consent screen, authorized domain(s), and the exact redirect URI shown by Supabase for its Google provider. Do not use StreamForge's OAuth client.
5. Set Vercel environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the current Supabase publishable key)
6. Redeploy after adding environment variables.

## Implemented routes

- `GET /auth/google` starts Supabase Google OAuth using identity-only scopes.
- `GET /auth/callback` exchanges the authorization code for a Supabase session and rejects unsafe redirect targets.
- `GET /api/health` reports web readiness and whether public Supabase configuration exists. It never returns secrets.

## Security rules

- Never put Supabase secret/service-role keys in `NEXT_PUBLIC_*` variables.
- Never commit OAuth client secrets, API keys, refresh tokens, or service-role keys.
- Do not reuse the StreamForge OAuth client or redirect URIs.
- Do not request Gmail or YouTube scopes during ordinary sign-in.
- Gmail and YouTube connections must be separately consented, stored server-side, revocable, and scoped to the minimum permissions required.
- The OAuth callback is not considered production-ready until the Supabase provider and redirect URLs have been configured and a real sign-in has been tested.

## Current blocker

No ZYVORYN Supabase project credentials or Google Cloud OAuth credentials have been supplied/connected yet. The code is ready for configuration, but real sign-in cannot succeed until those external resources are provisioned and configured.
