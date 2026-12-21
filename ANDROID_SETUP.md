# RE:SET — Native Android Setup & Build Guide

This guide covers building, signing, and verifying the native Android version of **RE:SET** (`com.reset.lifeos`) with Capacitor, Kotlin, AndroidX Health Connect (Samsung Health interoperability), Jetpack Glance home-screen widgets, WorkManager, and native Android notifications.

> **Important:** The web build, modal fixes, Capacitor scaffold, TypeScript bridges, and Kotlin/XML/Gradle source files are complete in this repository. Building an APK/AAB, verifying Health Connect/Samsung Health sync, adding widgets from the home-screen picker, and testing native notifications **must be executed in Android Studio on a machine with JDK 17/21, the Android SDK, and a physical Android/Samsung device.**

---

## 1. Prerequisites

1. **Android Studio** (latest stable release with AGP 9.x support)
2. **JDK 17 or JDK 21** (Android Studio ships an embedded JetBrains Runtime JDK you can select under *Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK*)
3. **Android SDK Platform 37** (matches `android/variables.gradle` — adjust `compileSdkVersion` / `targetSdkVersion` if your installed SDK differs)
4. **Physical Android device** (Samsung device recommended for Samsung Health + Health Connect testing)

---

## 2. Firebase Configuration (`re-set-1207`)

Do **not** create a new Firebase project.

1. Open [Firebase Console](https://console.firebase.google.com/) → project **`re-set-1207`**.
2. Add an **Android app** with package name:
   ```
   com.reset.lifeos
   ```
3. Add your **SHA-1** and **SHA-256** fingerprints (required for Google Sign-In on Android):
   ```powershell
   cd e:\RE-SET\android
   .\gradlew signingReport
   ```
4. Download `google-services.json` and place it at:
   ```
   e:\RE-SET\android\app\google-services.json
   ```
   (`android/app/build.gradle` automatically applies `com.google.gms.google-services` once this file is present.)
5. Do **not** commit private release keystores or credentials to Git.

---

## 3. Sync Web Assets into Android

Whenever web code changes:

```powershell
cd e:\RE-SET
npm.cmd run build
npx.cmd cap sync android
```

---

## 4. Open & Build in Android Studio

1. Open `e:\RE-SET\android` in Android Studio.
2. Let Gradle sync complete.
   - Because AGP 9.4.1 includes built-in Kotlin compilation, **`org.jetbrains.kotlin.android` is intentionally NOT applied** in `android/app/build.gradle`. Only `org.jetbrains.kotlin.plugin.compose` is applied for Jetpack Glance.
   - If your Android Studio prompts to align patch versions for `androidx.health.connect:connect-client`, `androidx.glance:glance-appwidget`, or `compose-compiler-gradle-plugin`, accept the compatible versions reported by Gradle sync.
3. Connect your Android/Samsung device with USB debugging enabled and click **Run** to install the debug build.

### Building APK (Testing) & AAB (Play Store)

- **Debug APK:**
  ```powershell
  cd e:\RE-SET\android
  .\gradlew assembleDebug
  ```
  Output: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Signed Release AAB (Play Store):**
  Android Studio → **Build → Generate Signed App Bundle / APK… → Android App Bundle** (create/select your private release keystore stored outside the repo).

---

## 5. On-Device Verification Checklist

### A. Authentication & Persistence
- [ ] Unauthenticated app launch shows the RE:SET Auth Screen.
- [ ] Google Sign-In and Email/Password login succeed on `re-set-1207`.
- [ ] Force-close and reopen RE:SET → remains signed in.
- [ ] Explicit Logout clears cached widget snapshot immediately.

### B. Edit & Delete Routine Modals
- [ ] Edit Routine modal scrolls independently; sticky **Cancel** and **Save Changes** footer stays visible above the Android navigation bar / gesture bar.
- [ ] Editing a routine saves to IndexedDB & Firestore and preserves historical completion records.
- [ ] Trying to close with unsaved edits prompts to continue or discard.
- [ ] Delete Routine confirmation modal shows both **Cancel** and **Delete Routine**.

### C. Samsung Health via Health Connect
1. Ensure **Health Connect** is installed/updated on the device.
2. Open **Samsung Health → Settings → Health Connect** and enable syncing for steps, distance, active calories, exercise, heart rate, sleep, and weight.
3. In RE:SET → **Today → Connected wellness data**:
   - Tap **Connect Health Connect** and grant the requested read permissions.
   - Verify **Privacy Rationale** screen opens from Health Connect settings (Android 13/14+ `PermissionsRationaleActivity`).
   - Tap **Sync now** and verify real metrics populate and missing metrics show **`Unavailable`** (never fabricated zeros).
   - Revoke a permission in Health Connect settings and verify RE:SET handles it gracefully.

### D. Native Android Home-Screen Widgets (Jetpack Glance)
Long-press the Android home screen → **Widgets** → **RE:SET**:
- [ ] **RE:SET Daily Progress** — %, done count, remaining count, progress bar, opens `/`
- [ ] **RE:SET Daily Routine** — today's anchors, checkbox quick-toggle reconciles back into app, header opens `/routine`
- [ ] **RE:SET Wellness** — water, steps, workout status, sleep summary, opens `/fitness`
- [ ] **RE:SET Compact** — %, done/total & left, opens `/`
- [ ] Verify resizing works and widgets clear immediately after Logout.

### E. Native Android Notifications
- [ ] Grant `POST_NOTIFICATIONS` runtime permission on Android 13+.
- [ ] Confirm channels appear in Android Settings → Apps → RE:SET → Notifications:
  `Daily Routines`, `Habits`, `Water Intake`, `Workouts & Fitness`, `Stillness & Sleep`, `Task Deadlines`.
- [ ] Confirm global toggle, individual toggles, sound, and vibration preferences persist and fire without duplicates.

---

## 6. Architecture Notes

| Layer | Location |
|---|---|
| Capacitor Config | `capacitor.config.ts` |
| Native TS Bridge | `src/services/native/bridge.ts` |
| Health Connect TS Provider | `src/services/health/healthConnectProvider.ts` |
| Health Connect UI Card | `src/features/today/components/HealthConnectCard.tsx` |
| Widget Snapshot Sync | `src/services/widgets/widgetSyncService.ts` |
| Native Lifecycle & Deep Links | `src/hooks/useNativeLifecycle.ts` |
| Native Notification Scheduler | `src/services/notifications/nativeNotificationService.ts` |
| Kotlin Health Connect Plugin | `android/app/src/main/java/com/reset/lifeos/health/HealthConnectPlugin.kt` |
| Health Rationale Activity | `android/app/src/main/java/com/reset/lifeos/health/PermissionsRationaleActivity.kt` |
| Glance Widgets & Receivers | `android/app/src/main/java/com/reset/lifeos/widgets/*.kt` |
| Widget Bridge Plugin | `android/app/src/main/java/com/reset/lifeos/widgets/WidgetBridgePlugin.kt` |
| Widget XML Providers | `android/app/src/main/res/xml/widget_*.xml` |
| Android Manifest | `android/app/src/main/AndroidManifest.xml` |
