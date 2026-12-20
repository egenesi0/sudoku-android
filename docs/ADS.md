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

## IDs

The Sudoku Android app in AdMob (created 20 Dec 2026, not yet linked to a store):

- **App ID:** `ca-app-pub-4705354204125790~9115174622`, in `android/app/src/main/res/values/admob.xml` (`admob_app_id`).
- **Rewarded ad unit** "Rewarded": `ca-app-pub-4705354204125790/3736881554`, in `native/bridge.js` (`REWARDED_AD_ID`). Leave `TEST_REWARDED_AD_ID` as it is.

Debug builds ("Sudoku dev") always use Google's test unit. If `REWARDED_AD_ID` is ever set back to a Google test unit, release builds show no ads at all (`adsAllowed()`), so test ads can't ship. New ad units can take up to an hour to fill, and the app shows limited ads until AdMob has reviewed it, which needs it linked to its Play listing (AdMob → Apps → Sudoku → Add shops). To check a release build on a phone, add the phone in AdMob → Settings → Test devices instead of tapping real ads.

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
