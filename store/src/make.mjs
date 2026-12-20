// Builds the Google Play graphics in store/ from the raw app captures in
// store/src/raw/{en,it} (made with store/src/capture.sh on the emulator).
// Same layout as Palette and Color (colorPalette-app/store/src/make.mjs).
//   node store/src/make.mjs           (CHROME=… to point at another build)
// Screenshots: a two-line Syne headline over the app in a phone frame, the
// same layout as the other apps', at the three 9:16 sizes Play takes.
// Feature graphic: icon, wordmark, tagline and the app, 1024 × 500.
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const store = join(root, 'store');
const build = join(tmpdir(), 'sudoku-store');
const CHROME =
  process.env.CHROME ||
  join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');

// the app's accent (periwinkle, from Slate's ten)
const ACCENT = '#8fa8ff';
const BG = '#1b1b1b';

const SHOTS = ['01-home', '02-play', '03-hint', '04-stats', '05-daily', '06-win'];
const CAPTIONS = {
  en: [
    ['Free · offline · no account', 'Classic sudoku,', 'calm and clean.'],
    ['Long-press to lock a number', 'Fill the grid', 'your way.'],
    ['Hints that teach', 'Stuck? Learn', 'the next step.'],
    ['Stats & history', 'Watch yourself', 'get faster.'],
    ['A new puzzle every day', 'One puzzle', 'a day.'],
    ['Six levels, Easy to Extreme', 'Every solve', 'counts.'],
  ],
  it: [
    ['Gratis · offline · senza account', 'Sudoku classico,', 'tutto con calma.'],
    ['Tieni premuto per bloccare un numero', 'Riempi la griglia', 'a modo tuo.'],
    ['Aiuti che insegnano', 'Bloccato? Scopri', 'la mossa dopo.'],
    ['Statistiche e cronologia', 'Guardati', 'migliorare.'],
    ['Un nuovo puzzle ogni giorno', 'Un puzzle', 'al giorno.'],
    ['Sei livelli, da Facile a Estremo', 'Ogni vittoria', 'conta.'],
  ],
};
const TAGLINE = { en: 'Classic sudoku, offline', it: 'Sudoku classico, offline' };
const SIZES = { phone: 1, tablet7: 1152 / 1080, tablet10: 1.5 }; // 1080×1920, 1152×2048, 1620×2880

const font = (f) => 'file://' + join(root, 'web/fonts', f);
const CSS = `
@font-face{font-family:Syne;src:url(${font('syne-latin-700-normal.woff2')});font-weight:700}
@font-face{font-family:"DM Mono";src:url(${font('dm-mono-latin-400-normal.woff2')})}
*{margin:0;box-sizing:border-box}
body{background:${BG};color:#efefef;overflow:hidden;position:relative}
.glow{position:absolute;border-radius:50%;filter:blur(120px);background:${ACCENT};opacity:.16}
.eyebrow{font:400 28px/1.2 "DM Mono";letter-spacing:.16em;text-transform:uppercase;color:${ACCENT}}
.h{font:700 92px/1.02 Syne;letter-spacing:-.025em}
.h span{color:${ACCENT};display:block}
.phone{position:absolute;border:2px solid #333336;border-radius:64px;overflow:hidden;background:#000;box-shadow:0 40px 120px rgba(0,0,0,.5)}
.phone img{display:block;width:100%}
`;

function screenshotHtml(lang, i) {
  const [eyebrow, l1, l2] = CAPTIONS[lang][i];
  const img = 'file://' + join(here, 'raw', lang, SHOTS[i] + '.png');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
body{width:1080px;height:1920px}
.cap{position:absolute;left:84px;top:96px;right:84px}
.cap .h{margin-top:30px}
.phone{left:210px;top:470px;width:660px}
</style></head><body>
<i class="glow" style="width:900px;height:900px;left:90px;top:900px"></i>
<div class="cap"><p class="eyebrow">${eyebrow}</p><h1 class="h">${l1}<span>${l2}</span></h1></div>
<div class="phone"><img src="${img}"></div>
</body></html>`;
}

function featureHtml(lang) {
  const icon = 'file://' + join(root, 'assets/icon-only.png');
  const img = 'file://' + join(here, 'raw', lang, '02-play.png');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
body{width:1024px;height:500px}
.icon{position:absolute;left:64px;top:174px;width:152px;height:152px;border-radius:36px;border:1px solid #333336}
.word{position:absolute;left:252px;top:168px;font:700 92px/1 Syne;letter-spacing:-.03em}
.word span{color:${ACCENT}}
.tag{position:absolute;left:256px;top:290px;font:400 17px/1 "DM Mono";letter-spacing:.2em;text-transform:uppercase;color:${ACCENT}}
.phone{left:716px;top:60px;width:270px;border-radius:38px}
</style></head><body>
<i class="glow" style="width:520px;height:520px;left:600px;top:40px"></i>
<img class="icon" src="${icon}">
<p class="word">Sudoku<span>.</span></p>
<p class="tag">${TAGLINE[lang]}</p>
<div class="phone"><img src="${img}"></div>
</body></html>`;
}

function render(html, file, w, h, scale) {
  execFileSync(CHROME, [
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    `--window-size=${w},${h}`, `--force-device-scale-factor=${scale}`, '--virtual-time-budget=3000',
    `--screenshot=${file}`, 'file://' + html,
  ], { stdio: 'ignore' });
}

await rm(build, { recursive: true, force: true });
await mkdir(build, { recursive: true });
let n = 0;
for (const lang of ['en', 'it']) {
  const base = lang === 'en' ? store : join(store, 'it');
  for (let i = 0; i < SHOTS.length; i++) {
    const html = join(build, `${lang}-${i}.html`);
    await writeFile(html, screenshotHtml(lang, i));
    for (const [dir, scale] of Object.entries(SIZES)) {
      await mkdir(join(base, dir), { recursive: true });
      const out = join(base, dir, SHOTS[i] + '.png');
      render(html, out, 1080, 1920, scale);
      // Play rejects images with an alpha channel in some fields; keep them opaque
      const buf = await sharp(out).removeAlpha().png().toBuffer();
      await writeFile(out, buf);
      n++;
    }
  }
  const fhtml = join(build, `${lang}-feature.html`);
  await writeFile(fhtml, featureHtml(lang));
  const fout = join(base, 'feature-graphic.png');
  render(fhtml, fout, 1024, 500, 1);
  await writeFile(fout, await sharp(fout).removeAlpha().png().toBuffer());
  n++;
}
await sharp(join(root, 'assets/icon-only.png')).resize(512, 512).removeAlpha().png().toFile(join(store, 'icon-512.png'));
console.log(`store/: ${n} graphics + icon-512.png`);
