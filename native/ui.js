// ui.js — native-only markup hooks for the app (Phase 5 design pass).
// Runs (defer) after the page is parsed and before the game module, only
// inside the Android app. Everything it adds is styled by native/app.css
// under html[data-platform="android"]; the website never loads it.
//
// It adds:
//   - a bottom tab bar: Play · Daily · Stats · Settings
//   - a compact header on the play screen (back · level · pause · more)
//   - a "how to play" round button on home
//   - Settings as a full page with extra rows (haptics, appearance, language)
// and drives the game only through its existing buttons and routes.
(function () {
    'use strict';

    var Cap = window.Capacitor;
    if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

    var platform = Cap.getPlatform();
    var root = document.documentElement;
    var $ = function (s, r) { return (r || document).querySelector(s); };

    // ------------------------------------------------------------------
    // Strings the website doesn't have (the game's own keys are reused
    // through data-i18n wherever possible)
    // ------------------------------------------------------------------
    var STR = {
        en: { kofi: "Support on Ko-fi", thisMonth: "{t} this month", last10: "Last 10 games", cleanSolve: "Clean solve.", perfectN: "{n} with no mistakes", nOfM: "{n} of {m}", todayPuzzle: "Today’s puzzle", hintOf: "Hint {a} of {b}", hintWhere: "Row {r} · Column {c}", hintShow: "Show cell", replay: "Replay", hintPlace: "Place {n}", hintT_wrong: "Wrong number", hintT_naked: "Naked single", hintT_hidden: "Hidden single", hintT_advanced: "Advanced step", hintT_reveal: "Revealed", hintT_notes: "Pencil marks", hintFill: "Fill notes", dataDesc: "Progress is stored only on this device. Export it to back it up or move it to another device.", exportFail: "Couldn't export your progress", game: 'Game', feel: 'Feel', haptics: platform === 'android' ? 'Vibration' : 'Haptics', hapticsD: 'Vibrate on moves, mistakes and wins', appearance: platform === 'android' ? 'Theme' : 'Appearance', language: 'Language', light: 'Light', dark: 'Dark', back: 'Back', more: 'More', kofiAskTitle: 'Enjoying Sudoku?', kofiAskText: "It's free, and the only ads are optional videos you choose to watch. If you'd like to support it, you can buy me a coffee on Ko-fi.", adPrivacy: 'Ad privacy choices', adPrivacyD: 'Review or change your consent for ads', kofiNever: "Don't show this again", notNow: 'Not now', updTitle: "Updates", updLatest: "Up to date", updAvailable: "Version {v} is available", updChecking: "Checking for updates…", updInstall: "Install", updInstalling: "Downloading… {p}%", updPerm: "Allow installs from Sudoku in the settings that just opened, then tap Install again.", updError: "Update failed: {m}", updCheck: "Check", updFoot: "From the Sudoku releases on GitHub, checked against the published SHA-256. Your games and stats are kept." },
        it: { kofi: "Sostienimi su Ko-fi", thisMonth: "{t} questo mese", last10: "Ultime 10 partite", cleanSolve: "Senza errori.", perfectN: "{n} senza errori", nOfM: "{n} su {m}", todayPuzzle: "Il puzzle di oggi", hintOf: "Aiuto {a} di {b}", hintWhere: "Riga {r} · Colonna {c}", hintShow: "Mostra cella", replay: "Rivedi", hintPlace: "Inserisci {n}", hintT_wrong: "Numero sbagliato", hintT_naked: "Singolo nudo", hintT_hidden: "Singolo nascosto", hintT_advanced: "Passo avanzato", hintT_reveal: "Rivelato", hintT_notes: "Appunti", hintFill: "Compila appunti", dataDesc: "I progressi sono salvati solo su questo dispositivo. Esportali per farne un backup o spostarli su un altro dispositivo.", exportFail: "Esportazione non riuscita", game: 'Gioco', feel: 'Sensazioni', haptics: 'Vibrazione', hapticsD: 'Vibra a ogni mossa, errore e vittoria', appearance: platform === 'android' ? 'Tema' : 'Aspetto', language: 'Lingua', light: 'Chiaro', dark: 'Scuro', back: 'Indietro', more: 'Altro', kofiAskTitle: 'Ti piace Sudoku?', kofiAskText: 'È gratis, e le uniche pubblicità sono video facoltativi che scegli tu di guardare. Se vuoi sostenerlo, puoi offrirmi un caffè su Ko-fi.', adPrivacy: 'Scelte sulla privacy degli annunci', adPrivacyD: 'Rivedi o modifica il consenso per gli annunci', kofiNever: 'Non mostrare più', notNow: 'Non ora', updTitle: "Aggiornamenti", updLatest: "Aggiornata", updAvailable: "È disponibile la versione {v}", updChecking: "Controllo degli aggiornamenti…", updInstall: "Installa", updInstalling: "Download in corso… {p}%", updPerm: "Consenti le installazioni da Sudoku nelle impostazioni appena aperte, poi tocca di nuovo Installa.", updError: "Aggiornamento non riuscito: {m}", updCheck: "Controlla", updFoot: "Dalle release di Sudoku su GitHub, verificate con il SHA-256 pubblicato. Partite e statistiche restano." },
        fr: { kofi: "Me soutenir sur Ko-fi", thisMonth: "{t} ce mois-ci", last10: "10 dernières parties", cleanSolve: "Sans faute.", perfectN: "{n} sans erreur", nOfM: "{n} sur {m}", todayPuzzle: "Le puzzle du jour", hintOf: "Indice {a} sur {b}", hintWhere: "Ligne {r} · Colonne {c}", hintShow: "Montrer la case", replay: "Revoir", hintPlace: "Placer {n}", hintT_wrong: "Mauvais chiffre", hintT_naked: "Singleton nu", hintT_hidden: "Singleton caché", hintT_advanced: "Étape avancée", hintT_reveal: "Révélé", hintT_notes: "Crayonnés", hintFill: "Remplir les notes", dataDesc: "La progression est enregistrée uniquement sur cet appareil. Exporte-la pour la sauvegarder ou la transférer sur un autre appareil.", exportFail: "Échec de l'export", game: 'Jeu', feel: 'Ressenti', haptics: 'Vibrations', hapticsD: 'Vibre à chaque coup, erreur et victoire', appearance: platform === 'android' ? 'Thème' : 'Apparence', language: 'Langue', light: 'Clair', dark: 'Sombre', back: 'Retour', more: 'Plus', kofiAskTitle: 'Tu aimes Sudoku ?', kofiAskText: "Il est gratuit, et les seules pubs sont des vidéos facultatives que tu choisis de regarder. Si tu veux le soutenir, tu peux m'offrir un café sur Ko-fi.", adPrivacy: 'Choix de confidentialité des annonces', adPrivacyD: 'Revoir ou modifier ton consentement pour les annonces', kofiNever: 'Ne plus afficher', notNow: 'Plus tard', updTitle: "Mises à jour", updLatest: "À jour", updAvailable: "La version {v} est disponible", updChecking: "Recherche de mises à jour…", updInstall: "Installer", updInstalling: "Téléchargement… {p} %", updPerm: "Autorise les installations depuis Sudoku dans les réglages qui viennent de s’ouvrir, puis touche de nouveau Installer.", updError: "Échec de la mise à jour : {m}", updCheck: "Vérifier", updFoot: "Depuis les versions de Sudoku sur GitHub, vérifiées avec le SHA-256 publié. Tes parties et statistiques sont conservées." },
        de: { kofi: "Auf Ko-fi unterstützen", thisMonth: "{t} diesen Monat", last10: "Letzte 10 Spiele", cleanSolve: "Fehlerfrei.", perfectN: "{n} ohne Fehler", nOfM: "{n} von {m}", todayPuzzle: "Rätsel des Tages", hintOf: "Tipp {a} von {b}", hintWhere: "Zeile {r} · Spalte {c}", hintShow: "Feld zeigen", replay: "Erneut zeigen", hintPlace: "{n} setzen", hintT_wrong: "Falsche Zahl", hintT_naked: "Nackter Einer", hintT_hidden: "Versteckter Einer", hintT_advanced: "Fortgeschrittener Schritt", hintT_reveal: "Aufgedeckt", hintT_notes: "Notizen", hintFill: "Notizen eintragen", dataDesc: "Der Fortschritt wird nur auf diesem Gerät gespeichert. Exportiere ihn als Sicherung oder für ein anderes Gerät.", exportFail: "Export fehlgeschlagen", game: 'Spiel', feel: 'Gefühl', haptics: 'Vibration', hapticsD: 'Vibriert bei Zügen, Fehlern und Siegen', appearance: platform === 'android' ? 'Design' : 'Darstellung', language: 'Sprache', light: 'Hell', dark: 'Dunkel', back: 'Zurück', more: 'Mehr', kofiAskTitle: 'Gefällt dir Sudoku?', kofiAskText: 'Es ist kostenlos, und Werbung gibt es nur als freiwillige Videos, die du dir selbst aussuchst. Wenn du es unterstützen möchtest, kannst du mir auf Ko-fi einen Kaffee spendieren.', adPrivacy: 'Datenschutzoptionen für Werbung', adPrivacyD: 'Einwilligung für Werbung ansehen oder ändern', kofiNever: 'Nicht mehr anzeigen', notNow: 'Später', updTitle: "Updates", updLatest: "Aktuell", updAvailable: "Version {v} ist verfügbar", updChecking: "Suche nach Updates…", updInstall: "Installieren", updInstalling: "Wird geladen… {p} %", updPerm: "Erlaube Installationen von Sudoku in den gerade geöffneten Einstellungen und tippe dann erneut auf Installieren.", updError: "Update fehlgeschlagen: {m}", updCheck: "Prüfen", updFoot: "Aus den Sudoku-Releases auf GitHub, geprüft mit der veröffentlichten SHA-256. Spiele und Statistiken bleiben erhalten." },
        es: { kofi: "Apóyame en Ko-fi", thisMonth: "{t} este mes", last10: "Últimas 10 partidas", cleanSolve: "Sin errores.", perfectN: "{n} sin errores", nOfM: "{n} de {m}", todayPuzzle: "El puzle de hoy", hintOf: "Pista {a} de {b}", hintWhere: "Fila {r} · Columna {c}", hintShow: "Mostrar celda", replay: "Repetir", hintPlace: "Colocar {n}", hintT_wrong: "Número incorrecto", hintT_naked: "Single desnudo", hintT_hidden: "Single oculto", hintT_advanced: "Paso avanzado", hintT_reveal: "Revelado", hintT_notes: "Notas", hintFill: "Rellenar notas", dataDesc: "El progreso se guarda solo en este dispositivo. Expórtalo para hacer una copia o pasarlo a otro dispositivo.", exportFail: "No se pudo exportar", game: 'Juego', feel: 'Sensaciones', haptics: 'Vibración', hapticsD: 'Vibra con cada jugada, error y victoria', appearance: platform === 'android' ? 'Tema' : 'Apariencia', language: 'Idioma', light: 'Claro', dark: 'Oscuro', back: 'Atrás', more: 'Más', kofiAskTitle: '¿Te gusta Sudoku?', kofiAskText: 'Es gratis, y los únicos anuncios son vídeos opcionales que tú decides ver. Si quieres apoyarlo, puedes invitarme a un café en Ko-fi.', adPrivacy: 'Opciones de privacidad de anuncios', adPrivacyD: 'Revisa o cambia tu consentimiento para los anuncios', kofiNever: 'No volver a mostrar', notNow: 'Ahora no', updTitle: "Actualizaciones", updLatest: "Al día", updAvailable: "Está disponible la versión {v}", updChecking: "Buscando actualizaciones…", updInstall: "Instalar", updInstalling: "Descargando… {p}%", updPerm: "Permite las instalaciones desde Sudoku en los ajustes que se acaban de abrir y vuelve a tocar Instalar.", updError: "La actualización falló: {m}", updCheck: "Buscar", updFoot: "Desde las versiones de Sudoku en GitHub, comprobadas con el SHA-256 publicado. Tus partidas y estadísticas se conservan." },
        ja: { kofi: "Ko-fiで応援する", thisMonth: "今月 {t}", last10: "直近10ゲーム", cleanSolve: "ノーミス。", perfectN: "ノーミス {n}回", nOfM: "{n} / {m}", todayPuzzle: "今日のパズル", hintOf: "ヒント {a}/{b}", hintWhere: "{r}行目・{c}列目", hintShow: "マスを表示", replay: "もう一度", hintPlace: "{n}を置く", hintT_wrong: "間違った数字", hintT_naked: "ネイキッドシングル", hintT_hidden: "ヒドゥンシングル", hintT_advanced: "上級テクニック", hintT_reveal: "公開", hintT_notes: "メモ", hintFill: "メモを入れる", dataDesc: "進行状況はこの端末にだけ保存されます。バックアップや別の端末への移行にはエクスポートしてください。", exportFail: "エクスポートできませんでした", game: 'ゲーム', feel: '操作感', haptics: platform === 'android' ? 'バイブレーション' : '触覚フィードバック', hapticsD: '入力・ミス・クリア時に振動', appearance: platform === 'android' ? 'テーマ' : '外観', language: '言語', light: 'ライト', dark: 'ダーク', back: '戻る', more: 'その他', kofiAskTitle: 'Sudokuを楽しんでいますか？', kofiAskText: '無料です。広告は、見たいときにだけ自分で選んで見る任意の動画だけです。応援していただけるなら、Ko-fiでコーヒーをおごってください。', adPrivacy: '広告のプライバシー設定', adPrivacyD: '広告に関する同意を確認・変更', kofiNever: '今後表示しない', notNow: 'あとで', updTitle: "アップデート", updLatest: "最新です", updAvailable: "バージョン {v} が利用できます", updChecking: "アップデートを確認中…", updInstall: "インストール", updInstalling: "ダウンロード中… {p}%", updPerm: "開いた設定でSudokuからのインストールを許可し、もう一度「インストール」をタップしてください。", updError: "アップデートに失敗しました: {m}", updCheck: "確認", updFoot: "GitHubのSudokuリリースから配布され、公開されたSHA-256で検証されます。ゲームと統計は残ります。" },
    };
    // the Me tab, its sub-pages, trophies and locked levels
    var STR_ME = {
        en: { done: "Done", notifs: "Notifications", dailyReminder: "Daily reminder", dailyReminderD: "A nudge for the daily puzzle", reminderTime: "Time", kofiReminder: "Ko-fi reminder", kofiReminderD: "Once a month", notifOff: "Notifications are turned off for Sudoku in your phone settings.", nDailyTitle: "Daily challenge", nDailyBody: "Today's {lv} puzzle is waiting.", monthly: 'Monthly', monthlyIntro: 'A medal for every month in which you solve all the daily puzzles.', monthNeed: 'Solve every daily puzzle', monthText: 'You solved every daily puzzle of {m}.', earnedN: '{n} earned', me: 'Me', trophies: 'Trophies', gameSettings: 'Game settings', wonN: '{n} won', trophyNew: 'New trophy', trophyText: 'You unlocked {lv}. Every level you unlock earns a medal.', trophyNeed: 'Win {n} {lv} games', trophyEarned: 'Earned {d}', trophiesIntro: 'Win games to unlock the harder levels. Every level you unlock earns a medal.', great: 'Great!' },
        it: { done: "Fatto", notifs: "Notifiche", dailyReminder: "Promemoria giornaliero", dailyReminderD: "Un promemoria per il puzzle del giorno", reminderTime: "Orario", kofiReminder: "Promemoria Ko-fi", kofiReminderD: "Una volta al mese", notifOff: "Le notifiche di Sudoku sono disattivate nelle impostazioni del telefono.", nDailyTitle: "Sfida giornaliera", nDailyBody: "Il puzzle di oggi ({lv}) ti aspetta.", monthly: 'Mensili', monthlyIntro: 'Una medaglia per ogni mese in cui risolvi tutti i puzzle giornalieri.', monthNeed: 'Risolvi tutti i puzzle giornalieri', monthText: 'Hai risolto tutti i puzzle giornalieri di {m}.', earnedN: '{n} ottenuti', me: 'Profilo', trophies: 'Trofei', gameSettings: 'Impostazioni di gioco', wonN: '{n} vinte', trophyNew: 'Nuovo trofeo', trophyText: 'Hai sbloccato il livello {lv}. Ogni livello sbloccato vale una medaglia.', trophyNeed: 'Vinci {n} partite a livello {lv}', trophyEarned: 'Ottenuto il {d}', trophiesIntro: 'Vinci partite per sbloccare i livelli più difficili. Ogni livello sbloccato vale una medaglia.', great: 'Evviva!' },
        fr: { done: "Terminé", notifs: "Notifications", dailyReminder: "Rappel quotidien", dailyReminderD: "Un rappel pour le puzzle du jour", reminderTime: "Heure", kofiReminder: "Rappel Ko-fi", kofiReminderD: "Une fois par mois", notifOff: "Les notifications de Sudoku sont désactivées dans les réglages du téléphone.", nDailyTitle: "Défi du jour", nDailyBody: "Le puzzle du jour ({lv}) t’attend.", monthly: 'Mensuels', monthlyIntro: 'Une médaille pour chaque mois où tu résous tous les puzzles du jour.', monthNeed: 'Résous tous les puzzles du jour', monthText: 'Tu as résolu tous les puzzles du jour de {m}.', earnedN: '{n} obtenus', me: 'Profil', trophies: 'Trophées', gameSettings: 'Réglages du jeu', wonN: '{n} gagnées', trophyNew: 'Nouveau trophée', trophyText: 'Tu as débloqué le niveau {lv}. Chaque niveau débloqué rapporte une médaille.', trophyNeed: 'Gagne {n} parties en {lv}', trophyEarned: 'Obtenu le {d}', trophiesIntro: 'Gagne des parties pour débloquer les niveaux plus difficiles. Chaque niveau débloqué rapporte une médaille.', great: 'Super !' },
        de: { notifs: "Mitteilungen", dailyReminder: "Tägliche Erinnerung", dailyReminderD: "Eine Erinnerung an das Tagesrätsel", reminderTime: "Uhrzeit", kofiReminder: "Ko-fi-Erinnerung", kofiReminderD: "Einmal im Monat", notifOff: "Mitteilungen für Sudoku sind in den Telefoneinstellungen ausgeschaltet.", nDailyTitle: "Tägliche Herausforderung", nDailyBody: "Das heutige Rätsel ({lv}) wartet auf dich.", monthly: 'Monatlich', monthlyIntro: 'Eine Medaille für jeden Monat, in dem du alle Tagesrätsel löst.', monthNeed: 'Löse jedes Tagesrätsel', monthText: 'Du hast jedes Tagesrätsel im {m} gelöst.', earnedN: '{n} erhalten', me: 'Profil', trophies: 'Trophäen', gameSettings: 'Spieleinstellungen', wonN: '{n} gewonnen', trophyNew: 'Neue Trophäe', trophyText: 'Du hast die Stufe {lv} freigeschaltet. Jede freigeschaltete Stufe bringt eine Medaille.', trophyNeed: 'Gewinne {n} Spiele auf {lv}', trophyEarned: 'Erhalten am {d}', trophiesIntro: 'Gewinne Spiele, um schwerere Stufen freizuschalten. Jede freigeschaltete Stufe bringt eine Medaille.', great: 'Super!' },
        es: { notifs: "Notificaciones", dailyReminder: "Recordatorio diario", dailyReminderD: "Un aviso para el puzle del día", reminderTime: "Hora", kofiReminder: "Recordatorio de Ko-fi", kofiReminderD: "Una vez al mes", notifOff: "Las notificaciones de Sudoku están desactivadas en los ajustes del teléfono.", nDailyTitle: "Reto diario", nDailyBody: "El puzle de hoy ({lv}) te espera.", monthly: 'Mensuales', monthlyIntro: 'Una medalla por cada mes en el que resuelvas todos los puzles diarios.', monthNeed: 'Resuelve todos los puzles diarios', monthText: 'Has resuelto todos los puzles diarios de {m}.', earnedN: '{n} conseguidos', me: 'Perfil', trophies: 'Trofeos', gameSettings: 'Ajustes de juego', wonN: '{n} ganadas', trophyNew: 'Nuevo trofeo', trophyText: 'Has desbloqueado el nivel {lv}. Cada nivel desbloqueado te da una medalla.', trophyNeed: 'Gana {n} partidas en {lv}', trophyEarned: 'Conseguido el {d}', trophiesIntro: 'Gana partidas para desbloquear los niveles más difíciles. Cada nivel desbloqueado te da una medalla.', great: '¡Genial!' },
        ja: { notifs: "通知", dailyReminder: "毎日のリマインダー", dailyReminderD: "デイリーパズルのお知らせ", reminderTime: "時刻", kofiReminder: "Ko-fiのお知らせ", kofiReminderD: "月に1回", notifOff: "Sudokuの通知はスマートフォンの設定でオフになっています。", nDailyTitle: "デイリーチャレンジ", nDailyBody: "今日のパズル（{lv}）が待っています。", monthly: 'マンスリー', monthlyIntro: 'デイリーパズルをすべて解いた月ごとにメダルがもらえます。', monthNeed: 'デイリーパズルをすべて解く', monthText: '{m}のデイリーパズルをすべて解きました。', earnedN: '{n}個獲得', me: 'マイページ', trophies: 'トロフィー', gameSettings: 'ゲーム設定', wonN: '{n}勝', trophyNew: '新しいトロフィー', trophyText: '{lv}が解放されました。レベルを解放するたびにメダルがもらえます。', trophyNeed: '{lv}で{n}勝する', trophyEarned: '{d}に獲得', trophiesIntro: '勝つと難しいレベルが解放されます。レベルを解放するたびにメダルがもらえます。', great: 'やった！' },
    };
    Object.keys(STR_ME).forEach(function (k) { Object.assign(STR[k], STR_ME[k]); });
    // Pure black, under Theme in the dark theme
    var STR_BLACK = {
        en: { pureBlack: 'Pure black', pureBlackD: 'Everything black in the dark theme, for OLED screens' },
        it: { pureBlack: 'Nero puro', pureBlackD: 'Tutto nero nel tema scuro, per schermi OLED' },
        fr: { pureBlack: 'Noir pur', pureBlackD: 'Tout en noir dans le thème sombre, pour les écrans OLED' },
        de: { pureBlack: 'Reines Schwarz', pureBlackD: 'Alles schwarz im dunklen Design, für OLED-Displays' },
        es: { pureBlack: 'Negro puro', pureBlackD: 'Todo negro en el tema oscuro, para pantallas OLED' },
        ja: { pureBlack: 'ピュアブラック', pureBlackD: 'ダークテーマですべてを黒に（有機ELディスプレイ向け）' },
    };
    Object.keys(STR_BLACK).forEach(function (k) { Object.assign(STR[k], STR_BLACK[k]); });
    var LANG_NAMES = { en: 'English', it: 'Italiano', fr: 'Français', de: 'Deutsch', es: 'Español', ja: '日本語' };
    function s(key) {
        var lang = root.getAttribute('lang') || 'en';
        return (STR[lang] || STR.en)[key] || STR.en[key];
    }
    function fmt(key, vars) {
        return s(key).replace(/\{(\w+)\}/g, function (_, k) { return vars[k]; });
    }

    // The game's own translations, read through hidden data-i18n spans
    // (the game fills every [data-i18n] when the language loads or changes)
    var GAME_KEYS = ['not-played', 'win-title', 'best', 'points', 'games-won', 'win-rate', 'best-time', 'avg-time', 'best-score', 'cur-streak', 'perfect-wins', 'win-tag', 'stats-title', 'settings', 'easy-diff', 'medium-diff', 'hard-diff', 'expert-diff', 'master-diff', 'extreme-diff', 'daily-title', 'play', 'play-again', 'continue', 'in-progress', 'not-played', 'solved'];
    var gameText = document.createElement('div');
    gameText.hidden = true;
    GAME_KEYS.forEach(function (k) {
        var sp = document.createElement('span');
        sp.setAttribute('data-i18n', k);
        gameText.appendChild(sp);
    });
    document.body.appendChild(gameText);
    function g(key) {
        var sp = gameText.querySelector('[data-i18n="' + key + '"]');
        return (sp && sp.textContent) || key;
    }

    function el(html) {
        var t = document.createElement('template');
        t.innerHTML = html.trim();
        return t.content.firstElementChild;
    }
    var ICON = {
        play: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
        daily: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
        stats: '<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
        settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
        back: platform === 'android'
            ? '<svg viewBox="0 0 24 24"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>'
            : '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
        more: platform === 'android'
            ? '<svg viewBox="0 0 24 24" class="fill"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>'
            : '<svg viewBox="0 0 24 24" class="fill"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
        pause: '<svg viewBox="0 0 24 24" class="i-pause"><path d="M9 6v12M15 6v12"/></svg><svg viewBox="0 0 24 24" class="i-play"><path d="M8 5.5v13l10-6.5z"/></svg>',
        help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.2-2.4 3.6M12 17.2h.01"/></svg>',
        haptics: '<svg viewBox="0 0 24 24"><rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4 8v8M20 8v8"/></svg>',
        appearance: '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
        black: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" style="fill:currentColor"/></svg>',
        kofi: '<svg viewBox="0 0 24 24"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M7.5 3.5c0 1 1 1.5 1 2.5M11.5 3.5c0 1 1 1.5 1 2.5"/></svg>',
        privacy: '<svg viewBox="0 0 24 24"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
        external: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
        language: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
        autoCheck: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16.5 9"/></svg>',
        mistakeLimit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>',
        highlightArea: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
        highlightSame: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M13.5 7h7M3.5 17h7"/></svg>',
        highlightDup: '<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/></svg>',
        autoNotes: '<svg viewBox="0 0 24 24"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="m14.5 5.5 3 3"/></svg>',
        timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>',
        sound: '<svg viewBox="0 0 24 24"><path d="M3 12h2l2-6 3 12 3-15 3 15 2-6h3"/></svg>',
        update: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/></svg>',
        chevron: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
        me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.2" r="3.8"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/></svg>',
        sliders: '<svg viewBox="0 0 24 24"><path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="17" r="2.3"/></svg>',
        bell: '<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
        clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>',
        lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
    };

    // ------------------------------------------------------------------
    // Settings opens as a page, not a modal: a modal dialog would make the
    // tab bar inert. Only #dlg-settings is affected.
    // ------------------------------------------------------------------
    var showModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () {
        if (this.id === 'dlg-settings') {
            // a reopen inside the close fade must not be closed by the pending close timer (P5)
            clearTimeout(this._closeT);
            this._closeT = 0;
            this.classList.remove('closing');
            return this.show();
        }
        return showModal.apply(this, arguments);
    };

    function settingsDialog() { return $('#dlg-settings'); }
    // every native popup opens and closes through the web game's helpers (js/game.js),
    // so the motion and the timer handling are the same as on the web
    function closeSettings() { window.closePopup(settingsDialog()); }
    function routeNow() {
        return location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
    }

    // ------------------------------------------------------------------
    // Tab bar
    // ------------------------------------------------------------------
    var tabs = [
        { id: 'home', href: '#/', icon: ICON.play, i18n: 'play' },
        { id: 'daily', href: '#/daily', icon: ICON.daily, i18n: 'nav-daily' },
        // Stats lives in the Me tab now (a card under Trophies)
        { id: 'settings', href: null, icon: ICON.me, native: 'me' },
    ];
    var bar = el('<nav class="tabbar" aria-label="Tabs"></nav>');
    tabs.forEach(function (t) {
        var item = el(
            '<button type="button" class="tabbar__item" data-tab="' + t.id + '">' +
                '<span class="tabbar__icon" aria-hidden="true">' + t.icon + '</span>' +
                '<span class="tabbar__label" ' + (t.native ? 'data-native="' + t.native : 'data-i18n="' + t.i18n) + '"></span>' +
            '</button>',
        );
        item.addEventListener('click', function () {
            if (t.id === 'settings') {
                if (!settingsDialog().open) $('#open-settings').click();
                else if (settingsDialog().dataset.sub) closeSub(); // tab again: back to the top of Me
                else settingsDialog().scrollTo({ top: 0, behavior: 'smooth' });
                syncTabs();
                return;
            }
            closeSettings();
            if (routeNow() !== t.id) location.hash = t.href;
            else window.scrollTo({ top: 0, behavior: 'smooth' });
            syncTabs();
        });
        bar.appendChild(item);
    });
    // Android: one pill that slides to the active tab (M1), instead of each icon fading its own background
    bar.appendChild(el('<span class="tabbar__pill" aria-hidden="true"></span>'));
    document.body.appendChild(bar);

    function syncTabs() {
        var current = settingsDialog().open || routeNow() === 'stats' ? 'settings' : routeNow();
        if (current === 'settings' && window.SudokuNative) {
            $('#set-haptics').checked = window.SudokuNative.hapticsEnabled();
        }
        document.body.classList.toggle('settings-open', current === 'settings');
        bar.querySelectorAll('.tabbar__item').forEach(function (b) {
            var on = b.dataset.tab === current;
            b.classList.toggle('active', on);
            if (on) b.setAttribute('aria-current', 'page');
            else b.removeAttribute('aria-current');
        });
        movePill();
    }
    // the pill sits over the active tab's icon (positions are relative to the bar)
    function movePill() {
        var on = bar.querySelector('.tabbar__item.active .tabbar__icon');
        var pill = bar.querySelector('.tabbar__pill');
        if (!on || !pill) return;
        var b = bar.getBoundingClientRect();
        var r = on.getBoundingClientRect();
        pill.style.width = r.width + 'px';
        pill.style.height = r.height + 'px';
        pill.style.transform = 'translate(' + (r.left - b.left) + 'px, ' + (r.top - b.top) + 'px)';
        pill.dataset.ready = '1';
    }
    addEventListener('resize', movePill);
    addEventListener('hashchange', function () {
        closeSettings();
        syncTabs();
    });
    new MutationObserver(syncTabs).observe(settingsDialog(), { attributes: true, attributeFilter: ['open'] });

    // ------------------------------------------------------------------
    // Home: round "how to play" button, top right
    // ------------------------------------------------------------------
    // home title on one line: "Sudoku" with an accent full stop, no byline
    var homeTitle = $('.home__intro .title');
    if (homeTitle) homeTitle.innerHTML = 'Sudoku<span class="accent">.</span>';
    // debug builds (com.egenesio.sudoku.dev): "dev" under the title, shown by CSS
    if (homeTitle) homeTitle.after(el('<p class="home__dev" aria-hidden="true">dev</p>'));

    var homeHelp = el('<button type="button" class="glass-btn home__help" data-i18n-label="rules-title">' + ICON.help + '</button>');
    homeHelp.addEventListener('click', function () { $('#open-rules').click(); });
    $('#screen-home').prepend(homeHelp);

    // ------------------------------------------------------------------
    // Play: compact header (back · level + points · pause · more)
    // ------------------------------------------------------------------
    var playbar = el(
        '<header class="playbar">' +
            '<button type="button" class="glass-btn playbar__back">' + ICON.back + '</button>' +
            '<div class="playbar__title"><b id="pb-level"></b><small id="pb-score"></small></div>' +
            '<div class="playbar__end">' +
                '<button type="button" class="glass-btn playbar__pause" data-i18n-label="pause">' + ICON.pause + '</button>' +
                '<button type="button" class="glass-btn playbar__more">' + ICON.more + '</button>' +
            '</div>' +
        '</header>',
    );
    playbar.querySelector('.playbar__back').addEventListener('click', function () {
        window.dispatchEvent(new Event('pagehide')); // the game saves on pagehide
        location.hash = '#/';
    });
    playbar.querySelector('.playbar__pause').addEventListener('click', function () { $('#pause').click(); });
    playbar.querySelector('.playbar__more').addEventListener('click', function () { $('#play-new').click(); });
    // on <body>, not in the screen: the screen's entry animation uses a
    // transform, which would break position: fixed
    document.body.appendChild(playbar);

    // mirror the game's HUD into the header
    function syncPlaybar() {
        $('#pb-level').textContent = $('#hud-level').textContent;
        $('#pb-score').textContent = $('#hud-score').textContent + ' ' + g('points');
        playbar.querySelector('.playbar__pause').classList.toggle('is-paused', $('#pause').classList.contains('is-paused'));
        playbar.querySelector('.playbar__back').setAttribute('aria-label', s('back'));
        playbar.querySelector('.playbar__more').setAttribute('aria-label', s('more'));
    }
    var hudObserver = new MutationObserver(syncPlaybar);
    ['#hud-level', '#hud-score'].forEach(function (sel) {
        hudObserver.observe($(sel), { childList: true, characterData: true, subtree: true });
    });
    hudObserver.observe($('#pause'), { attributes: true, attributeFilter: ['class'] });

    // ------------------------------------------------------------------
    // Settings page: section labels + Feel rows (haptics, appearance, language)
    // ------------------------------------------------------------------
    var dlg = settingsDialog();
    // the game closes a dialog when its backdrop (the <dialog> itself) is
    // tapped; as a full page there is no backdrop, so ignore those taps
    dlg.addEventListener('click', function (e) {
        if (e.target === dlg) e.stopImmediatePropagation();
    }, true);
    var list = $('#settings-list', dlg);
    var gameLabel = el('<h3 class="label native-label" data-native="game"></h3>');
    list.before(gameLabel);

    // icons in front of the game's own toggles (the game rebuilds the list
    // every time Settings opens)
    function decorateToggles() {
        list.querySelectorAll('label.toggle').forEach(function (label) {
            if (label.querySelector('.native-icon')) return;
            var key = (label.getAttribute('for') || '').replace(/^set-/, '');
            if (!ICON[key]) return;
            label.prepend(el('<span class="native-icon" data-icon="' + key + '">' + ICON[key] + '</span>'));
        });
    }
    new MutationObserver(decorateToggles).observe(list, { childList: true });

    var feel = el(
        '<div class="native-feel">' +
            '<h3 class="label native-label" data-native="feel"></h3>' +
            '<ul class="toggles native-rows">' +
                '<li><label class="toggle" for="set-haptics">' +
                    '<span class="native-icon" data-icon="haptics">' + ICON.haptics + '</span>' +
                    '<span class="toggle__text"><span data-native="haptics"></span><small data-native="hapticsD"></small></span>' +
                    '<input type="checkbox" id="set-haptics" />' +
                    '<span class="switch" aria-hidden="true"></span>' +
                '</label></li>' +
                '<li><button type="button" class="toggle native-row" id="set-appearance">' +
                    '<span class="native-icon" data-icon="appearance">' + ICON.appearance + '</span>' +
                    '<span class="toggle__text"><span data-native="appearance"></span></span>' +
                    '<span class="native-value" id="appearance-value"></span>' +
                    '<span class="native-chevron">' + ICON.chevron + '</span>' +
                '</button></li>' +
                '<li class="native-black-row"><label class="toggle" for="set-black">' +
                    '<span class="native-icon" data-icon="black">' + ICON.black + '</span>' +
                    '<span class="toggle__text"><span data-native="pureBlack"></span><small data-native="pureBlackD"></small></span>' +
                    '<input type="checkbox" id="set-black" />' +
                    '<span class="switch" aria-hidden="true"></span>' +
                '</label></li>' +
                '<li><button type="button" class="toggle native-row" id="set-language">' +
                    '<span class="native-icon" data-icon="language">' + ICON.language + '</span>' +
                    '<span class="toggle__text"><span data-native="language"></span></span>' +
                    '<span class="native-value" id="language-value"></span>' +
                    '<span class="native-chevron">' + ICON.chevron + '</span>' +
                '</button></li>' +
            '</ul>' +
        '</div>',
    );
    list.after(feel);

    // "Support on Ko-fi": opens in the in-app browser (Custom Tab / Safari
    // view) via @capacitor/browser, never inside the game's WebView
    var support = el(
        '<div class="native-feel native-support">' +
            '<h3 class="label native-label" data-native="more"></h3>' +
            '<ul class="toggles native-rows">' +
                '<li><a class="toggle native-row" id="set-kofi" href="https://ko-fi.com/egenesio" rel="noopener">' +
                    '<span class="native-icon" data-icon="kofi">' + ICON.kofi + '</span>' +
                    '<span class="toggle__text"><span data-native="kofi"></span><small>ko-fi.com/egenesio</small></span>' +
                    '<span class="native-chevron native-external">' + ICON.external + '</span>' +
                '</a></li>' +
                // shown only where Google's consent rules ask for it (privacy options REQUIRED)
                '<li id="set-adprivacy-row" hidden><button type="button" class="toggle native-row" id="set-adprivacy">' +
                    '<span class="native-icon" data-icon="privacy">' + ICON.privacy + '</span>' +
                    '<span class="toggle__text"><span data-native="adPrivacy"></span><small data-native="adPrivacyD"></small></span>' +
                    '<span class="native-chevron">' + ICON.chevron + '</span>' +
                '</button></li>' +
            '</ul>' +
        '</div>',
    );
    feel.after(support);

    // "Ad privacy choices": Google's privacy options form (UMP), for changing
    // the ad consent given in the form shown at the first launch. The privacy
    // policy points here.
    var adPrivacyRow = $('#set-adprivacy-row', support);
    function syncAdPrivacy() {
        var host = window.sudokuHost;
        adPrivacyRow.hidden = !(host && host.privacy && host.privacy.required());
    }
    document.addEventListener('sudoku:ads', syncAdPrivacy);
    syncAdPrivacy();
    $('#set-adprivacy', support).addEventListener('click', function () {
        var host = window.sudokuHost;
        if (host && host.privacy) host.privacy.show().then(syncAdPrivacy);
    });
    $('#set-kofi', support).addEventListener('click', function (e) {
        var Browser = Cap.Plugins.Browser;
        if (!Browser) return; // let the link open normally
        e.preventDefault();
        var url = this.href;
        Browser.open({ url: url }).catch(function () { location.href = url; });
    });

    // ------------------------------------------------------------------
    // Me tab (was Settings): Trophies and Statistics cards on top, then a
    // "Game settings" row that opens the game's toggles as a sub-page, then
    // Vibration / Theme / Language, More and Your data.
    // ------------------------------------------------------------------
    var meTitle = $('#settings-title');
    meTitle.removeAttribute('data-i18n');
    meTitle.setAttribute('data-native', 'me');
    gameLabel.remove();
    var feelLabel = $('.native-label', feel);
    feelLabel.removeAttribute('data-native');
    feelLabel.setAttribute('data-i18n', 'settings');
    feelLabel.textContent = g('settings');

    // Medals. Each unlockable level has its own colour; the Trophies card
    // uses a gold one with a star. Drawn on a 64 grid: ribbon, rim, face.
    var MEDAL = {
        gold: ['#ffe08a', '#f5b73b', '#c98a12', '#e8584f', '#b8322c'],
        hard: ['#9be8b8', '#3fc47c', '#1f8a52', '#3fc47c', '#1f8a52'],
        expert: ['#a9c4ff', '#5b86f0', '#2f55c4', '#5b86f0', '#2f55c4'],
        master: ['#d9b3ff', '#a46cf0', '#6f37c2', '#a46cf0', '#6f37c2'],
        extreme: ['#ffb3a1', '#f26a4b', '#c23a22', '#f26a4b', '#c23a22'],
        locked: ['#5a5a60', '#46464c', '#38383d', '#4a4a50', '#3a3a40'],
    };
    var medalN = 0;
    function medal(kind, opts) {
        opts = opts || {};
        var c = opts.locked ? MEDAL.locked : kind === 'month' ? monthColours(opts.month) : MEDAL[kind];
        var id = 'md' + medalN++;
        var face = kind === 'gold'
            ? '<path d="M32 30.5l3.6 7.3 8 1.2-5.8 5.6 1.4 8-7.2-3.8-7.2 3.8 1.4-8-5.8-5.6 8-1.2z" fill="#fff8e1"/>'
            : kind === 'month' && !opts.locked
                ? '<text x="32" y="45" text-anchor="middle" font-family="Syne, sans-serif" font-weight="700" font-size="9.5" letter-spacing="-0.2" fill="#ffffff">' + esc(monthShort(opts.month)) + '</text>' +
                  '<text x="32" y="53.5" text-anchor="middle" font-family="Syne, sans-serif" font-weight="700" font-size="6.5" fill="#ffffff" fill-opacity=".8">' + opts.month.slice(0, 4) + '</text>'
            : opts.locked
                ? '<g fill="none" stroke="#8a8a92" stroke-width="2.6" stroke-linecap="round"><rect x="25" y="39" width="14" height="10.5" rx="2.4"/><path d="M28 39v-2.8a4 4 0 0 1 8 0V39"/></g>'
                : '<text x="32" y="50.5" text-anchor="middle" font-family="Syne, sans-serif" font-weight="700" font-size="19" fill="#ffffff">' + (LEVELS.indexOf(kind) + 1) + '</text>';
        return '<svg class="medal" viewBox="0 0 64 64" aria-hidden="true">' +
            '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
            '<path d="M15 2h12l9 22H24z" fill="' + c[3] + '"/><path d="M49 2H37l-9 22h12z" fill="' + c[4] + '"/>' +
            '<path d="M21 2h3l9 22h-3z" fill="#ffffff" opacity=".35"/><path d="M43 2h-3l-9 22h3z" fill="#ffffff" opacity=".25"/>' +
            '<circle cx="32" cy="42" r="19" fill="url(#' + id + ')"/>' +
            '<circle cx="32" cy="42" r="14.5" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.6"/>' +
            face + '</svg>';
    }
    // one hue per calendar month, so every monthly medal looks different
    var MONTH_HUES = [205, 265, 150, 330, 95, 185, 15, 42, 285, 25, 355, 165];
    function monthColours(mk) {
        var h = MONTH_HUES[+mk.slice(5, 7) - 1];
        var hsl = function (s, l) { return 'hsl(' + h + ',' + s + '%,' + l + '%)'; };
        return [hsl(90, 82), hsl(72, 58), hsl(62, 40), hsl(72, 58), hsl(62, 40)];
    }
    function monthShort(mk) {
        return new Intl.DateTimeFormat(lang(), { month: 'short' }).format(new Date(mk + '-15T12:00:00')).replace('.', '').toUpperCase();
    }
    function monthLong(mk) {
        return new Intl.DateTimeFormat(lang(), { month: 'long', year: 'numeric' }).format(new Date(mk + '-15T12:00:00'));
    }
    var STATS_BADGE = '<svg class="medal" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="mdStats" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9d6ff"/><stop offset=".55" stop-color="#8fa8ff"/><stop offset="1" stop-color="#5a6cd0"/></linearGradient></defs>' +
        '<circle cx="32" cy="32" r="27" fill="url(#mdStats)"/><circle cx="32" cy="32" r="21.5" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.6"/>' +
        '<g stroke="#ffffff" stroke-width="5" stroke-linecap="round"><path d="M22.5 42v-8M32 42V22M41.5 42V30"/></g></svg>';

    // Locked levels: easy and medium are open; each next level opens after
    // enough wins on the one before it, and earns that level's medal.
    // Unlocks are kept in sudoku:trophies ({ level: "YYYY-MM-DD" }), so they
    // survive "Reset statistics" and travel with Export / Import.
    var UNLOCK = { hard: ['medium', 2], expert: ['hard', 4], master: ['expert', 10], extreme: ['master', 14] };
    var TROPHY_LEVELS = Object.keys(UNLOCK);
    var TROPHIES_KEY = 'sudoku:trophies';
    function store() { return window.SudokuStorage || window.localStorage; }
    function readJSON(k, d) { try { return JSON.parse(store().getItem(k)) || d; } catch (e) { return d; } }
    function trophies() { return readJSON(TROPHIES_KEY, {}); }
    function winsOn(lv) { var st = readJSON('sudoku:stats', {}); return (st[lv] && st[lv].won) || 0; }
    function isOpen(lv, t) { return !UNLOCK[lv] || !!(t || trophies())[lv]; }
    function levelLabel(lv) { return g(lv + '-diff'); }
    // grants every unlock that is due, in order; returns the new ones
    function grantUnlocks() {
        var t = trophies(), fresh = [];
        TROPHY_LEVELS.forEach(function (lv) {
            var need = UNLOCK[lv];
            if (!t[lv] && isOpen(need[0], t) && winsOn(need[0]) >= need[1]) {
                t[lv] = localDate();
                fresh.push(lv);
            }
        });
        if (fresh.length || store().getItem(TROPHIES_KEY) == null) store().setItem(TROPHIES_KEY, JSON.stringify(t));
        return fresh;
    }

    // Monthly medals: every month in which each daily puzzle was solved
    // (from sudoku:daily, as the website's calendar trophies). Each one is
    // noted in sudoku:trophies as "month:YYYY-MM" once it has been announced.
    function daysIn(mk) { return new Date(+mk.slice(0, 4), +mk.slice(5, 7), 0).getDate(); }
    function solvedIn(mk, daily) {
        var n = 0;
        for (var d = 1; d <= daysIn(mk); d++) if (daily[mk + '-' + String(d).padStart(2, '0')]) n++;
        return n;
    }
    function completeMonths() {
        var daily = readJSON('sudoku:daily', {}), seen = {};
        Object.keys(daily).forEach(function (k) { seen[k.slice(0, 7)] = 1; });
        return Object.keys(seen).filter(function (mk) { return solvedIn(mk, daily) === daysIn(mk); }).sort().reverse();
    }
    function grantMonths() {
        var t = trophies(), fresh = [];
        completeMonths().forEach(function (mk) {
            if (!t['month:' + mk]) { t['month:' + mk] = localDate(); fresh.push(mk); }
        });
        if (fresh.length) store().setItem(TROPHIES_KEY, JSON.stringify(t));
        return fresh;
    }

    var cards = el(
        '<div class="me-cards">' +
            '<button type="button" class="me-card me-card--trophies" id="me-trophies">' +
                '<span class="me-card__art">' + medal('gold') + '</span>' +
                '<span class="me-card__text"><span class="me-card__title" data-native="trophies"></span><span class="me-card__sub" id="me-trophies-sub"></span></span>' +
                '<span class="me-card__medals" id="me-trophies-row" aria-hidden="true"></span>' +
                '<span class="native-chevron">' + ICON.chevron + '</span>' +
            '</button>' +
            '<button type="button" class="me-card me-card--stats" id="me-stats">' +
                '<span class="me-card__art">' + STATS_BADGE + '</span>' +
                '<span class="me-card__text"><span class="me-card__title" data-i18n="stats-title"></span><span class="me-card__sub" id="me-stats-sub"></span></span>' +
                '<span class="native-chevron">' + ICON.chevron + '</span>' +
            '</button>' +
        '</div>',
    );
    $('.sheet__head', dlg).after(cards);
    $('.me-card__title[data-i18n]', cards).textContent = g('stats-title');

    // "Game settings" row, first in the Settings group
    var gameRow = el(
        '<li><button type="button" class="toggle native-row" id="set-game">' +
            '<span class="native-icon" data-icon="sliders">' + ICON.sliders + '</span>' +
            '<span class="toggle__text"><span data-native="gameSettings"></span></span>' +
            '<span class="native-chevron">' + ICON.chevron + '</span>' +
        '</button></li>',
    );
    $('.native-rows', feel).prepend(gameRow);

    // sub-pages: a back button and a title, shown in place of the Me page
    function subPage(name, titleKey) {
        var page = el(
            '<section class="me-sub" data-sub="' + name + '">' +
                '<header class="me-sub__head">' +
                    '<button type="button" class="glass-btn me-sub__back">' + ICON.back + '</button>' +
                    '<h2 data-native="' + titleKey + '"></h2>' +
                '</header>' +
            '</section>',
        );
        $('.me-sub__back', page).addEventListener('click', closeSub);
        dlg.appendChild(page);
        return page;
    }
    var gamePage = subPage('game', 'gameSettings');
    gamePage.appendChild(list); // the game's own toggles (it keeps filling #settings-list)
    var trophyPage = subPage('trophies', 'trophies');
    trophyPage.appendChild(el('<p class="me-sub__intro" data-native="trophiesIntro"></p>'));
    trophyPage.appendChild(el('<div class="trophy-grid" id="trophy-grid"></div>'));
    trophyPage.appendChild(el('<h3 class="label native-label" data-native="monthly"></h3>'));
    trophyPage.appendChild(el('<p class="me-sub__intro" data-native="monthlyIntro"></p>'));
    trophyPage.appendChild(el('<div class="trophy-grid" id="month-grid"></div>'));

    function openSub(name) {
        if (name === 'trophies') renderTrophies();
        dlg.dataset.sub = name;
        dlg.scrollTop = 0;
        $('.me-sub__back', $('.me-sub[data-sub="' + name + '"]', dlg)).setAttribute('aria-label', s('back'));
    }
    function closeSub() {
        if (!dlg.dataset.sub) return;
        var page = $('.me-sub[data-sub="' + dlg.dataset.sub + '"]', dlg);
        page.classList.add('leaving');
        setTimeout(function () {
            page.classList.remove('leaving');
            delete dlg.dataset.sub;
            dlg.scrollTop = 0;
        }, 180);
    }
    $('#set-game', feel).addEventListener('click', function () { openSub('game'); });
    $('#me-trophies', cards).addEventListener('click', function () { openSub('trophies'); });
    // system back (Android) and Esc: leave the sub-page first
    dlg.addEventListener('cancel', function (e) {
        if (!dlg.dataset.sub) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        closeSub();
    }, true);
    new MutationObserver(function () { if (!dlg.open) delete dlg.dataset.sub; }).observe(dlg, { attributes: true, attributeFilter: ['open'] });

    // Statistics: the game's stats screen, with a back button to Me
    var meFrom = '#/';
    $('#me-stats', cards).addEventListener('click', function () {
        meFrom = location.hash && !/^#\/?stats/.test(location.hash) ? location.hash : '#/';
        location.hash = '#/stats';
    });
    function openMe() {
        var reopen = function () {
            removeEventListener('hashchange', reopen);
            setTimeout(function () { $('#open-settings').click(); }, 0);
        };
        if (routeNow() === 'stats') {
            addEventListener('hashchange', reopen);
            location.hash = meFrom;
        } else reopen();
    }
    window.SudokuNative.openMe = openMe;
    var statsBack = el('<button type="button" class="glass-btn stats-back">' + ICON.back + '</button>');
    statsBack.addEventListener('click', openMe);
    $('#screen-stats .page').prepend(statsBack);

    function renderMeCards() {
        var t = trophies();
        var got = TROPHY_LEVELS.filter(function (lv) { return t[lv]; }).length;
        var months = completeMonths();
        $('#me-trophies-sub').textContent = fmt('earnedN', { n: num(got + months.length) });
        $('#me-trophies-row').innerHTML = TROPHY_LEVELS.map(function (lv) { return medal(lv, { locked: !t[lv] }); }).join('') +
            months.slice(0, 2).map(function (mk) { return medal('month', { month: mk }); }).join('');
        var st = readJSON('sudoku:stats', {}), won = 0;
        LEVELS.forEach(function (lv) { won += (st[lv] && st[lv].won) || 0; });
        $('#me-stats-sub').textContent = fmt('wonN', { n: num(won) });
        statsBack.setAttribute('aria-label', s('back'));
    }
    function fmtDay(d) {
        return new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T12:00:00'));
    }
    function renderTrophies() {
        var t = trophies();
        $('#trophy-grid').innerHTML = TROPHY_LEVELS.map(function (lv, k) {
            var need = UNLOCK[lv], have = Math.min(winsOn(need[0]), need[1]);
            var foot = t[lv]
                ? '<p class="tcard__sub">' + esc(fmt('trophyEarned', { d: fmtDay(t[lv]) })) + '</p>'
                : '<p class="tcard__sub">' + esc(fmt('trophyNeed', { n: num(need[1]), lv: levelLabel(need[0]) })) + '</p>' +
                  '<div class="tcard__bar"><i style="width:' + Math.round((have / need[1]) * 100) + '%"></i></div>' +
                  '<p class="tcard__count">' + esc(fmt('nOfM', { n: num(have), m: num(need[1]) })) + '</p>';
            return '<div class="tcard' + (t[lv] ? ' is-earned' : '') + '" style="--k:' + k + '">' +
                medal(lv, { locked: !t[lv] }) +
                '<p class="tcard__name">' + esc(levelLabel(lv)) + '</p>' + foot + '</div>';
        }).join('');
        // this month first while it's still open, then every completed month
        var daily = readJSON('sudoku:daily', {});
        var now = localDate().slice(0, 7);
        var months = completeMonths();
        var html = '';
        if (months.indexOf(now) < 0) {
            var have = solvedIn(now, daily), all = daysIn(now);
            html += '<div class="tcard" style="--k:0">' + medal('month', { month: now, locked: true }) +
                '<p class="tcard__name">' + esc(monthLong(now)) + '</p>' +
                '<p class="tcard__sub">' + esc(s('monthNeed')) + '</p>' +
                '<div class="tcard__bar"><i style="width:' + Math.round((have / all) * 100) + '%"></i></div>' +
                '<p class="tcard__count">' + esc(fmt('nOfM', { n: num(have), m: num(all) })) + '</p></div>';
        }
        html += months.map(function (mk, k) {
            // the month itself is the date (months found on first launch were
            // noted that day, which would read as a wrong "Earned" date)
            return '<div class="tcard is-earned" style="--k:' + (k + 1) + '">' + medal('month', { month: mk }) +
                '<p class="tcard__name">' + esc(monthLong(mk)) + '</p></div>';
        }).join('');
        $('#month-grid').innerHTML = html;
    }

    // Select difficulty: locked levels show a lock and how far along you
    // are; tapping one shakes it instead of starting a game
    var levelList = $('#new-level-list');
    function decorateLevels() {
        var t = trophies();
        levelList.querySelectorAll('.row[data-level]').forEach(function (row) {
            var lv = row.dataset.level;
            var locked = !isOpen(lv, t);
            row.classList.toggle('is-locked', locked);
            row.setAttribute('aria-disabled', String(locked));
            var meta = $('.row__meta', row);
            if (!locked || !meta || meta.dataset.locked) return;
            var need = UNLOCK[lv];
            meta.dataset.locked = '1';
            meta.innerHTML = '<span class="row__lock">' + ICON.lock + '</span>' +
                esc(fmt('nOfM', { n: num(Math.min(winsOn(need[0]), need[1])), m: num(need[1]) }) + ' · ' + levelLabel(need[0]));
        });
    }
    new MutationObserver(decorateLevels).observe(levelList, { childList: true });
    levelList.addEventListener('click', function (e) {
        var row = e.target.closest('.row.is-locked');
        if (!row) return;
        e.stopPropagation();
        e.preventDefault();
        row.classList.remove('shake');
        void row.offsetWidth;
        row.classList.add('shake');
        window.SudokuNative.mistake();
    }, true);

    // New trophy: a card over the win screen, one per new medal
    var trophySheet = el(
        '<dialog class="sheet sheet--center trophy-new" aria-labelledby="trophy-new-title">' +
            '<div class="trophy-new__medal"></div>' +
            '<p class="tag" data-native="trophyNew"></p>' +
            '<h2 class="trophy-new__title" id="trophy-new-title"></h2>' +
            '<p class="trophy-new__text"></p>' +
            '<button type="button" class="btn btn--wide trophy-new__ok" data-native="great"></button>' +
        '</dialog>',
    );
    document.body.appendChild(trophySheet);
    var trophyQueue = [];
    function showNextTrophy() {
        var lv = trophyQueue.shift();
        if (!lv) return;
        var mk = /^\d{4}-\d\d$/.test(lv) ? lv : null; // a month, or a level
        $('.trophy-new__medal', trophySheet).innerHTML = mk ? medal('month', { month: mk }) : medal(lv);
        $('.trophy-new__title', trophySheet).textContent = mk ? monthLong(mk) : levelLabel(lv);
        $('.trophy-new__text', trophySheet).textContent = mk ? fmt('monthText', { m: monthLong(mk) }) : fmt('trophyText', { lv: levelLabel(lv) });
        trophySheet.querySelectorAll('[data-native]').forEach(function (n) { n.textContent = s(n.getAttribute('data-native')); });
        window.openPopup(trophySheet);
        window.SudokuNative.win();
    }
    function closeTrophy() { window.closePopup(trophySheet, function () { setTimeout(showNextTrophy, 150); }); }
    trophySheet.addEventListener('cancel', function (e) { e.preventDefault(); closeTrophy(); });
    $('.trophy-new__ok', trophySheet).addEventListener('click', closeTrophy);
    window.__showTrophy = function (lv) { trophyQueue.push(lv || 'hard'); showNextTrophy(); }; // for testing

    // first launch with this version: earlier wins unlock levels quietly;
    // after that, unlocks are checked when a game is won
    window.SudokuStorage && window.SudokuStorage.ready ? window.SudokuStorage.ready.then(function () { grantUnlocks(); grantMonths(); renderMeCards(); }) : grantUnlocks();
    new MutationObserver(function () {
        if (!$('#dlg-win').open) return;
        var fresh = grantUnlocks().concat(grantMonths());
        if (!fresh.length) return;
        trophyQueue = trophyQueue.concat(fresh);
        setTimeout(showNextTrophy, 1200);
    }).observe($('#dlg-win'), { attributes: true, attributeFilter: ['open'] });
    // the cards follow the saved stats whenever Me opens
    new MutationObserver(function () { if (dlg.open) renderMeCards(); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });

    // ------------------------------------------------------------------
    // In-app updates (Android, GitHub build only: the ApkInstaller plugin is
    // registered only in the "github" flavor; see ApkInstallerPlugin.java).
    // Asks GitHub for the latest release of this repo; when its version is
    // newer, the APK is downloaded, checked against the SHA-256 GitHub
    // publishes for it, and handed to Android's installer, which asks the
    // player to confirm. Checks on launch and resume, at most every 6 hours.
    // ------------------------------------------------------------------
    if (platform === 'android' && Cap.isPluginAvailable && Cap.isPluginAvailable('ApkInstaller')) (function () {
        var Installer = Cap.Plugins.ApkInstaller;
        var AppP = Cap.Plugins.App;
        var LATEST = 'https://api.github.com/repos/egenesi0/sudoku-android/releases/latest';
        var LAST_CHECK = 'native:update-check';
        var FOUND = 'native:update-found'; // what that check found (JSON), so a recent check is still shown
        var SIX_HOURS = 6 * 3600 * 1000;
        var st = { kind: 'idle' };
        var installed = null;
        // which APK of a release is this app's: the store app takes
        // sudoku-vX.Y.apk, "Sudoku dev" (com.egenesio.sudoku.dev) takes
        // dev-sudoku-vX.Y.apk. Installing the other one would update the
        // other app. (The dev file must not start with "sudoku-": versions
        // up to 1.8 took any sudoku-*.apk.)
        var isDev = root.hasAttribute('data-dev');
        function apkName() { return isDev ? /^dev-sudoku-v[\d.]+\.apk$/ : /^sudoku-v[\d.]+\.apk$/; }
        async function loadInfo() {
            if (installed) return;
            var info = await AppP.getInfo();
            installed = info.version;
            isDev = /\.dev$/.test(info.id || '');
        }

        var row = el(
            '<li><div class="toggle native-row" id="set-update">' +
                '<span class="native-icon" data-icon="update">' + ICON.update + '</span>' +
                '<span class="toggle__text"><span class="upd__title"></span><small class="upd__hint"></small></span>' +
                '<button type="button" class="btn upd__btn"></button>' +
            '</div></li>',
        );
        $('.native-rows', support).appendChild(row);
        var title = $('.upd__title', row);
        var hint = $('.upd__hint', row);
        var btn = $('.upd__btn', row);
        var tab = bar.querySelector('[data-tab="settings"]');

        function parse(v) {
            var m = /^v?(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(v).trim());
            return m ? [+m[1], +m[2], +(m[3] || 0)] : null;
        }
        function newer(a, b) {
            a = parse(a); b = parse(b);
            if (!a || !b) return false;
            for (var i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
            return false;
        }
        // the release's APK and its published checksum; none → nothing offered
        function fromRelease(r) {
            if (!r || r.draft || r.prerelease) return null;
            var apk = (r.assets || []).filter(function (a) { return apkName().test(a.name); })[0];
            if (!apk || apk.browser_download_url.indexOf('https://') !== 0) return null;
            var d = /^sha256:([0-9a-f]{64})$/i.exec(apk.digest || '');
            if (!d) return null;
            return { version: r.tag_name.replace(/^v/, ''), url: apk.browser_download_url, name: apk.name, sha256: d[1].toLowerCase(), size: apk.size || 0 };
        }

        function render() {
            var k = st.kind;
            title.textContent =
                k === 'latest' ? s('updLatest')
                : k === 'available' || k === 'perm' ? fmt('updAvailable', { v: st.update.version })
                : k === 'installing' ? fmt('updInstalling', { p: st.total ? Math.round((st.received / st.total) * 100) : 0 })
                : k === 'error' ? fmt('updError', { m: st.message })
                : s('updChecking');
            hint.textContent = k === 'perm' ? s('updPerm') : (installed ? 'v' + installed + ' · ' : '') + s('updFoot');
            btn.hidden = k === 'installing';
            btn.disabled = k === 'idle' || k === 'checking';
            var install = k === 'available' || k === 'perm';
            btn.textContent = install ? s('updInstall') : s('updCheck');
            btn.classList.toggle('btn--ghost', !install);
            row.classList.toggle('has-update', install);
            if (tab) tab.classList.toggle('has-update', install || k === 'installing');
        }
        function set(next) { st = next; render(); }

        async function check() {
            set({ kind: 'checking' });
            var ctrl = new AbortController();
            var timer = setTimeout(function () { ctrl.abort(); }, 15000);
            try {
                await loadInfo();
                var res = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' }, signal: ctrl.signal });
                if (!res.ok) throw new Error('GitHub ' + res.status);
                var u = fromRelease(await res.json());
                window.SudokuStorage.setItem(LAST_CHECK, String(Date.now()));
                window.SudokuStorage.setItem(FOUND, u ? JSON.stringify(u) : '');
                show(u);
            } catch (e) {
                set({ kind: 'error', message: ctrl.signal.aborted ? 'no answer from GitHub' : (e && e.message) || 'offline' });
            } finally {
                clearTimeout(timer);
            }
        }
        function show(u) {
            // a saved result from before this check existed may name the other app's APK
            if (u && !apkName().test(u.name || '')) u = null;
            set(u && newer(u.version, installed) ? { kind: 'available', update: u } : { kind: 'latest' });
        }
        async function maybeCheck() {
            var last = +window.SudokuStorage.getItem(LAST_CHECK) || 0;
            if (Date.now() - last > SIX_HOURS) return check();
            if (st.kind !== 'idle' && st.kind !== 'latest') return; // keep what's on screen
            // checked recently: show what that check found, against the version installed now
            try { await loadInfo(); } catch (e) {}
            var u = null;
            try { u = JSON.parse(window.SudokuStorage.getItem(FOUND) || 'null'); } catch (e) {}
            show(u);
        }

        async function install() {
            var u = st.update;
            try {
                if (!(await Installer.canInstall()).allowed) {
                    set({ kind: 'perm', update: u });
                    await Installer.openInstallSettings();
                    return;
                }
                set({ kind: 'installing', update: u, received: 0, total: u.size });
                var sub = await Installer.addListener('progress', function (p) {
                    if (st.kind === 'installing') set({ kind: 'installing', update: u, received: p.received, total: p.total || st.total });
                });
                try {
                    await Installer.install({ url: u.url, sha256: u.sha256, fileName: u.name });
                } finally {
                    sub.remove();
                }
                set({ kind: 'available', update: u }); // the installer is open; if cancelled, it can be retried
            } catch (e) {
                set({ kind: 'error', message: (e && e.message) || 'the update failed' });
            }
        }

        btn.addEventListener('click', function (e) {
            e.preventDefault();
            if (st.kind === 'available' || st.kind === 'perm') install();
            else check();
        });
        new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
        window.SudokuStorage.ready.then(function () {
            render();
            maybeCheck();
        });
        if (AppP) AppP.addListener('resume', maybeCheck);
    })();

    var hapticsBox = $('#set-haptics', feel);
    hapticsBox.addEventListener('change', function () {
        if (window.SudokuNative) {
            window.SudokuNative.setHapticsEnabled(hapticsBox.checked);
            if (hapticsBox.checked) window.SudokuNative.place();
        }
    });

    // the game's theme button is hidden in the app; pass it this row's
    // position so its circular reveal starts where the user tapped
    $('#set-appearance', feel).addEventListener('click', function (e) {
        var r = e.currentTarget.getBoundingClientRect();
        $('#theme-toggle').dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            clientX: e.clientX || r.right - 40,
            clientY: e.clientY || r.top + r.height / 2,
        }));
    });

    // Pure black: shown under Theme while the dark theme is on
    var blackBox = $('#set-black', feel);
    blackBox.addEventListener('change', function () {
        if (blackBox.checked) root.dataset.black = '';
        else delete root.dataset.black;
        (window.SudokuStorage || localStorage).setItem('pureBlack', blackBox.checked ? '1' : '0');
    });

    // Language: an in-app card like Select difficulty (not the system picker),
    // one row per language with a check on the current one
    var CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var langSheet = el(
        '<dialog class="sheet sheet--center diff native-lang" data-popup aria-labelledby="lang-title">' +
            '<div class="sheet__head">' +
                '<h2 id="lang-title" data-native="language"></h2>' +
                '<button type="button" class="sheet__close" data-i18n-label="close">×</button>' +
            '</div>' +
            '<ul class="rows diff__list">' +
                Object.keys(LANG_NAMES).map(function (code, k) {
                    return '<li style="--k:' + k + '"><button type="button" class="row" data-lang="' + code + '">' +
                        '<span class="row__idx">' + code.toUpperCase() + '</span>' +
                        '<span class="row__name" lang="' + code + '">' + LANG_NAMES[code] + '</span>' +
                        '<span class="native-check" aria-hidden="true">' + CHECK + '</span>' +
                    '</button></li>';
                }).join('') +
            '</ul>' +
        '</dialog>',
    );
    document.body.appendChild(langSheet);
    function closeLang() { window.closePopup(langSheet); }
    $('#set-language', feel).addEventListener('click', function () {
        var cur = root.getAttribute('lang') || 'en';
        langSheet.querySelectorAll('.row').forEach(function (b) {
            var on = b.dataset.lang === cur;
            b.classList.toggle('is-current', on);
            b.setAttribute('aria-pressed', String(on));
        });
        $('#lang-title', langSheet).textContent = s('language');
        window.openPopup(langSheet);
    });
    langSheet.addEventListener('cancel', function (e) { e.preventDefault(); closeLang(); });
    langSheet.addEventListener('click', function (e) {
        if (e.target === langSheet || e.target.closest('.sheet__close')) return closeLang();
        var b = e.target.closest('.row');
        if (!b) return;
        var li = $('#lang-menu li[data-lang="' + b.dataset.lang + '"]');
        if (li) li.click();
        closeLang();
    });

    function syncSettingsText() {
        document.querySelectorAll('[data-native]').forEach(function (n) {
            n.textContent = s(n.getAttribute('data-native'));
        });
        var dark = root.getAttribute('data-theme') !== 'light';
        $('#appearance-value').textContent = s(dark ? 'dark' : 'light');
        $('.native-black-row', feel).hidden = !dark;
        blackBox.checked = root.hasAttribute('data-black');
        var lang = root.getAttribute('lang') || 'en';
        $('#language-value').textContent = LANG_NAMES[lang] || lang;
        syncPlaybar();
    }
    document.addEventListener('langchange', syncSettingsText);
    new MutationObserver(syncSettingsText).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-black', 'lang'] });

    // ------------------------------------------------------------------
    // Hint sheet. The game calls SudokuNative.hint(info, actions) after it has
    // used up the hint; returning true means "the app shows it". The player
    // can then show the cell or place the number. info = { cell, digit,
    // kind, text, left, total }, kind = wrong | naked | hidden-row |
    // hidden-col | hidden-box | advanced | reveal
    // ------------------------------------------------------------------
    var hintSheet = el(
        '<dialog class="sheet native-hint" aria-labelledby="hint-title">' +
            '<span class="hint__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.9 1 .9 1.7V16h5.4v-.5c0-.7.4-1.3.9-1.7A6 6 0 0 0 12 3z"/></svg></span>' +
            '<p class="tag hint__count"></p>' +
            '<h2 class="hint__title" id="hint-title" tabindex="-1" autofocus></h2>' +
            '<p class="hint__where"></p>' +
            '<p class="hint__text"></p>' +
            '<div class="hint__actions">' +
                '<button type="button" class="btn btn--ghost hint__show"></button>' +
                '<button type="button" class="btn hint__place"></button>' +
            '</div>' +
            '<button type="button" class="hint__replay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.6-6.4"/><path d="M3 4v5h5"/></svg></button>' +
            '<button type="button" class="hint__close" data-i18n-label="close">×</button>' +
        '</dialog>',
    );
    document.body.appendChild(hintSheet);
    var hintTarget = null;
    var hintActions = null;

    function cleanupHint() {
        if (hintTarget) hintTarget.classList.remove('hint-target');
        hintTarget = null;
        hintActions = null;
    }
    function closeHint() { window.closePopup(hintSheet, cleanupHint); }
    hintSheet.addEventListener('close', cleanupHint);
    hintSheet.addEventListener('cancel', function (e) {
        e.preventDefault(); // Esc / Android back: animate out instead
        closeHint();
    });
    hintSheet.addEventListener('click', function (e) {
        if (e.target === hintSheet) closeHint(); // tap on the backdrop
    });
    $('.hint__close', hintSheet).addEventListener('click', closeHint);
    // replays the board explanation; the sheet stays open
    $('.hint__replay', hintSheet).addEventListener('click', function () {
        if (hintActions && hintActions.replay) hintActions.replay();
    });
    $('.hint__show', hintSheet).addEventListener('click', function () {
        if (hintActions) hintActions.show();
        closeHint();
    });
    $('.hint__place', hintSheet).addEventListener('click', function () {
        var a = hintActions;
        closeHint();
        if (a) setTimeout(a.place, 120); // let the sheet start sliding away first
    });

    window.SudokuNative.hint = function (info, actions) {
        var title = info.kind.indexOf('hidden') === 0 ? 'hintT_hidden' : 'hintT_' + info.kind;
        $('.hint__count', hintSheet).textContent = fmt('hintOf', { a: info.total - info.left, b: info.total });
        $('.hint__title', hintSheet).textContent = s(title);
        $('.hint__replay', hintSheet).setAttribute('aria-label', s('replay'));
        // pencil-mark fills have no single cell: no location line, no "show cell"
        var noCell = info.cell < 0;
        $('.hint__where', hintSheet).hidden = noCell;
        $('.hint__where', hintSheet).textContent = noCell ? '' : fmt('hintWhere', {
            r: Math.floor(info.cell / 9) + 1,
            c: (info.cell % 9) + 1,
        });
        $('.hint__text', hintSheet).textContent = info.text;
        $('.hint__show', hintSheet).textContent = s('hintShow');
        $('.hint__show', hintSheet).hidden = noCell;
        $('.hint__place', hintSheet).textContent = info.kind === 'notes' ? s('hintFill') : fmt('hintPlace', { n: info.digit });
        hintSheet.dataset.kind = info.kind;

        hintActions = actions;
        hintTarget = $('#board .cell[data-i="' + info.cell + '"]');
        if (hintTarget) hintTarget.classList.add('hint-target');
        window.openPopup(hintSheet);
        return true;
    };

    // ------------------------------------------------------------------
    // Stats as cards: a win-rate ring plus best time / average / best score /
    // streak. Built from the saved stats each time the game re-renders its
    // list (which stays in the page, hidden, for the reset button & a11y).
    // ------------------------------------------------------------------
    var LEVELS = ['easy', 'medium', 'hard', 'expert', 'master', 'extreme'];
    function lang() { return root.getAttribute('lang') || 'en'; }
    function num(n) { return new Intl.NumberFormat(lang()).format(n); }
    function time(sec) {
        sec = Math.max(0, Math.floor(sec));
        var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = String(sec % 60).padStart(2, '0');
        return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : String(m).padStart(2, '0') + ':' + x;
    }
    function esc(t) { var d = document.createElement('span'); d.textContent = t; return d.innerHTML; }

    var statsCards = el('<div class="native-stats"></div>');
    var statsList = $('#stats-list');
    statsList.before(statsCards);
    function renderStatsCards() {
        var tabsEl = $('#stats-tabs');
        var tabs = tabsEl ? Array.prototype.slice.call(tabsEl.children) : [];
        var idx = tabs.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; });
        var level = LEVELS[idx < 0 ? 0 : idx];
        var levelLabel = tabs[idx < 0 ? 0 : idx] ? tabs[idx < 0 ? 0 : idx].textContent : level;
        var all = {};
        try { all = JSON.parse(window.SudokuStorage.getItem('sudoku:stats') || '{}'); } catch (e) {}
        var st = Object.assign({ started: 0, won: 0, perfect: 0, bestTime: 0, totalTime: 0, streak: 0, bestStreak: 0, bestScore: 0 }, all[level] || {});
        var rate = st.started ? Math.round((st.won / st.started) * 100) : 0;
        var avg = st.won ? Math.round(st.totalTime / st.won) : 0;

        // recent games of this level (sudoku:history, newest last)
        var hist = [];
        try { hist = JSON.parse(window.SudokuStorage.getItem('sudoku:history') || '[]'); } catch (e) {}
        if (!Array.isArray(hist)) hist = [];
        var mine = hist.filter(function (h) { return h && h.lv === level; });
        var bestDate = st.bestDate
            ? new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'short' }).format(new Date(st.bestDate + 'T12:00:00'))
            : '';
        // this month's average win time vs the all-time average
        var month = new Date().toISOString().slice(0, 7);
        var monthWins = mine.filter(function (h) { return h.r === 'won' && String(h.d).slice(0, 7) === month; });
        var monthSub = '';
        if (avg && monthWins.length) {
            var mAvg = Math.round(monthWins.reduce(function (a, h) { return a + h.t; }, 0) / monthWins.length);
            var diff = mAvg - avg;
            monthSub = fmt('thisMonth', { t: (diff < 0 ? '−' : '+') + time(Math.abs(diff)).replace(/^0(\d:)/, '$1') });
        }
        var last = mine.slice(-10);
        var maxT = last.reduce(function (a, h) { return Math.max(a, h.t || 0); }, 1);
        var bars = last.map(function (h, k) {
            var won = h.r === 'won';
            var pct = won ? Math.max(14, Math.round((h.t / maxT) * 100)) : 10;
            return '<i class="' + (won ? 'won' : 'lost') + (k === last.length - 1 ? ' last' : '') + '" style="--h:' + pct + '%" title="' +
                esc(time(h.t) + ' · ' + h.d) + '"></i>';
        }).join('');
        // the entrance plays on the first render of each visit; later renders (after a game) only update values
        statsCards.classList.toggle('ns-enter', !statsCards.dataset.seen);
        statsCards.dataset.seen = '1';
        statsCards.innerHTML =
            '<div class="ns-card ns-rate" style="--p:' + rate + '">' +
                '<div class="ns-ring"><span>' + rate + '%</span></div>' +
                '<div><p class="ns-label">' + esc(g('win-rate')) + '</p>' +
                '<p class="ns-big">' + esc(fmt('nOfM', { n: num(st.won), m: num(st.started) })) + '</p>' +
                '<p class="ns-sub">' + esc(g('games-won')) + ' · ' + esc(levelLabel) + '</p></div>' +
            '</div>' +
            '<div class="ns-card"><p class="ns-label">' + esc(g('best-time')) + '</p><p class="ns-val">' + (st.bestTime ? time(st.bestTime) : '—') + '</p>' +
                (bestDate ? '<p class="ns-sub">' + esc(bestDate) + '</p>' : '') + '</div>' +
            '<div class="ns-card"><p class="ns-label">' + esc(g('avg-time')) + '</p><p class="ns-val">' + (avg ? time(avg) : '—') + '</p>' +
                (monthSub ? '<p class="ns-sub">' + esc(monthSub) + '</p>' : '') + '</div>' +
            '<div class="ns-card ns-score"><p class="ns-label">' + esc(g('best-score')) + '</p><p class="ns-val">' + num(st.bestScore) + '</p>' +
                '<p class="ns-sub">' + esc(fmt('perfectN', { n: num(st.perfect) })) + '</p></div>' +
            '<div class="ns-card ns-streak"><p class="ns-label">' + esc(g('cur-streak')) + '</p><p class="ns-val">' + num(st.streak) +
                (st.streak ? ' <span class="ns-flame" aria-hidden="true">🔥</span>' : '') + '</p>' +
                '<p class="ns-sub">' + esc(g('best')) + ' ' + num(st.bestStreak) + '</p></div>' +
            '<p class="label ns-chart-label">' + esc(s('last10')) + '</p>' +
            '<div class="ns-card ns-chart">' +
                (last.length ? '<div class="ns-bars">' + bars + '</div>' : '<p class="ns-sub">' + esc(g('not-played')) + '</p>') +
            '</div>';
    }
    new MutationObserver(renderStatsCards).observe(statsList, { childList: true });
    // leaving Stats ends the visit, so the next visit plays the entrance again
    addEventListener('hashchange', function () {
        if (!/^#\/?stats/.test(location.hash)) delete statsCards.dataset.seen;
    });

    // ------------------------------------------------------------------
    // Daily: "Today's puzzle" hero card on top (CSS reorders the page);
    // its small title line follows the selected day
    // ------------------------------------------------------------------
    var dayCard = $('#day-card');
    var dayTitle = el('<p class="day-card__hero" data-native="todayPuzzle"></p>');
    $('#day-level').before(dayTitle);
    function syncDayCard() {
        // only "Today's puzzle" when today is selected; otherwise the date line is enough
        var sel = document.querySelector('#cal-grid .day.sel');
        dayCard.classList.toggle('is-today', !!(sel && sel.classList.contains('today')));
    }
    new MutationObserver(syncDayCard).observe($('#cal-grid'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

    // ------------------------------------------------------------------
    // Win: full-screen result with the solved board on top and the title
    // split into two lines (the second in the accent colour)
    // ------------------------------------------------------------------
    var win = $('#dlg-win');
    var mini = el('<div class="win-board" aria-hidden="true"></div>');
    win.prepend(mini);
    var winTitle = $('.result__title', win);
    function onWinOpen() {
        if (!win.open) return;
        var cells = document.querySelectorAll('#board .cell');
        var html = '';
        cells.forEach(function (c) {
            html += '<i class="' + (c.classList.contains('given') ? 'g' : '') + '">' + esc(c.textContent.trim().charAt(0)) + '</i>';
        });
        mini.innerHTML = html;
        // no mistakes → "Clean solve." instead of the game's "Well done!"
        var lastGame = null;
        try { var hh = JSON.parse(window.SudokuStorage.getItem('sudoku:history') || '[]'); lastGame = hh[hh.length - 1]; } catch (e) {}
        var clean = !!(lastGame && lastGame.r === 'won' && lastGame.m === 0);
        winTitle.textContent = clean ? s('cleanSolve') : g('win-title');
        // "Well done!" → "Well" / "done!"
        var words = winTitle.textContent.trim().split(/\s+/);
        if (words.length > 1) {
            var last = words.pop();
            winTitle.innerHTML = '<span>' + esc(words.join(' ')) + '</span><span class="accent">' + esc(last) + '</span>';
        }
        // the level for the tag line ("Solved · Hard")
        win.querySelector('.tag').setAttribute('data-level', $('#hud-level').textContent);
    }
    new MutationObserver(onWinOpen).observe(win, { attributes: true, attributeFilter: ['open'] });

    // ------------------------------------------------------------------
    // Ko-fi: now and then, after leaving a win, a sheet asks for support.
    // Only after 3+ wins, at most once every 3 days, 1 chance in 4, and
    // never again once "Don't show this again" is ticked.
    // ------------------------------------------------------------------
    var KOFI_URL = 'https://ko-fi.com/egenesio';
    var KOFI_NEVER = 'native:kofi-never';
    var KOFI_LAST = 'native:kofi-last';
    var kofiSheet = el(
        '<dialog class="sheet native-hint native-kofi" aria-labelledby="kofi-title">' +
            '<span class="hint__icon" aria-hidden="true">' + ICON.kofi + '</span>' +
            '<p class="tag">Ko-fi</p>' +
            '<h2 class="hint__title" id="kofi-title" tabindex="-1" autofocus data-native="kofiAskTitle"></h2>' +
            '<p class="hint__text" data-native="kofiAskText"></p>' +
            '<label class="kofi__never"><input type="checkbox" /><span data-native="kofiNever"></span></label>' +
            '<div class="hint__actions">' +
                '<button type="button" class="btn btn--ghost kofi__later" data-native="notNow"></button>' +
                '<button type="button" class="btn kofi__go" data-native="kofi"></button>' +
            '</div>' +
            '<button type="button" class="hint__close" data-i18n-label="close">×</button>' +
        '</dialog>',
    );
    document.body.appendChild(kofiSheet);
    var kofiNever = $('.kofi__never input', kofiSheet);
    function kofiStore() { return window.SudokuStorage || window.localStorage; }
    function closeKofi() {
        if (!kofiSheet.open) return;
        if (kofiNever.checked) kofiStore().setItem(KOFI_NEVER, '1');
        window.closePopup(kofiSheet);
    }
    function showKofi() {
        kofiSheet.querySelectorAll('[data-native]').forEach(function (n) { n.textContent = s(n.getAttribute('data-native')); });
        kofiNever.checked = false;
        kofiStore().setItem(KOFI_LAST, String(Date.now()));
        window.openPopup(kofiSheet);
    }
    function maybeKofi() {
        var st = kofiStore();
        if (st.getItem(KOFI_NEVER) === '1') return;
        if (Date.now() - (+st.getItem(KOFI_LAST) || 0) < 3 * 864e5) return;
        var wins = 0;
        try { JSON.parse(st.getItem('sudoku:history') || '[]').forEach(function (h) { if (h.r === 'won') wins++; }); } catch (e) {}
        if (wins < 3 || Math.random() >= 0.25) return;
        setTimeout(function () {
            if (!document.querySelector('dialog[open]')) showKofi();
        }, 700);
    }
    window.__showKofi = showKofi; // for testing from devtools
    kofiSheet.addEventListener('cancel', function (e) { e.preventDefault(); closeKofi(); });
    kofiSheet.addEventListener('click', function (e) { if (e.target === kofiSheet) closeKofi(); });
    $('.hint__close', kofiSheet).addEventListener('click', closeKofi);
    $('.kofi__later', kofiSheet).addEventListener('click', closeKofi);
    $('.kofi__go', kofiSheet).addEventListener('click', function () {
        closeKofi();
        var Browser = Cap.Plugins.Browser;
        if (Browser) Browser.open({ url: KOFI_URL }).catch(function () { location.href = KOFI_URL; });
        else location.href = KOFI_URL;
    });
    var winWasOpen = false;
    new MutationObserver(function () {
        if (winWasOpen && !win.open) maybeKofi();
        winWasOpen = win.open;
    }).observe(win, { attributes: true, attributeFilter: ['open'] });

    // ------------------------------------------------------------------
    // First open: the four-step walkthrough from the Figma file "Sudoku — Onboarding".
    // Shown once, on the first launch, as a modal dialog so Android back closes it.
    // The motion is CSS only (transform and opacity) on the app's own curves; reduced
    // motion turns it into 150 ms fades. Anyone with an earlier install already has
    // a history and is marked as seen, so they never get it.
    // ------------------------------------------------------------------
    var STR_OB = {
        en: { obBack: 'Back', obSkip: 'Skip', obNext: 'Next', obStart: 'Start playing', obE1: '1 / 4 · Welcome', obH1: 'Fill the <em>grid.</em>', obP1: 'Nine numbers in every row, column and box. Here is how a round works.', obE2: '2 / 4 · The rule', obH2: 'Every row, column and <em>box.</em>', obP2: 'Each one needs the numbers 1 to 9, once each. The highlighted row and box are the ones to check.', obE3: '3 / 4 · Playing', obH3: 'Tap a cell, <em>then a number.</em>', obP3: 'Select a cell, then pick a number from the pad. Long-press a number to lock it.', obE4: '4 / 4 · Stuck?', obH4: 'Use <em>hints.</em>', obP4: 'H shows the next step and why. N turns on notes, to pencil in candidates. Every puzzle has one solution.', obHint: 'Hint', obDHint: 'Shows the next step, and the reason for it.', obNotes: 'Notes', obDNotes: 'Pencil in candidates for each empty cell.', obUndo: 'Undo', obDUndo: 'Step back one move at a time.' },
        it: { obBack: 'Indietro', obSkip: 'Salta', obNext: 'Avanti', obStart: 'Inizia a giocare', obE1: '1 / 4 · Benvenuto', obH1: 'Riempi la <em>griglia.</em>', obP1: 'Nove numeri in ogni riga, colonna e riquadro. Ecco come funziona una partita.', obE2: '2 / 4 · La regola', obH2: 'Ogni riga, colonna e <em>riquadro.</em>', obP2: 'Ognuno deve contenere i numeri da 1 a 9, una volta sola. La riga e il riquadro evidenziati sono quelli da controllare.', obE3: '3 / 4 · Come si gioca', obH3: 'Tocca una cella, <em>poi un numero.</em>', obP3: 'Seleziona una cella, poi scegli un numero dal tastierino. Tieni premuto un numero per bloccarlo.', obE4: '4 / 4 · Ti serve aiuto?', obH4: 'Usa i <em>suggerimenti.</em>', obP4: 'H mostra il passo successivo e il perché. N attiva gli appunti, per segnare i candidati. Ogni puzzle ha una sola soluzione.', obHint: 'Suggerimento', obDHint: 'Mostra il passo successivo e il motivo.', obNotes: 'Appunti', obDNotes: 'Segna i candidati in ogni cella vuota.', obUndo: 'Annulla', obDUndo: 'Torna indietro di una mossa alla volta.' },
        fr: { obBack: 'Retour', obSkip: 'Passer', obNext: 'Suivant', obStart: 'Commencer à jouer', obE1: '1 / 4 · Bienvenue', obH1: 'Remplis la <em>grille.</em>', obP1: 'Neuf chiffres dans chaque ligne, colonne et case. Voici comment se déroule une partie.', obE2: '2 / 4 · La règle', obH2: 'Chaque ligne, colonne et <em>case.</em>', obP2: 'Chacune doit contenir les chiffres de 1 à 9, une seule fois. La ligne et la case en surbrillance sont celles à vérifier.', obE3: '3 / 4 · Jouer', obH3: 'Touche une case, <em>puis un chiffre.</em>', obP3: 'Sélectionne une case, puis choisis un chiffre sur le pavé. Reste appuyé sur un chiffre pour le verrouiller.', obE4: '4 / 4 · Bloqué ?', obH4: 'Utilise les <em>indices.</em>', obP4: "H montre la prochaine étape et pourquoi. N active les crayonnés, pour noter les candidats. Chaque puzzle n'a qu'une solution.", obHint: 'Indice', obDHint: "Montre l'étape suivante et sa raison.", obNotes: 'Crayonnés', obDNotes: 'Note les candidats dans chaque case vide.', obUndo: 'Annuler', obDUndo: 'Revient en arrière, un coup à la fois.' },
        de: { obBack: 'Zurück', obSkip: 'Überspringen', obNext: 'Weiter', obStart: 'Loslegen', obE1: '1 / 4 · Willkommen', obH1: 'Fülle das <em>Raster.</em>', obP1: 'Neun Zahlen in jeder Zeile, Spalte und jedem Block. So läuft eine Runde ab.', obE2: '2 / 4 · Die Regel', obH2: 'Jede Zeile, Spalte und <em>jeder Block.</em>', obP2: 'Jede braucht die Zahlen 1 bis 9, jede genau einmal. Die markierte Zeile und der Block sind die, die du prüfen solltest.', obE3: '3 / 4 · Spielen', obH3: 'Tippe eine Zelle an, <em>dann eine Zahl.</em>', obP3: 'Wähle eine Zelle, dann eine Zahl aus dem Block. Halte eine Zahl gedrückt, um sie zu sperren.', obE4: '4 / 4 · Festgefahren?', obH4: 'Nutze die <em>Tipps.</em>', obP4: 'H zeigt den nächsten Schritt und warum. N schaltet Notizen ein, um Kandidaten einzutragen. Jedes Rätsel hat genau eine Lösung.', obHint: 'Tipp', obDHint: 'Zeigt den nächsten Schritt und den Grund dafür.', obNotes: 'Notizen', obDNotes: 'Trage Kandidaten in jede leere Zelle ein.', obUndo: 'Rückgängig', obDUndo: 'Geht jeweils einen Zug zurück.' },
        es: { obBack: 'Atrás', obSkip: 'Omitir', obNext: 'Siguiente', obStart: 'Empezar a jugar', obE1: '1 / 4 · Bienvenida', obH1: 'Rellena la <em>cuadrícula.</em>', obP1: 'Nueve números en cada fila, columna y recuadro. Así funciona una partida.', obE2: '2 / 4 · La regla', obH2: 'Cada fila, columna y <em>recuadro.</em>', obP2: 'Cada una necesita los números del 1 al 9, una sola vez. La fila y el recuadro resaltados son los que hay que revisar.', obE3: '3 / 4 · Jugar', obH3: 'Toca una celda, <em>luego un número.</em>', obP3: 'Selecciona una celda y elige un número del teclado. Mantén pulsado un número para bloquearlo.', obE4: '4 / 4 · ¿Atascado?', obH4: 'Usa las <em>pistas.</em>', obP4: 'H muestra el siguiente paso y por qué. N activa las notas, para anotar candidatos. Cada puzle tiene una sola solución.', obHint: 'Pista', obDHint: 'Muestra el siguiente paso y el motivo.', obNotes: 'Notas', obDNotes: 'Anota los candidatos en cada celda vacía.', obUndo: 'Deshacer', obDUndo: 'Vuelve atrás una jugada cada vez.' },
        ja: { obBack: '戻る', obSkip: 'スキップ', obNext: '次へ', obStart: 'プレイを始める', obE1: '1 / 4 · ようこそ', obH1: '<em>マス目</em>を埋めよう', obP1: 'どの行、列、3×3の枠にも1〜9の数字を入れます。ゲームの流れを見てみましょう。', obE2: '2 / 4 · ルール', obH2: 'すべての行、列、<em>枠</em>に', obP2: 'それぞれに1〜9の数字が1つずつ入ります。ハイライトされた行と枠を確かめましょう。', obE3: '3 / 4 · 遊び方', obH3: 'マスをタップして、<em>数字を選ぶ</em>', obP3: 'マスを選び、パッドから数字を選びます。数字を長押しすると固定できます。', obE4: '4 / 4 · 困ったら', obH4: '<em>ヒント</em>を使おう', obP4: 'Hで次のステップと理由を表示。Nでメモ（候補の書き込み）に切り替えます。どのパズルも答えは1つだけです。', obHint: 'ヒント', obDHint: '次のステップと、その理由を表示します。', obNotes: 'メモ', obDNotes: '空いているマスに候補の数字を書き込みます。', obUndo: '元に戻す', obDUndo: '一手ずつ戻れます。' },
    };
    Object.keys(STR_OB).forEach(function (k) { Object.assign(STR[k], STR_OB[k]); });

    // the solved grid from the design; the first board shows some of its numbers
    var OB_SOL = ['534678912', '672195348', '198342567', '859761423', '426853791', '713924856', '961537284', '287419635', '345286179'];
    var OB_LAST = 3;
    var obDlg = null, obStep = 0;
    function obGiven(r, c) { return (c + 2 * r) % 4 !== 0 ? +OB_SOL[r][c] : 0; }

    // one board for a slide: 'fill' (screen 1), 'rule' (2) or 'play' (3)
    function obBoard(kind) {
        var cells = '';
        for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) {
            var v = obGiven(r, c), cls = 'onb__cell', inner = '', style = '';
            if (c % 3 === 2 && c < 8) cls += ' br';
            if (r % 3 === 2 && r < 8) cls += ' bb';
            var box = Math.floor(r / 3) * 3 + Math.floor(c / 3), k = (r % 3) * 3 + (c % 3);
            if (kind === 'fill') {
                if (v) inner = '<span class="onb__d" style="--t:' + (0.3 + box * 0.11 + k * 0.03).toFixed(2) + 's">' + v + '</span>';
            } else if (kind === 'rule') {
                if (r === 3) { cls += ' is-row'; style = ' style="--t:' + (0.3 + c * 0.12).toFixed(2) + 's"'; }
                if (v) inner = '<span class="onb__d">' + v + '</span>';
            } else {
                if (r === 3 && c === 4) { cls += ' is-sel'; inner = '<i class="onb__selring"></i><span class="onb__placed">6</span>'; }
                else if (r === 3 || c === 4) cls += ' is-peer';
                if (v && !(r === 3 && c === 4)) inner = '<span class="onb__d">' + v + '</span>';
            }
            cells += '<div class="' + cls + '"' + style + '>' + inner + '</div>';
        }
        // the box tint goes under the digits (cells are transparent)
        var under = kind === 'rule' ? '<i class="onb__boxhl"></i>' : '';
        return '<div class="onb__board">' + under + cells + '</div>';
    }
    function obPad() {
        var keys = '';
        for (var n = 1; n <= 9; n++) {
            keys += n === 6
                ? '<span class="onb__key onb__key--6"><b>6</b><i class="onb__ring"></i></span>'
                : '<span class="onb__key"><b>' + n + '</b></span>';
        }
        return '<div class="onb__pad" aria-hidden="true">' + keys + '</div>';
    }
    function obCards() {
        // the same keys as the game: H hint, N notes, Ctrl+Z undo (the Undo button on the phone)
        var items = [['H', 'obHint', 'obDHint'], ['N', 'obNotes', 'obDNotes'], ['↶', 'obUndo', 'obDUndo']];
        return '<ul class="onb__cards">' + items.map(function (it, j) {
            return '<li class="onb__card" style="--d:' + (0.2 + j * 0.08).toFixed(2) + 's">' +
                '<span class="onb__badge" aria-hidden="true">' + it[0] + '</span>' +
                '<span><strong>' + s(it[1]) + '</strong><small>' + s(it[2]) + '</small></span></li>';
        }).join('') + '</ul>';
    }
    function obSlide(i, art) {
        return '<section class="onb__slide onb__slide--' + i + '">' +
            '<p class="onb__eyebrow onb__in" style="--d:0s">' + s('obE' + (i + 1)) + '</p>' +
            '<h2 class="onb__title onb__in" style="--d:.06s">' + s('obH' + (i + 1)) + '</h2>' +
            '<p class="onb__body onb__in" style="--d:.12s">' + s('obP' + (i + 1)) + '</p>' +
            '<div class="onb__art">' + art + '</div></section>';
    }
    function obBuild() {
        var slides = obSlide(0, obBoard('fill')) + obSlide(1, obBoard('rule')) +
            obSlide(2, obBoard('play') + obPad()) + obSlide(3, obCards());
        var dots = '<i></i><i></i><i></i><i></i>';
        obDlg = el(
            '<dialog class="onb" aria-label="' + s('obH1').replace(/<[^>]+>/g, '') + '">' +
                '<div class="onb__top">' +
                    '<button type="button" class="onb__link onb__back">' + s('obBack') + '</button>' +
                    '<button type="button" class="onb__link onb__skip">' + s('obSkip') + '</button>' +
                '</div>' +
                '<div class="onb__stage">' + slides + '</div>' +
                '<div class="onb__foot">' +
                    '<div class="onb__dots" aria-hidden="true">' + dots + '</div>' +
                    '<button type="button" class="onb__cta"></button>' +
                '</div>' +
            '</dialog>'
        );
        document.body.appendChild(obDlg);
        obDlg.querySelector('.onb__back').addEventListener('click', function () { obGo(obStep - 1, -1); });
        obDlg.querySelector('.onb__skip').addEventListener('click', function () { obGo(OB_LAST, 1); });
        obDlg.querySelector('.onb__cta').addEventListener('click', function () {
            if (obStep === OB_LAST) obFinish(); else obGo(obStep + 1, 1);
        });
        // Android back and Esc both finish the walkthrough: it is not shown again
        obDlg.addEventListener('cancel', function (e) { e.preventDefault(); obFinish(); });
    }
    // dir: 1 forward, -1 back. The leaving slide moves the other way.
    function obGo(to, dir) {
        if (to === obStep || to < 0 || to > OB_LAST) return;
        var slides = obDlg.querySelectorAll('.onb__slide');
        slides[obStep].classList.remove('is-active');
        slides[obStep].classList.add(dir > 0 ? 'is-prev' : 'is-next');
        obDlg.classList.toggle('is-back', dir < 0);
        slides[to].classList.remove('is-prev', 'is-next');
        obStep = to;
        slides.forEach(function (sl, i) { sl.toggleAttribute('inert', i !== to); });
        void slides[to].offsetWidth; // apply the start state before the slide becomes active
        slides[to].classList.add('is-active'); // starts that slide's entrance motion
        obRender();
    }
    function obRender() {
        obDlg.querySelectorAll('.onb__dots i').forEach(function (d, i) { d.classList.toggle('is-on', i === obStep); });
        obDlg.querySelector('.onb__cta').textContent = obStep === OB_LAST ? s('obStart') : s('obNext');
        obDlg.querySelector('.onb__back').style.visibility = obStep === 0 ? 'hidden' : '';
        obDlg.querySelector('.onb__skip').style.visibility = obStep === OB_LAST ? 'hidden' : '';
        var foot = obDlg.querySelector('.onb__foot');
        foot.classList.remove('is-enter'); void foot.offsetWidth; foot.classList.add('is-enter');
    }
    function obFinish() {
        obStore().setItem('native:onboarded', '1');
        window.closePopup(obDlg);
    }
    function obStore() { return window.SudokuStorage || window.localStorage; }
    function obOpen() {
        if (!obDlg) obBuild();
        obStep = 0;
        obDlg.classList.remove('is-back');
        obDlg.querySelectorAll('.onb__slide').forEach(function (sl, i) {
            sl.classList.remove('is-prev', 'is-next', 'is-active');
            sl.toggleAttribute('inert', i !== 0);
        });
        obDlg.querySelector('.onb__slide--0').classList.add('is-active');
        obRender();
        window.openPopup(obDlg);
    }
    // first launch only: not after the walkthrough, and not for anyone with a history
    function obSeen() {
        var st = obStore();
        if (st.getItem('native:onboarded') === '1') return true;
        var h = st.getItem('sudoku:history'), g = st.getItem('sudoku:game');
        return !!((h && h !== '[]' && h !== 'null') || (g && g !== 'null'));
    }
    // the storage cache loads from Preferences asynchronously: read the flag only once it is ready
    var obReady = (window.SudokuStorage && window.SudokuStorage.ready) || Promise.resolve();
    obReady.then(function () {
        if (obSeen()) return;
        // a moment after the game has drawn home, and only if nothing else is open
        setTimeout(function () {
            if (document.querySelector('dialog[open]')) return;
            obOpen();
        }, 600);
    });

    // ------------------------------------------------------------------
    // Notifications: local ones, scheduled on the phone (no server).
    // - Daily reminder at the hour the player picks (19:00 to start), for
    //   the next 7 days, skipping days whose daily puzzle is already solved.
    //   Rescheduled on every launch, resume, win and settings change.
    // - Ko-fi, once a month (30 days after the last one), unless turned off
    //   or "Don't show this again" was ticked on the Ko-fi card.
    // Permission is asked at first launch; both are on by default.
    // ------------------------------------------------------------------
    var LN = Cap.Plugins.LocalNotifications;
    if (LN) (function () {
        var K = { asked: 'native:notif-asked', daily: 'native:notif-daily', hour: 'native:notif-hour', minute: 'native:notif-minute', kofi:'native:notif-kofi', kofiNext: 'native:notif-kofi-next' };
        var DAILY_IDS = [1001, 1002, 1003, 1004, 1005, 1006, 1007];
        var KOFI_ID = 2001;
        // the game's level for each weekday's daily puzzle (0 = Sunday)
        var DAILY_LEVELS = ['master', 'easy', 'medium', 'hard', 'medium', 'hard', 'expert'];
        var granted = false;

        function isOn(k) { return store().getItem(k) !== '0'; }
        function hour() { var h = parseInt(store().getItem(K.hour), 10); return h >= 0 && h < 24 ? h : 19; }
        function minute() { var m = parseInt(store().getItem(K.minute), 10); return m >= 0 && m < 60 ? m : 0; }
        function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
        function timeLabel(h, m) { return new Intl.DateTimeFormat(lang(), { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, h, m)); }

        async function permission(ask) {
            try {
                var p = await LN.checkPermissions();
                if (p.display !== 'granted' && ask) p = await LN.requestPermissions();
                granted = p.display === 'granted';
            } catch (e) { granted = false; }
            return granted;
        }

        var queue = Promise.resolve();
        function reschedule() { queue = queue.then(schedule, schedule); return queue; }
        async function schedule() {
            await permission(false);
            try {
                await LN.cancel({ notifications: DAILY_IDS.concat([KOFI_ID]).map(function (id) { return { id: id }; }) });
            } catch (e) {}
            render();
            if (!granted) return;
            if (platform === 'android') {
                try {
                    await LN.createChannel({ id: 'daily', name: s('nDailyTitle'), importance: 3 });
                    await LN.createChannel({ id: 'kofi', name: 'Ko-fi', importance: 2 });
                } catch (e) {}
            }
            var list = [];
            var now = new Date();
            var solved = readJSON('sudoku:daily', {});
            if (isOn(K.daily)) {
                for (var d = 0; d < 7; d++) {
                    var at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hour(), minute(), 0, 0);
                    if (at <= now || solved[dayKey(at)]) continue;
                    list.push({
                        id: DAILY_IDS[d],
                        title: s('nDailyTitle'),
                        body: fmt('nDailyBody', { lv: levelLabel(DAILY_LEVELS[at.getDay()]) }),
                        channelId: 'daily',
                        schedule: { at: at, allowWhileIdle: true },
                        extra: { kind: 'daily' },
                        // a normal alarm: an exact one would send the player to
                        // Android's "Alarms & reminders" settings first
                        isExactNotification: false,
                    });
                }
            }
            if (isOn(K.kofi) && store().getItem(KOFI_NEVER) !== '1') {
                var next = +store().getItem(K.kofiNext) || 0;
                if (next <= Date.now()) {
                    var n = new Date(Date.now() + 30 * 864e5);
                    n.setHours(12, 0, 0, 0);
                    next = n.getTime();
                    store().setItem(K.kofiNext, String(next));
                }
                list.push({
                    id: KOFI_ID,
                    title: s('kofiAskTitle'),
                    body: s('kofiAskText'),
                    channelId: 'kofi',
                    schedule: { at: new Date(next), allowWhileIdle: true },
                    extra: { kind: 'kofi' },
                    isExactNotification: false,
                });
            }
            if (list.length) {
                try { await LN.schedule({ notifications: list }); } catch (e) { console.error('[ui] notifications', e); }
            }
        }

        // Me: a Notifications group between Settings and More
        var group = el(
            '<div class="native-feel native-notifs">' +
                '<h3 class="label native-label" data-native="notifs"></h3>' +
                '<ul class="toggles native-rows">' +
                    '<li><label class="toggle" for="set-ndaily">' +
                        '<span class="native-icon" data-icon="bell">' + ICON.bell + '</span>' +
                        '<span class="toggle__text"><span data-native="dailyReminder"></span><small data-native="dailyReminderD"></small></span>' +
                        '<input type="checkbox" id="set-ndaily" />' +
                        '<span class="switch" aria-hidden="true"></span>' +
                    '</label></li>' +
                    '<li><button type="button" class="toggle native-row" id="set-ntime">' +
                        '<span class="native-icon" data-icon="clock">' + ICON.clock + '</span>' +
                        '<span class="toggle__text"><span data-native="reminderTime"></span></span>' +
                        '<span class="native-value" id="ntime-value"></span>' +
                        '<span class="native-chevron">' + ICON.chevron + '</span>' +
                    '</button></li>' +
                    '<li><label class="toggle" for="set-nkofi">' +
                        '<span class="native-icon" data-icon="kofi">' + ICON.kofi + '</span>' +
                        '<span class="toggle__text"><span data-native="kofiReminder"></span><small data-native="kofiReminderD"></small></span>' +
                        '<input type="checkbox" id="set-nkofi" />' +
                        '<span class="switch" aria-hidden="true"></span>' +
                    '</label></li>' +
                '</ul>' +
                '<p class="muted native-notif-off" data-native="notifOff" hidden></p>' +
            '</div>',
        );
        feel.after(group);
        var dailyBox = $('#set-ndaily', group);
        var kofiBox = $('#set-nkofi', group);
        function render() {
            dailyBox.checked = isOn(K.daily);
            kofiBox.checked = isOn(K.kofi) && store().getItem(KOFI_NEVER) !== '1';
            $('#ntime-value', group).textContent = timeLabel(hour(), minute());
            $('#set-ntime', group).classList.toggle('is-off', !dailyBox.checked);
            $('.native-notif-off', group).hidden = granted || !(dailyBox.checked || kofiBox.checked);
        }
        async function onToggle(box, key) {
            store().setItem(key, box.checked ? '1' : '0');
            if (box === kofiBox && box.checked) store().removeItem(KOFI_NEVER); // turning it on undoes "Don't show this again"
            if (box.checked && !granted) await permission(true);
            reschedule();
        }
        dailyBox.addEventListener('change', function () { onToggle(dailyBox, K.daily); });
        kofiBox.addEventListener('change', function () { onToggle(kofiBox, K.kofi); });

        // the time, as two wheels: hour 06 to 23, minute in steps of 5
        var WHEEL_ITEM = 44; // px, matches .time-wheel li in native/app.css
        var hours = [], mins = [];
        for (var h = 6; h <= 23; h++) hours.push(h);
        for (var m = 0; m < 60; m += 5) mins.push(m);
        function wheelList(list, col) {
            return '<ul class="time-wheel__col" data-col="' + col + '">' + list.map(function (x) {
                return '<li data-v="' + x + '">' + String(x).padStart(2, '0') + '</li>';
            }).join('') + '</ul>';
        }
        var timeSheet = el(
            '<dialog class="sheet sheet--center diff native-time" data-popup aria-labelledby="ntime-title">' +
                '<div class="sheet__head">' +
                    '<h2 id="ntime-title" data-native="reminderTime"></h2>' +
                    '<button type="button" class="sheet__close" data-i18n-label="close">×</button>' +
                '</div>' +
                '<div class="time-wheel">' +
                    '<div class="time-wheel__band" aria-hidden="true"></div>' +
                    wheelList(hours, 'h') + '<span class="time-wheel__sep" aria-hidden="true">:</span>' + wheelList(mins, 'm') +
                '</div>' +
                '<div class="time-foot"><button type="button" class="btn" data-time-done></button></div>' +
            '</dialog>',
        );
        document.body.appendChild(timeSheet);
        var hourCol = timeSheet.querySelector('[data-col="h"]');
        var minCol = timeSheet.querySelector('[data-col="m"]');
        // the value under the centre band, and marking it
        function wheelValue(col) {
            var items = col.querySelectorAll('li');
            var i = Math.max(0, Math.min(items.length - 1, Math.round(col.scrollTop / WHEEL_ITEM)));
            return +items[i].dataset.v;
        }
        function markWheel(col) {
            var v = wheelValue(col);
            col.querySelectorAll('li').forEach(function (li) { li.classList.toggle('is-centre', +li.dataset.v === v); });
        }
        function setWheel(col, v) {
            var items = col.querySelectorAll('li');
            for (var k = 0; k < items.length; k++) {
                if (+items[k].dataset.v >= v) { col.scrollTop = k * WHEEL_ITEM; break; }
            }
            markWheel(col);
        }
        [hourCol, minCol].forEach(function (col) {
            col.addEventListener('scroll', function () { markWheel(col); }, { passive: true });
        });
        function closeTime() { window.closePopup(timeSheet); }
        $('#set-ntime', group).addEventListener('click', function () {
            $('#ntime-title', timeSheet).textContent = s('reminderTime');
            $('[data-time-done]', timeSheet).textContent = s('done');
            window.openPopup(timeSheet);
            setWheel(hourCol, hour());
            setWheel(minCol, minute());
        });
        timeSheet.addEventListener('cancel', function (e) { e.preventDefault(); closeTime(); });
        timeSheet.addEventListener('click', function (e) {
            if (e.target === timeSheet || e.target.closest('.sheet__close')) return closeTime();
            if (!e.target.closest('[data-time-done]')) return;
            store().setItem(K.hour, String(wheelValue(hourCol)));
            store().setItem(K.minute, String(wheelValue(minCol)));
            if (!dailyBox.checked) { dailyBox.checked = true; store().setItem(K.daily, '1'); }
            reschedule();
            render();
            closeTime();
        });

        // tapping a notification: the daily one opens Daily, Ko-fi the Ko-fi card
        LN.addListener('localNotificationActionPerformed', function (a) {
            var kind = a && a.notification && a.notification.extra && a.notification.extra.kind;
            if (kind === 'daily') {
                closeSettings();
                location.hash = '#/daily';
            } else if (kind === 'kofi') {
                setTimeout(function () { if (!document.querySelector('dialog[open]:not(#dlg-settings)')) showKofi(); }, 600);
            }
        });

        // when to reschedule: launch (asking permission the first time),
        // coming back to the app, a solved puzzle, the Ko-fi card closing
        (window.SudokuStorage && window.SudokuStorage.ready ? window.SudokuStorage.ready : Promise.resolve()).then(function () {
            if (store().getItem(K.asked) == null) {
                store().setItem(K.asked, '1');
                setTimeout(function () { permission(true).then(reschedule); }, 1500);
            } else reschedule();
        });
        if (Cap.Plugins.App) Cap.Plugins.App.addListener('resume', reschedule);
        new MutationObserver(function () { if (win.open) reschedule(); }).observe(win, { attributes: true, attributeFilter: ['open'] });
        kofiSheet.addEventListener('close', reschedule);
        document.addEventListener('langchange', reschedule);
        window.__notifs = { reschedule: reschedule, pending: function () { return LN.getPending(); } }; // for testing
    })();
    // (on a language change the game rewrites the title as plain text; it is
    // split again the next time the dialog opens)

    // ------------------------------------------------------------------
    // Home: a Daily challenge card in the middle (calendar icon with today's
    // date, the level, how far you are, Play / Continue / Play again);
    // Continue and New game move to the bottom. Play starts today's daily
    // through the Daily page's own button; the rest of the card opens Daily.
    // ------------------------------------------------------------------
    var HOME_DAILY_LEVELS = ['master', 'easy', 'medium', 'hard', 'medium', 'hard', 'expert']; // as the game, 0 = Sunday
    var homeDay = el(
        '<div class="home-day" role="link" tabindex="0">' +
            '<span class="home-day__cal" aria-hidden="true"><svg viewBox="0 0 24 24">' +
                '<rect x="3.5" y="5" width="17" height="15" rx="2.4"/><path d="M3.5 9.6h17M8 3v4M16 3v4"/>' +
                '<text class="home-day__num" x="12" y="15"></text></svg></span>' +
            '<p class="home-day__date"></p>' +
            '<p class="home-day__title"></p>' +
            '<p class="home-day__meta"></p>' +
            '<button type="button" class="home-day__btn"></button>' +
        '</div>',
    );
    $('#screen-home #resume').before(homeDay);

    // Home background: a faded sudoku board tilted 25° to the right, behind
    // the Daily card (decoration only: hidden from screen readers, no taps)
    (function () {
        var P = ['530070000', '600195000', '098000060', '800060003', '400803001', '700020006', '060000280', '000419005', '000080079'];
        var g = '';
        for (var i = 1; i < 9; i++) {
            var v = i * 40, cls = i % 3 ? '' : ' class="box"';
            g += '<line' + cls + ' x1="' + v + '" y1="0" x2="' + v + '" y2="360"/><line' + cls + ' x1="0" y1="' + v + '" x2="360" y2="' + v + '"/>';
        }
        P.forEach(function (row, r) {
            row.split('').forEach(function (d, c) {
                if (d !== '0') g += '<text x="' + (c * 40 + 20) + '" y="' + (r * 40 + 20) + '">' + d + '</text>';
            });
        });
        $('#screen-home').prepend(el(
            '<div class="home-bg" aria-hidden="true"><svg class="home-bg__board" viewBox="-2 -2 364 364">' +
                g + '<rect class="box" x="0" y="0" width="360" height="360" rx="6"/></svg></div>',
        ));
    })();
    var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';
    function todayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    // the day number sits in the middle of the box under the header line,
    // centred by its ink (as the digits of the app icon)
    function centreDayNumber() {
        var t = $('.home-day__num', homeDay);
        var ctx = document.createElement('canvas').getContext('2d');
        ctx.font = '700 74px Syne';
        var m = ctx.measureText(t.textContent);
        var k = 7.4 / 74;
        t.setAttribute('x', 12 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * k) / 2);
        t.setAttribute('y', (9.6 + 20) / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * k) / 2);
    }
    function renderHomeDay() {
        var now = new Date(), key = todayKey();
        var lv = HOME_DAILY_LEVELS[now.getDay()];
        var rec = readJSON('sudoku:daily', {})[key];
        var game = readJSON('sudoku:game', null);
        var going = !!(game && !game.won && game.mode === 'daily' && game.date === key);
        $('.home-day__num', homeDay).textContent = now.getDate();
        $('.home-day__date', homeDay).textContent =
            new Intl.DateTimeFormat(lang(), { weekday: 'long' }).format(now) + ' · ' + new Intl.DateTimeFormat(lang(), { month: 'long' }).format(now);
        $('.home-day__title', homeDay).textContent = g('daily-title');
        var meta = '<b>' + esc(levelLabel(lv)) + '</b> · ';
        if (rec) meta = '<span class="home-day__check" aria-hidden="true">✓</span>' + meta + esc(time(rec.time || 0));
        else if (going) meta += esc(g('in-progress') + ' · ' + time(game.time || 0));
        else meta += esc(g('not-played'));
        $('.home-day__meta', homeDay).innerHTML = meta;
        if (rec) $('.home-day__meta', homeDay).setAttribute('aria-label', g('solved'));
        var btn = $('.home-day__btn', homeDay);
        btn.innerHTML = rec ? esc(g('play-again')) : (going ? '' : PLAY_ICON) + esc(going ? g('continue') : g('play'));
        homeDay.classList.toggle('is-done', !!rec);
        homeDay.setAttribute('aria-label', g('daily-title'));
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(centreDayNumber);
    }
    // today's daily through the Daily page's own button (it asks before
    // replacing a game in progress, exactly as from the Daily tab)
    function playToday() {
        var todayCell = function () { return $('#cal-grid .day.today'); };
        var start = function () {
            // the calendar may show an earlier month: step forward to today's
            for (var i = 0; i < 36 && !todayCell() && $('#cal-grid .day'); i++) $('#cal-next').click();
            if (!todayCell()) { location.hash = '#/daily'; return; }
            todayCell().click();
            $('#day-play').click();
        };
        if (!$('#cal-grid .day')) {
            var once = function () { removeEventListener('hashchange', once); setTimeout(start, 50); };
            addEventListener('hashchange', once);
            location.hash = '#/daily';
        } else start();
    }
    $('.home-day__btn', homeDay).addEventListener('click', function (e) { e.stopPropagation(); playToday(); });
    homeDay.addEventListener('click', function () { location.hash = '#/daily'; });
    homeDay.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target === homeDay) location.hash = '#/daily'; });
    // up to date whenever home is shown or changes
    new MutationObserver(renderHomeDay).observe($('#home-daily-meta'), { childList: true, characterData: true, subtree: true });
    new MutationObserver(renderHomeDay).observe($('#resume'), { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('hashchange', function () { if (routeNow() === 'home') renderHomeDay(); });
    document.addEventListener('langchange', renderHomeDay);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) renderHomeDay(); });
    renderHomeDay();

    // ------------------------------------------------------------------
    // Export / import
    // The website downloads a .json file, which a WebView can't do. In the
    // app, Export writes the same file to the cache and opens the share
    // sheet (Save to Files, Drive, mail…). Import keeps the game's own file
    // picker, which works in both WebViews. The file format is identical.
    // ------------------------------------------------------------------
    var dataDesc = $('#dlg-settings [data-i18n="data-desc"]');
    if (dataDesc) {
        dataDesc.removeAttribute('data-i18n'); // "…in this browser" → "…on this device"
        dataDesc.setAttribute('data-native', 'dataDesc');
    }

    function localDate() {
        var d = new Date();
        var p = function (n) { return String(n).padStart(2, '0'); };
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }
    // same shape as exportAll() in web/js/store.js
    function exportData() {
        var store = window.SudokuStorage;
        var data = {};
        store.keys().forEach(function (k) {
            if (k.indexOf('sudoku:') === 0) data[k] = store.getItem(k);
        });
        return { app: 'sudoku', version: 1, data: data };
    }
    var exportBtn = $('#data-export');
    exportBtn.addEventListener('click', async function (e) {
        var Fs = Cap.Plugins.Filesystem;
        var Share = Cap.Plugins.Share;
        if (!Fs || !Share || !window.SudokuStorage) return; // fall back to the game's own handler
        e.stopImmediatePropagation();
        window.dispatchEvent(new Event('pagehide')); // the game saves the current game on pagehide
        var name = 'sudoku-progress-' + localDate() + '.json';
        try {
            var res = await Fs.writeFile({
                path: name,
                data: JSON.stringify(exportData(), null, 2),
                directory: 'CACHE',
                encoding: 'utf8',
            });
            await Share.share({ title: name, files: [res.uri], dialogTitle: name });
        } catch (err) {
            // closing the share sheet without choosing counts as an error on iOS
            if (!/cancel/i.test(String(err && (err.message || err)))) {
                console.error('[ui] export failed', err);
                alert(s('exportFail'));
            }
        }
    }, true);

    // ------------------------------------------------------------------
    // App shortcuts: long-pressing the icon on the Android home screen
    // offers Daily and Statistics (android/app/src/main/res/xml/shortcuts.xml).
    // Each opens the app with com.egenesio.sudoku://daily or ://stats; the
    // App plugin passes it on as appUrlOpen, both on a cold start (the event
    // waits for this listener) and when the app was already running.
    // ------------------------------------------------------------------
    var SHORTCUT_ROUTES = { daily: '#/daily', stats: '#/stats' };
    function openShortcut(url) {
        var m = /^[\w.+-]+:\/\/([\w-]+)/.exec(url || '');
        var to = m && SHORTCUT_ROUTES[m[1]];
        if (!to) return;
        if (location.hash === to) {
            // already there: just close whatever is on top (Me, a card)
            if (window.closePopup) document.querySelectorAll('dialog[open]').forEach(function (d) { window.closePopup(d); });
            return;
        }
        if (routeNow() === 'play') window.dispatchEvent(new Event('pagehide')); // the game saves on pagehide
        location.hash = to; // the game's router closes any open dialog
    }
    if (Cap.Plugins.App) Cap.Plugins.App.addListener('appUrlOpen', function (e) { openShortcut(e && e.url); });

    // ------------------------------------------------------------------
    syncTabs();
    syncSettingsText();
})();
