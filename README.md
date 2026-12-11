# STRYVA — Stream Beyond Limits

STRYVA is an independent creator streaming workspace. The goal is to bring channel connections, stream preparation, live operations and creator insights into one premium, reliable experience.

## Current status
**Phase 0 — foundation and workspace UI.** The responsive Next.js workspace shell is committed. Authentication, Google/Gmail authorization, YouTube APIs, persistent user data and live media transport are not yet connected. UI status labels intentionally reflect that.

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
1. Foundation: design system, navigation, responsive creator workspace.
2. Identity: Supabase schema/RLS, Google sign-in, sessions, account settings.
3. Integrations: secure YouTube and Gmail consent flows, token lifecycle and disconnect.
4. Studio: real stream configuration, encoder/device checks, destination lifecycle.
5. Media: provider selection, ingest, monitoring, reconnect/recovery and real-device QA.
6. Growth: analytics, scheduling, creator utilities, notifications and admin tools.

See [Product Architecture](docs/PRODUCT-ARCHITECTURE.md) and [Release Checklist](docs/RELEASE-CHECKLIST.md).
