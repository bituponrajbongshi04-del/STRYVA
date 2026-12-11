# STRYVA backend status

## Dedicated Supabase project
- Project: STRYVA
- Project ref: `voexmordxiodjlqjlbjc`
- Region: `ap-south-1` (Mumbai)
- Project status at provisioning: `ACTIVE_HEALTHY`
- API URL: `https://voexmordxiodjlqjlbjc.supabase.co`

The Vercel project `stryva-web` has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` configured for Production, Preview, and Development. The publishable key is not a secret; never add a Supabase secret/service-role key to a `NEXT_PUBLIC_*` variable.

## Database baseline
Migration: `supabase/migrations/20261211061500_initial_profiles_and_streams.sql`

- `public.profiles`: public profile fields only; authenticated users can insert/update/delete only their own row.
- `public.streams`: owner-managed stream metadata; public users can read only public streams in live or ended state.
- RLS is enabled on both tables.
- No stream is marked live automatically. A real streaming provider and verified ingest lifecycle are required before the app can claim a stream is live.

## Remaining integration setup
- Configure Google as an identity provider in Supabase Auth using a dedicated STRYVA OAuth client and the exact Supabase callback URL.
- Add the production site URL and approved redirect URLs in Supabase Auth.
- Gmail and YouTube must use separate, explicit consent flows; do not request those scopes during basic sign-in.
- Keep Google client secret, YouTube credentials, stream-provider keys, and any Supabase secret/service-role key server-side only.
- Streaming transport/provider, Gmail send flow, YouTube channel connection, and native Android streaming are not yet production-enabled.
