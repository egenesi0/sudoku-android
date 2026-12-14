# iOS: TestFlight from GitHub Actions (no Mac)

`.github/workflows/testflight.yml` builds the app on GitHub's macOS runner, signs it
and uploads it to TestFlight. Signing is Xcode's automatic signing driven by an
App Store Connect API key: Apple creates and keeps the distribution certificate
(cloud-managed) and the provisioning profile, so there is nothing to export from a
Mac and no fastlane match repo.

The repo is public, so macOS runner minutes are free.

## One-time setup (browser only)

1. **Find your Team ID.** developer.apple.com/account → Membership details →
   *Team ID* (10 characters, e.g. `AB12CD34EF`).
2. **Register the bundle ID.** developer.apple.com/account/resources/identifiers →
   `+` → *App IDs* → *App* → Description `Sudoku`, Bundle ID **Explicit**
   `com.egenesio.sudoku`. No capabilities needed (local notifications don't need
   the Push capability). Register.
3. **Create the app in App Store Connect.** appstoreconnect.apple.com → Apps → `+`
   → *New App*: platform iOS, name (must be unique on the App Store, e.g.
   "Sudoku – Eli" if "Sudoku" is taken), primary language, bundle ID
   `com.egenesio.sudoku`, SKU anything (e.g. `sudoku-mobile`), access Full.
4. **Create an API key.** App Store Connect → Users and Access → *Integrations* →
   *App Store Connect API* → Team Keys → (request access the first time) → `+`.
   Name `GitHub Actions`, access **Admin** (Admin is required for Xcode to create
   the cloud-managed distribution certificate; App Manager is not enough).
   Note the **Key ID** and the **Issuer ID** shown above the list, and download
   the `.p8` file. It can be downloaded only once.
5. **Add the repository secrets.** github.com/egenesi0/sudoku-mobile → Settings →
   Secrets and variables → Actions → *New repository secret*:

   | Secret | Value |
   |---|---|
   | `APPLE_TEAM_ID` | Team ID from step 1 |
   | `ASC_KEY_ID` | Key ID from step 4 |
   | `ASC_ISSUER_ID` | Issuer ID from step 4 |
   | `ASC_KEY_P8` | the whole content of the `.p8` file, including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines (`cat AuthKey_XXXX.p8`) |

   Then delete the `.p8` from Downloads or keep it in a password manager.

## Upload a build

Actions → **TestFlight** → *Run workflow* (branch `main`). About 10–15 minutes on
the runner, then Apple processes the build for another 5–30 minutes.

To also upload on every release tag (`v*`, same moment as the Android release),
add a repository **variable** (not secret) `TESTFLIGHT_ON_TAGS` = `true`.

Build numbers: version is `MARKETING_VERSION` from the project (e.g. 1.13), build
is `CURRENT_PROJECT_VERSION` plus the run number (e.g. `14.3`), so every upload is
unique without a commit.

## Install on your iPhone

1. App Store Connect → your app → **TestFlight** → *Internal Testing* → `+` → create
   a group (e.g. "Me") and add yourself (your Apple ID must be a user of the team,
   which the account holder already is). Turn on *Automatic distribution* so new
   builds go to the group.
2. Install the **TestFlight** app from the App Store on the iPhone, signed in with
   the same Apple ID. Accept the invite email, or open TestFlight: the build shows up.

Internal testing needs no App Review. Builds expire after 90 days.

## When something fails

- `No profiles for 'com.egenesio.sudoku' were found` or `No Accounts`: the bundle
  ID (step 2) is missing, the API key is not Admin, or a secret has a typo.
- `Cloud signing permission error`: the key is not Admin.
- `No suitable application records were found`: the app record (step 3) is missing
  or has a different bundle ID.
- `The bundle version must be higher than the previously uploaded version`: bump
  `CURRENT_PROJECT_VERSION` in `project.pbxproj`.

## Before App Store review (not needed for TestFlight)

- Ko-fi tip links (see IOS-TODO.md, guideline 3.1.1).
- The app targets iPhone **and iPad** (`TARGETED_DEVICE_FAMILY = 1,2`): the App Store
  then requires iPad screenshots and a reviewer may test on iPad. Set it to `1` to
  ship iPhone-only.
