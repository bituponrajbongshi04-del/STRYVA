# STRYVA Android beta releases and updates

## Release signing is mandatory
All APKs delivered to testers must use one persistent Android signing key. Never regenerate or replace this key after distributing an installable build; Android will reject updates signed with a different key.

Create a private upload keystore locally (do not commit it):
```bash
keytool -genkeypair -v -keystore stryva-release.jks -alias stryva -keyalg RSA -keysize 2048 -validity 10000
base64 -w 0 stryva-release.jks
```

In GitHub repository Settings -> Secrets and variables -> Actions, add:
- STRYVA_KEYSTORE_BASE64: the base64 output (keep private)
- STRYVA_STORE_PASSWORD: keystore password
- STRYVA_KEY_ALIAS: alias (for example stryva)
- STRYVA_KEY_PASSWORD: key password

Then run Actions -> STRYVA Android signed release -> Run workflow, set a unique tag (for example v0.2.0-beta.1). The workflow validates secrets, builds a signed release APK, and attaches it to a GitHub Release.

## Tester update path
The Android beta's Update Center opens the official STRYVA Releases page. Once signed releases are published, testers can download the latest APK and install it over the existing app. Android will display its normal package-installer confirmation. An ordinary consumer app cannot silently install its own APK updates.

## Versioning
Increment both versionCode (always higher than every previous release) and versionName in android/app/build.gradle.kts before publishing. Keep applicationId com.stryva.app and the signing key unchanged.

## Important
The debug APK artifact from CI is for early testing only. It is not signed with the persistent release key and should not be used as the upgrade baseline for signed beta releases. A Play Store rollout with Play In-App Updates is the recommended production distribution route.
