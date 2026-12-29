// From the repository root after dependency installation:
// node scripts/cochlea-live-offline.mjs /path/to/Cochlea-Laboratory.html
// Assemble the same source modules and prepared assets as the Astro page.
// The two workers must use Blob URLs so the copy also works over file://.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
const output = process.argv[2] || 'Cochlea-Laboratory.html';
const text = (p) => readFileSync(p, 'utf8');
const lib = 'src/lib/cochlea-lab/';
const assets = 'public/assets/cochlea-lab/v1/';
const astro = text('src/pages/simulations/cochlear-implant/index.astro');
const compile = async (input) =>
  (
    await build({
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2022',
      minify: true,
      legalComments: 'inline',
      ...input,
    })
  ).outputFiles[0].text;
const workers = {};
for (const name of ['trial-worker', 'live/stream-worker']) {
  workers[name.split('/').pop()] = await compile({ entryPoints: [lib + name + '.js'] });
}
const files = {};
for (const file of readdirSync(assets, { recursive: true }).sort()) {
  if (/\.(bin|json)$/.test(file))
    files[file] = gzipSync(readFileSync(assets + file), { level: 6 }).toString('base64');
  if (/\.(jpe?g|webp|png)$/i.test(file))
    files[file] =
      'data:image/' +
      file.split('.').pop().replace('jpg', 'jpeg') +
      ';base64,' +
      readFileSync(assets + file).toString('base64');
}
const scripts = new Set();
const code = await compile({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
  import {mountLab} from './${lib}laboratory.js';
  import {D} from './${lib}data.js';
  for(const k of Object.keys(D.stills))D.stills[k]=assets['plates/'+k+'.webp'];
  for(const item of D.micrographs)item.src=assets['micrographs/'+item.file];
  document.querySelector('[data-preview]').src=D.stills.population;
  mountLab(document.getElementById('cochlea-lab'));
`,
  },
  plugins: [
    {
      name: 'standalone',
      setup(b) {
        b.onLoad({ filter: /cochlea-lab[\\/](data|trial-ui|live[\\/]interface)\.js$/ }, ({ path }) => {
          const contents = text(path)
            .replace('fetch(base + file)', 'offlineFile(file)')
            .replace(
              /new Worker\(new URL\('\.\/(\w+-worker)\.js',\s*import\.meta\.url\),\s*\{\s*type:\s*'module'\s*\}\)/g,
              (_, name) => {
                scripts.add(name);
                return 'offlineWorker("' + name + '")';
              },
            );
          return { contents, loader: 'js' };
        });
      },
    },
  ],
});
if (scripts.size !== 2 || !code.includes('offlineFile(')) throw Error('Offline imports have changed');
const bundle = `(()=>{
  const assets=new Proxy({}, {get:(_,key)=>document.getElementById('embed-'+key)?.textContent});
  const workers=${JSON.stringify(workers)};
  const urls={};
  function offlineWorker(key){
    urls[key]??=URL.createObjectURL(new Blob([workers[key]],{type:'text/javascript'}));
    return new Worker(urls[key]);
  }
  function offlineFile(path){
    const data=assets[path];
    if(!data)throw Error('Missing '+path);
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),x=>x.charCodeAt(0));
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
  }
  document.querySelector('#theme').onclick=e=>{
    const root=document.documentElement,dark=root.dataset.theme==='dark';
    root.dataset.theme=dark?'light':'dark';
    e.target.textContent=dark?'Dark':'Light';
  };
  ${code}
})();`.replace(/<\/script/gi, '<\\/script');
const markup = astro
  .slice(astro.indexOf('<section id="cochlea-lab"'), astro.indexOf('<section class="company-brief"'))
  .replace(/data-preview src="[^"]+"/, 'data-preview')
  .replace('<HeadingSlot name="heading" />', '<slot name="heading"></slot>')
  .replace(
    '<style is:inline set:html={instrument + liveCSS}></style>',
    () => '<style>' + text(lib + 'instrument.css') + '\n' + text(lib + 'live/instrument.css') + '</style>',
  )
  .replace('<Fragment set:html={liveHTML} />', () => text(lib + 'live/instrument.html'));
if (!markup.includes('id="lcOrgan"') || markup.includes('set:html')) throw Error('Unexpected template');
const styles = astro
  .split('<style>')
  .pop()
  .split('</style>')[0]
  .replaceAll(/:global\((.+)\) \{/g, '$1 {');
const font = (family, path, weight = 400, style = 'normal') =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};src:url(data:font/${path.split('.').pop()};base64,${readFileSync('public/fonts/' + path).toString('base64')})}`;
const family = 'TeX Gyre Schola';
const fonts =
  font('Bodoni MT Compressed', 'bodoni/BodoniMT-Compressed.ttf') +
  font('Twentieth Century', 'twentieth-century/Twentieth-Century-Bold.ttf', 700) +
  font('Futura Book', 'futura/Futura-Book.ttf') +
  font(family, 'tex-gyre-schola/texgyreschola-regular.otf') +
  font(family, 'tex-gyre-schola/texgyreschola-italic.otf', 400, 'italic') +
  font(family, 'tex-gyre-schola/texgyreschola-bold.otf', 700);
