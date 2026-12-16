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
    // iOS: a stand-in for the NativeChrome plugin (real UIKit bars in the
    // app), drawn as plain boxes so the page's spacing can be checked
    if (platform === 'ios') {
        var nc = {};
        var emit = function (e, d) { (nc[e] || []).forEach(function (f) { f(d); }); };
        window.__native = emit; // fake a native tap from the console: __native('topBarAction', { id: 'level:easy' })
        var box = function (css) {
            var d = document.createElement('div');
            d.style.cssText = 'position:fixed;left:0;right:0;z-index:9999;display:none;align-items:center;justify-content:space-around;' +
                'font:600 11px -apple-system,system-ui;color:#888;background:rgba(128,128,128,.25);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);' + css;
            document.documentElement.appendChild(d);
            return d;
        };
        var tab, top;
        var ready = function () {
            if (tab) return;
            tab = box('bottom:0;height:83px;padding-bottom:34px;box-sizing:border-box');
            top = box('top:59px;height:44px;padding:0 16px');
            setTimeout(function () { emit('layout', { tabBar: 83, topBar: 44 }); }, 0);
        };
        var show = function (el, v) { if (v !== undefined) el.style.display = v ? 'flex' : 'none'; };
        // like the app's native-bridge.js: plugins live on Capacitor.Plugins only
        // (no registerPlugin / isPluginAvailable here, so a call to them fails as in the app)
        window.Capacitor.Plugins.NativeChrome = {
            addListener: function (e, fn) { (nc[e] = nc[e] || []).push(fn); return ok({ remove: function () {} }); },
            setAppearance: function () { return ok(); },
            setTabs: function (o) {
                ready();
                tab.innerHTML = '';
                o.tabs.forEach(function (t) {
                    var b = document.createElement('button');
                    b.textContent = t.title;
                    b.dataset.id = t.id;
                    b.style.cssText = 'font:inherit;color:inherit;background:none;border:0;padding:8px';
                    b.onclick = function () { emit('tabSelected', { id: t.id }); };
                    tab.appendChild(b);
                });
                return ok();
            },
            setTabBar: function (o) {
                ready();
                show(tab, o.visible);
                if (o.selected) tab.querySelectorAll('button').forEach(function (b) { b.style.color = b.dataset.id === o.selected ? '#8fa8ff' : ''; });
                return ok();
            },
            setTopBar: function (o) {
                ready();
                show(top, o.visible);
                top.innerHTML = '<span>&lsaquo;</span><span style="text-align:center">' + (o.title || '') + '<br><small>' + (o.subtitle || '') + '</small></span><span>' + (o.paused ? '&#9654;' : '&#10073;&#10073;') + ' &middot;&middot;&middot;</span>';
                console.log('[native] topBar', JSON.stringify(o.menu || {}));
                return ok();
            },
            alert: function (o) { console.log('[native] alert', JSON.stringify(o)); return ok({ index: 0 }); },
            actionSheet: function (o) { console.log('[native] actionSheet', JSON.stringify(o)); return ok({ index: -1 }); },
            setButtons: function (o) {
                document.querySelectorAll('.stub-glass').forEach(function (n) { n.remove(); });
                (o.buttons || []).forEach(function (b) {
                    var n = document.createElement('div');
                    n.className = 'stub-glass';
                    n.textContent = b.symbol === 'chevron.backward' ? '‹' : b.symbol === 'xmark' ? '×' : b.symbol === 'questionmark' ? '?' : '⇪';
                    n.style.cssText = 'position:fixed;z-index:2147483647;display:grid;place-items:center;border-radius:50%;background:rgba(128,128,128,.55);color:#fff;font:600 20px system-ui;' +
                        'left:' + b.x + 'px;top:' + b.y + 'px;width:' + b.size + 'px;height:' + b.size + 'px';
                    n.onclick = function () { emit('buttonTap', { id: b.id }); };
                    document.documentElement.appendChild(n);
                });
                return ok();
            },
            haptic: function (o) { console.log('[native] haptic', JSON.stringify(o)); return ok(); },
            setSwipeBack: function (o) { console.log('[native] setSwipeBack', JSON.stringify(o)); return ok(); },
        };
    }
    // simulate the Android back button from the console: __back()
    window.__back = function () { (listeners.backButton || []).forEach(function (f) { f({}); }); };
    // fake safe areas so layouts can be checked: an iPhone notch + home indicator
    var s = document.createElement('style');
    s.textContent = platform === 'ios'
        ? ':root{--preview-top:59px;--preview-bottom:34px}'
        : ':root{--preview-top:28px;--preview-bottom:24px}';
    document.head.appendChild(s);
})();
