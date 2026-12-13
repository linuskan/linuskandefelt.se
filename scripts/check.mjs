// Kontroll före publicering. Körs som build command i Cloudflare: `node scripts/check.mjs`.
// Misslyckas något avbryts bygget och den gamla sajten ligger kvar.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../site/', import.meta.url).pathname;
const errors = [];
const fail = (m) => errors.push(m);
const read = (f) => readFileSync(join(root, f), 'utf8');

// 1. Obligatoriska filer
for (const f of ['index.html', '404.html', 'favicon.svg', 'og.jpg', 'portratt.webp',
  'climate-crisis.woff2', 'instrument-sans.woff2', 'sitemap.xml', 'robots.txt', 'llms.txt', '_headers', '_redirects'])
  if (!existsSync(join(root, f))) fail(`Saknas: site/${f}`);

const html = existsSync(join(root, 'index.html')) ? read('index.html') : '';
if (html.length < 20000) fail(`index.html är misstänkt liten (${html.length} byte)`);
if (!/<\/html>\s*$/.test(html)) fail('index.html slutar inte med </html> (avhuggen fil?)');
if (!/<title>[^<]+<\/title>/.test(html)) fail('index.html saknar <title>');

// 2. JSON-LD ska vara giltig JSON
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
  try { JSON.parse(m[1]); } catch (e) { fail('Ogiltig JSON-LD: ' + e.message); }
}

// 3. Lokala länkar och filer ska finnas
const refs = new Set();
for (const m of html.matchAll(/(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"/g)) {
  const u = m[1];
  if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(u)) continue;
  refs.add(u.replace(/^\//, ''));
}
for (const u of refs) if (u && !existsSync(join(root, u))) fail(`Brutet filhänvisning i index.html: ${u}`);

// 4. Sitemap pekar på riktiga sidor
if (existsSync(join(root, 'sitemap.xml'))) {
  for (const m of read('sitemap.xml').matchAll(/<loc>https:\/\/linuskandefelt\.se\/?([^<]*)<\/loc>/g)) {
    const p = m[1] || 'index.html';
    if (!existsSync(join(root, p))) fail(`Sitemap pekar på sida som saknas: ${p}`);
  }
}

// 5. Gammal adress och rester får inte finnas
for (const f of ['index.html', 'llms.txt']) {
  if (existsSync(join(root, f)) && /linuskandefelt@gmail\.com/.test(read(f))) fail(`Gammal e-postadress kvar i ${f}`);
}
if (/console\.log\(/.test(html)) fail('console.log kvar i index.html');
if (!html.includes('info@linuskandefelt.se')) fail('Kontaktadressen info@linuskandefelt.se saknas');

// 6. Inga för stora filer (Cloudflare tillåter 25 MiB, vi vill hålla det litet)
for (const f of readdirSync(root)) {
  const s = statSync(join(root, f));
  if (s.isFile() && s.size > 1.5 * 1024 * 1024) fail(`För stor fil: site/${f} (${(s.size / 1048576).toFixed(1)} MiB)`);
}

if (errors.length) {
  console.error('\nKONTROLLEN MISSLYCKADES, ingenting publiceras:\n' + errors.map((e) => ' - ' + e).join('\n') + '\n');
  process.exit(1);
}
console.log('Kontrollen OK: filer, länkar, JSON-LD och sitemap stämmer.');
