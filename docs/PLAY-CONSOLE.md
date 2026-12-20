# Publishing on Google Play

How to get `sudoku-v1.2.aab` (and later releases) onto Google Play.
The build side is already done. The Release workflow produces an AAB signed with the upload key `~/keys/sudoku-upload.jks`.
Everything below happens in your browser at <https://play.google.com/console>.

Play Console screens change often. If a label here doesn't match, look for the closest equivalent.

## 0. What you need

| Item | Where it comes from |
|---|---|
| Google Play developer account | one-time US$25 fee, plus identity verification (step 1) |
| `sudoku-v1.2.aab` | [GitHub release sudoku-v1.2](https://github.com/egenesi0/sudoku-android/releases/tag/v1.2) (or `gh release download v1.2 -p '*.aab'`) |
| App icon 512 × 512 PNG | resize `assets/icon-only.png` (step 4) |
| Feature graphic 1024 × 500 PNG/JPG | make one (step 4) |
| Phone screenshots: 2 to 8, PNG/JPG, 16:9 or 9:16, each side 320–3840 px | emulator or your phone (step 4) |
| Privacy policy URL | a public page (step 3) |
| A support email address | shown publicly on the store listing |

## 1. Developer account (once)

1. Go to <https://play.google.com/console/signup> and choose a **Personal** account, unless you have a registered business.
2. Pay the $25 fee and complete identity verification: ID document, address, and a verified phone and email. Verification can take a few days.
3. **Testing rule for new personal accounts:** before you can publish to Production, you must run a **closed test with at least 12 testers who stay opted in for 14 consecutive days**. Plan for this (step 7). It doesn't apply to organisation accounts.

## 2. Create the app

**Home → Create app**:
- App name: **Sudoku**
- Default language: English (United States), or Italiano if you prefer
- App or game: **Game**
- Free or paid: **Free**. You can't change a free app to paid later.
- Tick the declarations (Developer Program Policies, US export laws), then click **Create app**.

The package name is fixed by the first AAB you upload: `com.egenesio.sudoku`. It can never change.

## 3. App content (Policy → App content)

Answer every section. These answers fit this app as it is today:

| Section | Answer |
|---|---|
| **Privacy policy** | URL of a page saying the app itself collects no personal data, and that the optional rewarded videos come from Google AdMob (Google Mobile Ads SDK), which collects device identifiers, app interactions and diagnostics to serve non-personalised ads, with consent asked where the law requires it and an *Ad privacy choices* option in the app's settings. Games, stats and settings (including the reminder time) are stored only on the device. The daily reminder and the monthly Ko-fi note are local notifications scheduled on the phone itself, not sent from a server, and either can be turned off in the app or in Android settings. Export creates a file that you choose where to share. The Ko-fi link opens an external website. A GitHub Pages page or a `PRIVACY.md` rendered on the public sudoku-game repo works. |
| **App access** | All functionality is available without special access. |
| **Ads** | **Yes, the app contains ads.** Optional rewarded videos (AdMob) only, see `docs/ADS.md`. Play then shows the "Contains ads" label on the listing. |
| **Content rating** | Fill in the IARC questionnaire. Category: *Puzzle / Game*. Answer *No* to violence, sexual content, gambling, user interaction/chat, sharing location and digital purchases. This normally gives *Everyone / PEGI 3*. |
| **Target audience** | 13+ (or 18+), and answer that the app is **not** designed for children. Including under-13 age groups opts you into the Families policy, which only allows Families-certified ad SDKs and child-directed ad settings. With ads in the app, keep it 13+. |
| **News app** | No. |
| **Data safety** | *Does your app collect or share any of the required user data types?* **Yes**, because of the Google Mobile Ads SDK (the app itself still sends nothing; games, stats and settings stay on the device). See **Data safety with AdMob** below. |
| **Government apps / Financial features / Health** | No / None / None. |
| **Advertising ID** | **Yes**, the app uses the advertising ID (the Google Mobile Ads SDK declares `com.google.android.gms.permission.AD_ID`). Purpose: **Advertising or marketing**. The ads are non-personalised, but AdMob still uses the ID (e.g. for frequency capping and fraud prevention), so the permission stays in the manifest. |

### Data safety with AdMob

From Google's guidance for the Google Mobile Ads SDK (<https://developers.google.com/admob/android/privacy/play-data-disclosure>). Check it again before each submission, since Google updates it.

- *Does your app collect or share any of the required user data types?* **Yes.**
- *Is all of the user data collected by your app encrypted in transit?* **Yes.**
- *Do you provide a way for users to request that their data is deleted?* **No** (the app holds no account or server data; the ad data is Google's).

| Data type | Collected | Shared | Optional? | Purposes |
|---|---|---|---|---|
| **Device or other IDs** (advertising ID, app set ID) | Yes | Yes (with Google, for advertising) | No | Advertising or marketing; Fraud prevention, security and compliance; Analytics |
| **App activity → App interactions** (ad views, taps, video completion) | Yes | Yes | No | Advertising or marketing; Analytics |
| **App info and performance → Diagnostics** (crash and performance logs of the SDK) | Yes | No | No | Analytics |
| **Location → Approximate location** (derived from the IP address) | Yes | Yes | No | Advertising or marketing; Fraud prevention, security and compliance |

Data is processed ephemerally where Google says so; *collected* covers what the SDK sends to Google. Nothing in the table is linked to an account (there is none).

### Permissions in the Play build

These are the permissions in the merged manifest of the `play` flavor (the AAB). Check them in Play Console under **App bundle explorer → Permissions** after each upload.

| Permission | From | Why |
|---|---|---|
| `INTERNET` | app | The WebView, the Ko-fi link and loading the optional ad videos. |
| `ACCESS_NETWORK_STATE` | Google Mobile Ads SDK | Checking connectivity before loading a video. |
| `com.google.android.gms.permission.AD_ID` | Google Mobile Ads SDK | The advertising ID AdMob needs to serve ads. Requires the Advertising ID declaration above (*Yes*, advertising). |
| `FOREGROUND_SERVICE` | `androidx.work`, via the ads SDK | WorkManager, used by the SDK for background tasks. |
| `VIBRATE` | `@capacitor/haptics` | Vibration on moves, mistakes and wins. |
| `POST_NOTIFICATIONS` | `@capacitor/local-notifications` | Showing the daily reminder and the Ko-fi note. On Android 13+ the app asks for it at first launch. |
| `RECEIVE_BOOT_COMPLETED` | `@capacitor/local-notifications` | Rescheduling pending reminders after the phone restarts. |
| `WAKE_LOCK` | `@capacitor/local-notifications` | Delivering a scheduled notification while the phone is idle. |

**Exact alarms:** the plugin also declares `SCHEDULE_EXACT_ALARM`, but `android/app/src/main/AndroidManifest.xml` removes it (`tools:node="remove"`), and the app schedules with `isExactNotification: false`. Play restricts exact-alarm permissions to alarm-clock and calendar apps, so the AAB must not contain `SCHEDULE_EXACT_ALARM` or `USE_EXACT_ALARM`. If either ever shows up in App bundle explorer, remove it before releasing rather than filling in the exact-alarm declaration. A reminder that arrives a few minutes late is fine.

**Not in the Play build:** `REQUEST_INSTALL_PACKAGES` and the GitHub update check belong to the `github` flavor only (`android/app/src/github/`). The Play build never contacts GitHub. If that permission ever appears in the AAB, Play will ask for a declaration and is likely to reject it, so fix the build instead.

**Removed on purpose:** the ads SDK also asks for `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION` and `ACCESS_ADSERVICES_TOPICS` (Android Privacy Sandbox, for interest-based ads and measurement). `AndroidManifest.xml` removes them because the app requests non-personalised ads only.

If you later add analytics, crash reporting, other ad formats or push notifications from a server, update Data safety and the privacy policy before releasing that version.

## 4. Store listing (Grow → Store presence → Main store listing)

- **App name:** Sudoku (30 characters max)
- **Short description** (80 characters max). Example: *Clean, offline Sudoku with hints that teach, daily puzzles and stats.*
- **Full description** (4000 characters max): features (6 levels, daily puzzle, step-by-step hints, notes, number lock, stats and history, 6 languages, light/dark, no account, works offline; ads are only optional videos the player chooses to watch).
- **App icon:** 512 × 512, 32-bit PNG, up to 1 MB:
  ```bash
  node -e "require('sharp')('assets/icon-only.png').resize(512,512).png().toFile('play-icon-512.png')"
  ```
  (or any image editor). Don't add rounded corners; Play applies its own mask.
- **Feature graphic:** 1024 × 500. Use the icon mark on the `#0a0a0a` or `#fafafa` background with the word "Sudoku".
- **Phone screenshots:** at least 2; 4–6 is better. Good screens: home, play with a locked number, hint sheet, stats, daily, win. From the emulator:
  ```bash
  adb exec-out screencap -p > shot-play.png
  ```
- **Category:** Games → **Puzzle**. Tags: Sudoku, Logic, Number.
- **Contact details:** email (required), website (optional, e.g. the sudoku-game site).

Do the same for each translated listing you want (Italiano, Français, Deutsch, Español, 日本語). This is optional; Play can also show machine translations.

## 5. Play App Signing (on the first upload)

On the first release, Play asks how to sign the app:
- Keep the default, **"Let Google manage and protect your app signing key"** (Google-generated key). You don't need to upload anything else.
- The key that signed the first AAB, `~/keys/sudoku-upload.jks` (alias `upload`), becomes the registered **upload key**. Every later AAB must be signed with it, and the Release workflow already does that.
- Check it after the upload under **Test and release → App integrity → App signing**. The *Upload key certificate* SHA-256 must be
  `4C:35:E3:75:2B:30:87:E5:AB:3A:70:96:6E:7A:1F:35:2B:72:BF:06:CF:15:AD:52:FB:56:C8:69:F5:35:32:EC`.
  The *App signing key* listed there is Google's. Apps installed from Play are signed with it, so they differ from the GitHub APK (see step 9).

If you ever lose the upload key or its password, Play lets you request an **upload key reset** from that same page. Losing it doesn't lose the app, but keep a backup of `~/keys/sudoku-upload.jks` and its password somewhere safe anyway.

## 6. First upload: internal testing

Internal testing is instant, has no review wait, and allows up to 100 testers. It's the quickest way to check the build.

1. **Test and release → Testing → Internal testing → Testers:** create an email list, add your own Google account, and save.
2. **Create new release** → accept Play App Signing (step 5) → upload `sudoku-v1.2.aab`.
3. Release name: `1.2 (3)`. Release notes, for example:
   ```
   <en-US>
   Bigger board, long-press a number to lock it, game history and new stats, Support on Ko-fi.
   </en-US>
   ```
4. **Next → Save → Start rollout to Internal testing.**
5. Open the tester opt-in link (Testers tab) on your phone, accept, and install from Play.
   - If the GitHub v1.1 or v1.2 APK is installed, uninstall it first. Its signature differs from the Play-signed app. Export your data in Settings before uninstalling, then Import it afterwards.

Check the **pre-launch report** (Test and release → Quality → Pre-launch report). Google runs the app on real devices and lists crashes and accessibility warnings.

## 7. Closed testing: 12 testers, 14 days (new personal accounts)

1. **Testing → Closed testing → Create track** (or use the default *Alpha*).
2. Add testers by email list or Google Group. You need **at least 12 people opted in**, and they must stay opted in for **14 days in a row**.
3. **Create new release** → **Add from library** → pick the 1.2 (3) bundle you already uploaded → roll out.
4. Testers open the opt-in link, accept, and install. Ask them to actually play a bit: Google looks at engagement.
5. The first closed or production release goes through **review**, which usually takes hours to a few days.
6. After 14 days, **Dashboard → Apply for production access**. Answer the questionnaire about the test (what feedback you got, what you changed).

## 8. Production

Once production access is granted:
1. **Test and release → Production → Countries/regions:** add all countries, or the ones you want.
2. **Create new release → Add from library** (or upload a newer AAB) → release notes → **Start rollout**.
   - A **staged rollout** (e.g. 20%) is safer. Raise it to 100% from the same page.
3. Review again. When the app is live, it appears at
   `https://play.google.com/store/apps/details?id=com.egenesio.sudoku`.

## 9. Every later release

1. Bump `versionCode` (it must be higher than any version ever uploaded) and `versionName` in `android/app/build.gradle`. Bump `package.json` as well, for consistency.
2. Commit, then `git tag vX.Y && git push origin main vX.Y`. The Release workflow publishes `sudoku-vX.Y` with the signed AAB.
3. Play Console → the track you want → **Create new release** → upload `sudoku-vX.Y.aab` → notes → rollout.

Two separate install channels exist, and they can't update each other:
- **GitHub APK:** signed with your upload key.
- **Play install:** signed with Google's app signing key.

A phone with one must uninstall it to switch to the other. That's why Export/Import in Settings matters.

## Optional later

- Automate the upload with a service-account JSON key stored as a CI secret, plus a step such as `r0adkll/upload-google-play` in `release.yml` to the internal track. That needs a Google Cloud service account given access in Play Console → Users and permissions. Never commit the JSON key.
- Bump `targetSdk` when Google raises the yearly requirement. The app currently targets 36, which is current.
