# Sudoku for Android

The Android app of [Sudoku](https://sudoku.egenesio.com), built with Capacitor around the web game [sudoku-game](https://github.com/egenesi0/sudoku-game).
The game itself lives in the `web/` submodule and is never edited from here.
This repo was called `sudoku-mobile` until December 2026; old links redirect here.

| Platform | Repo | How |
|---|---|---|
| Web | [egenesi0/sudoku-game](https://github.com/egenesi0/sudoku-game) | the game, on GitHub Pages |
| Android | this repo | Capacitor wrapper around `web/`, released as APK (GitHub) and AAB (Google Play) |
| iOS | [egenesi0/sudoku-ios](https://github.com/egenesi0/sudoku-ios) | native SwiftUI app with a Swift port of the engine, checked against the web game's test vectors |

The iOS build that used to live here (Capacitor, TestFlight workflow) was removed when the native app started; it is in the history up to [PR 19](https://github.com/egenesi0/sudoku-android/pull/19).

## Setup

```bash
git clone --recurse-submodules https://github.com/egenesi0/sudoku-android.git
npm ci
```

## Commands

| Command | What it does |
|---|---|
| `npm run build` | copies the game from `web/` into `www/` and injects `native/` |
| `npm run sync` | build + `cap sync` (copies into the Android project) |
| `npm run android` | sync + open Android Studio |
| `WEB_DIR=../sudoku-game npm run sync` | build from a local, unpushed web checkout |
| `PREVIEW=android npm run build` | app UI in a desktop browser with a fake Capacitor (`python3 -m http.server -d www`); run `npm run build` again before syncing |
| `npm run assets` | regenerate all icons and splash screens from `scripts/icon.mjs` (one sudoku box with a selected 7; needs headless Chrome) |

Update the game: `git submodule update --remote web && git add web && git commit`.

## Layout

- `web/` — the game (submodule, public repo)
- `native/bridge.js` — storage (Preferences), haptics, pause on background, Android back button, status bar, splash, optional rewarded videos (AdMob, `window.sudokuHost`)
- `native/ui.js` — app-only markup hooks: tab bar, play header, Me tab, trophies, reminders, onboarding, export/import, in-app updates
- `native/app.css` — app-only CSS (Material 3 look, no selection/callout/overscroll), scoped to `html[data-platform="android"]`
- `scripts/build-web.mjs` — the copy step (no bundler)
- `android/` — the generated Android project (committed)
- `docs/mockups/redesign/` — the approved 2.0 design (family style of Slate, Color, Palette) and icon; `src/` regenerates them. The iOS mockups moved to sudoku-ios.
- `docs/mockups/websync/`, `docs/mockups/icon-v2/` — the home with pills and the "Select difficulty" card; the icon directions (E chosen)
- `store/` — Play listing text and graphics; `store/src/capture.sh` + `make.mjs` rebuild them
- `docs/PLAY-CONSOLE.md` — publishing on Google Play
- `docs/ADS.md` — the optional rewarded videos: decisions, consent, and where the real AdMob IDs go
- `.github/workflows/` — `build.yml` (debug APK on every push), `release.yml` (signed APK/AAB on a `v*` tag)

## Releasing

1. Bump `versionCode` / `versionName` in `android/app/build.gradle`, and `package.json` to match.
2. Commit, then `git tag v1.2 && git push origin main v1.2`.
3. The Release workflow signs with the upload key (repo secrets), checks that the version matches the tag, and publishes `sudoku-v1.2` with the APK, the AAB and checksums. Upload the AAB to Play Console (Play App Signing).

Two flavors: `github` (the release APK; checks this repo's latest release and installs updates in the app, after a SHA-256 check) and `play` (the AAB for Google Play, with no self-update code or install permission).

Local signed build: copy `android/keystore.properties.example` to `android/keystore.properties` (git-ignored), fill in the password, then `cd android && ./gradlew assembleGithubRelease bundlePlayRelease`.

## Android without Android Studio

```bash
cd android && ./gradlew assembleGithubDebug    # needs ANDROID_HOME or android/local.properties
~/Android/Sdk/emulator/emulator -avd sudoku_api36 -gpu host   # -gpu host: default GPU mode crashes on Wayland
adb install -r app/build/outputs/apk/github/debug/app-github-debug.apk
```

## Development

[Claude](https://claude.ai), Anthropic's AI assistant, is used to assist in the development of this project.
