import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import * as S from '../../../public/equipment-prototypes/06-03/current/session.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const walk=(...es)=>es.reduce((r,e)=>S.append(r,...(Array.isArray(e)?e:[e])),null);
const raw={blank:S.blankRaw(),a:walk(['point','P-02']),b:walk(['point','P-03']),paused:walk('place','begin','next','pause'),released:walk('place','begin','next','next','next','next','release'),alternate:walk(['design','aperture'],['filter','neighbor'],['threshold',75],['spacing',2],['spacing',3],['carrier','TRAY-B'],'place','begin','next','next','next','next','release')};
if(process.argv[2]==='--replay'){
 const r=JSON.parse(read(process.argv[3]));console.log(JSON.stringify(r.map(x=>({...x,state:S.parseRaw(x.raw).state,report:S.report(x.raw)}))));
}else if(['--dist','--expected'].includes(process.argv[2])){
 const {default:postcss}=await import('postcss'),{adaptStaticDocument,adaptStaticScript}=await import('../../viewer-publication.mjs');
 const expectedOnly=process.argv[2]==='--expected',dir=process.argv[3],root='equipment-prototypes/06-03/current/',paths=['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','station.css'].map(x=>root+x).concat(['equipment/06-03/cellink-lumen-x-gen3.glb','equipment/06-03/interactions.json','equipment/06-03/solver.mjs','simulations/crystal-palace/working-models/06-03.glb.gz','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','scripts/theme.js','scripts/viewer-theme.js','styles/theme.css','styles/viewer-theme.css','styles/technical-publication.css','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf','fonts/bodoni/BodoniMT-Compressed.ttf']);
 const out={};for(const path of paths){const a=read('public/'+path);let e=a;if(path===root+'index.html')e=Buffer.from(adaptStaticDocument(a.toString(),path).code);if(path==='vendor/three/three.module.js')e=Buffer.from(adaptStaticScript(a.toString(),path).code);
  if(path==='styles/technical-publication.css'){const canonical=postcss.parse(read('public/styles/theme.css').toString());const aliases=canonical.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{const rule=n.clone();rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});return rule.toString()}).join('\n');e=Buffer.from(aliases+'\n'+a.toString())}
  const b=expectedOnly?e:read(dir+'/'+path);if(!b.equals(e))throw Error('Published exact source drift '+path);out['/'+path]={bytes:b.length,sha256:sha(b),sourceBytes:a.length,sourceSha256:sha(a)}
 }
 if(!expectedOnly){const legacy='/simulations/equipment/06-03/simulator/index.html',b=read(dir+legacy);if(!b.toString().includes('/equipment-prototypes/06-03/current/'))throw Error('legacy route missing current link');out[legacy]={bytes:b.length,sha256:sha(b)}}console.log(JSON.stringify(out));
}else console.log(JSON.stringify(Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,{raw:v,sha256:sha(v),state:S.parseRaw(v).state,report:S.report(v)}]))));
