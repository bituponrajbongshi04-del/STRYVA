# Google sign-in setup for STRYVA

STRYVA uses Supabase Auth for the web identity session. Basic sign-in requests only Google identity scopes; Gmail and YouTube access are separate, optional integrations.

## 1. Create a dedicated Google OAuth client

1. Open [Google Cloud Console – OAuth clients](https://console.cloud.google.com/auth/clients).
2. Select a dedicated Google Cloud project for STRYVA (do not reuse StreamForge).
3. Configure the Google Auth Platform consent screen and add the account(s) you will use for testing as test users while the app is in Testing.
4. Create an OAuth Client ID with application type **Web application**.
5. Add this authorized JavaScript origin:
   - `https://stryva-web-ai-team-4d39.vercel.app`
   - `http://localhost:3000` (local development only)
6. Add this exact authorized redirect URI:
   - `https://voexmordxiodjlqjlbjc.supabase.co/auth/v1/callback`
7. Copy the Client ID and Client Secret. Treat the secret as confidential.

## 2. Enable Google in Supabase

1. Open [STRYVA Supabase Auth providers](https://supabase.com/dashboard/project/voexmordxiodjlqjlbjc/auth/providers).
2. Open Google and enable the provider.
3. Paste the Google Client ID and Client Secret.
4. Save the provider settings.

## 3. Set Supabase redirect allow-list

Open [STRYVA Supabase URL configuration](https://supabase.com/dashboard/project/voexmordxiodjlqjlbjc/auth/url-configuration).

- Site URL: `https://stryva-web-ai-team-4d39.vercel.app`
- Add Redirect URL: `https://stryva-web-ai-team-4d39.vercel.app/auth/callback`
- For local testing, also add `http://localhost:3000/auth/callback`.

Do not add a broad wildcard for all Vercel deployments to production unless there is a clear need.

## 4. Test

1. Open the STRYVA deployment.
2. Choose **Sign in**.
3. Complete Google consent.
4. Confirm the browser returns to STRYVA and the creator profile appears.
5. Create a stream draft, refresh the page, and confirm it remains in your account.
6. Sign out and confirm the private stream list is no longer visible.

## Permission boundaries

- Basic sign-in uses `openid email profile` only.
- Gmail sending and YouTube channel/live features must use separate consent flows.
- Never paste a Google Client Secret into chat, GitHub source files, a `NEXT_PUBLIC_*` variable, or browser storage.
- Keep OAuth secrets in the server-side provider configuration or Vercel encrypted environment variables.
- Google may require OAuth consent-screen verification before public launch. While in Testing, only configured test users can sign in.
