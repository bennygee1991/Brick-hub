/**
 * npm run bolt-pictures [-- --url http://localhost:5173/] [-- w2-1 w2-2 | stickers]
 *
 * Takes the little pictures on Bolt's level cards: each level as it looks from its start.
 * Then the Bot Book's stickers, one for each Tinkerbot (`stickers` does only those).
 * They go in public/assets/bolt/, one small .webp each. Run it again when a level changes.
 * Needs the app running (npm run dev), or --url for another address.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), out = join(root, 'public/assets/bolt');
const args = process.argv.slice(2), k = args.indexOf('--url');
const base = k >= 0 ? args.splice(k, 2)[1] : 'http://localhost:5173/';
const { chromium } = createRequire(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 420 } });
await page.route('**/api/**', (r) => r.fulfill({ status: 404, body: '' }));
await page.goto(`${base}bricktown/?test`);
await page.waitForTimeout(1500);
const only = args[0] === 'stickers', keep = (name, webp) => { writeFileSync(join(out, `${name}.webp`), Buffer.from(webp, 'base64')); console.log(name, Math.round((webp.length * 3) / 4 / 1024), 'KB'); };
mkdirSync(out, { recursive: true });
if (only || !args.length) for (const [id, webp] of await page.evaluate(async () => { const m = await import('/scripts/bolt-sticker.ts'); return m.BOT_IDS.map((id) => [id, m.sticker(id)]); })) keep(`bot-${id}`, webp);
if (only) { await browser.close(); process.exit(0); }
const all = await page.evaluate(async () => {
  const m = await import('/src/core/profiles.ts'), s = await import('/src/core/state.ts');
  const p = m.addPlayer('Sam', 'fox'); p.helpSeen = ['bolt']; m.choosePlayer(p.id); s.commit();
  return (await import('/src/games/platformer/levels/index.ts')).ALL_LEVELS.map((l) => l.id);
});
const ids = args.length ? args : all;
await page.reload();
await page.waitForTimeout(1500);
await page.evaluate(() => window.__runGame('bolt'));
await page.waitForFunction(() => window.__boltHub, null, { timeout: 60000 });
await page.addStyleTag({ content: '.topbar, .pip-bubble, .hud-timer, .buttons, .stick, .hint, .joy, .tut, .toast, [class*="touch"], [class*="run-timer"] { visibility: hidden !important; }' });
for (const id of ids) {
  await page.evaluate((i) => window.__boltHub.open(i), id);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.tagName !== 'STYLE') e.style.visibility = 'hidden'; });
  const png = (await page.screenshot({ type: 'png' })).toString('base64');
  const webp = await page.evaluate(async (b) => {
    const im = new Image(); im.src = `data:image/png;base64,${b}`; await im.decode();
    const c = document.createElement('canvas'); c.width = 640; c.height = 280;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 640, 280);
    return c.toDataURL('image/webp', 0.8).split(',')[1];
  }, png);
  keep(id, webp);
}
await browser.close();