const site = 'https://buildthesimulation.com/',
  route = site + 'simulations/cochlear-implant/';
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cochlear Implant Laboratory · Build the Simulation</title>
<link rel="icon" href="data:,"><style>
${text('public/styles/theme.css')}
${fonts}
:root{--font-body:"TeX Gyre Schola",Georgia,serif;--font-heading:"Twentieth Century",sans-serif}
body{margin:0;color:var(--ink);font:16px/1.4 var(--font-body);letter-spacing:-.02em}
*{box-sizing:border-box}
main.wrap{margin:auto;min-height:100vh;background:var(--paper);border-inline:1px solid var(--rule)}
.mast,.links,footer{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mast{justify-content:space-between;border-bottom:1px solid var(--rule);padding-bottom:12px}
a,button{color:inherit;text-decoration:none;cursor:pointer}
.mast .brand{font:clamp(16px,1.65vw,23px) "Futura Book",sans-serif;letter-spacing:.09em}
.links>*{border:1px solid var(--ink);padding:6px 9px;background:transparent;font:inherit;line-height:1.2}
.links>*:hover{background:var(--panelHover)}
footer{gap:8px 26px;margin:32px 0;padding:18px 0;border-block:1px solid var(--rule)}
footer a{text-decoration:underline}
@media(max-width:840px){.links a{display:none}.mast{padding-bottom:7px}}
${styles}
</style></head>
<body><main class="wrap">
<div class="mast"><a class="brand" href="${site}">BUILD THE SIMULATION</a>
<nav class="links"><a href="${site}simulations/">Simulations</a><a href="${route}references/">Specimens</a>
<a href="${route}processor/">Processor</a><a href="${route}methods/">Methods</a><button id="theme">Dark</button></nav></div>
${markup}
<footer><a href="#live">Live cochlea</a><a href="#trial/electrodes">Shared trial</a>
<a href="#trains/0">Single-fiber recordings</a><a href="${route}references/">Reference plates ↗</a>
<a href="${route}processor/">Speech processor ↗</a><a href="${route}methods/">Processor validation ↗</a></footer>
</main>
<!-- ${text('node_modules/three/LICENSE').replaceAll('--', '—')} -->
${Object.entries(files)
  .map(([k, v]) => '<script type="application/octet-stream" id="embed-' + k + '">' + v + '</script>')
  .join('\n')}
<script>${bundle}</script></body></html>`;
writeFileSync(output, html);
console.log(
  output,
  (Buffer.byteLength(html) / 1e6).toFixed(2) + ' MB',
  Object.keys(files).length + ' assets',
);
