// Builds the source images in assets/ that `npx capacitor-assets generate`
// turns into every Android icon and splash size, and the Android 12+
// splash icon. Everything is drawn by scripts/icon.mjs (one sudoku box with
// a selected 7), so icon, adaptive icon and splash always match.
// Run: npm run assets   (needs headless Chrome, see CHROME in scripts/icon.mjs)
import sharp from 'sharp';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { renderIcon } from './icon.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets');
const res = join(root, 'android/app/src/main/res');
const tmp = join(tmpdir(), 'sudoku-assets');
await mkdir(out, { recursive: true });
await mkdir(tmp, { recursive: true });

// the app's backgrounds (native/app.css): warm paper and dark grey
const BG = { light: '#f0eee8', dark: '#1b1b1b' };

// legacy Android: the full icon, white tile
await renderIcon({ theme: 'light', size: 1024, file: join(out, 'icon-only.png') });

// Android adaptive: white behind, the drawing in front; capacitor-assets
// insets the foreground by 16.7%, so it matches icon-only
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: '#ffffff' } }).png().toFile(join(out, 'icon-background.png'));
await renderIcon({ theme: 'light', size: 1024, background: false, file: join(out, 'icon-foreground.png') });

// Splash (Android before 12): the drawing on the app background,
// about a third of the short side of the largest iPad
for (const [theme, bg, file] of [['paper', BG.light, 'splash.png'], ['dark', BG.dark, 'splash-dark.png']]) {
  const mark = await renderIcon({ theme, size: 1024, background: false, file: join(tmp, `${theme}.png`) });
  const d = Math.round(2732 * 0.5); // the box is 59% of the mark, so about 30% of the splash
  await sharp({ create: { width: 2732, height: 2732, channels: 3, background: bg } })
    .composite([{ input: await sharp(mark).resize(d, d).png().toBuffer(), left: (2732 - d) >> 1, top: (2732 - d) >> 1 }])
    .png()
    .toFile(join(out, file));
}

// Android 12+ splash icon: 288 dp with the content inside a 192 dp circle,
// as an xxhdpi bitmap (864 px); at 75% the box (and its corners) fits that circle
for (const [theme, dir] of [['paper', 'drawable-xxhdpi'], ['dark', 'drawable-night-xxhdpi']]) {
  await renderIcon({ theme, size: 864, background: false, share: 0.75, file: join(res, dir, 'splash_mark.png') });
}
// no vector marks left over to shadow the bitmaps
await rm(join(res, 'drawable/splash_mark.xml'), { force: true });
await rm(join(res, 'drawable-night/splash_mark.xml'), { force: true });

// splash and launcher background colours
const color = (name, hex) => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="${name}">${hex.toUpperCase()}</color>\n</resources>\n`;
await writeFile(join(res, 'values/splash_colors.xml'), color('splash_background', BG.light));
await writeFile(join(res, 'values-night/splash_colors.xml'), color('splash_background', BG.dark));
await writeFile(join(res, 'values/ic_launcher_background.xml'), color('ic_launcher_background', '#ffffff'));

console.log('assets/: icon-only, icon-foreground, icon-background, splash, splash-dark; android splash_mark.png');
