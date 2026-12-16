// ios.js — real UIKit chrome for the iOS app (runs after ui.js).
// The NativeChrome plugin (ios/App/App/NativeChromePlugin.swift) draws a
// UITabBar, a navigation bar for the play screen and system alerts; on
// iOS 26 they are Liquid Glass. ui.js still builds its web tab bar and
// header: they stay in the page as the source of truth (state, labels,
// click handlers) and app.css hides them once html.native-chrome is set.
// Menus and pickers in the page use the WebView's own native controls
// (<select> opens a UIMenu, <input type="time"> the system time picker).
// Android and the website never run this file.
(function () {
    'use strict';

    var Cap = window.Capacitor;
    if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform() || Cap.getPlatform() !== 'ios') return;
    // The app has no @capacitor/core bundle: native-bridge.js only, so there is
    // no Capacitor.registerPlugin. Every plugin registered in Swift (also with
    // bridge.registerPluginInstance) shows up on Capacitor.Plugins.
    var NC = Cap.Plugins && Cap.Plugins.NativeChrome;
    if (!NC) { console.warn('[ios] NativeChrome plugin missing: keeping the web bars'); return; }
    var SN = window.SudokuNative || {};
    var root = document.documentElement;
    var body = document.body;
    var $ = function (sel, r) { return (r || document).querySelector(sel); };
    var text = function (sel) { var n = $(sel); return n ? n.textContent.trim() : ''; };
    var s = function (k) { return SN.str ? SN.str(k) : k; };

    root.classList.add('native-chrome');

    // ------------------------------------------------------------------
    // Light/dark and accent follow the app's own theme setting
    // ------------------------------------------------------------------
    function accent() { return getComputedStyle(root).getPropertyValue('--accent').trim(); }
    function syncAppearance() {
        NC.setAppearance({ dark: root.getAttribute('data-theme') !== 'light', tint: accent() });
    }

    // ------------------------------------------------------------------
    // Tab bar
    // ------------------------------------------------------------------
    var TABS = [
        { id: 'home', symbol: 'square.grid.3x3', selectedSymbol: 'square.grid.3x3.fill' },
        { id: 'daily', symbol: 'calendar' },
        { id: 'settings', symbol: 'person.crop.circle', selectedSymbol: 'person.crop.circle.fill' },
    ];
    function webTab(id) { return $('.tabbar__item[data-tab="' + id + '"]'); }
    function sendTabs() {
        NC.setTabs({
            tint: accent(),
            selected: currentTab(),
            tabs: TABS.map(function (t) {
                var label = $('.tabbar__label', webTab(t.id));
                return { id: t.id, title: label ? label.textContent.trim() : t.id, symbol: t.symbol, selectedSymbol: t.selectedSymbol || t.symbol };
            }),
        });
    }
    function currentTab() {
        var on = $('.tabbar__item.active');
        return on ? on.dataset.tab : 'home';
    }
    NC.addListener('tabSelected', function (e) {
        var b = webTab(e.id);
        if (b) b.click(); // ui.js routes it (and scrolls to the top on a second tap)
    });

    // the bars' heights, for the page's padding
    NC.addListener('layout', function (e) {
        root.style.setProperty('--native-tab-h', Math.round(e.tabBar) + 'px');
        root.style.setProperty('--native-top-h', Math.round(e.topBar) + 'px');
    });

    // ------------------------------------------------------------------
    // Play screen: navigation bar with back, pause and a "more" menu
    // ------------------------------------------------------------------
    var quiet = false; // while a menu choice drives the game's own sheet off-screen
    function menu() {
        var levels = SN.levels ? SN.levels() : [];
        return {
            items: [
                {
                    title: text('#win-next') || 'New game',
                    symbol: 'plus',
                    items: [{
                        inline: true,
                        title: text('#new-warn'),
                        items: levels.map(function (lv) {
                            return lv.open
                                ? { id: 'level:' + lv.id, title: lv.name }
                                : { id: 'level:' + lv.id, title: lv.name, subtitle: lv.need, symbol: 'lock', disabled: true };
                        }),
                    }],
                },
                {
                    inline: true,
                    items: [
                        { id: 'restart', title: text('#new-restart'), symbol: 'arrow.counterclockwise' },
                        { id: 'rules', title: ($('#open-rules') && $('#open-rules').getAttribute('aria-label')) || 'How to play', symbol: 'questionmark.circle' },
                    ],
                },
            ],
        };
    }

    function startLevel(lv) {
        quiet = true;
        root.classList.add('quiet-new');
        $('#play-new').click(); // the game's Select difficulty, kept invisible
        var row = $('#new-level-list .row[data-level="' + lv + '"]');
        if (row) row.click();
        else window.closePopup($('#dlg-new'));
        setTimeout(function () {
            root.classList.remove('quiet-new');
            quiet = false;
            sync();
        }, 500);
    }

    NC.addListener('topBarAction', function (e) {
        var id = e.id || '';
        if (id === 'back') $('.playbar__back').click();
        else if (id === 'pause') $('.playbar__pause').click();
        else if (id === 'restart') $('#new-restart').click();
        else if (id === 'rules') $('#open-rules').click();
        else if (id.indexOf('level:') === 0) startLevel(id.slice(6));
    });

    // ------------------------------------------------------------------
    // Which bar shows when
    // ------------------------------------------------------------------
    var last = {};
    function same(k, v) {
        var j = JSON.stringify(v);
        if (last[k] === j) return true;
        last[k] = j;
        return false;
    }
    function sync() {
        if (quiet) return;
        var screen = body.dataset.screen || 'home';
        // a sheet or alert from the page covers the whole screen: no bars over it
        var modal = !!document.querySelector('dialog[open]:not(#dlg-settings)');
        var onPlay = screen === 'play';
        var tab = { visible: !onPlay && screen !== 'install' && !modal, selected: currentTab() };
        if (!same('tab', tab)) NC.setTabBar(tab);
        var top = {
            visible: onPlay && !modal,
            title: text('#pb-level'),
            subtitle: text('#pb-score'),
            paused: $('#pause').classList.contains('is-paused'),
            labels: { back: s('back'), more: s('more'), pause: $('#pause').getAttribute('aria-label') || 'Pause', resume: text('#resume-play') },
        };
        if (onPlay) top.menu = menu();
        if (!same('top', top)) NC.setTopBar(top);
    }

    var watch = new MutationObserver(sync);
    watch.observe(body, { attributes: true, attributeFilter: ['data-screen'] });
    watch.observe(body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    ['#pb-level', '#pb-score'].forEach(function (sel) {
        if ($(sel)) watch.observe($(sel), { childList: true, characterData: true, subtree: true });
    });
    watch.observe($('#pause'), { attributes: true, attributeFilter: ['class'] });
    // tab state lives on the web tab bar's buttons
    watch.observe($('.tabbar'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('hashchange', function () { setTimeout(sync, 0); });

    document.addEventListener('langchange', function () {
        setTimeout(function () { last = {}; sendTabs(); sync(); }, 0);
    });
    new MutationObserver(function () {
        syncAppearance();
        last = {};
        sendTabs();
        sync();
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    // ------------------------------------------------------------------
    // Alerts: the game's confirm box becomes a system alert
    // ------------------------------------------------------------------
    var showModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () {
        if (this.id !== 'dlg-confirm') return showModal.apply(this, arguments);
        var cancel = $('#dlg-confirm [data-close]');
        NC.alert({
            message: text('#confirm-text'),
            actions: [
                { title: cancel ? cancel.textContent.trim() : 'Cancel', style: 'cancel' },
                { title: text('#confirm-ok') || 'OK', style: 'destructive' },
            ],
        }).then(function (r) {
            if (r && r.index === 1) $('#confirm-ok').click();
        });
    };

    // ------------------------------------------------------------------
    // Home "New game": an action sheet from the button
    // ------------------------------------------------------------------
    function rectOf(n) {
        var r = n.getBoundingClientRect();
        return { x: r.left, y: r.top, width: r.width, height: r.height };
    }
    var homeNew = $('#home-new');
    if (homeNew) homeNew.addEventListener('click', function (e) {
        e.stopImmediatePropagation();
        e.preventDefault();
        var levels = SN.levels ? SN.levels() : [];
        var hasGame = !!$('#resume') && !$('#resume').hidden;
        var actions = levels.map(function (lv) {
            return { title: lv.open ? lv.name : lv.name + ' (' + lv.need + ')', disabled: !lv.open };
        });
        actions.push({ title: text('#dlg-confirm [data-close]') || 'Cancel', style: 'cancel' });
        NC.actionSheet({
            title: text('#new-title'),
            message: hasGame ? text('#new-warn') : undefined,
            rect: rectOf(homeNew),
            actions: actions,
        }).then(function (r) {
            var i = r ? r.index : -1;
            if (i >= 0 && i < levels.length) startLevel(levels[i].id);
        });
    }, true);

    // ------------------------------------------------------------------
    // Me: Theme and Language as native menus, Time as the system picker.
    // A transparent <select>/<input> lies over each row; tapping it opens
    // the WebView's own UIKit control right at the row.
    // ------------------------------------------------------------------
    function overlay(row, control) {
        var li = row.closest('li');
        if (!li) return;
        li.classList.add('native-overlay');
        control.classList.add('native-overlay__control');
        control.setAttribute('aria-label', (row.querySelector('.toggle__text') || row).textContent.trim());
        li.appendChild(control);
    }

    var appearanceRow = $('#set-appearance');
    if (appearanceRow) {
        var themeSel = document.createElement('select');
        var fillTheme = function () {
            themeSel.innerHTML = '';
            ['light', 'dark'].forEach(function (v) {
                var o = document.createElement('option');
                o.value = v;
                o.textContent = s(v);
                themeSel.appendChild(o);
            });
            themeSel.value = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            themeSel.setAttribute('aria-label', text('#set-appearance .toggle__text'));
        };
        fillTheme();
        overlay(appearanceRow, themeSel);
        themeSel.addEventListener('change', function () {
            var cur = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            if (themeSel.value !== cur) appearanceRow.click(); // ui.js toggles, with its reveal from the row
        });
        document.addEventListener('langchange', function () { setTimeout(fillTheme, 0); });
        new MutationObserver(fillTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    }

    var languageRow = $('#set-language');
    if (languageRow) {
        var langSel = document.createElement('select');
        document.querySelectorAll('.native-lang .row[data-lang]').forEach(function (b) {
            var o = document.createElement('option');
            o.value = b.dataset.lang;
            o.textContent = text('.native-lang .row[data-lang="' + b.dataset.lang + '"] .row__name');
            langSel.appendChild(o);
        });
        var syncLang = function () { langSel.value = root.getAttribute('lang') || 'en'; };
        syncLang();
        overlay(languageRow, langSel);
        langSel.addEventListener('change', function () {
            var li = $('#lang-menu li[data-lang="' + langSel.value + '"]');
            if (li) li.click();
        });
        new MutationObserver(syncLang).observe(root, { attributes: true, attributeFilter: ['lang'] });
    }

    var timeRow = $('#set-ntime');
    if (timeRow && SN.reminderTime) {
        var timeIn = document.createElement('input');
        timeIn.type = 'time';
        timeIn.step = 300;
        var pad = function (n) { return String(n).padStart(2, '0'); };
        var syncTime = function () {
            var t = SN.reminderTime();
            timeIn.value = pad(t.hour) + ':' + pad(t.minute);
        };
        syncTime();
        overlay(timeRow, timeIn);
        timeIn.addEventListener('focus', syncTime);
        timeIn.addEventListener('change', function () {
            var m = /^(\d{1,2}):(\d{2})/.exec(timeIn.value);
            if (!m) return syncTime(); // "Reset" in the picker: keep the old time
            SN.setReminderTime(+m[1], +m[2]);
        });
    }

    // ------------------------------------------------------------------
    // Switches: WebKit's native iOS switch (iOS 17.4+) for every toggle
    // ------------------------------------------------------------------
    if ('switch' in HTMLInputElement.prototype) {
        root.classList.add('native-switch');
        var makeSwitches = function () {
            document.querySelectorAll('label.toggle input[type="checkbox"]:not([switch])').forEach(function (i) {
                i.setAttribute('switch', '');
            });
        };
        makeSwitches();
        new MutationObserver(makeSwitches).observe($('#dlg-settings'), { childList: true, subtree: true });
    }

    // ------------------------------------------------------------------
    // Start
    // ------------------------------------------------------------------
    syncAppearance();
    sendTabs();
    sync();
})();
