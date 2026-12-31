/* node _src/build.mjs <extension folder>      page.html, site.css, site.js → index.html, site.css, site.js, fonts/, img/kapak/ and the zip.
   Type fitting, page breaks, inks and the sound chain are the extension's own source files. */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { KEYS } from './keys.js';
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = resolve(HERE, '..'), EXT = resolve(process.argv[2] || '/home/claude/anersm-v5.0');
const { build, transformSync } = createRequire(join(EXT, 'package.json'))('esbuild'), imp = f => import(pathToFileURL(join(EXT, 'src', f)));
const { colours, pairs } = await imp('worker/inks.js'), { tones } = await imp('press/dye.js'), { EQ_PRESETS, FX_PRESETS, EQ_LABELS } = await imp('audio/chain.js'), { sphere, icon } = await imp('view/icons.js');
const { parseLRC, buildLines, findChorus } = await imp('lyrics/lrc.js'), { paginate } = await imp('press/pages.js');
const version = JSON.parse(readFileSync(join(EXT, 'package.json'))).version, zip = `AnersM-${version}.zip`;
const ids = ['anersm', 'paper-suns', 'gece-vapuru', 'limonata', 'orkide', 'dalgakiran', 'kuzey', 'harbour', 'bisiklet'];
mkdirSync(join(OUT, 'img/kapak'), { recursive: true }); mkdirSync(join(OUT, 'fonts'), { recursive: true });
const px = JSON.parse(execFileSync('python3', [join(HERE, 'kapak.py'), join(OUT, 'img/kapak'), ...ids], { maxBuffer: 1 << 28 })), INK = {};
for (const id of ids) INK[id] = pairs(colours(Uint8ClampedArray.from(px[id]), 72));
INK.aners = { verse: [[14, 23, 38], [243, 235, 221]], chorus: [[243, 235, 221], [14, 23, 38]] };
const pair = name => { const [id, k = 'verse'] = name.split('.'); return INK[id][k]; }, vars = p => Object.entries(tones(p)).map(([k, c]) => `--${k}:rgb(${c})`).join(';'), esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// two stanzas and the refrain of a song, broken into pages as the extension does
const s = JSON.parse(readFileSync(join(HERE, 'songs.json')))['paper-suns'], lines = buildLines(parseLRC(s.lrc), s.duration), pages = paginate(lines, s.plain, findChorus(lines), s.duration).filter(p => p.type === 'words');
const song = pages.slice(0, 3).map((p, i) => { const t = lines.slice(p.a, p.b + 1).map(l => l.text); return `  <section class="leaf song" lang="en" data-name="${p.chorus ? 'Paper Suns, nakarat' : 'Paper Suns'}" ${p.chorus ? 'data-chorus ' : ''}data-beats="4" data-pair="${JSON.stringify(INK['paper-suns'][p.chorus ? 'chorus' : 'verse'])}" style="${vars(INK['paper-suns'][p.chorus ? 'chorus' : 'verse'])}">
    <p class="note" lang="tr">Paper Suns<span>${p.chorus ? 'Nakarat öteki renge basılır' : i ? 'İkinci kıta' : 'Örnek şarkı, ilk kıta'}</span></p><h2 class="set" data-set="${esc(t.join('|'))}">${esc(t.join(' '))}</h2>
  </section>`; }).join('\n');

const ext = { name: 'ext', setup(b) { b.onResolve({ filter: /^@ext\// }, a => ({ path: join(EXT, 'src', a.path.slice(5)) })); } };
await build({ bundle: true, minify: true, charset: 'utf8', target: 'chrome100', legalComments: 'none', format: 'iife', logLevel: 'warning', entryPoints: [join(HERE, 'site.js')], outfile: join(OUT, 'site.js'), plugins: [ext] });
writeFileSync(join(OUT, 'site.css'), transformSync(readFileSync(join(EXT, 'src/css/base.css'), 'utf8') + '\n' + readFileSync(join(HERE, 'site.css'), 'utf8'), { loader: 'css', minify: true, target: 'chrome108', charset: 'utf8' }).code);
for (const f of ['inter-latin.woff2', 'inter-latin-ext.woff2', 'lora-latin.woff2', 'lora-latin-ext.woff2', 'OFL-Inter.txt', 'OFL-Lora.txt']) copyFileSync(join(EXT, 'static/fonts', f), join(OUT, 'fonts', f));
copyFileSync(join(EXT, 'dist', zip), join(OUT, zip)); copyFileSync(join(EXT, 'static/icons/icon128.png'), join(OUT, 'icon.png'));

const bytes = readFileSync(join(OUT, zip)), hash = f => createHash('sha256').update(readFileSync(join(OUT, f))).digest('hex').slice(0, 8);
const tabs = (list, key) => Object.entries(list).map(([k, v]) => `<button type="button" data-${key}="${k}" aria-pressed="${k === 'flat' || k === 'off'}">${v[0]}</button>`).join('');
const html = readFileSync(join(HERE, 'page.html'), 'utf8').replace('{song}', () => song)
  .replace(/\{ink ([\w.-]+)\}/g, (_, n) => `style="${vars(pair(n))}"`).replace(/\{pair ([\w.-]+)\}/g, (_, n) => `data-pair="${JSON.stringify(pair(n))}" style="${vars(pair(n))}"`)
  .replace(/\{icon (\w+)\}/g, (_, n) => icon(n)).replaceAll('{sphere}', sphere()).replace('{eq}', tabs(EQ_PRESETS, 'eq')).replace('{fx}', tabs(FX_PRESETS, 'fx'))
  .replace('{bands}', EQ_LABELS.map(l => `<div class="band" role="slider" tabindex="0" aria-orientation="vertical" aria-label="${l} hertz" aria-valuemin="-12" aria-valuemax="12" aria-valuenow="0" style="--v:.5"><div class="top"></div><div class="lvl"></div><div class="grip">0</div><span class="hz">${l}</span></div>`).join(''))
  .replace('{keys}', KEYS.map(([k, n]) => `<button type="button" data-k="${k}" aria-label="${k}: ${n}" aria-pressed="false">${k}</button>`).join(''))
  .replaceAll('{zip}', zip).replaceAll('{vv}', version.split('.').slice(0, 2).join('.')).replaceAll('{kb}', Math.round(bytes.length / 1024)).replaceAll('{sha}', createHash('sha256').update(bytes).digest('hex'))
  .replace('site.css"', `site.css?${hash('site.css')}"`).replace('site.js"', `site.js?${hash('site.js')}"`);
const left = html.match(/\{(ink|pair|icon|sphere|eq|fx|bands|keys|song|zip|vv|kb|sha)\b[^}]*\}/); if (left) throw new Error('unfilled: ' + left[0]);
writeFileSync(join(OUT, 'index.html'), html);
console.log('AnersM', version, 'site:', (html.length / 1024).toFixed(0), 'KB html,', Math.round(readFileSync(join(OUT, 'site.js')).length / 1024), 'KB js,', zip, Math.round(bytes.length / 1024), 'KB');
