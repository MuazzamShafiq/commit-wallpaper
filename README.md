# Commit

**Commit to your year.** An Android app that turns your wallpaper into this year: one dot for every day. The days
behind you are filled in, today is highlighted, and the rest are still ahead. It redraws itself every night just
after midnight, even when the app is closed.

> Coming to Google Play: closed testing in December 2026, public launch before 1 January 2027.

<p>
  <img src="docs/images/year-black-red.png" alt="The Year design: a grid of dots, one per day, filled up to today, with '30 days left · 91% complete' underneath" width="200">
  <img src="docs/images/months-black-red.png" alt="The Months design: twelve small month calendars made of dots, filled up to today" width="200">
  <img src="docs/images/app-editor.png" alt="The app's editor: a preview of the wallpaper above the Year / Months switch, the Background, Texture, Color and Layout tabs, and the Set wallpaper button" width="200">
</p>

## Features

- **Two designs:** _Year_, one grid of 365 dots (366 in leap years), and _Months_, twelve mini calendars whose weeks
  start on the day your region uses.
- **Themes:** 10 backgrounds (5 dark, 5 light), 5 textures and 8 colors for today. Every combination is checked for
  contrast in CI.
- **A footer** that keeps count: `30 days left · 91% complete`. It can be hidden for a dots-only look.
- **Fits your phone:** size and position controls keep the dots clear of the clock, charging info and fingerprint
  sensor, which sit in different places on every phone.
- **Lock screen, home screen or both.**
- **Updates itself at midnight** and catches up after a restart, a time change or a missed alarm.
- **Private by design:** no account, no ads, no analytics, no servers. Everything happens on the phone. See the
  [privacy policy](https://muazzamshafiq.github.io/commit-wallpaper/privacy/).

<p>
  <img src="docs/images/months-midnight-gold.jpg" alt="Months design on a dark blue background with a grain texture and gold for today" width="200">
  <img src="docs/images/year-paper-teal.jpg" alt="Year design on an off-white paper background with dark dots and teal for today" width="200">
  <img src="docs/images/months-graphite-violet.png" alt="Months design on a dark grey carbon texture with violet for today" width="200">
</p>

## How it works

The wallpaper is drawn by **native Kotlin code**, not by JavaScript. The app's preview and the midnight update call
the same renderer, so what you see in the app is exactly what lands on your lock screen. And because the background
job never needs to start React Native, it's fast and light on the battery.

Android doesn't guarantee when background work runs, so the daily update has three layers:

1. **An exact alarm at 00:00:05** local time (`setExactAndAllowWhileIdle`), which also fires in Doze. Every run
   schedules the next one.
2. **System events re-arm it:** boot, app update, time or time-zone change, region change (the week start can change),
   and the exact-alarm permission changing.
3. **Safety nets:** an hourly catch-up job and a check whenever the app opens, which also recovers from a force stop.

Settings live in `SharedPreferences`, so the background job can read them without the JS runtime.

## Tech stack

- [Expo](https://expo.dev) (SDK 58) + React Native + TypeScript for the app
- A local **Expo module in Kotlin** for rendering (`android.graphics.Canvas`), `WallpaperManager`, `AlarmManager` and
  `JobScheduler`
- **JUnit tests** for all the pure logic: dates and leap years, layouts on many screen sizes, theme contrast, update
  scheduling across DST
- **GitHub Actions** CI: lint, typecheck, formatting and the Kotlin tests on every pull request
- **EAS Build** for signed release builds

## Project structure

```
App.tsx                      the editor screen
src/components/              UI: preview, theme switcher, layout controls, onboarding, dialogs
modules/wallpaper-engine/    local Expo module
  index.ts                   typed JS API
  android/…/engine/
    YearProgress.kt          day of the year, days left, percent (pure Kotlin)
    WallpaperLayout.kt       Year design layout (pure Kotlin)
    MonthsLayout.kt          Months design layout (pure Kotlin)
    LayoutAdjust.kt          size and position on top of each design
    Theme.kt                 backgrounds, textures and accents
    TextureGenerator.kt      procedural textures with a fixed seed
    WallpaperRenderer.kt     draws the bitmap
    WallpaperApplier.kt      sets it on the lock screen, home screen or both
    UpdatePolicy.kt          when to run next and what to do (pure Kotlin)
    UpdateScheduler.kt       exact alarm and hourly job
    UpdateReceivers.kt       alarm and system-event receivers
    DailyUpdater.kt          the midnight update
    WallpaperEngineModule.kt the bridge to JS
```

[CONTEXT.md](CONTEXT.md) records every product and design decision, with the reasoning and measurements behind it.

## Development

### Prerequisites

- Node.js 24+
- Android SDK (installed with Android Studio) and an emulator or a device with USB debugging on
- **JDK 17–21** for the Android build. Android Studio's bundled JBR works; newer JDKs (23+) don't.

### Run

```bash
npm install
npm run android   # builds a development build, installs it and starts Metro
npm start         # starts Metro only, once the dev build is installed
```

The `android/` folder is generated by `expo prebuild` (Continuous Native Generation) and isn't committed. Native
configuration goes in `app.json` or config plugins.

### Checks

```bash
npm run lint
npm run typecheck
npm run format:check   # npm run format to fix
cd android && ./gradlew :wallpaper-engine:testDebugUnitTest
```

### Visual QA

A development build can render every day of a year to PNGs: open ⚙ and tap a year under **Dev tools**. Then
`npm run renders:pull -- 2026` builds a contact sheet at `renders/2026/index.html`.

### Workflow

GitHub Flow: one issue per task, one branch per issue (`feat/…`, `fix/…`, `docs/…`, `chore/…`),
[Conventional Commits](https://www.conventionalcommits.org), and a pull request that closes the issue and merges after
CI passes. Each milestone ends with a tag and a GitHub Release.

## License

Copyright © 2026 Muazzam Shafiq. All rights reserved.

The source is public so you can read it and learn from it. It isn't licensed for reuse, so please don't publish
copies of the app.
