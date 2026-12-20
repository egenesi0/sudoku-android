# Ads: optional rewarded videos (AdMob)

The Android app can show a short **rewarded video**, only when the player asks for one:

- **Extra hint:** after the 3 free hints of a game are used, the hint button offers a video for one more hint. Up to 3 per game.
- **Continue:** after the 3rd mistake, "Watch a video to continue" replaces the free "Second chance" (one per game, as before).

There are no banners, interstitials or app-open ads. The website (sudoku-game) never shows ads: it only uses `window.sudokuHost.rewarded` when the app defines it. If no video can be shown (offline, no fill, consent not given, or a release build still on test IDs), the game behaves exactly like the website: no extra hints, and the free second chance.

## Decisions

- **Non-personalised ads only.** Every request is sent with `npa: true`. No ATT prompt, no Privacy Sandbox APIs (Topics, attribution and the Ad Services ad ID permissions are removed in `AndroidManifest.xml`).
- **Consent (UMP):** at each launch, once the game is on screen, the app asks Google's User Messaging Platform whether consent is needed. The consent form appears only where UMP says it's required (EEA, UK, Switzerland). Nothing is requested from AdMob before that check, and nothing at all if UMP says ads can't be requested.
- **Ad privacy choices:** Me → More → *Ad privacy choices* reopens Google's privacy options form. The row appears only when UMP reports `privacyOptionsRequirementStatus = REQUIRED` (Google's guidance), i.e. for users in regions where the form applies. The privacy policy tells users about it.
- **Lazy loading:** a rewarded ad is loaded only when the game first asks whether a video is available (hints ran out, or game over), never at launch.
- **Content rating cap:** `maxAdContentRating: ParentalGuidance`. Not child-directed, not under the age of consent.

The code: `native/bridge.js` (section *Ads*), the Settings row in `native/ui.js`, the plugin `@capacitor-community/admob` (8.x, for Capacitor 8).

## Where to paste the real IDs

The Android AdMob app and its rewarded unit don't exist yet. Until they do, both places hold **Google's official test IDs**, and **release builds show no ads at all** while the rewarded unit is still a test one (`adsAllowed()` in `native/bridge.js`), so a release can't ship test ads by accident. Debug builds ("Sudoku dev") always use the test unit, also after the real IDs are in.

1. In AdMob (<https://apps.admob.com>): **Apps → Add app → Android**, published on Google Play (or "not yet published" for now), name *Sudoku*. Then **Ad units → Add ad unit → Rewarded**, name e.g. *Rewarded – hint / continue*, reward amount 1, item "hint".
2. **App ID** (`ca-app-pub-XXXXXXXXXXXXXXXX~NNNNNNNNNN`, with a `~`): paste it into
   `android/app/src/main/res/values/admob.xml`, string `admob_app_id`
   (replacing `ca-app-pub-3940256099942544~3347511713`).
3. **Rewarded ad unit ID** (`ca-app-pub-XXXXXXXXXXXXXXXX/NNNNNNNNNN`, with a `/`): paste it into
   `native/bridge.js`, `var REWARDED_AD_ID = '…'`
   (replacing `ca-app-pub-3940256099942544/5224354917`). Leave `TEST_REWARDED_AD_ID` as it is.
4. `npm run sync`, build, and check on a phone with the release build that a video plays (real ads: don't tap them yourself; add your phone as a test device in AdMob → Settings → Test devices instead).

Both IDs are not secrets (they ship inside every APK), so they can live in the repo.

## AdMob and Play Console settings

- **AdMob → Privacy & messaging → European regulations (GDPR):** create the consent message for the Sudoku Android app and publish it. Without a published message, UMP has no form to show. Tick only the purposes the app needs; ads are non-personalised anyway. The US state regulations message is optional.
- **AdMob → app-ads.txt:** add the `google.com, pub-…, DIRECT, f08c47fec0942fa0` line to `app-ads.txt` at the root of the developer website listed on Play (the GitHub Pages site of sudoku-game works if it's served at the domain root).
- **Play Console:** see `docs/PLAY-CONSOLE.md` (*Ads: Yes*, *Advertising ID: Yes, for advertising or marketing*, and the Data safety answers for the Google Mobile Ads SDK).

## Permissions the SDK adds

| Permission | Kept? | Why |
|---|---|---|
| `com.google.android.gms.permission.AD_ID` | yes | AdMob needs it to serve ads (frequency capping, fraud prevention), also for non-personalised ads. Requires the Play advertising-ID declaration. |
| `ACCESS_NETWORK_STATE` | yes | The SDK checks connectivity before loading. |
| `FOREGROUND_SERVICE` | yes | From `androidx.work` (WorkManager), pulled in by the SDK. |
| `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS` | removed | Privacy Sandbox APIs for interest-based ads and measurement; not used with non-personalised ads. |
