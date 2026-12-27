/**
 * Build an offline, immutable scene studio in a temporary directory for poster
 * production while the site is under active development. It uses the ACTUAL live
 * plate bindings, geometry loader, materials, lights, cameras and Astro CSS.
 * No alternate model generator, approximations or network resources.
 *   node scripts/registry-plate/poster-studio.mjs /tmp/bts-plate-studio
 *   python -m http.server 4321 --directory /tmp/bts-plate-studio
 *   BTS_BASE_URL=http://127.0.0.1:4321 ... python scripts/registry-plate/render-posters.py
 */
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import {getPlateRecord} from '../../src/lib/registry-plate/records.js';
const root=process.cwd(),out=path.resolve(process.argv[2]||'/tmp/bts-plate-studio');
if(out===root||out.startsWith(root+'/public')||out.startsWith(root+'/src'))throw new Error('Choose a temporary studio output outside the published site');
await fs.mkdir(out,{recursive:true});
const module=path.join(root,'src/lib/registry-plate/bind.js');
await build({absWorkingDir:root,stdin:{contents:`import {bindPlate} from ${JSON.stringify(module)};bindPlate(document.querySelector('[data-plate-id]'));`,resolveDir:root,loader:'js'},minify:true,bundle:true,splitting:true,platform:'browser',target:'es2022',format:'esm',outdir:out+'/js',entryNames:'open',chunkNames:'chunks/[hash]',logLevel:'silent'});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css=(await fs.readFile(root+'/src/components/RegistryInstrumentPlate.astro','utf8')).split('<style>')[1].split('</style>')[0].replace(/:global\(([^)]+)\)/g,'$1');
await fs.writeFile(out+'/plate.css',(await fs.readFile(root+'/public/styles/viewer-theme.css','utf8'))+'\n'+css);
await fs.mkdir(out+'/models',{recursive:true});
for(const dir of ['neuropixels-engineering','dbs-leads']){
 try{await fs.symlink(root+'/public/models/'+dir,out+'/models/'+dir,'dir');}catch(e){if(e.code!=='EEXIST')throw e;}
}
for(const name of await fs.readdir(root+'/src/content/designs')){
 if(!name.endsWith('.md'))continue;
 const raw=(await fs.readFile(root+'/src/content/designs/'+name,'utf8')).split('---')[1]||'',id=raw.match(/^device_id:\s*["']?([^"'\s]+)/m)?.[1];
 const rec=getPlateRecord(id);if(!rec?.parts||/^draft:\s*true/m.test(raw))continue;
 const dir=out+'/devices/'+name.slice(0,-3);await fs.mkdir(dir,{recursive:true});
 const acts=['home','front','side','in','out','labels','expand','context','focus','isolate','explode','clear'];
 await fs.writeFile(dir+'/index.html',`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><link rel="stylesheet" href="/plate.css"><style>body{background:#302e29;margin:0}#instrument-plate{width:866px;margin:0 auto}</style><body><section id="instrument-plate" class="reg-instrument" data-plate-id="${esc(id)}" data-plate-model="yes"><p class="reg-name" data-record-name>${esc(rec.name)}</p><div class="reg-stage" data-stage><div class="reg-canvas" data-canvas></div><svg class="reg-lines" data-lines></svg><div class="reg-pins" data-pins></div><div data-start class="reg-start"><button data-load>Open</button></div><div class="reg-scale" data-scale><span></span><small></small></div></div><p data-status></p><div data-controls hidden>${acts.map(a=>'<button data-act="'+a+'">'+a+'</button>').join('')}</div><div data-inspector hidden><p data-readout></p></div>${rec.parts.map(([key,n,d])=>'<button data-part="'+esc(key)+'"><b>'+esc(n)+'</b><small>'+esc(d)+'</small></button>').join('')}</section><script type="module" src="/js/open.js"></script></body></html>`);
}
console.log('Local studio prepared at '+out);
