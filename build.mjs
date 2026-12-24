// Baut die App: React + TypeScript (esbuild), Tailwind CSS v4, Rechen-Thread, Schrift.
import * as esbuild from 'esbuild';
import { compile } from 'tailwindcss';
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(root, process.argv[2] || 'dist');
const pwa = process.argv.includes('--pwa');
fs.mkdirSync(out, { recursive: true });

const common = {
  bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15', 'chrome100', 'firefox100'],
  define: { 'process.env.NODE_ENV': '"production"', __PWA__: pwa ? 'true' : 'false', __FX3D__: 'true', __CLAUDE_URL__: JSON.stringify('https://claude.ai/artifact/SKA7oNyBDXaXqxx86mnRqM') }, jsx: 'automatic', legalComments: 'none',
  logLevel: 'warning',
};
await esbuild.build({ ...common, entryPoints: [path.join(root, 'src/main.tsx')], outfile: path.join(out, 'app.js') });
await esbuild.build({ ...common, entryPoints: [path.join(root, 'src/chess/worker.ts')], outfile: path.join(out, 'engine.js') });

// Tailwind: Klassen aus dem Quelltext sammeln und CSS erzeugen
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}
const candidates = new Set();
for (const f of walk(path.join(root, 'src')).filter((f) => /\.(tsx?|css)$/.test(f))) {
  for (const tok of fs.readFileSync(f, 'utf8').split(/[\s"'`{}<>;=]+/)) if (tok) candidates.add(tok);
}
const twBase = path.join(root, 'node_modules/tailwindcss');
const compiler = await compile(fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8'), {
  base: root,
  loadStylesheet: async (id, base) => {
    let p;
    if (id === 'tailwindcss') p = path.join(twBase, 'index.css');
    else if (id.startsWith('tailwindcss/')) p = path.join(twBase, id.slice(12));
    else p = path.resolve(base, id);
    if (!p.endsWith('.css')) p += '.css';
    return { path: p, base: path.dirname(p), content: fs.readFileSync(p, 'utf8') };
  },
});
const css = compiler.build([...candidates]);
const min = await esbuild.transform(css, { loader: 'css', minify: true, target: ['safari15', 'chrome100'] });
fs.writeFileSync(path.join(out, 'app.css'), min.code);

// Schrift (selbst gehostet, keine Google-Abrufe) und Symbole
for (const f of ['dmsans.woff', 'schrift-lizenz.txt']) fs.copyFileSync(path.join(root, 'assets', f), path.join(out, f));
if (pwa) for (const f of ['icon-180.png', 'icon-192.png', 'icon-512.png']) fs.copyFileSync(path.join(root, 'assets3d', f), path.join(out, f));

// Symbol (Springer auf Vereinsgrün)
fs.copyFileSync(path.join(root, 'assets3d/app-icon.svg'), path.join(out, 'icon.svg'));

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<title>Feld für Feld</title>', '<title>Feld für Feld 3D – Testversion</title>')
  .replace('<meta name="theme-color" content="#17463a">', '<meta name="theme-color" content="#07070d">')
  .replace('Feld für Feld wird geladen …', 'Feld für Feld 3D wird geladen …')
  .replace('.boot{min-height:100vh;display:grid;place-items:center;font:600 17px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#17463a;background:#f4f3ee}', '.boot{min-height:100vh;display:grid;place-items:center;font:600 17px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#57e6f2;background:#07070d}')
  .replace('background:linear-gradient(90deg,#ece5d1 50%,#7a9b82 50%)', 'background:linear-gradient(90deg,#57e6f2 50%,#ff72d6 50%)');
if (pwa) {
  html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
  html = html.replace('<!--PWA-->', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black">\n<meta name="apple-mobile-web-app-title" content="Feld 3D">');
  fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({
    id: './', name: 'Feld für Feld 3D – Testversion', short_name: 'Feld 3D', lang: 'de', start_url: './', scope: './', display: 'standalone',
    description: 'Testversion mit 3D-Optik und Neon-Effekten.',
    background_color: '#07070d', theme_color: '#07070d',
    icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
  }, null, 2));
  const files = ['./', 'index.html', 'app.js', 'app.css', 'engine.js', 'dmsans.woff', 'icon.svg', 'icon-180.png', 'icon-192.png', 'manifest.webmanifest'];
  // Eigener Zwischenspeicher der Testversion – löscht nur eigene alte Stände, nie den der normalen App
  fs.writeFileSync(path.join(out, 'sw.js'), `const C='feldfuerfeld3d-${Date.now()}';const F=${JSON.stringify(files)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('feldfuerfeld3d-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));return res})))});`);
} else html = html.replace('<!--PWA-->\n', '');
fs.writeFileSync(path.join(out, 'index.html'), html);

const size = (f) => (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + ' KB';
console.log(`Fertig → ${out}: app.js ${size('app.js')}, engine.js ${size('engine.js')}, app.css ${size('app.css')}`);
