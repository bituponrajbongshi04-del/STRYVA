# STRYVA Release Checklist

## Foundation
- [x] Independent GitHub repository and initial Next.js workspace shell
- [x] Responsive navigation and creator dashboard visual system
- [x] Architecture and release-gate documentation
- [ ] CI build/typecheck workflow and automated tests
- [ ] Preview deployment verified

## Identity and data
- [ ] Supabase project provisioned
- [x] Workspace/profile schema and Row Level Security reviewed
- [x] Creator profile read policy restricted to the signed-in owner
- [ ] Google sign-in tested with separate user accounts
- [ ] Session expiry, logout and account deletion paths tested

## Integrations
- [ ] Google OAuth consent screen and authorized domains configured
- [ ] Gmail scope requested only when user enables Gmail features
- [x] Server-side YouTube OAuth flow and encrypted token storage implemented
- [ ] YouTube channel connection and disconnect tested with a real Google account
- [x] AES-256-GCM token encryption at rest implemented
- [ ] Refresh-token rotation and provider revocation tested

## Streaming
- [ ] Media provider selected and security reviewed
- [ ] Real ingest and playback validated
- [ ] Android screen capture, audio, orientation and foreground service tested
- [ ] Network loss/reconnect and stream-state reconciliation tested
- [ ] Real device and bandwidth matrix passed

## Launch
- [ ] Privacy policy, terms, support and data deletion published
- [ ] OAuth verification completed where required
- [ ] Abuse prevention, rate limits, monitoring and incident runbooks ready
- [ ] No demo-only controls or simulated live indicators in production
