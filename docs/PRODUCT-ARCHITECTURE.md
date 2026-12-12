# ZYVORYN Product Architecture

## Product boundaries
ZYVORYN has two planes:
- **Control plane:** dashboard, identity, channel integrations, schedules, stream metadata, analytics and admin workflows.
- **Media plane:** ingest, transcoding/packaging, relay and delivery. Video bytes must not pass through Next.js serverless request handlers.

## Proposed system
- Web: Next.js App Router + TypeScript on Vercel.
- Android: native Kotlin client, MediaProjection capture, foreground streaming service, audio/video encoder capability checks and orientation-safe scene handling.
- Identity/data: Supabase Auth and PostgreSQL with Row Level Security.
- Google: OAuth authorization-code flow with PKCE/state; sign-in scope is distinct from Gmail and YouTube grants.
- YouTube: Data API and Live Streaming API after explicit channel authorization.
- Email: Gmail API only after separate user consent.
- Media: evaluate a dedicated managed streaming provider supporting RTMP/SRT ingest before selecting a vendor.

## Core data domains
Profiles, workspaces, memberships, OAuth connections, encrypted provider credentials, destinations, stream sessions, stream health events, schedules, chat integrations, notifications and audit events.

Every workspace-owned row must include a workspace identifier and have RLS policies validating membership. Provider secrets are server-only and encrypted at rest. Never return refresh tokens to clients.

## OAuth lifecycle
1. Start a server-side authorization transaction with state and PKCE.
2. Request only the minimum scope required for the requested feature.
3. Validate state on callback and exchange the code server-side.
4. Store encrypted refresh credentials with provider, account identity, granted scopes and expiry metadata.
5. Refresh server-side; handle revocation and invalid_grant by marking the connection disconnected.
6. Provide explicit disconnect and revoke guidance.

## Live lifecycle
Draft → validated → scheduled/ready → starting → live → ending → ended, with failed/reconnecting states. Provider events and API reads are authoritative; UI must not infer a live broadcast from a local button click. Track ingest health, dropped frames where available, bitrate, resolution, audio state and reconnect attempts.

## Reliability and privacy
Use idempotency keys for stream creation, bounded retries with backoff, structured redacted logs, audit trails, per-user rate limits and explicit retention policies. Never log OAuth codes, access tokens, refresh tokens, stream keys or private chat payloads.

## Release gates
Real Google test-account login, cross-user isolation tests, OAuth revocation, YouTube test broadcast, Android device matrix, network interruption/recovery, orientation changes, audio capture permissions, privacy review and load testing must pass before public launch.
