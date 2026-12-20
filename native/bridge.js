// bridge.js — glue between the web game and the native app (Capacitor).
// Copied into www/ by scripts/build-web.mjs and loaded as a plain script in
// <head>, before the game's own scripts. Only exists in the app, never on
// the website. Uses Capacitor.Plugins directly (no bundler).
(function () {
    'use strict';

    var Cap = window.Capacitor;
    if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

    var P = Cap.Plugins;
    var platform = Cap.getPlatform();
    var root = document.documentElement;

    // Set early so app-only CSS applies before first paint
    // (js/platform.js sets the same value again later).
    root.dataset.platform = platform;

    // Debug builds (com.egenesio.sudoku.dev, "Sudoku dev") use the release accent and say
    // "dev" on home (native/app.css). The flag is remembered for the next
    // launch so the colour is right from the first frame.
    try {
        if (localStorage.getItem('native:dev') === '1') root.dataset.dev = '';
    } catch (e) {}
    // Pure black (Me > Settings): an all-black dark theme for OLED screens
    // (native/app.css). Read from the localStorage mirror before first paint,
    // then again from Preferences once storage has loaded.
    try {
        if (localStorage.getItem('pureBlack') === '1') root.dataset.black = '';
    } catch (e) {}
    if (P.App && P.App.getInfo) P.App.getInfo().then(function (info) {
        var dev = /\.dev$/.test(info.id || '');
        if (dev) root.dataset.dev = '';
        else delete root.dataset.dev;
        try { localStorage.setItem('native:dev', dev ? '1' : '0'); } catch (e) {}
    }).catch(function () {});

    // -----------------------------------------------------------------
    // Storage: window.SudokuStorage, backed by @capacitor/preferences.
    // The game reads synchronously, so everything is loaded into memory
    // first (`ready`), then every write goes to memory, to Preferences,
    // and to localStorage as a fast mirror (the theme is read from it
    // before first paint). iOS may clear WebView localStorage; Preferences
    // survives that.
    // -----------------------------------------------------------------
    var MIGRATED = '__sudoku_migrated';
    var cache = new Map();

    function mirror(fn) {
        try {
            fn(window.localStorage);
        } catch (e) {}
    }
    function persist(promise) {
        if (promise && promise.catch) promise.catch(function (e) {
            console.error('[bridge] Preferences write failed', e);
        });
    }

    function localEntries() {
        var out = [];
        mirror(function (ls) {
            for (var i = 0; i < ls.length; i++) {
                var k = ls.key(i);
                out.push([k, ls.getItem(k)]);
            }
        });
        return out;
    }

    async function loadStorage() {
        var Prefs = P.Preferences;
        var keys = (await Prefs.keys()).keys;

        if (keys.indexOf(MIGRATED) === -1) {
            // First launch with native storage: copy whatever the WebView
            // already had (e.g. an earlier build) into Preferences.
            var entries = localEntries();
            for (var j = 0; j < entries.length; j++) {
                await Prefs.set({ key: entries[j][0], value: entries[j][1] });
            }
            await Prefs.set({ key: MIGRATED, value: '1' });
            keys = (await Prefs.keys()).keys;
        }

        var values = await Promise.all(
            keys.map(function (k) {
                return Prefs.get({ key: k });
            }),
        );
        keys.forEach(function (k, i) {
            if (k !== MIGRATED && values[i].value != null) cache.set(k, values[i].value);
        });

        // Preferences is the source of truth: refresh the localStorage mirror
        mirror(function (ls) {
            cache.forEach(function (v, k) {
                ls.setItem(k, v);
            });
        });

        // the <head> script may have picked the system theme because the
        // mirror was empty; apply the saved one
        var theme = cache.get('theme');
        if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
        if (cache.get('pureBlack') === '1') root.dataset.black = '';
        else delete root.dataset.black;
    }

    var ready = loadStorage().catch(function (e) {
        // Fall back to whatever localStorage has, so the game still starts.
        console.error('[bridge] Preferences load failed, using localStorage', e);
        localEntries().forEach(function (kv) {
            cache.set(kv[0], kv[1]);
        });
    });

    window.SudokuStorage = {
        ready: ready,
        getItem: function (k) {
            return cache.has(k) ? cache.get(k) : null;
        },
        setItem: function (k, v) {
            v = String(v);
            cache.set(k, v);
            mirror(function (ls) {
                ls.setItem(k, v);
            });
            persist(P.Preferences.set({ key: k, value: v }));
        },
        removeItem: function (k) {
            cache.delete(k);
            mirror(function (ls) {
                ls.removeItem(k);
            });
            persist(P.Preferences.remove({ key: k }));
        },
        keys: function () {
            return Array.from(cache.keys());
        },
    };

    // -----------------------------------------------------------------
    // Haptics: window.SudokuNative (called by the game via nativeHook)
    // -----------------------------------------------------------------
    var HAPTICS_KEY = 'native:haptics';
    function hapticsEnabled() {
        return window.SudokuStorage.getItem(HAPTICS_KEY) !== '0';
    }
    function haptic(fn) {
        if (!hapticsEnabled()) return;
        try {
            var r = fn(P.Haptics);
            if (r && r.catch) r.catch(function () {});
        } catch (e) {}
    }
    window.SudokuNative = {
        hapticsEnabled: hapticsEnabled,
        setHapticsEnabled: function (on) {
            window.SudokuStorage.setItem(HAPTICS_KEY, on ? '1' : '0');
        },
        place: function () {
            haptic(function (h) { return h.impact({ style: 'LIGHT' }); });
        },
        // long-press on a number locks it (sudoku-game)
        lock: function () {
            haptic(function (h) { return h.impact({ style: 'MEDIUM' }); });
        },
        line: function () {
            haptic(function (h) { return h.impact({ style: 'MEDIUM' }); });
        },
        mistake: function () {
            haptic(function (h) { return h.notification({ type: 'WARNING' }); });
        },
        win: function () {
            haptic(function (h) { return h.notification({ type: 'SUCCESS' }); });
        },
    };

    // -----------------------------------------------------------------
    // Backgrounding: reuse the game's own "tab hidden" path, which pauses
    // the game and saves it. The WebView doesn't always report itself as
    // hidden, so we force document.hidden while the app is in background.
    // -----------------------------------------------------------------
    var backgrounded = false;
    function setBackground(bg) {
        if (bg === backgrounded) return;
        backgrounded = bg;
        if (bg) {
            Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } });
            Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } });
        } else {
            delete document.hidden; // back to the real getters
            delete document.visibilityState;
        }
        document.dispatchEvent(new Event('visibilitychange'));
    }
    document.addEventListener('pause', function () { setBackground(true); });
    document.addEventListener('resume', function () { setBackground(false); });

    function onApp(event, fn) {
        try {
            P.App.addListener(event, fn);
        } catch (e) {}
    }
    onApp('pause', function () { setBackground(true); });
    onApp('resume', function () { setBackground(false); syncStatusBar(); });
    onApp('appStateChange', function (s) { setBackground(!s.isActive); });

    // -----------------------------------------------------------------
    // Android back button: close a dialog → go home from any screen
    // (the game stays saved) → exit from home.
    // -----------------------------------------------------------------
    onApp('backButton', function () {
        // the top-most open dialog (the last one in the page), so a card
        // over the win screen or the Me page closes before what's under it
        var open = document.querySelectorAll('dialog[open]');
        var dlg = open[open.length - 1];
        if (dlg && dlg.id !== 'dlg-over') {
            // the game's own cancel handler closes it (same as Esc)
            dlg.dispatchEvent(new Event('cancel', { cancelable: true }));
            return;
        }
        var route = location.hash.replace(/^#\/?/, '').split('/')[0];
        // Statistics is opened from the Me tab, so back returns there
        if (route === 'stats' && window.SudokuNative && window.SudokuNative.openMe) {
            window.SudokuNative.openMe();
            return;
        }
        if (route && route !== 'home') {
            window.dispatchEvent(new Event('pagehide')); // game saves on pagehide
            location.hash = '#/';
            return;
        }
        P.App.exitApp();
    });

    // -----------------------------------------------------------------
    // Status bar follows the in-app theme.
    // Style "DARK" = light icons for dark backgrounds.
    // -----------------------------------------------------------------
    function syncStatusBar() {
        var dark = root.getAttribute('data-theme') !== 'light';
        // SystemBars is built into Capacitor core; the @capacitor/status-bar
        // plugin was dropped because its Android code calls APIs Play flags
        if (P.SystemBars) P.SystemBars.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(function () {});
        // Android only: colour of the strips behind the system bars on older
        // WebViews (same colours as the page background in css/style.css)
        if (P.WindowBackground) {
            var black = dark && root.hasAttribute('data-black');
            P.WindowBackground.setColor({ color: black ? '#000000' : dark ? '#1b1b1b' : '#f0eee8' }).catch(function () {});
        }
    }
    new MutationObserver(syncStatusBar).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-black'] });

    // -----------------------------------------------------------------
    // Ads: optional rewarded videos (@capacitor-community/admob), exposed to
    // the game as window.sudokuHost.rewarded = { available(), show(kind) }.
    // The game offers a video only when hints run out (an extra hint) or
    // after the 3rd mistake (continue). Never a banner or interstitial.
    // - non-personalised ads only (npa), no tracking, no ATT prompt
    // - Google's UMP consent form, shown only where the law needs it (EEA,
    //   UK, Switzerland: UMP decides), once the game is on screen; nothing
    //   is requested from AdMob before that check has run
    // - the rewarded video is loaded only when the game first asks for one
    // - window.sudokuHost.privacy drives the "Ad privacy choices" row in
    //   Settings (native/ui.js)
    // -----------------------------------------------------------------
    // The rewarded ad unit of the Sudoku Android app in AdMob (Apps > Sudoku >
    // Ad units > Rewarded). Release builds show no videos at all while this is
    // still a Google test unit (see adsAllowed), so test ads can't ship. Debug
    // builds ("Sudoku dev") always use the test unit. The app ID is in
    // android/app/src/main/res/values/admob.xml. See docs/ADS.md.
    var REWARDED_AD_ID = 'ca-app-pub-4705354204125790/3736881554';
    var TEST_REWARDED_AD_ID = 'ca-app-pub-3940256099942544/5224354917';
    var GOOGLE_TEST_PUBLISHER = 'ca-app-pub-3940256099942544';

    var AdMob = P.AdMob;
    var ads = {
        dev: null,          // debug build? (from App.getInfo, below)
        started: false,     // consent checked and the SDK initialised
        canRequest: false,  // UMP says ads may be requested
        privacyRequired: false,
        state: 'idle',      // idle | loading | loaded | failed
        failedAt: 0,
        loading: null,      // the pending prepare promise
        showing: false,
    };
    function adUnit() {
        return ads.dev ? TEST_REWARDED_AD_ID : REWARDED_AD_ID;
    }
    // a release build with the test unit still in place shows nothing
    function adsAllowed() {
        if (!AdMob || ads.dev === null) return false;
        return ads.dev || REWARDED_AD_ID.indexOf(GOOGLE_TEST_PUBLISHER) !== 0;
    }
    function adsEvent() {
        document.dispatchEvent(new CustomEvent('sudoku:ads'));
    }
    function applyConsent(info) {
        if (!info) return;
        ads.canRequest = !!info.canRequestAds;
        ads.privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
        adsEvent();
    }

    // debug or release? decides the ad unit and whether ads may run at all
    var adsBuild = (AdMob && P.App && P.App.getInfo ? P.App.getInfo() : Promise.reject())
        .then(function (info) { ads.dev = /\.dev$/.test(info.id || ''); })
        .catch(function () { ads.dev = false; });

    async function startAds() {
        await adsBuild;
        if (ads.started || !adsAllowed()) return;
        try {
            var info = await AdMob.requestConsentInfo();
            // shown only when UMP says this user needs it (GDPR regions)
            if (info.status === 'REQUIRED' && info.isConsentFormAvailable) {
                info = await AdMob.showConsentForm();
            }
            applyConsent(info);
            if (!ads.canRequest) return;
            await AdMob.initialize({
                // no ATT prompt (iOS only anyway) and nothing aimed at children
                tagForChildDirectedTreatment: false,
                tagForUnderAgeOfConsent: false,
                maxAdContentRating: 'ParentalGuidance',
            });
            ads.started = true;
            adsEvent();
        } catch (e) {
            console.warn('[bridge] ads unavailable', e);
        }
    }

    function preload() {
        if (!ads.started || ads.state === 'loading' || ads.state === 'loaded') return ads.loading;
        // after a failed load (offline, no fill) wait a little before trying again
        if (ads.state === 'failed' && Date.now() - ads.failedAt < 30000) return null;
        ads.state = 'loading';
        ads.loading = AdMob.prepareRewardVideoAd({ adId: adUnit(), npa: true, isTesting: false })
            .then(function () { ads.state = 'loaded'; adsEvent(); return true; })
            .catch(function (e) {
                console.warn('[bridge] rewarded ad failed to load', e);
                ads.state = 'failed';
                ads.failedAt = Date.now();
                return false;
            });
        return ads.loading;
    }

    function withTimeout(promise, ms) {
        return Promise.race([promise, new Promise(function (res) { setTimeout(function () { res(false); }, ms); })]);
    }

    // Plays the video. Resolves true once it has been watched to the reward and
    // closed; false if it couldn't load or show, or was closed early.
    // (showRewardVideoAd only settles when the reward is earned, so the
    // Dismissed event is what ends the wait.)
    async function showRewarded(kind) {
        if (ads.showing || !ads.started) return false;
        ads.showing = true;
        try {
            if (ads.state !== 'loaded') {
                var loaded = await withTimeout(preload() || Promise.resolve(false), 10000);
                if (!loaded || ads.state !== 'loaded') return false;
            }
            ads.state = 'idle'; // a rewarded ad is shown once; the next one loads on demand
            return await new Promise(function (resolve) {
                var rewarded = false;
                var handles = [];
                var settled = false;
                function done(ok) {
                    if (settled) return;
                    settled = true;
                    handles.forEach(function (h) { Promise.resolve(h).then(function (x) { if (x) x.remove(); }); });
                    resolve(ok);
                }
                handles.push(AdMob.addListener('onRewardedVideoAdReward', function () { rewarded = true; }));
                handles.push(AdMob.addListener('onRewardedVideoAdDismissed', function () { done(rewarded); }));
                handles.push(AdMob.addListener('onRewardedVideoAdFailedToShow', function () { done(false); }));
                Promise.all(handles).then(function () {
                    return AdMob.showRewardVideoAd().then(function () { rewarded = true; });
                }).catch(function () { done(false); });
            });
        } catch (e) {
            return false;
        } finally {
            ads.showing = false;
        }
    }

    window.sudokuHost = {
        rewarded: {
            // true when a video can be offered; asking also starts loading one
            available: function () {
                if (!ads.started || !adsAllowed()) return false;
                preload();
                return ads.state !== 'failed';
            },
            show: function (kind) {
                return showRewarded(kind === 'continue' ? 'continue' : 'hint');
            },
        },
        privacy: {
            // Google: show the entry point when privacyOptionsRequirementStatus is REQUIRED
            required: function () { return adsAllowed() && ads.privacyRequired; },
            show: function () {
                if (!AdMob) return Promise.resolve();
                return AdMob.showPrivacyOptionsForm()
                    .catch(function (e) { console.warn('[bridge] privacy options form failed', e); })
                    .then(function () { return AdMob.requestConsentInfo(); })
                    .then(function (info) {
                        applyConsent(info);
                        // consent given now for the first time: the SDK can start
                        if (ads.canRequest && !ads.started) return startAds();
                    })
                    .catch(function () {});
            },
        },
    };

    // -----------------------------------------------------------------
    // Splash screen: hide once the game has rendered (with a safety net).
    // -----------------------------------------------------------------
    var splashHidden = false;
    function hideSplash() {
        if (splashHidden || !P.SplashScreen) return;
        splashHidden = true;
        // switching away from the splash theme resets the window background
        // and bar styles, so apply ours again afterwards
        P.SplashScreen.hide({ fadeOutDuration: 200 })
            .catch(function () {})
            .then(function () { setTimeout(syncStatusBar, 250); });
    }
    ready.then(function () {
        syncStatusBar();
        // the game sets body[data-screen] when it shows its first screen
        (function waitForGame() {
            if (document.body && document.body.dataset.screen) {
                requestAnimationFrame(function () { requestAnimationFrame(hideSplash); });
                // the consent check (and its form, where required) once the game is up
                setTimeout(startAds, 1200);
            } else if (!splashHidden) {
                setTimeout(waitForGame, 50);
            }
        })();
    });
    setTimeout(hideSplash, 4000);
})();
