// Compare canonical publish bytes to actual ordinary dist output.
// Independent validator must derive publisher transforms and known technical
// namespace prefix separately; this producer receipt is not a pass boolean.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {adaptStaticDocument,adaptStaticScript} from '../../viewer-publication.mjs';
const out=resolve(process.argv[3]),dist=resolve(process.argv[2]),H=b=>createHash('sha256').update(b).digest('hex');
const prefix='equipment-prototypes/12-03/current/';
const paths=[
 ...['index.html','app.mjs','station.css','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','phantom-view.mjs','model-manifest.json'].map(n=>prefix+n),
 'vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js',
 'scripts/theme.js','scripts/viewer-theme.js','styles/theme.css','styles/viewer-theme.css','styles/technical-publication.css',
 ...['lsm980-static.glb','solver.mjs','reference-cases.json','example-section.json','verification.json','xr-manifest.json','model.py','front.webp','detail.webp'].map(n=>'equipment/12-03/'+n),
 'simulations/crystal-palace/working-models/12-03.glb.gz',
 'fonts/bodoni/BodoniMT-Compressed.ttf','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf',
 'favicon.ico','favicon-16.png','favicon-32.png'
];
assert.equal(paths.length,33);assert.equal(new Set(paths).size,paths.length);
const coverage=JSON.parse(read(join(dist,'viewer-theme-coverage.json')));mkdirSync(join(out,'published'),{recursive:true});
const rows=paths.map((path,i)=>{
 const raw=read(join('public',path)),served=read(join(dist,path));let expected=raw;
 if(path===prefix+'index.html'){expected=Buffer.from(adaptStaticDocument(raw.toString('utf8'),path).code);assert.equal(coverage.changed.filter(x=>x.file===path&&x.bundled===0).length,1);assert.equal((served.toString().match(/src="\.\/app\.mjs\?viewer-theme=1"/g)||[]).length,1)}
 if(path==='vendor/three/three.module.js'){expected=Buffer.from(adaptStaticScript(raw.toString('utf8'),path).code);assert.equal(coverage.changed.filter(x=>x.file===path&&x.bundled===1).length,1);assert.equal(served.length-raw.length,36)}
 if(path==='styles/technical-publication.css'){assert(served.subarray(served.length-raw.length).equals(raw));expected=served}
 assert.deepEqual(served,expected,path);const name='published/'+i+'.bin';write(join(out,name),served);
 return {path,name,sourceBytes:raw.length,sourceSHA:H(raw),bytes:served.length,sha256:H(served),changed:!raw.equals(served)};
});write(join(out,'published.json'),JSON.stringify(rows,null,2)+'\n');
