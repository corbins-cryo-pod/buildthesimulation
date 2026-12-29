// Run from the repository root after npm ci. The output has no runtime fetches.
// External links in the bibliography still require an internet connection.
import {readFileSync as read,readdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {buildSync} from 'esbuild'
const out=resolve(process.argv[2]||'Nerve-Laboratory.html')
const text=p=>read(p,'utf8'),base64=p=>read(p).toString('base64')
const bundle=(entry,globalName)=>buildSync({entryPoints:[entry],bundle:true,minify:true,
 format:'iife',globalName,write:false,target:'es2022',legalComments:'inline',
 logOverride:{'empty-import-meta':'silent'}}).outputFiles[0].text
const dir='public/nerv/'
const app=bundle(dir+'main.mjs','NERV'),worker=bundle(dir+'worker.mjs','NERVworker')
const graphics=bundle('node_modules/three/build/three.module.js','THREE')
const plates=Object.fromEntries(readdirSync(dir+'plates').filter(n=>n.endsWith('.jpg')).map(n=>[n,'data:image/jpeg;base64,'+base64(dir+'plates/'+n)]))
const sc=JSON.parse(text('public/assets/finger-pathway-atlas/v4/scaffold.json'))
sc.meshes=sc.meshes.filter(m=>['bone','skin','muscle'].includes(m.category))
const css=['lab','micro','refs'].map(n=>text(dir+n+'.css')).join('\n')
const js=code=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>'
const json=JSON.stringify
const fontPaths=[
 ['TeX Gyre Schola','tex-gyre-schola/texgyreschola-regular'],
 ['TeX Gyre Schola','tex-gyre-schola/texgyreschola-italic','italic'],
 ['TeX Gyre Schola','tex-gyre-schola/texgyreschola-bold','normal',700],
 ['BTS Narrow','bts-schola-narrow/bts-schola-narrow-bold','normal',700]]
const fonts=fontPaths.map(([name,file,style='normal',weight=400])=>`@font-face{font-family:"${name}";font-weight:${weight};font-style:${style};src:url(data:font/otf;base64,${base64('public/fonts/'+file+'.otf')}) format('opentype')}`).join('')
const credits=[text('node_modules/three/LICENSE'),text('public/fonts/tex-gyre-schola/GUST-FONT-LICENSE.txt'),text('public/fonts/bts-schola-narrow/README.txt'),sc.source,sc.license].join('\n')
const markup=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Nerve Laboratory · Right upper limb</title>
<style>${fonts}body{background:#f5f1e6;width:96%;max-width:1820px;margin:1% auto}body>footer{font:12px "TeX Gyre Schola";color:#51483e}pre{white-space:pre-wrap}</style></head>
<body><section id="nerv" aria-label="Nerve Laboratory"><h1>Nerve Laboratory</h1>Opening the right median nerve…<noscript>Enable JavaScript to simulate the hand.</noscript></section>
<footer><details><summary>Offline edition · software, fonts and anatomy credits</summary><pre>${credits.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre></details></footer>
${js('globalThis.__NERV_PLATES__='+json(plates)+';')}
${js(graphics)}
${js(app)}
${js(`const nervHost=document.querySelector('#nerv');
const workerURL=URL.createObjectURL(new Blob([${json(worker)}],{type:"text/javascript"}));
const lab=window.lab=nervHost.laboratory=NERV.mountLab(nervHost,{
 workerURL,css:${json(css)},
 loadThree:async()=>THREE,loadScaffold:async()=>${'('+json(sc)+')'}
})`)}
</body></html>`
writeFileSync(out,markup)
console.log(out,Buffer.byteLength(markup),'bytes',Object.keys(plates).length,'plates')

