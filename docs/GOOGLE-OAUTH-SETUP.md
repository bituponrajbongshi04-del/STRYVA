# Google sign-in setup for ZYVORYN

ZYVORYN uses Supabase Auth for the web identity session. Basic sign-in requests only Google identity scopes; Gmail and YouTube access are separate, optional integrations.

## 1. Create a dedicated Google OAuth client

1. Open [Google Cloud Console – OAuth clients](https://console.cloud.google.com/auth/clients).
2. Select a dedicated Google Cloud project for ZYVORYN (do not reuse StreamForge).
3. Configure the Google Auth Platform consent screen and add the account(s) you will use for testing as test users while the app is in Testing.
4. Create an OAuth Client ID with application type **Web application**.
5. Add this authorized JavaScript origin:
   - `https://zyvoryn-web.vercel.app`
   - `http://localhost:3000` (local development only)
6. Add these exact authorized redirect URIs:
   - `https://voexmordxiodjlqjlbjc.supabase.co/auth/v1/callback` (Supabase sign-in)
   - `https://zyvoryn-web.vercel.app/api/integrations/youtube/callback` (separate YouTube channel consent)
7. In Google Cloud, enable **YouTube Data API v3** for this project.
8. Copy the Client ID and Client Secret. Treat the secret as confidential.

## 2. Enable Google in Supabase

1. Open [ZYVORYN Supabase Auth providers](https://supabase.com/dashboard/project/voexmordxiodjlqjlbjc/auth/providers).
2. Open Google and enable the provider.
3. Paste the Google Client ID and Client Secret.
4. Save the provider settings.

## 3. Set Supabase redirect allow-list

Open [ZYVORYN Supabase URL configuration](https://supabase.com/dashboard/project/voexmordxiodjlqjlbjc/auth/url-configuration).

- Site URL: `https://zyvoryn-web.vercel.app`
- Add Redirect URL: `https://zyvoryn-web.vercel.app/auth/callback`
- For local testing, also add `http://localhost:3000/auth/callback`.

Do not add a broad wildcard for all Vercel deployments to production unless there is a clear need.

## 4. Configure the server-side YouTube connection

In Vercel → `zyvoryn-web` → Settings → Environment Variables, add these for Production:

- `ZYVORYN_SITE_URL` = `https://zyvoryn-web.vercel.app`
- `GOOGLE_CLIENT_ID` = the same Web OAuth Client ID used in Supabase
- `GOOGLE_CLIENT_SECRET` = the same Web OAuth Client Secret (server-side only)
- `YOUTUBE_TOKEN_ENCRYPTION_KEY` = a fresh 32-byte hex key generated securely, for example with `openssl rand -hex 32`

Never put the encryption key or client secret in a `NEXT_PUBLIC_*` variable or commit them to GitHub. After saving the variables, redeploy `zyvoryn-web`.

## 5. Test

1. Open the ZYVORYN deployment.
2. Choose **Sign in**.
3. Complete Google consent.
4. Confirm the browser returns to ZYVORYN and the creator profile appears.
5. Create a stream draft, refresh the page, and confirm it remains in your account.
6. Sign out and confirm the private stream list is no longer visible.
7. In Integrations, connect YouTube and approve the requested read-only channel permission.
8. Confirm the channel title and available `@handle` appear in Account settings, then disconnect and confirm the connection is removed.

## Permission boundaries

- Basic sign-in uses `openid email profile` only.
- Gmail sending and YouTube channel/live features must use separate consent flows.
- The current YouTube connection requests read-only channel access to retrieve the authorized channel identity. Live broadcast controls require an additional, explicit scope expansion before those controls are enabled.
- Never paste a Google Client Secret into chat, GitHub source files, a `NEXT_PUBLIC_*` variable, or browser storage.
- Keep OAuth secrets in the server-side provider configuration or Vercel encrypted environment variables.
- Google may require OAuth consent-screen verification before public launch. While in Testing, only configured test users can sign in.
