# ZYVORYN — Stream Beyond Limits

ZYVORYN is an independent creator streaming workspace. The goal is to bring channel connections, stream preparation, live operations and creator insights into one premium, reliable experience.

## Current status
**Working web foundation.** The responsive creator workspace, private profile access, owner-scoped stream draft CRUD, browser camera/microphone preview, device selection and local WebM recording are implemented. A separate server-side YouTube OAuth flow retrieves the connected channel identity and stores tokens encrypted at rest. Google OAuth credentials and YouTube Data API setup are still required in the owner's Google Cloud/Vercel accounts. YouTube channel totals (views, subscribers where visible, and video count) can be fetched through the read-only connection; broadcast management, Gmail, live audience analytics and live media transport are not yet production-connected. The studio does not fake a live broadcast.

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
3. Stream workspace: authenticated draft creation, listing, editing, scheduling and deletion. (implemented)
4. Studio: browser camera/microphone preview, device selection, screen capture and local WebM recording. (implemented; local only)
5. Integrations: secure YouTube channel OAuth, encrypted token storage and disconnect. (code implemented; Google credentials and real-account QA pending; Gmail pending)
6. Media: provider selection, ingest, monitoring, reconnect/recovery and Android native capture. (pending provider and Android device QA)
7. Growth: verified audience analytics, scheduling, creator utilities, notifications and admin tools. (partially implemented)

See [Product Architecture](docs/PRODUCT-ARCHITECTURE.md), [Google OAuth Setup](docs/GOOGLE-OAUTH-SETUP.md), [Backend Status](docs/ZYVORYN-BACKEND-STATUS.md), and [Release Checklist](docs/RELEASE-CHECKLIST.md).
