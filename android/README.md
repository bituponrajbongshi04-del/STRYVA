# STRYVA Android

Native Kotlin + Jetpack Compose Android application.

## Open in Android Studio
Open the `android/` directory as a Gradle project. Use JDK 17 and Android SDK Platform 35.

## Current foundation
- Native Compose navigation and animated tab transitions.
- Dark STRYVA creator workspace UI.
- Permission-gated Android MediaProjection foreground-service foundation.
- No fake YouTube-connected state and no simulated live broadcast.

## Not yet production-ready
- Native Supabase sign-in/session exchange and secure session storage.
- Sync with the user's private STRYVA web profile and YouTube connection.
- MediaCodec video/audio encoding, orientation-safe capture, bitrate control and stream recovery.
- Authenticated RTMP/SRT ingest service and YouTube Live broadcast lifecycle.
- Device testing and signed release APK/AAB.

The capture service is a foundation only. It does not currently encode or transmit video.
