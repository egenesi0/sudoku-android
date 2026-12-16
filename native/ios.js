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
    // a light tick for tab changes and menu picks only (and only with
    // Haptics on in Me); moves, mistakes and wins keep the game's own
    function tick() {
        if (NC.haptic && (!SN.hapticsEnabled || SN.hapticsEnabled())) NC.haptic({ style: 'selection' });
    }
    // WebKit only shows :active pressed states once the page listens for
    // touches; without it every button feels a beat late
    document.addEventListener('touchstart', function () {}, { passive: true });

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
        if (e.id !== currentTab()) tick();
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
        else if (id === 'restart') { tick(); $('#new-restart').click(); }
        else if (id === 'rules') $('#open-rules').click();
        else if (id.indexOf('level:') === 0) { tick(); startLevel(id.slice(6)); }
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
        syncSwipe();
        if (NC.setButtons) syncButtonsSoon();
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
    if ($('#dlg-settings')) watch.observe($('#dlg-settings'), { attributes: true, attributeFilter: ['data-sub'] });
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
    // Continue and New game on one line: with a game to continue, New game
    // folds into a round + button at the end of the row (app.css)
    var resumeBtn = $('#resume');
    if (homeNew && resumeBtn) {
        var homeRow = document.createElement('div');
        homeRow.className = 'home-row';
        resumeBtn.before(homeRow);
        homeRow.appendChild(resumeBtn);
        homeRow.appendChild(homeNew);
        // Continue as the mockup's card: CONTINUE, the level large, then
        // time and the rest; the game keeps writing "Level · time" in
        // #resume-meta, which stays as the source
        var metaSrc = $('#resume-meta');
        if (metaSrc) {
            var lvEl = document.createElement('span');
            lvEl.className = 'resume__level';
            var restEl = document.createElement('span');
            restEl.className = 'resume__rest';
            metaSrc.after(lvEl, restEl);
            var splitMeta = function () {
                var parts = metaSrc.textContent.split(' · ');
                lvEl.textContent = parts.shift() || '';
                restEl.textContent = parts.join(' · ');
            };
            splitMeta();
            new MutationObserver(splitMeta).observe(metaSrc, { childList: true, characterData: true, subtree: true });
        }
        var nameNew = function () { homeNew.setAttribute('aria-label', text('#home-new span')); };
        nameNew();
        document.addEventListener('langchange', function () { setTimeout(nameNew, 0); });
    }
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
            if (i >= 0 && i < levels.length) { tick(); startLevel(levels[i].id); }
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
    // Round glass buttons over the page (home ?, back on Me sub-pages and
    // Statistics, close and share on Win) are UIKit buttons from the plugin,
    // so they get real Liquid Glass. The web buttons stay in place, invisible,
    // as the source of the position and the click. Like a navigation bar's
    // buttons they stay put while the page scrolls under them.
    // ------------------------------------------------------------------
    // Win: close (= Home) and share, as in the mockup
    var winDlg = $('#dlg-win');
    if (winDlg) {
        var winTop = document.createElement('div');
        winTop.className = 'win-top';
        winTop.innerHTML =
            '<button type="button" class="glass-btn win-close"></button>' +
            '<button type="button" class="glass-btn win-share"></button>';
        winDlg.prepend(winTop);
        var labelWin = function () {
            $('.win-close', winTop).setAttribute('aria-label', text('#win-home') || 'Home');
            $('.win-share', winTop).setAttribute('aria-label', s('share'));
        };
        labelWin();
        document.addEventListener('langchange', function () { setTimeout(labelWin, 0); });
        $('.win-close', winTop).addEventListener('click', function () { $('#win-home').click(); });
        $('.win-share', winTop).addEventListener('click', function () {
            var rows = Array.prototype.map.call(winDlg.querySelectorAll('#win-list li'), function (li) {
                return li.textContent.replace(/\s+/g, ' ').trim();
            }).slice(0, 3);
            var msg = 'Sudoku.\n' + rows.join(' · ') + '\n' + text('#win-score') + ' ' + (SN.g ? SN.g('points') : '');
            var Share = Cap.Plugins.Share;
            if (Share) Share.share({ text: msg.trim() }).catch(function () {});
        });
    }

    var GLASS = [
        { sel: '.home__help', symbol: 'questionmark' },
        { sel: '.stats-back', symbol: 'chevron.backward' },
        { sel: '.me-sub__back', symbol: 'chevron.backward' },
        { sel: '.win-close', symbol: 'xmark' },
        { sel: '.win-share', symbol: 'square.and.arrow.up' },
    ];
    var glassById = {};
    var glassN = 0;
    function topLayer() {
        var open = document.querySelectorAll('dialog[open]');
        if (open.length) return open[open.length - 1];
        return $('.screen.active');
    }
    function scroller(n) {
        var d = n.closest('dialog');
        return d || document.scrollingElement || document.documentElement;
    }
    function syncButtons(hideOnly) {
        if (swipe) return; // the plugin fades them while the page moves
        var layer = topLayer();
        var list = [];
        GLASS.forEach(function (g) {
            document.querySelectorAll(g.sel).forEach(function (b) {
                if (!b.dataset.glass) {
                    b.dataset.glass = 'g' + (++glassN);
                    b.setAttribute('aria-hidden', 'true');
                    b.tabIndex = -1;
                    glassById[b.dataset.glass] = b;
                }
                if (!layer || !layer.contains(b) || !b.offsetParent) return;
                var r = b.getBoundingClientRect();
                if (!r.width) return;
                var sc = scroller(b);
                list.push({
                    id: b.dataset.glass,
                    symbol: g.symbol,
                    label: b.getAttribute('aria-label') || b.title || '',
                    x: Math.round(r.left),
                    y: Math.round(r.top + (sc.scrollTop || 0)),
                    size: Math.round(r.width),
                });
            });
        });
        if (hideOnly) {
            // right away: only take away buttons that left; new ones wait
            // until the screen or sheet has finished coming in
            var now = {};
            list.forEach(function (b) { now[b.id] = 1; });
            list = shownButtons.filter(function (b) { return now[b.id]; });
        }
        if (!same('buttons', list)) NC.setButtons({ buttons: list });
        shownButtons = list;
    }
    var shownButtons = [];
    var buttonsTimer = 0;
    function syncButtonsSoon() {
        syncButtons(true);
        clearTimeout(buttonsTimer);
        buttonsTimer = setTimeout(syncButtons, 380);
    }
    if (NC.setButtons) {
        root.classList.add('native-glass');
        NC.addListener('buttonTap', function (e) {
            var b = glassById[e.id];
            if (b) b.click();
        });
        addEventListener('resize', syncButtonsSoon);
    }

    // ------------------------------------------------------------------
    // Swipe from the left edge to go back, as in a navigation stack:
    // play → home, a Me sub-page → Me, Statistics → Me. The plugin's edge
    // gesture reports the finger; the page slides with it (the native top
    // bar slides on the Swift side) and the back action runs when it lets go.
    // ------------------------------------------------------------------
    function backTarget() {
        var dlg = $('#dlg-settings');
        if (dlg && dlg.open) {
            if (!dlg.dataset.sub || document.querySelector('dialog[open]:not(#dlg-settings)')) return null;
            var page = $('.me-sub[data-sub="' + dlg.dataset.sub + '"]', dlg);
            return page && { el: page, peek: dlg, back: function () { SN.closeSubNow ? SN.closeSubNow() : $('.me-sub__back', page).click(); } };
        }
        if (document.querySelector('dialog[open]')) return null;
        var screen = body.dataset.screen;
        if (screen === 'play') return { el: $('#main'), back: function () { $('.playbar__back').click(); } };
        if (screen === 'stats' && $('.stats-back')) return { el: $('#main'), back: function () { $('.stats-back').click(); } };
        return null;
    }
    var swipe = null;
    var swipeOn = null;
    function syncSwipe() {
        var on = !!backTarget();
        if (on === swipeOn) return;
        swipeOn = on;
        if (NC.setSwipeBack) NC.setSwipeBack({ enabled: on });
    }
    function settle(t) {
        var el = t.el;
        if (t.peek) t.peek.classList.remove('swipe-peek');
        el.classList.remove('swiping', 'swipe-settle');
        el.style.transform = '';
        el.style.removeProperty('--swipe-p');
    }
    NC.addListener('swipeBack', function (e) {
        if (e.state === 'began') {
            swipe = backTarget();
            if (swipe) {
                swipe.el.classList.add('swiping');
                if (swipe.peek) swipe.peek.classList.add('swipe-peek');
            }
        }
        if (!swipe) return;
        var el = swipe.el;
        var p = Math.min(1, e.x / e.width);
        if (e.state === 'began' || e.state === 'changed') {
            el.style.transform = 'translate3d(' + e.x + 'px,0,0)';
            el.style.setProperty('--swipe-p', p.toFixed(3));
            return;
        }
        var done = e.state === 'ended' && e.completed;
        var target = swipe;
        swipe = null;
        el.classList.add('swipe-settle');
        el.style.transform = 'translate3d(' + (done ? e.width : 0) + 'px,0,0)';
        el.style.setProperty('--swipe-p', done ? '1' : '0');
        setTimeout(function () {
            if (done) {
                el.style.visibility = 'hidden';
                target.back();
                requestAnimationFrame(function () {
                    settle(target);
                    el.style.visibility = '';
                });
            } else settle(target);
        }, 250);
    });

    // ------------------------------------------------------------------
    // Start
    // ------------------------------------------------------------------
    syncAppearance();
    sendTabs();
    sync();
})();
