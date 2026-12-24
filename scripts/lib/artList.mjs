/** What art there is in public/, from its own lists (models.json, one .json a sprite group, and pictures.json). */
import fs from 'node:fs';
import path from 'node:path';

const dirs = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort() : []);
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

/** [{ area, list, file, key, hash, bytes }]: `list` is the .json that names it, `key` where its hash is kept. */
export function artFiles(pub) {
  const out = [];
  const size = (f) => (fs.existsSync(path.join(pub, f)) ? fs.statSync(path.join(pub, f)).size : null);
  for (const area of dirs(path.join(pub, 'models'))) {
    const list = `models/${area}/models.json`;
    if (!fs.existsSync(path.join(pub, list))) continue;
    for (const [n, e] of Object.entries(json(path.join(pub, list)))) out.push({ area, list, file: `models/${area}/${n}.glb`, key: n, hash: e.hash, bytes: size(`models/${area}/${n}.glb`) });
  }
  for (const area of dirs(path.join(pub, 'assets/sprites'))) for (const f of fs.readdirSync(path.join(pub, 'assets/sprites', area)).filter((x) => x.endsWith('.json')).sort()) {
    const list = `assets/sprites/${area}/${f}`, j = json(path.join(pub, list));
    // Single pictures (rooms, faces) share one list
    if (f === 'pictures.json') {
      for (const [n, e] of Object.entries(j)) { const file = `assets/sprites/${area}/${n}.webp`; out.push({ area, list, file, key: n, hash: e.hash, bytes: size(file) }); }
      continue;
    }
    for (const s of ['1x', '2x']) out.push({ area, list, file: list.replace(/\.json$/, `@${s}.webp`), key: s, hash: j.hash?.[s], bytes: size(list.replace(/\.json$/, `@${s}.webp`)) });
  }
  return out;
}
