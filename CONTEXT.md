# Wallpaper 365: Project Context

Living notes from the concept discussion. Updated as decisions are made.
Last updated: 2026-11-28

---

## 1. Core idea

A mobile app (React Native) that changes the phone wallpaper **every day** to show
**how far we are through the current year**: a "year progress" visual.

## 2. Reference wallpaper (`References/image.png`)

An iPhone lock screen, Thursday Jan 15:

- **Background:** pure black.
- **Grid of 365 dots**, one per day of the year. 15 columns × 25 rows (24 full rows + 5 dots in the last).
- **Past days and today:** filled red/coral. Today's dot looks slightly brighter or larger.
- **Future days:** dark grey dots.
- **Footer text:** `350 days left · 4% complete`. "350 days left" is red, the rest is grey.
  - Math check: Jan 15 = day 15. 365 − 15 = 350 left, 15 / 365 = 4.1% → "4%". So **today counts as done.**
- **Layout:** the grid sits in the middle third, under the system clock and above the
  flashlight/camera buttons. The wallpaper has to leave room for the OS overlays.
- The red clock is the iOS lock-screen clock color, not part of the wallpaper.

## 3. Key technical constraint (important)

| Platform | Can an app set the wallpaper by itself? | Daily auto-update approach |
|----------|----------------------------------------|----------------------------|
| **Android** | Yes, via `WallpaperManager` (home, lock, or both) | Background job (WorkManager) runs after midnight, renders the image and sets it. Fully automatic. |
| **iOS** | **No.** Apple has no public API for apps to set the wallpaper. | The user sets up an **iOS Shortcuts personal automation** ("Time of Day → 00:01 → get image → Set Wallpaper"). The image comes from our app (App Intent / Shortcut action) or from a URL. Needs a one-time setup by the user. |

This decides how the app is built on each platform. See open questions.

## 4. Rendering (proposed, awaiting confirmation)

**Proposal: native Kotlin renderer on the device, no server.**

- The midnight update runs while the app is closed, so React Native/JS isn't running.
  If the image is drawn in Kotlin (`android.graphics.Canvas` → `Bitmap`), the background job
  never needs to start the JS engine. That makes it faster, lighter on battery and more reliable.
- The in-app preview calls the **same** Kotlin renderer, so the preview always matches the real wallpaper.
- Drawn at the device's exact screen resolution. Works offline.
- A server only becomes useful later for iOS (Shortcuts fetching an image URL).

Rejected for now: drawing with `react-native-skia` in JS. It would need a headless JS task at midnight
and two code paths.

## 4b. Daily update mechanism (Android, proposed)

- Schedule an alarm for just after local midnight, which re-schedules itself after each run.
- Safety nets: re-render on device boot, on time or timezone change, and whenever the app opens.
  A periodic WorkManager check fixes a stale wallpaper if the alarm was skipped.
- Without exact-alarm permission, Android may run it a few minutes after midnight. That's acceptable.
- Some manufacturers (Xiaomi, Oppo, Vivo, Samsung) kill background work aggressively. We may need
  an in-app hint to turn off battery optimization.

## 4c. Tech stack (proposed)

- **Expo (latest SDK) + TypeScript**, `blank-typescript` template (v1 is 1–2 screens).
- **Development builds** (`npx expo run:android`), not Expo Go, because we need custom native code.
- **Local Expo Module in Kotlin** (`modules/wallpaper-engine`) holds the renderer,
  `WallpaperManager` (lock / home / both), and the scheduling.
- **Continuous Native Generation:** the `android/` folder is generated and not committed.
  Manifest permissions and receivers are added through a config plugin.
- Builds: local Gradle for now. EAS Build or a local release build later for the Play Store.
- Note: the system Java is 23. React Native's Gradle needs JDK 17–21, so point `JAVA_HOME` at
  Android Studio's bundled JBR.

## 5. Ideas pool (not decided)

- Themes: accent color, background, dot shape (circle, square, rounded), grid density.
- Other progress modes: month progress, life in weeks, countdown to a custom date or goal.
- Leap years: 366 dots.
- Timezone and midnight rollover handling.
- In-app preview, plus "set now" (Android) / "set up automation" guide (iOS).
- Home screen variant (more of the screen is covered by icons).

- Lock-screen clock position differs by manufacturer (Pixel vs Samsung, etc.). Maybe a later setting
  to nudge the grid up or down.

## 6. Decisions log

| Date | Decision |
|------|----------|
| 2026-11-28 | **Android first.** iOS later (Shortcuts-based). |
| 2026-11-28 | **The user picks the target:** lock screen only, home screen only, or both. |
| 2026-11-28 | **v1 = a faithful copy of the reference** (year dot grid + "X days left · Y% complete"). Extra features come later. |
| 2026-11-28 | **v1 is free.** Freemium later. |
| 2026-11-28 | **Expo** (the user has used it a little). Exact setup in §4c, pending confirmation. |
| 2026-11-28 | **Development is tracked on GitHub** with clean commits, pushes and milestones (§8). |

## 7. Open questions

1. Rendering: confirm the native Kotlin renderer (§4).
2. GitHub repo name and visibility (public or private).
3. Branch workflow: milestone branches + PRs, or commit straight to `main`?

## 8. Milestones (proposed)

Each milestone ends with a pushed commit, a git tag and a short changelog note.

| Tag | Milestone | Done when |
|-----|-----------|-----------|
| `v0.0.1` | Concept & repo | CONTEXT.md and the reference are on GitHub |
| `v0.1.0` | Scaffold | Expo + TS project and dev build run on a device or emulator |
| `v0.2.0` | Renderer | The Kotlin renderer draws the year grid like the reference; preview in the app |
| `v0.3.0` | Set wallpaper | A "Set wallpaper" button with lock / home / both |
| `v0.4.0` | Daily auto-update | Updates itself after midnight and survives reboot and time changes |
| `v0.5.0` | Polish | Settings saved, onboarding, battery-optimization hint, app icon |
| `v1.0.0` | Release | Signed release build, Play Store listing assets |
