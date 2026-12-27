/* node _src/build.mjs <extension folder>      src → index.html, site.css, site.js, ses.js, fonts/, img/kapak/ and the zip.
   The live poster, the sound demo and every colour on the page come from the extension's own source files. */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = resolve(HERE, '..'), EXT = resolve(process.argv[2] || '/home/claude/anersm-v5.0');
const { build, transformSync } = createRequire(join(EXT, 'package.json'))('esbuild'), imp = f => import(pathToFileURL(join(EXT, 'src', f)));
const { colours, pairs } = await imp('worker/inks.js'), { tones } = await imp('press/dye.js'), { EQ_PRESETS, FX_PRESETS } = await imp('audio/chain.js'), { sphere, icon } = await imp('view/icons.js');
const version = JSON.parse(readFileSync(join(EXT, 'package.json'))).version, zip = `AnersM-${version}.zip`;

// covers → inks, with the extension's own code
const ids = ['anersm', 'paper-suns', 'gece-vapuru', 'limonata', 'orkide', 'dalgakiran', 'kuzey', 'harbour', 'metro', 'gazete', 'bisiklet'];
mkdirSync(join(OUT, 'img/kapak'), { recursive: true }); mkdirSync(join(OUT, 'fonts'), { recursive: true });
const px = JSON.parse(execFileSync('python3', [join(HERE, 'kapak.py'), join(OUT, 'img/kapak'), ...ids], { maxBuffer: 1 << 28 })), INK = {};
for (const id of ids) INK[id] = pairs(colours(Uint8ClampedArray.from(px[id]), 72));
INK.aners = { verse: [[14, 23, 38], [243, 235, 221]], chorus: [[243, 235, 221], [14, 23, 38]] };

const book = JSON.parse(readFileSync(join(HERE, 'songs.json')));
const own = [['00:00.50', "YouTube Music'te"], ['00:01.90', 'her şarkı'], ['00:03.10', 'bir afiş kitabı'], 0, ['00:06.40', 'Her kıta bir sayfa'], ['00:08.50', 'harfler ekran'], ['00:09.70', 'kadar büyük'], 0, ['00:12.40', 'Nakarat gelince'], ['00:14.10', 'renk değişir'], 0,
  ['00:16.80', 'Renkler kapaktan gelir'], ['00:19.10', 'kelimeler söylendikçe dolar'], 0, ['00:22.90', 'Nakarat gelince'], ['00:24.60', 'renk değişir'], 0, ['00:27.30', 'Bir kelimeye dokun'], ['00:29.30', 'şarkı oraya gitsin']];
const song = (id, title, artist, album, x, from = 0) => ({ id, title, artist, album, art: `img/kapak/${id}.webp`, from, duration: x.duration, lrc: x.lrc, plain: x.plain, colours: { inks: INK[id], deep: null, bright: null } });
const SONGS = [song('anersm', 'AnersM', 'Aners', '', { duration: 33, lrc: own.filter(Boolean).map(([t, s]) => `[${t}] ${s}`).join('\n'), plain: own.map(l => (l ? l[1] : '')).join('\n') }),
  song('paper-suns', 'Paper Suns', 'Marlo Vane', 'Bright Geometry', book['paper-suns'], 4.6), song('gece-vapuru', 'Gece Vapuru', 'Selin Arhan', 'Lodos', book['gece-vapuru'], 4), song('limonata', 'Limonata', 'Defne & Kuzey', '', book.limonata, 4)];

