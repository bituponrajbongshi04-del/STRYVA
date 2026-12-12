# ZYVORYN Android

Native Kotlin + Jetpack Compose Android application.

## Open in Android Studio
Open the `android/` directory as a Gradle project. Use JDK 17 and Android SDK Platform 35.

## Implemented in the current source
- Native Compose creator workspace with animated navigation and ZYVORYN branding.
- User-invoked floating studio bubble, movable over other apps, with translucent CHAT and TEXT panels and adjustable panel opacity.
- Foreground-service notification and explicit close action for the floating controls.
- Text label overlay that can be shown or hidden above other apps.
- Comment composer saves a local draft; it does not claim to send YouTube chat messages from Android yet.
- Android MediaProjection permission flow.
- RootEncoder-based native screen encoder with RTMP/RTMPS output.
- Microphone audio, plus Android 10+ mixed device audio and microphone when the device and capture consent allow it.
- Portrait/landscape capture dimensions selected from the device display at stream start.
- User-supplied destination URL is masked in the UI and held in memory only; it is not written to account storage or logs.
- In-app update checker with opt-in background APK download, a 12-hour WorkManager release check, and user-confirmed installation.

## YouTube workflow
The ZYVORYN website can separately authorize YouTube Live, create a YouTube broadcast and stream, and return an RTMPS destination to the signed-in owner. Copy that destination into the Android Studio's destination field. Creating the event does not itself make the stream live; the encoder must connect and YouTube must confirm/allow the broadcast. Live chat read/send endpoints are implemented on the website, but native Android session sync and chat delivery are still pending.

## Still required before production release
- Native ZYVORYN sign-in and secure session exchange with the website account.
- Automatic handoff of the YouTube-created RTMPS destination to Android without manual copy/paste.
- Native overlay chat connection to the authenticated YouTube Live Chat API.
- Runtime/device testing across Android versions, manufacturers, rotations, audio policies, and network changes.
- Stream health/reconnect testing, bitrate adaptation, and lifecycle recovery.
- A persistent release-signing keystore configured as GitHub Actions secrets before signed APKs can update one another. Never rotate or publish that signing key.

The GitHub Actions debug APK is a test build, not a production release. Do not treat a successful compile as proof of device-level streaming reliability.
