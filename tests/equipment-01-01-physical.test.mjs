import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createPhysicalConsole,frontmost,viewPlan,VIEWS,DIMS,ACTIONS} from '../src/lib/equipment/01-01/physical-model.mjs';
import {ASSETS,originalRecord,verifiedOriginal} from '../src/lib/equipment/01-01/documentary.mjs';
import {createLayoutSession,start} from '../src/lib/equipment/01-01/physical-client.mjs';
import {createGesture} from '../src/lib/equipment/01-01/gesture.mjs';
import * as api from '../public/equipment/01-01/layout.mjs';
const sha=b=>createHash('sha256').update(Buffer.from(b)).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),near=(a,b,e=1e-6)=>Math.abs(a-b)<=e;
const model=createPhysicalConsole(),b=o=>new T.Box3().setFromObject(o),n=o=>model.details.find(x=>x.name===o),material=new T.MeshBasicMaterial({side:T.DoubleSide});
const actualMeshes=model.details.length,triangles=model.details.reduce((v,m)=>v+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
function extent(o,axis,point){const mesh=new T.Mesh(o.geometry,material);mesh.matrixWorld.copy(o.matrixWorld);mesh.matrixAutoUpdate=false;const b0=b(o),start=new T.Vector3(...point),direction=new T.Vector3();start[axis]=b0.min[axis]-.01;direction[axis]=1;const h=new T.Raycaster(start,direction,0,.5+b0.max[axis]-b0.min[axis]).intersectObject(mesh);return h.length?[h[0].point[axis],h.at(-1).point[axis]]:null}
function support(a,z,axis){const A=b(a),Z=b(z),point=['x','y','z'].map(k=>(Math.max(A.min[k],Z.min[k])+Math.min(A.max[k],Z.max[k]))/2);const x=extent(a,axis,point),y=extent(z,axis,point);assert(x&&y,a.name+'/'+z.name);assert(Math.min(x[1],y[1])-Math.max(x[0],y[0])>=-1e-6,a.name+' actual support '+z.name)}
function countIntersections(mesh,box){let count=0;const q=mesh.geometry.attributes.position,ix=mesh.geometry.index;for(let i=0;i<ix.count;i+=3){const tri=new T.Triangle(...[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(q,ix.getX(i+j)).applyMatrix4(mesh.matrixWorld)));count+=Number(box.intersectsTriangle(tri))}return count}
function centerline(mesh){const p=mesh.geometry.attributes.position,out=[];for(let i=0;i<p.count;i+=11){const v=new T.Vector3();for(let j=0;j<10;j++)v.add(new T.Vector3().fromBufferAttribute(p,i+j));out.push(v.multiplyScalar(.1).applyMatrix4(mesh.matrixWorld))}return out}
function segmentDist(a,b,c,d){const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),den=A*C-B*B,cl=x=>Math.min(1,Math.max(0,x));let s=den>1e-24?cl((B*E-C*D)/den):0,t=cl((B*s+E)/C);s=cl((B*t-D)/A);t=cl((B*s+E)/C);return a.clone().addScaledVector(u,s).distanceTo(c.clone().addScaledVector(v,t))}
const buffer=(name)=>readFileSync('public'+ASSETS[name].url);
const originalFiles=['public/equipment/01-01/layout.mjs','public/equipment/01-01/example-intact.gds','public/equipment/01-01/example-open.gds'];
test('Exact original archive bytes and admitted decoded historical source',async()=>{
 const direct=buffer('direct'),zip=buffer('history'),raw=gunzipSync(zip);assert.equal(sha(direct),ASSETS.direct.sha256);assert.equal(sha(zip),ASSETS.history.sha256);assert.equal(sha(raw),ASSETS.history.rawSha);
 const fetched=[];const fetcher=async url=>{fetched.push(url);const p=Object.values(ASSETS).find(x=>x.url===url);return {ok:true,arrayBuffer:async()=>ab(p===ASSETS.direct?direct:zip)}};
 assert.equal(sha(await verifiedOriginal('direct',fetcher,async a=>sha(a))),ASSETS.direct.sha256);assert.equal(sha(await verifiedOriginal('history',fetcher,async a=>sha(a),async a=>ab(gunzipSync(Buffer.from(a))))),ASSETS.history.rawSha);assert.deepEqual(fetched,[ASSETS.direct.url,ASSETS.history.url]);
 const altered=Buffer.from(direct);altered[900]^=1;await assert.rejects(verifiedOriginal('direct',async()=>({ok:true,arrayBuffer:async()=>ab(altered)}),async a=>sha(a)),/admission/);
 let decoded=0;const badZip=Buffer.from(zip);badZip[100]^=1;await assert.rejects(verifiedOriginal('history',async()=>({ok:true,arrayBuffer:async()=>ab(badZip)}),async a=>sha(a),async()=>{decoded++;return ab(raw)}),/admission/);assert.equal(decoded,0);
 const badRaw=Buffer.from(raw);badRaw[10000]^=1;await assert.rejects(verifiedOriginal('history',fetcher,async a=>sha(a),async()=>ab(badRaw)),/admission/)
});
test('Exact donor node identities, passive owners, and embedded historical original PNG',async()=>{
 const oldSelf=globalThis.self,oldPE=globalThis.ProgressEvent,oldBitmap=globalThis.createImageBitmap;globalThis.self=globalThis;globalThis.ProgressEvent=class extends Event{};let decoded=0;globalThis.createImageBitmap=async blob=>{const p=Buffer.from(await blob.arrayBuffer());assert.equal(p.length,60056);assert.equal(sha(p),'e56a139ed4740565a552e95262144003e321fedc3df57168f38a4a500e44c758');decoded++;return {width:900,height:563,close(){}}};
 try{for(const name of ['direct','history']){let bytes=buffer(name);if(name==='history')bytes=gunzipSync(bytes);const g=await new GLTFLoader().parseAsync(ab(bytes),'');const q=originalRecord(g,name);assert.equal(q.nodes.size,ASSETS[name].nodes);assert.equal(q.owners.size,ASSETS[name].meshes);assert(q.parts.every(r=>r.label.includes('passive original reference')));assert(q.parts.some(r=>r.id==='RUN_CHECK'));assert(q.parts.some(r=>r.id==='screen'));assert.equal(q.parts.some(r=>r.id==='LAYER_TRACES'),name==='direct');assert.throws(()=>originalRecord(g,name==='direct'?'history':'direct'))}
 assert.equal(decoded,1)}finally{for(const [k,v]of [['self',oldSelf],['ProgressEvent',oldPE],['createImageBitmap',oldBitmap]])if(v===undefined)delete globalThis[k];else globalThis[k]=v}
});
test('Actual detailed authored physical geometry and original world dimensions',()=>{
 assert(actualMeshes>=430,actualMeshes);assert(triangles>80000,triangles);assert.equal(model.owners.size,actualMeshes);assert.equal(model.controls.size,3);
 const B=b(model.root);assert(near(B.min.x,-.720)&&near(B.max.x,.720)&&near(B.min.y,0)&&near(B.max.y,1.150)&&near(B.min.z,-.365)&&near(B.max.z,.365));const d=b(model.deck).getSize(new T.Vector3());assert(near(d.x,DIMS.desk[0]/1000)&&near(d.y,.040)&&near(d.z,DIMS.desk[2]/1000));const g=b(model.glass).getSize(new T.Vector3());assert(near(g.x,.350)&&near(g.y,.219));assert(near(b(model.glass).getCenter(new T.Vector3()).z,.144));
 assert.equal(model.root.getObjectByName('LIVE_PLAN_SURFACE'),model.screen);assert(model.details.every(m=>model.owners.get(m)===m.userData.physicalOwner))
});
test('Actual triangulated source contacts for all desk, arm, body and controls, both press poses',()=>{
 assert(model.supports.length>=50);for(const [a,z,axis]of model.supports)support(a,z,axis);
 for(const [id,q]of model.controls){const initial=b(q.cap).getCenter(new T.Vector3());model.setPressed(id,true);const moved=b(q.cap).getCenter(new T.Vector3());assert(near(initial.y-moved.y,.0014,1e-9));assert(near(initial.x,moved.x)&&near(initial.z,moved.z));support(q.cap,q.stem,'y');model.setPressed(null,false);assert(near(b(q.cap).getCenter(new T.Vector3()).y,initial.y,1e-9))}
 assert.throws(()=>model.setPressed('invalid',true))
});
test('Moving key source caps, stem and printed marks have actual indexed clearance in fixed hollow guides through complete travel',()=>{
 let checks=0;for(const [id,q] of model.controls){for(let i=0;i<=14;i++){
  const travel=i/10;q.moving.position.y=-travel/1000;q.springRoot.scale.y=(3.30-travel)/3.30;model.root.updateMatrixWorld(true);
  for(const moving of [q.cap,q.stem,...q.moving.children.filter(x=>x!==q.cap&&x!==q.stem)])for(const fixed of q.fixed){const a=moving.geometry.attributes.position,I=moving.geometry.index,box=b(fixed);
   const n=I?.count??a.count;for(let j=0;j<n;j+=3){const tri=new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(a,I?I.getX(j+k):j+k).applyMatrix4(moving.matrixWorld)));assert(!box.intersectsTriangle(tri),id+' moving source '+moving.name+' intersects '+fixed.name+' at '+travel);checks++}}
  const stem=b(q.stem),coil=b(q.spring),base=b(q.base);assert(coil.min.y<=base.max.y+.00005);assert(coil.max.y>=stem.min.y-.00005);assert(coil.max.y<stem.max.y);assert(countIntersections(q.spring,base)>0&&countIntersections(q.spring,stem)>0,'actual indexed coil supports both stem and fixed base');assert.equal(q.guides.length,4);
 }
 q.moving.position.y=0;q.springRoot.scale.y=1;model.root.updateMatrixWorld(true)}
 assert(checks>100000);
});
test('Every actual printed neutral glyph block is physically seated on its source cap or plaque',()=>{
 let count=0;for(const {mark,seat}of model.labelSeats){const pos=mark.geometry.attributes.position,out=new T.Vector3(0,0,1).transformDirection(mark.matrixWorld),dir=out.clone().negate();assert.equal(pos.count%24,0);
  for(let i=0;i<pos.count;i+=24){const bounds=new T.Box3();for(let j=0;j<24;j++)bounds.expandByPoint(new T.Vector3().fromBufferAttribute(pos,i+j));const center=bounds.getCenter(new T.Vector3()).applyMatrix4(mark.matrixWorld),start=center.clone().addScaledVector(out,.01),h=new T.Raycaster(start,dir,0,.02).intersectObject(seat,true)[0];assert(h,mark.name);assert(Math.abs(h.distance-.01)<=.000051,mark.name);count++}
 }
 assert.equal(model.labelSeats.length,80);assert(count>2900)
});
test('Actual indexed cable triangle clearance, retained seats, and separated external cable paths',()=>{
 const cables=[model.cable,...model.extraCables.map(x=>x.mesh)];const solidNames=['DESK_DATUM','Original-design CRT rounded shell','Original retro workstation tower','Keyboard moulded full-width base','Mouse lower seated body','Retro mouse sculpted upper shell','Monitor support bolted base','Control pad mounted base','Rear external steel support post','Monitor reinforcement plate'];
 for(const cable of cables)for(const name of solidNames)assert.equal(countIntersections(cable,b(n(name))),0,cable.name+'/'+name);
 const seats=model.details.filter(o=>o.name.startsWith('External cable saddle')||o.name.startsWith('Auxiliary seated retaining clip')||o.name.includes('neutral rear mounted relief')||o.name.includes('rear passive cable seat')||o.name==='CRT rear signal connector relief'||o.name==='VIDEO passive blind recess'||o.name==='Pointer elevated crossover saddle');
 for(const s of seats)assert(cables.some(c=>countIntersections(c,b(s))>0),s.name);
 assert(seats.length>=14);for(let i=0;i<cables.length;i++)for(let j=i+1;j<cables.length;j++){const a=centerline(cables[i]),z=centerline(cables[j]);let min=Infinity;for(let x=1;x<a.length;x++)for(let y=1;y<z.length;y++)min=Math.min(min,segmentDist(a[x-1],a[x],z[y-1],z[y]));assert(min>(i===0?.0051:.0042),cables[i].name+'/'+cables[j].name)}
});
function camera(view,w,h){const p=viewPlan(view,w/h);assert(p);const c=new T.PerspectiveCamera(p.fov,w/h,.003,12);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return [p,c]}
test('Exact named perspective framing and real visible source-owned control rays at four display widths',()=>{
 for(const [w,h]of [[255,340],[325,340],[703,360],[1328,676]]){for(const name of Object.keys(VIEWS)){const [p,c]=camera(name,w,h),[lo,hi]=p.bounds;for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){const d=new T.Vector3(x,y,z).project(c);assert(Math.abs(d.x)<=.921&&Math.abs(d.y)<=.921&&Math.abs(d.z)<1,name+'/'+w)}}
  const [,c]=camera('keys',w,h);for(const [id,q]of model.controls){const p=b(q.cap).getCenter(new T.Vector3());p.y+=.0041;const d=p.project(c),r=new T.Raycaster();r.setFromCamera(new T.Vector2(d.x,d.y),c);const h0=frontmost(r.intersectObject(model.root,true),model);assert.equal(h0.part,id);assert.deepEqual(h0.action,ACTIONS[id])}
 }
 const [,c]=camera('keyboard',325,340),p=b(n('Keyboard moulded full-width base')).getCenter(new T.Vector3());p.y+=.02;const d=p.project(c),r=new T.Raycaster();r.setFromCamera(new T.Vector2(d.x,d.y),c);const h=frontmost(r.intersectObject(model.root,true),model);assert(h);assert.equal(h.action,null)
});
test('Existing solver remains unchanged, three exact live source actions and restricted GDS exchange',()=>{
 const s=createLayoutSession(api),old=api.station(),intact=readFileSync(originalFiles[1]),open=readFileSync(originalFiles[2]);assert.deepEqual(s.current,old);
 assert.equal(sha(s.exportLayout()),sha(intact));s.apply(...ACTIONS.LAYER_PADS);assert.equal(s.current.layer.pads,false);assert.equal(sha(s.exportLayout()),sha(intact));s.apply(...ACTIONS.LAYER_TRACES);assert.equal(s.current.layer.traces,false);s.apply(...ACTIONS.RUN_CHECK);assert.equal(s.current.result.connected,true);assert.deepEqual(s.current.result.contactIds,['P1','P2']);assert.equal(s.current.result.spacingDbu,40000);assert(s.exportReport().includes('bts.mask-check.v1'));
 s.apply('gap',true);assert.equal(sha(s.exportLayout()),sha(open));s.apply('check');assert.equal(s.current.result.connected,false);assert(s.current.result.findings[0].startsWith('OPEN:'));
 s.apply('import',new Uint8Array(intact));assert.equal(s.example,null);s.apply('check');assert.equal(s.current.result.connected,true);s.apply('reset');assert.deepEqual(s.current,old);assert.equal(s.example,'intact');
 const before=structuredClone(s.current),rev=s.serial;assert.throws(()=>s.apply('import',new Uint8Array(4)));assert.deepEqual(s.current,before);assert.equal(s.serial,rev)
});
test('Trusted source gesture refuses foreign target, overlay, synthetic, and stale view; passive data stays separate',()=>{
 const win={},doc={defaultView:win},cv={ownerDocument:doc,getRootNode:()=>doc,isConnected:true};win.document=doc;let target=cv;doc.elementFromPoint=()=>target;
 const oldD=globalThis.document,oldW=globalThis.window;globalThis.document=doc;globalThis.window=win;
 let changed=0,revision=1,enabled=true;const witness=()=>enabled?{box:{x:10,y:20,width:255,height:340},asset:'enhanced',revision}:null;
 const make=(buttons,more={})=>({isTrusted:true,target:cv,isPrimary:true,button:0,buttons,pointerId:1,pointerType:'mouse',clientX:125,clientY:160,...more});
 try{const g=createGesture(cv,witness,()=>changed++,()=>enabled);g.down(make(1));g.up(make(0));assert.equal(changed,1);g.down(make(1,{isTrusted:false}));g.up(make(0));assert.equal(changed,1);g.down(make(1));revision++;g.up(make(0));assert.equal(changed,1);g.down(make(1));target={};g.up(make(0));assert.equal(changed,1);target=cv;g.down(make(1));enabled=false;g.up(make(0));assert.equal(changed,1)}
 finally{if(oldD===undefined)delete globalThis.document;else globalThis.document=oldD;if(oldW===undefined)delete globalThis.window;else globalThis.window=oldW}
});
test('Source client lexical current frame/pointer, native graphics and independent GDS controls',()=>{
 const text=readFileSync('src/lib/equipment/01-01/physical-client.mjs','utf8');for(const q of ['createGesture(can,witness','guardCanvasPointers(can)','bindNativeOrbitPointers','!e.isTrusted','nativeLost()','glEpoch','setTimeout(()=>','!viewport()','verifiedOriginal(name)','fileEpoch','sourceStatus','frontmost(ray.intersectObject(active.root,true),active)','setPressed','session.exportLayout()','new T.CanvasTexture(map)'])assert(text.includes(q),q);assert(!/localStorage|sessionStorage|navigator\.locks|eval\(/.test(text));
 const html=readFileSync('src/pages/simulations/equipment/01-01/review.astro','utf8');assert(html.includes('data-bts-preserve-backdrop')&&html.includes('window.cadPhysicalLayout=import'));assert(html.includes('not a vendor product'))
});

test('Trusted pre-import pagehide retires delayed exact source before any DOM or late layout action',async()=>{
 const oldW=globalThis.window,oldD=globalThis.document,events=new Map();let release,access=0;
 const doc={getElementById(){access++;throw Error('Late source DOM access')}},win={cadPhysicalLayout:new Promise(r=>release=r),addEventListener(k,f){events.set(k,f)},removeEventListener(k,f){if(events.get(k)===f)events.delete(k)}};
 globalThis.window=win;globalThis.document=doc;
 try{const run=start();const early=events.get('pagehide');assert.equal(typeof early,'function');early({isTrusted:false,target:win});assert.equal(access,0);early({isTrusted:true,target:win,persisted:true});release(api);await run;assert.equal(access,0);assert.equal(events.size,0)}
 finally{if(oldW===undefined)delete globalThis.window;else globalThis.window=oldW;if(oldD===undefined)delete globalThis.document;else globalThis.document=oldD}
});


test('Route-scoped narrow CAD common heading permits natural word break without clipping or style replacement',()=>{
 const html=readFileSync('src/pages/simulations/equipment/01-01/review.astro','utf8');
 assert(html.includes('pageTitle="CAD and mask workstation"')&&html.includes('id="cad-physical"'));
 const rule='@media(max-width:680px){body:has(#cad-physical) .hero .pageTitle{min-width:0;overflow-wrap:anywhere}}';
 assert.equal(html.split(rule).length,2);
 const title=html.match(/body:has\(#cad-physical\) \.hero \.pageTitle\{([^}]+)\}/g);assert.deepEqual(title,['body:has(#cad-physical) .hero .pageTitle{min-width:0;overflow-wrap:anywhere}']);
 assert(!/overflow(?:-x)?:hidden|font-size:.*?pageTitle/.test(rule));
});
