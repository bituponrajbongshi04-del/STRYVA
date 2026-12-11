# STRYVA Release Checklist

## Foundation
- [x] Independent GitHub repository and initial Next.js workspace shell
- [x] Responsive navigation and creator dashboard visual system
- [x] Architecture and release-gate documentation
- [ ] CI build/typecheck workflow and automated tests
- [ ] Preview deployment verified

## Identity and data
- [ ] Supabase project provisioned
- [ ] Workspace/profile schema and Row Level Security reviewed
- [ ] Google sign-in tested with separate user accounts
- [ ] Session expiry, logout and account deletion paths tested

## Integrations
- [ ] Google OAuth consent screen and authorized domains configured
- [ ] Gmail scope requested only when user enables Gmail features
- [ ] YouTube channel connection and disconnect tested
- [ ] Refresh-token encryption, rotation and revocation tested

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
