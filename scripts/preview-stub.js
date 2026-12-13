// preview-stub.js — fakes the Capacitor runtime so the app build can be
// previewed in a desktop browser (PREVIEW=ios|android npm run build).
// Never shipped: only injected by build-web.mjs when PREVIEW is set.
(function () {
    var platform = document.currentScript.dataset.platform || 'ios';
    var ok = function (v) { return Promise.resolve(v); };
    var PREFIX = 'preview-prefs:';
    var listeners = {};
    window.Capacitor = {
        isNativePlatform: function () { return true; },
        getPlatform: function () { return platform; },
        Plugins: {
            Preferences: {
                keys: function () {
                    var out = [];
                    for (var i = 0; i < localStorage.length; i++) {
                        var k = localStorage.key(i);
                        if (k.indexOf(PREFIX) === 0) out.push(k.slice(PREFIX.length));
                    }
                    return ok({ keys: out });
                },
                get: function (o) { return ok({ value: localStorage.getItem(PREFIX + o.key) }); },
                set: function (o) { localStorage.setItem(PREFIX + o.key, o.value); return ok(); },
                remove: function (o) { localStorage.removeItem(PREFIX + o.key); return ok(); },
            },
            Haptics: {
                impact: function (o) { console.log('[haptic] impact', o.style); return ok(); },
                notification: function (o) { console.log('[haptic] notification', o.type); return ok(); },
            },
            SystemBars: { setStyle: function () { return ok(); } },
            SplashScreen: { hide: function () { return ok(); } },
            App: {
                addListener: function (e, fn) { (listeners[e] = listeners[e] || []).push(fn); return ok({ remove: function () {} }); },
                exitApp: function () { console.log('[app] exitApp'); },
            },
        },
    };
    // simulate the Android back button from the console: __back()
    window.__back = function () { (listeners.backButton || []).forEach(function (f) { f({}); }); };
    // fake safe areas so layouts can be checked: an iPhone notch + home indicator
    var s = document.createElement('style');
    s.textContent = platform === 'ios'
        ? ':root{--preview-top:59px;--preview-bottom:34px}'
        : ':root{--preview-top:28px;--preview-bottom:24px}';
    document.head.appendChild(s);
})();
