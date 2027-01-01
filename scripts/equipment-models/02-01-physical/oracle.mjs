// Independent focused current MA6 physical geometry and same-body custody oracle.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {adaptStaticDocument,adaptStaticScript} from '../../../scripts/viewer-publication.mjs';
import * as T from '../../../public/vendor/three/three.module.js';
import {loadRig,applyPose,sceneMetrics,nodeAction,visible,VIEWS} from '../../../public/equipment-prototypes/02-01/current/rig.mjs';
import {fresh,step,serialized} from '../../../public/equipment-prototypes/02-01/current/state.mjs';
const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),read=p=>ab(readFileSync(p));
const src={original:read('public/equipment/02-01/ma6-gen4.glb'),native:ab(gunzipSync(readFileSync('public/simulations/crystal-palace/working-models/02-01.glb.gz'))),solver:read('public/equipment/02-01/solver.mjs')};
const rig=await loadRig(T,src),old=await loadRig(T,src,{physical:false});
const phases=[['initial',null],['wafer','WAFER_MOUNT'],['mask','MASK_MOUNT'],['drawer','DRAWER_IN'],['holder','HOLDER_CLAMP'],['guard','GUARD_CLOSE'],['hold','HOLD'],['resume','RESUME'],['open','GUARD_OPEN'],['withdraw','DRAWER_OUT'],['release','HOLDER_RELEASE'],['recover-wafer','WAFER_RECOVER'],['recover-mask','MASK_RECOVER']];
const shots={initial:['overview','front','rear','left','underbench','controls','lamp','service','frontpanel','optics','rack'],guard:['drawer','stage','holder','guard','screen'], 'recover-mask':['rack']};
const rays={initial:['rack','wafer','wafer'],wafer:['rack','mask_plate','mask'],mask:['drawer','drawer_handle','drawer'],drawer:['stage','holder_finger_grip_0','holder'],holder:['guard','guard_header','guard']};
const cam=(view,s)=>{const v=VIEWS[view],c=new T.PerspectiveCamera(39,1,.008,30),t=new T.Vector3(...v.t);c.position.set(...v.p);if(view==='guard'){let p=rig.guard.position.y;t.y=1.134+p;c.position.y=1.23+p}if(view==='drawer'){t.z+=.085;if(s.drawer==='out'){t.z+=.16;c.position.z+=.16}}if(view==='screen'&&rig.physical){t.z+=.135;c.position.z+=.135}if(view==='holder'&&s.holder==='clamped'){t.z+=.12;c.position.z+=.12}c.lookAt(t);c.updateMatrixWorld(true);return c};
function project(s,row){const [view,name,action]=row,c=cam(view,s),o=rig.root.getObjectByName(name),p=o.localToWorld(new T.Vector3()),h=new T.Raycaster();const ndc=p.clone().project(c);h.setFromCamera(new T.Vector2(ndc.x,ndc.y),c);const q=h.intersectObject(rig.root,true).filter(x=>visible(x.object,rig.root))[0];return {view,name,action,coordinate:[ndc.x,ndc.y],hit:q?.object.name??null,actualAction:q?nodeAction(q.object,rig.root):null}}
let state=fresh();const result={schema:'ma6-physical-oracle/1',phases:{},rays:{},shots,sourceHashes:[],old:sceneMetrics(T,old)};
for(const [name,type]of phases){if(type){const q=step(state,{type});if(!q.accepted)throw Error(name+': '+q.reason);state=q.session}applyPose(T,rig,state.state);result.phases[name]={raw:type?serialized(state):null,state:state.state,metrics:sceneMetrics(T,rig)};if(rays[name])result.rays[name]=project(state.state,rays[name]);}
for(const p of ['public/equipment/02-01/ma6-gen4.glb','public/simulations/crystal-palace/working-models/02-01.glb.gz','public/equipment/02-01/solver.mjs']){const b=readFileSync(p);result.sourceHashes.push({path:p.slice(6),bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')})}
const digest=b=>createHash('sha256').update(b).digest('hex');
const entry='/equipment-prototypes/02-01/current/',doc=entry+'index.html',three='/vendor/three/three.module.js';
result.published=JSON.parse(readFileSync('scripts/equipment-models/02-01-physical/source-pins.json','utf8')).filter(q=>q.path.startsWith('public/')).map(q=>{
 const b=readFileSync(q.path),rawSha256=digest(b);if(rawSha256!==q.sha256||b.length!==q.bytes)throw Error('source pin '+q.path);
 const path=q.path.slice(6),rel=path.slice(1);let served=b;
 if(path===doc)served=Buffer.from(adaptStaticDocument(b.toString('utf8'),rel).code,'utf8');
 else if(path===three)served=Buffer.from(adaptStaticScript(b.toString('utf8'),rel).code,'utf8');
 const sha256=digest(served);
 if((path===doc||path===three)===(rawSha256===sha256))throw Error('exact expected publication transform scope '+path);
 return {path,bytes:served.length,sha256,rawBytes:b.length,rawSha256,transformed:!served.equals(b)};
});
const published=Object.fromEntries(result.published.map(q=>[q.path,q]));
const publishedIndex=published[doc],publishedThree=published[three];
if(publishedIndex.sha256!=='f5c3c32985ea92ec6f97818723b98a792c2ac89e21f92cb27fc614571d9b2a63'||publishedIndex.bytes!==11876||publishedThree.sha256!=='5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79'||publishedThree.bytes!==631075)throw Error('exact independently derived current viewer publisher bytes');
const current=[doc,...['app.mjs','state.mjs','rig.mjs','physical-detail.mjs','session.mjs','gesture.mjs','camera-input.mjs','station.css'].map(x=>entry+x),three,'/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/viewer-theme.css',...result.sourceHashes.map(x=>x.path),'/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/favicon.ico'];
result.transport=current.map(path=>{if(!published[path])throw Error('current publication dependency pin '+path);const url=path===doc?entry:path===entry+'app.mjs'?path+'?viewer-theme=1':path==='/scripts/theme.js'?path+'?v=3':path;return {path,url,required:path!=='/favicon.ico',bytes:published[path].bytes,sha256:published[path].sha256}});
// Native Chromium's Playwright response.body() returns decoded module
// script bytes for this exact BOM-bearing vendor file. The actual served
// published bytes stay exact and are independently checked, including BOM.
const orbitPath='/vendor/three/OrbitControls.js',orbit=readFileSync('public'+orbitPath),orbitPin=published[orbitPath];
if(orbit.length!==38797||orbitPin.bytes!==38797||orbitPin.sha256!=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'||!orbit.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf])))throw Error('exact raw published OrbitControls BOM source');
const decodedOrbit=orbit.subarray(3);
if(decodedOrbit.length!==38794||digest(decodedOrbit)!=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991')throw Error('exact native decoded OrbitControls script bytes');
const orbitTransport=result.transport.find(q=>q.url===orbitPath);
orbitTransport.browserDecoded={type:'script',bytes:decodedOrbit.length,sha256:digest(decodedOrbit)};
result.publicationManifest=Object.fromEntries(result.published.filter(x=>x.path.startsWith(entry)||x.path.startsWith('/equipment/02-01/')||result.transport.some(q=>q.path===x.path)).map(x=>[x.path.slice(1),{bytes:x.bytes,sha256:x.sha256}]));
console.log(JSON.stringify(result));
