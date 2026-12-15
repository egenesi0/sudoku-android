// Copies the web game from the `web/` submodule into `www/` for Capacitor.
// Plain Node, no bundler. The web repo stays the single source of truth.
import { cp, rm, mkdir, access, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// WEB_DIR lets you test an unpublished local checkout of the web repo,
// e.g. WEB_DIR=../sudoku-game npm run sync
const src = process.env.WEB_DIR ? resolve(root, process.env.WEB_DIR) : join(root, 'web');
const out = join(root, 'www');

// Only these go into the app. sw.js, manifest.webmanifest, .github/,
// README.md and LICENSE are intentionally left out.
const INCLUDE = ['index.html', 'css', 'js', 'lang', 'fonts', 'icons'];

try {
  await access(join(src, 'index.html'));
} catch {
  console.error('web/index.html not found. Run: git submodule update --init');
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const entry of INCLUDE) {
  await cp(join(src, entry), join(out, entry), { recursive: true });
}

// App-only files from native/ → www/native/, then hook them into index.html:
// bridge.js runs before any of the game's scripts, app.css after style.css.
await cp(join(root, 'native'), join(out, 'native'), { recursive: true });

const indexPath = join(out, 'index.html');
let html = await readFile(indexPath, 'utf8');
const inject = (anchor, snippet, where) => {
  const at = html.indexOf(anchor);
  if (at === -1) throw new Error(`build-web: "${anchor}" not found in index.html`);
  const pos = where === 'before' ? at : at + anchor.length;
  html = html.slice(0, pos) + snippet + html.slice(pos);
};
inject('<script', '<script src="native/bridge.js"></script>\n        ', 'before');
inject('href="css/style.css" />', '\n        <link rel="stylesheet" href="native/app.css" />', 'after');
// ui.js (tab bar, headers) runs after theme.js and before the game module,
// so the game's translations also reach the elements it adds; ios.js (real
// UIKit bars on iOS) runs right after it
inject('<script src="js/theme.js" defer></script>', '\n        <script src="native/ui.js" defer></script>\n        <script src="native/ios.js" defer></script>', 'after');

// PREVIEW=ios|android: fake Capacitor so the app UI can be checked in a
// desktop browser (python3 -m http.server -d www). Never use for real builds.
const preview = process.env.PREVIEW;
if (preview) {
  if (!['ios', 'android'].includes(preview)) throw new Error('PREVIEW must be ios or android');
  await cp(join(root, 'scripts/preview-stub.js'), join(out, 'preview-stub.js'));
  inject('<script src="native/bridge.js">', `<script src="preview-stub.js" data-platform="${preview}"></script>\n        `, 'before');
  console.log(`PREVIEW build for ${preview} — do not sync this into the native projects`);
}
// the web manifest isn't shipped in the app
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '');
await writeFile(indexPath, html);

console.log(`Copied ${INCLUDE.join(', ')} from ${src} → www/`);
