# Commit

**Commit to your year.** An Android app that updates your wallpaper every day with a grid of
365 dots: the days you've lived this year are filled in, and the days ahead are still waiting.

> 🚧 In active development. Target launch: before 1 January 2027.

## Concept

<img src="References/image.png" alt="Reference: a 365-dot year progress wallpaper" width="240">

- One dot per day of the year (366 in leap years)
- Past days are filled, future days are dimmed
- A footer shows `X days left · Y% complete`
- Updates automatically after midnight. You choose the lock screen, the home screen or both.

## Tech stack

- [Expo](https://expo.dev) + React Native + TypeScript
- A native Kotlin module (Expo Modules API) that renders the wallpaper, sets it through `WallpaperManager`, and schedules the daily update

## Roadmap

| Version | Milestone |
|---------|-----------|
| v0.0.1 | Concept & repo |
| v0.1.0 | Expo scaffold running on device |
| v0.2.0 | Kotlin renderer + in-app preview |
| v0.3.0 | Set wallpaper (lock / home / both) |
| v0.4.0 | Daily auto-update |
| v0.5.0 | Polish & onboarding |
| v1.0.0 | Play Store release |

See [CONTEXT.md](CONTEXT.md) for design decisions.
