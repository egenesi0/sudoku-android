# iOS: what's needed to continue

Everything for iOS is already in the repo (`ios/` project, plugins, `native/bridge.js`),
but it has **never been built or run**: iOS builds need macOS + Xcode, and this
project is developed on Linux.

## What I need from you

| Need | For | Required now? |
|---|---|---|
| A Mac (or the `macos-latest` GitHub runner, Phase 6) with **Xcode 26+** | building, iOS Simulator testing | Yes, to finish Phase 3 and 4 on iOS |
| Free Apple ID signed into Xcode | running on your own iPhone (7-day builds) | Optional |
| **Apple Developer Program** membership ($99/yr) | TestFlight, App Store, push, 1-year signing | Only before release |
| App Store Connect app record for `com.egenesio.sudoku` | TestFlight / release | Only before release |

The Simulator does **not** need a paid account.

TestFlight from CI (no Mac, needs the paid account): see `docs/IOS-TESTFLIGHT.md`.

No Mac? See `docs/IOS-XTOOL.md`: xtool can build, sign and install the app on a real iPhone from Linux (no Simulator).

## Steps on the Mac

```bash
git clone --recurse-submodules <sudoku-app repo> && cd sudoku-app
npm ci
npm run ios          # build web → cap sync → opens Xcode
```

In Xcode: pick an iPhone simulator → Run. (Capacitor 8 uses Swift Package
Manager, so no CocoaPods step.)

## Phase 3 checks still to do on iOS

Reviewed in code on 2026-12-08 (no Mac, so nothing below has been *seen* yet).
"Code" says what is in place; every box still needs a look on a Simulator or iPhone.

- [ ] App launches, splash hides once the game appears.
      Code: `native/bridge.js` hides it when `body[data-screen]` is set, 4 s safety net.
- [ ] Status bar icons are dark in light theme, light in dark theme, and flip when toggling.
      Code: `syncStatusBar()` follows `html[data-theme]` (always "light" or "dark"),
      runs at start, after the splash and on resume. `UIViewControllerBasedStatusBarAppearance` is YES.
- [ ] Notch / Dynamic Island: top nav sits below it; home indicator doesn't cover the
      number pad or the "New game" button.
      Code: `viewport-fit=cover`, Capacitor's default `contentInset: never`, and
      `--st`/`--sb` (`env(safe-area-inset-*)`) in `native/app.css`.
      iPhone is now **portrait only** (Info.plist): there is no landscape layout and
      the left/right insets were never handled. iPad keeps all four orientations; check it
      in landscape, or drop iPad (`TARGETED_DEVICE_FAMILY = 1`) for the first release.
- [ ] No text selection / callout on long-press, no rubber-band bounce.
      Code: `user-select` / `-webkit-touch-callout: none` in CSS; link previews off
      (`ios.allowsLinkPreview: false` in `capacitor.config.ts`); bounce off natively in
      `AppViewController` (`SceneDelegate.swift`), because `overscroll-behavior` needs iOS 16
      and the deployment target is 15.
- [ ] Mid-game, swipe to home → reopen: game is paused, time kept.
      Code: App `pause`/`resume`/`appStateChange` force `document.hidden` and fire
      `visibilitychange`, the game's own pause-and-save path. Note: pulling down Control
      Center or Notification Center also pauses (the app goes inactive). That is intended.
- [ ] Force-quit (swipe up in app switcher) → reopen: "Continue" with progress.
      Code: the save above runs when the app goes inactive, before it can be killed;
      Preferences (UserDefaults) is the store, localStorage only a mirror.
- [ ] Simulator → Device → Erase is not needed, but check data survives
      Settings → Safari → Clear History (only affects Safari, so it should).
- [ ] Haptics need a real iPhone (the Simulator has none).
- [ ] Settings → Export opens the share sheet (Save to Files works); Import picks that file and restores progress.
      Code: Export writes `sudoku-progress-YYYY-MM-DD.json` to the cache and shares it;
      cancelling the sheet is ignored. Import is the game's `<input type="file"
      accept="application/json,.json">`, which opens the Files picker in WKWebView.
      On iPad the share sheet is a popover: check it opens and isn't off-screen.
- [ ] Daily reminder: iOS asks for notification permission on first launch, the
      reminder arrives at the chosen time (Simulator works for this).

## Native iOS chrome (Liquid Glass), Dec 2026

Built in `ios/App/App/NativeChromePlugin.swift` (registered in `AppViewController`)
and driven by `native/ios.js`. Target design: `docs/mockups/redesign/ios`.
Seen so far only through TestFlight builds; the Linux preview (`PREVIEW=ios`) draws
grey boxes in place of the native pieces.

- [x] Tab bar is a real `UITabBar` (Play, Daily, Me), accent tint; Liquid Glass on iOS 26.
      Seen on TestFlight 14.9.
- [x] Play screen top bar is a `UINavigationBar`: back, pause and a ⋯ `UIMenu`
      (New game levels, Restart, How to play). Seen on TestFlight 14.9.
- [ ] Round glass buttons over the page (`setButtons`): home ?, back on Me sub-pages and
      Statistics, close and share on Win. They stay put while the page scrolls under them.
- [ ] Swipe from the left edge goes back (play, Me sub-pages, Statistics):
      `UIScreenEdgePanGestureRecognizer` (`setSwipeBack`). WKWebView's own
      back/forward swipe stays off, since the app routes with hashes.
- [ ] Confirm boxes are `UIAlertController`; home New game is an action sheet.
- [ ] Theme and Language open the system menu, reminder time the system picker,
      toggles are WebKit's native switch (iOS 17.4+) in the accent.
- [ ] Haptics only on tab changes and menu picks (and only with Haptics on).
- [ ] VoiceOver reads every native button (labels come from the page's strings) and
      skips the hidden web copies. Reduce Motion: native bars appear without fading.
- [ ] iOS 15 to 25: same pieces, standard translucent look instead of glass.

## Done in code for App Store Connect

- `PrivacyInfo.xcprivacy` (no tracking, no data collected; UserDefaults CA92.1 for
  Preferences, file timestamps C617.1 for Filesystem). Without it, uploads get an
  ITMS-91053 warning.
- `ITSAppUsesNonExemptEncryption = NO`, so TestFlight doesn't ask about export compliance on every build.
- `UIRequiredDeviceCapabilities` is `arm64` (was the template's `armv7`; every iOS 15 device is 64-bit).
- iOS version matches Android: 1.11 (build 12). Bump `MARKETING_VERSION` and
  `CURRENT_PROJECT_VERSION` in `project.pbxproj` with each Android release.

## Before App Review

- The Ko-fi card and monthly Ko-fi reminder link to an external tip page. Apple's
  guideline 3.1.1 asks for tips to the developer to go through In-App Purchase
  (outside the US storefront). Consider hiding Ko-fi on iOS for the first submission.

## Known iOS-specific risks to watch

- Status bar style: Capacitor needs `UIViewControllerBasedStatusBarAppearance = YES`
  (set in `Info.plist`).
- `Main.storyboard` and `SceneDelegate.swift` both name `AppViewController`; keep them in
  step if either changes (the scene delegate's one is the one that is shown).
