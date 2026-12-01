// tools/resolve-og.mjs — picks the best preview image for every lesson page at deploy time.
// Run by Netlify (see [build] command in netlify.toml) or by hand:  node tools/resolve-og.mjs [--dry]
//
// Each generated lesson page has:  <meta name="og-asset-key" content="1SY/literature/module1/section1/lesson3">
// The script looks for an image, most specific first, and writes it into og:image / twitter:image:
//   arabic/assets/1SY/literature/module1/section1/lesson3.png   (lesson)
//   arabic/assets/1SY/literature/module1/section1.png           (sub-module / section)
//   arabic/assets/1SY/literature/module1.png                    (module)
//   arabic/assets/1SY/literature.png                            (category)
//   arabic/assets/1SY.png                                       (year)
//   arabic/assets/arabic.png                                    (app)   → last resort: icons/icon-512x512.png
// With a section of secondary education the key is  3SY/secLit/language/module3/lesson1 .
// Extensions tried: png, jpg, jpeg, webp. Recommended size 1200x630.
import fs from 'node:fs';
import path from 'node:path';

const DRY = process.argv.includes('--dry');
const cfg = fs.readFileSync('shared/config.js', 'utf8');
const SITE = ((cfg.match(/siteUrl:\s*'([^']+)'/) || [])[1] || '').replace(/\/$/, '');
if (!SITE) { console.warn('resolve-og: siteUrl missing in shared/config.js - skipping og:image resolution (pages keep their current tags).'); process.exit(0); }
const EXT = ['png', 'jpg', 'jpeg', 'webp'];
const has = (rel) => fs.existsSync(rel) && fs.statSync(rel).isFile();

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
function resolveImage(app, key) {
  const parts = key.split('/');
  for (let n = parts.length; n >= 1; n--) {
    const base = `${app}/assets/${parts.slice(0, n).join('/')}`;
    for (const x of EXT) if (has(`${base}.${x}`)) return `${base}.${x}`;
  }
  for (const x of EXT) if (has(`${app}/assets/${app}.${x}`)) return `${app}/assets/${app}.${x}`;
  return `${app}/assets/icons/icon-512x512.png`;
}
let changed = 0, seen = 0;
for (const app of ['arabic', 'philo']) {
  for (const file of walk(app)) {
    let html = fs.readFileSync(file, 'utf8');
    const m = html.match(/<meta name="og-asset-key" content="([^"]+)"/);
    if (!m) continue;
    seen++;
    const url = `${SITE}/${resolveImage(app, m[1])}`;
    const pageUrl = `${SITE}/${file.split(path.sep).join('/')}`;
    const next = html
      .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${url}$2`)
      .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${url}$2`)
      .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${pageUrl}$2`)
      .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${pageUrl}$2`);
    if (next !== html) { changed++; if (!DRY) fs.writeFileSync(file, next); }
    if (DRY) console.log(`${file}  ->  ${url}`);
  }
}
console.log(`resolve-og: ${seen} lesson pages checked, ${changed} updated${DRY ? ' (dry run, nothing written)' : ''}.`);
