# ZYVORYN Backend Status

## Implemented
- Dedicated Supabase project with profile and stream tables.
- Profile Row Level Security is private: each signed-in user can read and modify only their own profile.
- Stream draft CRUD is authenticated, owner-scoped and served with private no-store cache headers.
- Separate YouTube OAuth authorization-code + PKCE flow.
- YouTube channel metadata and available handle are saved automatically after consent.
- OAuth access/refresh tokens are encrypted at rest with AES-256-GCM using a server-only Vercel environment key.
- YouTube connection status and disconnect endpoint; disconnect requests Google token revocation and removes the local connection.
- YouTube channel totals (views, visible subscriber count and video count) are fetched server-side with automatic access-token refresh.
- Camera/microphone device selection, browser screen capture and local WebM recording are implemented in the web studio.
- Browser UI never receives OAuth tokens.

## Still requires account setup or provider integration
- Google Web OAuth Client ID/Secret must be configured in Vercel and the matching client enabled in Supabase.
- YouTube Data API v3 must be enabled and the exact callback URI registered.
- A real Google test account must complete channel connect/disconnect QA.
- The current YouTube grant is read-only for channel identity. Live broadcast creation/chat requires a separately reviewed scope expansion and provider testing.
- Gmail integration, live media ingest/relay, production audience analytics, notifications and Android native streaming remain pending.

## Security notes
- No service-role key is used by browser code.
- Do not expose OAuth secrets or encryption keys in a `NEXT_PUBLIC_*` variable.
- Do not mark a stream as live unless a real media/destination provider confirms it.
