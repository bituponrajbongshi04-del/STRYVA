# STRYVA — Stream Beyond Limits

STRYVA is an independent creator streaming workspace. The goal is to bring channel connections, stream preparation, live operations and creator insights into one premium, reliable experience.

## Current status
**Working web foundation.** The responsive creator workspace, Supabase Google identity flow scaffold, authenticated profile API, owner-scoped stream draft CRUD, and browser camera preview/local WebM recording are implemented. Google sign-in still needs a dedicated Google OAuth client configured in Supabase. Gmail, YouTube broadcast management, audience analytics, and live media transport are not yet production-connected. The studio does not fake a live broadcast. UI status labels intentionally reflect that.

## Stack
- Next.js App Router + TypeScript + React
- Supabase Auth/Postgres planned for identity and application data
- Google OAuth with separate consent for sign-in, Gmail and YouTube scopes
- YouTube Data API / Live Streaming API for authorized channel workflows
- Dedicated media ingest/relay infrastructure for video
- Vercel for the web control plane

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. Environment values are intentionally blank. Never commit credentials.

## Security principles
- Separate identity sign-in from optional Gmail and YouTube feature grants.
- Keep OAuth refresh tokens server-side and encrypted; never expose them to browser JavaScript.
- Use least-privilege scopes, state/PKCE protections, explicit connect/disconnect and revocation handling.
- Enforce tenant ownership with database constraints and Row Level Security.
- Do not simulate live status or claim a broadcast is live without provider confirmation.
- Keep media transport separate from the web app runtime.

## Milestones
1. Foundation: design system, navigation, responsive creator workspace. (implemented)
2. Identity: Supabase schema/RLS, Google sign-in route, sessions, profile settings. (code implemented; Google provider configuration pending)
3. Stream workspace: authenticated draft creation, listing and deletion. (implemented)
4. Studio: browser camera/microphone preview and local WebM recording. (implemented; local only)
5. Integrations: secure YouTube and Gmail consent flows, token lifecycle and disconnect. (pending credentials and implementation)
6. Media: provider selection, ingest, monitoring, reconnect/recovery and Android native capture. (pending provider and Android device QA)
7. Growth: verified audience analytics, scheduling, creator utilities, notifications and admin tools. (partially implemented)

See [Product Architecture](docs/PRODUCT-ARCHITECTURE.md), [Google OAuth Setup](docs/GOOGLE-OAUTH-SETUP.md), [Backend Status](docs/STRYVA-BACKEND-STATUS.md), and [Release Checklist](docs/RELEASE-CHECKLIST.md).
