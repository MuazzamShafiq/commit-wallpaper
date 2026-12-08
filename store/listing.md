# Play Store listing: Commit

Everything to paste into Play Console for **Commit: Days Left Wallpaper** (#46). Limits are Play's.

## Main store listing

**App name** (30 max)

```
Commit: Days Left Wallpaper
```

**Short description** (80 max)

```
Your year as 365 dots on your lock screen. Updates daily. Make every day count.
```

**Full description** (4000 max)

```
Commit turns your wallpaper into this year: one dot for every day.

The days behind you are filled in. Today is highlighted. Everything else is still ahead of you. Every time you pick up your phone, you see exactly how much of the year is left, and a quiet reminder to make today count.

Commit redraws your wallpaper every night just after midnight, even when the app is closed. Set it once and forget it.

TWO DESIGNS
• Year: one grid of 365 dots (366 in leap years).
• Months: twelve mini calendars made of dots. Weeks start on the day your region uses.

A FOOTER THAT KEEPS COUNT
"30 days left · 91% complete" sits under the dots. Prefer a cleaner look? Hide it.

MAKE IT YOURS
• 10 backgrounds, 5 dark and 5 light
• 4 textures: grain, vignette, paper and carbon, or none
• 8 colors for today's dot
Mix and match. Every combination is checked for contrast, so the dots always stay readable.

FITS YOUR PHONE
Clocks, charging info and fingerprint sensors sit in different places on every phone. Adjust the size and position of the dots so nothing covers them. What you see in the preview is exactly what lands on your screen.

LOCK SCREEN, HOME SCREEN OR BOTH
You choose where it goes.

UPDATES ITSELF AT MIDNIGHT
Commit sets the new day's wallpaper just after midnight. It catches up after a restart, a time zone change or a missed update, and it is light on the battery: no background service running all day.

PRIVATE BY DESIGN
No account. No ads. No analytics. No internet access. Everything happens on your phone, and Commit collects no data at all.

A new year is 365 chances. Commit to it.
```

## Store settings

| Field          | Value                                                       |
| -------------- | ----------------------------------------------------------- |
| App or game    | App                                                         |
| Category       | Personalization                                             |
| Tags           | Wallpapers, Productivity (pick the closest Play offers)     |
| Email          | `backgaragestudio@gmail.com`                                |
| Website        | `https://github.com/MuazzamShafiq/commit-wallpaper`         |
| Privacy policy | `https://muazzamshafiq.github.io/commit-wallpaper/privacy/` |
| Price          | Free                                                        |

## Graphics

| Asset                   | Size             | File                        |
| ----------------------- | ---------------- | --------------------------- |
| App icon                | 512×512 PNG      | `store/play-icon-512.png`   |
| Feature graphic         | 1024×500 PNG     | `store/feature-graphic.png` |
| Phone screenshots (2–8) | 1080×1920 PNG ×6 | `store/screenshots/*.png`   |

Upload the screenshots in file order:

1. `01-year`: **Your year, one dot a day** (Year on Black, Red, with a lock-screen clock)
2. `02-months`: **Or twelve little months** (Months on Midnight, Grain, Gold)
3. `03-editor`: **Make it yours** (the editor, Color tab)
4. `04-themes`: **Light or dark, your look** (Paper/Teal in front of Graphite/Violet and Midnight/Gold)
5. `05-midnight`: **Updates itself at midnight** (the intro's tonight / after midnight card)
6. `06-set`: **Lock screen, home screen or both** (the Set wallpaper dialog)

They're built by `python scripts/make-store-assets.py` from real renders and release-build screenshots in
`store/source/` (how they were made is in the script's header and CONTEXT.md §26). Play rejects screenshots whose long
side is more than twice the short side, so the S20 FE's 1080×2400 captures sit in a phone frame on a 9:16 canvas.

## App content (policy forms)

**Privacy policy:** the URL above.

**App access:** All functionality is available without special access (no login).

**Ads:** No, the app doesn't contain ads.

**Content rating questionnaire:** category _All other app types_. Answer **No** to every question (no violence,
sexuality, language, controlled substances, gambling, user interaction or sharing of user content, no location
sharing, no digital purchases). Expected rating: Everyone / PEGI 3 / IARC 3+.

**Target audience:** 13 and over (13–15, 16–17, 18+). Leaving out under-13 keeps the app out of the Families
program; nothing in the app is aimed at children. Answer **No** to "Could your store listing unintentionally appeal to
children?"

**News app:** No. **COVID-19 contact tracing:** No. **Government app:** No. **Financial features:** none.
**Health apps:** No.

**Data safety:**

- Does your app collect or share any of the required user data types? **No.**
- That's the whole form: with "No", Play skips the encryption and deletion questions and the listing shows
  "No data collected" and "No data shared with third parties".
- Why this is true: the release build has no `INTERNET` permission (§21 of CONTEXT.md), so nothing can leave the
  phone through the app. Settings stay in on-device storage; Android's own backup is handled by Google, not by the
  app, and Play's guidance doesn't count it as collection by the app.

**Exact alarm permission** (`SCHEDULE_EXACT_ALARM`, which the user grants in Settings; Play's declaration form is
for `USE_EXACT_ALARM`, which Commit doesn't use): if Play Console still asks, the use case is _alarm or calendar-like
functionality that needs to run at a precise time_: the wallpaper must change at midnight, when the date changes. Users
can turn it off; the app then falls back to an hourly catch-up job.
