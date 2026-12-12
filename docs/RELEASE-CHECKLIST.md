# ZYVORYN Release Checklist

## Foundation
- [x] Independent GitHub repository and initial Next.js workspace shell
- [x] Responsive creator dashboard and mobile navigation
- [x] Signature motion, reduced-motion support and mobile layout containment
- [x] Architecture and release-gate documentation
- [ ] CI build/typecheck workflow and automated tests
- [ ] Latest production deployment verified

## Identity and data
- [x] Supabase project provisioned
- [x] Profile Row Level Security restricted to the signed-in owner
- [x] Private no-store profile and stream API responses
- [ ] Google sign-in tested with separate user accounts
- [ ] Session expiry, logout and account deletion paths tested

## Integrations
- [x] Server-side YouTube OAuth authorization-code + PKCE flow implemented
- [x] AES-256-GCM token encryption at rest implemented
- [x] YouTube connection status and disconnect endpoint implemented
- [ ] Google OAuth client, consent screen and YouTube Data API configured
- [ ] YouTube channel connection and disconnect tested with a real Google account
- [ ] Refresh-token rotation and provider revocation tested
- [ ] Gmail integration implemented and tested

## Streaming
- [x] Browser camera/microphone preview and device selection
- [x] Browser screen capture and local WebM recording
- [ ] Live media provider selected and security reviewed
- [ ] Real ingest and playback validated
- [ ] YouTube broadcast management and chat tested
- [ ] Android screen capture, audio, orientation and foreground service tested
- [ ] Network loss/reconnect and stream-state reconciliation tested
- [ ] Real device and bandwidth matrix passed

## Launch
- [ ] Privacy policy, terms, support and data deletion published
- [ ] OAuth verification completed where required
- [ ] Abuse prevention, rate limits, monitoring and incident runbooks ready
- [ ] No demo-only controls or simulated live indicators in production
