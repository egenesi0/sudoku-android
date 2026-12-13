// The app icon: one sudoku box in the middle of a game. A hairline 3×3
// grid, five digits in periwinkle shades (Syne) and the selected cell in the
// accent with a white 7 (approved as direction E, docs/mockups/icon-v2).
//
// Drawn in SVG on a 512 grid and rendered with headless Chrome so it can use
// Syne. Each digit is centred on its cell by its ink (canvas measureText),
// so the 7 sits exactly in the middle of its square.
//
//   renderIcon({ theme, size, background, file })
//     theme       'light' (the app icon, white), 'paper' (light splash) or 'dark' (dark splash)
//     background  false: transparent (adaptive foreground, splash marks)
//     share       how much of the canvas the drawing fills (default 1)
import { execFileSync } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SYNE = join(root, 'web/fonts/syne-latin-700-normal.woff2');
export const CHROME =
  process.env.CHROME ||
  join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');

// periwinkle, light to deep (the app's accent family)
const RAMP = ['#c9d6ff', '#b3c4ff', '#9db2ff', '#8fa8ff', '#7d93f0', '#6b7fe0', '#5a6cd0', '#4a5bbd', '#3f4fae'];
export const THEMES = {
  light: { bg: '#ffffff', line: '#e3e1dc', cell: '#8fa8ff', onCell: '#ffffff' },
  dark: { bg: '#1b1b1b', line: '#3a3a40', cell: '#8fa8ff', onCell: '#ffffff' },
  // on the light splash (#f0eee8) the grid needs a little more contrast
  paper: { bg: '#f0eee8', line: '#d6d3cc', cell: '#8fa8ff', onCell: '#ffffff' },
};

// [column, row, digit, colour]; the centre cell is the selected one
const DIGITS = [[0, 0, '5', RAMP[6]], [2, 0, '3', RAMP[4]], [1, 1, '7', 'on'], [0, 2, '9', RAMP[2]], [2, 2, '1', RAMP[7]]];

export function iconSvg(theme = 'light', { background = true } = {}) {
  const c = THEMES[theme];
  // no outer frame: the two inner lines run edge to edge of the grid
  const G = 342, x0 = (512 - G) / 2, s = G / 3;
  let g = background ? `<rect width="512" height="512" fill="${c.bg}"/>` : '';
  for (let k = 1; k < 3; k++) {
    g += `<path d="M${x0 + k * s} ${x0}V${x0 + G}M${x0} ${x0 + k * s}H${x0 + G}" stroke="${c.line}" stroke-width="6" stroke-linecap="round"/>`;
  }
  g += `<rect x="${x0 + s + 12}" y="${x0 + s + 12}" width="${s - 24}" height="${s - 24}" rx="18" fill="${c.cell}"/>`;
  g += `<g font-family="Syne" font-weight="700" font-size="80">${DIGITS.map(
    ([col, row, d, fill]) =>
      `<text data-cx="${x0 + col * s + s / 2}" data-cy="${x0 + row * s + s / 2}" fill="${fill === 'on' ? c.onCell : fill}">${d}</text>`,
  ).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${g}</svg>`;
}

// centres every digit on (data-cx, data-cy) by its ink, once Syne has loaded.
// SVG getBBox() measures the font's line box (room for accents and
// descenders), which put the 7 low; canvas measureText() gives the ink.
const CENTRE = `document.fonts.ready.then(() => {
  const ctx = document.createElement('canvas').getContext('2d');
  for (const t of document.querySelectorAll('text[data-cx]')) {
    const cs = getComputedStyle(t);
    ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' Syne';
    const m = ctx.measureText(t.textContent);
    // with text-anchor start at (x, baseline y) the ink spans
    // x - left … x + right and y - ascent … y + descent
    t.setAttribute('x', +t.dataset.cx + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2);
    t.setAttribute('y', +t.dataset.cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  document.body.dataset.ready = 1;
});`;

let n = 0;
export async function renderIcon({ theme = 'light', size = 1024, background = true, share = 1, file }) {
  const build = join(tmpdir(), 'sudoku-icon');
  await mkdir(build, { recursive: true });
  const d = Math.round(size * share);
  const html = `<!doctype html><html><head><style>
@font-face{font-family:Syne;src:url(file://${SYNE});font-weight:700}
html,body{margin:0;background:${background ? THEMES[theme].bg : 'transparent'}}
svg{display:block;width:${d}px;height:${d}px;margin:${(size - d) / 2}px}
</style></head><body>${iconSvg(theme, { background })}<script>${CENTRE}</script></body></html>`;
  const page = join(build, `icon-${process.pid}-${n++}.html`);
  await writeFile(page, html);
  await mkdir(dirname(file), { recursive: true });
  execFileSync(CHROME, [
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    '--default-background-color=00000000', `--window-size=${size},${size}`,
    '--virtual-time-budget=3000', `--screenshot=${file}`, `file://${page}`,
  ], { stdio: 'ignore' });
  return file;
}