const STUB = { 'core/ask.js': 'ask', 'core/store.js': 'store', 'player/ytm.js': 'player', 'lyrics/translate.js': 'none', 'audio/karaoke.js': 'none', 'audio/wave.js': 'none' }, STUB2 = { 'player/ytm.js': 'ses', 'audio/graph.js': 'ses', 'audio/sound.js': 'ses' };
const ext = map => ({ name: 'ext', setup(b) {
  b.onResolve({ filter: /data\.js$/ }, a => (/_src/.test(a.importer) && !a.path.startsWith('@ext') ? { path: 'songs', namespace: 'songs' } : null));
  b.onLoad({ filter: /.*/, namespace: 'songs' }, () => ({ contents: 'export const SONGS = ' + JSON.stringify(SONGS), loader: 'js' }));
  b.onResolve({ filter: /^(@ext\/|\.\.?\/)/ }, a => {
    const file = a.path.startsWith('@ext/') ? join(EXT, 'src', a.path.slice(5)) : resolve(a.resolveDir, a.path), rel = file.replace(join(EXT, 'src') + '/', '');
    return { path: rel in map ? join(HERE, 'stub', map[rel] + '.js') : file };
  });
} });
const common = { bundle: true, minify: true, charset: 'utf8', target: 'chrome100', legalComments: 'none', format: 'iife', logLevel: 'warning' };
await build({ ...common, entryPoints: [join(HERE, 'main.js')], outfile: join(OUT, 'site.js'), plugins: [ext(STUB)] });
await build({ ...common, entryPoints: [join(HERE, 'ses.js')], outfile: join(OUT, 'ses.js'), plugins: [ext(STUB2)] });
const css = readFileSync(join(EXT, 'src/css/base.css'), 'utf8') + '\n' + readFileSync(join(HERE, 'site.css'), 'utf8');
writeFileSync(join(OUT, 'site.css'), transformSync(css, { loader: 'css', minify: true, target: 'chrome100', charset: 'utf8' }).code);
for (const f of ['inter-latin', 'inter-latin-ext', 'lora-latin', 'lora-latin-ext', 'lora-latin-italic', 'lora-latin-ext-italic']) copyFileSync(join(EXT, 'static/fonts', f + '.woff2'), join(OUT, 'fonts', f + '.woff2'));
for (const f of ['OFL-Inter.txt', 'OFL-Lora.txt']) copyFileSync(join(EXT, 'static/fonts', f), join(OUT, 'fonts', f));
copyFileSync(join(EXT, 'dist', zip), join(OUT, zip)); copyFileSync(join(EXT, 'static/icons/icon128.png'), join(OUT, 'icon.png'));

const bytes = readFileSync(join(OUT, zip)), hash = f => createHash('sha256').update(readFileSync(join(OUT, f))).digest('hex').slice(0, 8);
const pair = name => { const [id, k = 'verse'] = name.split('.'); return INK[id][k]; };
const vars = p => Object.entries(tones(p)).map(([k, c]) => `--${k}:rgb(${c})`).join(';');
const tabs = (list, key) => Object.entries(list).map(([k, v]) => `<button type="button" data-${key}="${k}" aria-pressed="${k === 'flat' || k === 'off'}">${v[0]}</button>`).join('');
const html = readFileSync(join(HERE, 'page.html'), 'utf8')
  .replace(/\{ink ([\w.-]+)\}/g, (_, n) => `style="${vars(pair(n))}"`).replace(/\{pair ([\w.-]+)\}/g, (_, n) => `data-pair="${JSON.stringify(pair(n))}" style="${vars(pair(n))}"`)
  .replace(/\{icon (\w+)\}/g, (_, n) => icon(n)).replaceAll('{sphere}', sphere()).replace('{eq}', tabs(EQ_PRESETS, 'eq')).replace('{fx}', tabs(FX_PRESETS, 'fx'))
  .replace('{picks}', SONGS.map((s, i) => `<button type="button" data-song="${s.id}" aria-pressed="${!i}" aria-label="${s.title}, ${s.artist}" title="${s.title}"><img src="img/kapak/${s.id}-s.webp" alt="" width="52" height="52"></button>`).join(''))
  .replaceAll('{zip}', zip).replaceAll('{v}', version).replaceAll('{vv}', version.split('.').slice(0, 2).join('.')).replaceAll('{kb}', Math.round(bytes.length / 1024)).replaceAll('{sha}', createHash('sha256').update(bytes).digest('hex'))
  .replace('site.css"', `site.css?${hash('site.css')}"`).replace('site.js"', `site.js?${hash('site.js')}"`).replace('ses.js"', `ses.js?${hash('ses.js')}"`);
const left = html.match(/\{(ink|pair|icon|sphere|eq|fx|picks|zip|v|vv|kb|sha)\b[^}]*\}/); if (left) throw new Error('unfilled: ' + left[0]);
writeFileSync(join(OUT, 'index.html'), html);
console.log('AnersM', version, 'site:', (html.length / 1024).toFixed(0), 'KB html,', zip, Math.round(bytes.length / 1024), 'KB'); console.log(Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, JSON.stringify(v)])));
