import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as solver from '../public/equipment/12-03/solver.mjs';
import {KEY,SCHEMA,LIMIT,createCodec,createCustody,sourceStorageEvent,exactUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/12-03/current/session.mjs';
import {createPlanes,MAGNIFIED_METRES_PER_UM} from '../public/equipment-prototypes/12-03/current/phantom-view.mjs';
import {ASSETS,verifyBytes,decodeAsset,parseGLB} from '../public/equipment-prototypes/12-03/current/original-model.mjs';
const c=createCodec(solver),planes=createPlanes(solver),e=(type,payload=null)=>({type,payload}),raw=(...events)=>events.reduce((x,y)=>c.appendRaw(x,y),null);
const sha=b=>createHash('sha256').update(b).digest('hex'),path=p=>new URL('../public'+p,import.meta.url),bytes=p=>new Uint8Array(read(path(p)));
const enc=new TextEncoder(),dec=new TextDecoder(),close=(a,b,eps=1e-12)=>assert(Math.abs(a-b)<=eps,String(a)+' != '+String(b));
test('initial canonical source state, no durable writes',()=>{
 const p=c.parseRaw(null);assert.equal(p.raw,null);assert.equal(p.sequence,0);assert.deepEqual(p.state,solver.blank());assert.equal(p.record.schema,SCHEMA);
 assert.equal(c.parseRaw(c.blankRaw()).raw,c.blankRaw());assert.equal(dec.decode(c.exportBytes(null)),c.blankRaw());
});
test('all original orientation/channel/slice/measure/reset reducers remain exact',()=>{
 const events=[e('orientation','XZ'),e('slice',7),e('channel','background'),e('measure'),e('cycle'),e('channel','signal'),e('measure'),e('reset'),e('measure')];let a=null,s=solver.blank();
 for(let x of events){a=c.appendRaw(a,x);s=solver.action(s,x);assert.deepEqual(c.parseRaw(a).state,s)}
 assert.equal(c.parseRaw(a).sequence,events.length);assert.equal(c.parseRaw(a).state.revision,1);
});
test('all source planes and channels retain registered cross sample and extents',()=>{
 for(const [o,axis] of Object.entries(solver.orientations))for(const ch of Object.keys(solver.channels))for(let i=0;i<solver.phantom.shape[axis.fixed];i++){
  const q=planes.model(o,i,ch);assert.equal(q.planes.length,3);assert.deepEqual(q.selected,solver.section(o,i,ch));assert.equal(q.crossIndex[axis.fixed],i);
  let v=solver.intensity(q.crossIndex,ch);
  for(const p of q.planes){assert.equal(p.intersectionValue,v);assert.deepEqual(p.plane,solver.section(p.name,q.crossIndex[solver.orientations[p.name].fixed],ch));for(const [j,c]of p.cornersUm.entries())assert.deepEqual(p.cornersMagnifiedM[j],c.map(x=>x*MAGNIFIED_METRES_PER_UM))}
 }
});
test('center widths distinct from display slice, Gaussian expected analytic tolerances',()=>{
 const s=c.parseRaw(raw(e('slice',0),e('measure'))).state;assert.equal(s.report.plane.fixedIndex,0);
 const expected=[.4709640090061899,.5651568108074278,.9419280180123798],tol=[.016,.019,.030];
 for(let i=0;i<3;i++){const w=s.report.widths[i];close(w.widthUm,expected[i],tol[i]);assert.deepEqual(w,solver.halfWidth(i,'signal'))}
 assert.equal(s.report.scope,solver.action(solver.blank(),e('measure')).report.scope);
});
test('constant background unresolved on all planes and profiles',()=>{
 const p=c.inspection(raw(e('channel','background'),e('measure')));
 assert(p.plane.values.every(v=>v===.04));assert(p.report.widths.every(w=>w.widthUm===null&&w.crossingsUm===null));
 assert(planes.centerLines('background').every(l=>l.values.every(v=>v===.04)&&l.width.widthUm===null));
});
test('detached planes preserve canonical physical extents and data coordinate scale',()=>{
 const p=planes.model('XY',15,'signal');assert.deepEqual(p.crossIndex,[20,18,15]);p.crossUm.forEach(v=>close(v,0));
 [4.1,4.44,6.2].forEach((v,i)=>close(p.upperUm[i]-p.lowerUm[i],v));
 assert.equal(p.metresPerUm,.04);assert(planes.centerLines('signal').every(x=>x.values.length===x.coordinateUm.length));
});
test('measurement JSON and CSV exact original, metadata and values derived',()=>{
 const a=raw(e('orientation','XZ'),e('measure'));const p=c.inspection(a);assert.deepEqual(p.report,solver.action(solver.action(solver.blank(),e('orientation','XZ')),e('measure')).report);
 assert.equal(c.reportCSV(a),solver.csv(p.report));assert(c.reportCSV(a).startsWith('X_um,Z_um,intensity_rel\n'));assert.throws(()=>c.reportCSV(raw(e('cycle'))));
});
test('typed invalid operations and out-of-range indices rejected',()=>{
 for(const a of [e('laser',1),e('orientation','bad'),e('channel','fluorophore'),e('slice',31),e('slice','15'),e('slice',true),e('slice',1.5),e('cycle',0),e('measure',{}),{type:'reset'},{type:'cycle',payload:null,nonce:1}])assert.throws(()=>c.appendRaw(null,a));
 assert.throws(()=>c.appendRaw(raw(e('orientation','XZ')),e('slice',37)));
});
test('canonical parse rejects reordered keys, extra flags, altered report checkpoint and wrong fixture',()=>{
 const r=raw(e('measure'));let o=JSON.parse(r);for(const f of [x=>{x.flags.physical=true},x=>{x.checkpoint.reported=false},x=>{x.checkpoint.revision=2},x=>{x.fixture='wrong'},x=>{x.extra=true},x=>{x.events[0].payload=0}]){let y=structuredClone(o);f(y);assert.throws(()=>c.parseRaw(JSON.stringify(y)))}
 assert.throws(()=>c.parseRaw(' '+r));assert.throws(()=>c.parseRaw(JSON.stringify({fixture:o.fixture,schema:o.schema,flags:o.flags,events:o.events,checkpoint:o.checkpoint})));
});
test('portable UTF-8 rejects BOM, invalid byte stream, oversized input and noncanonical records',()=>{
 let b=c.exportBytes(raw(e('measure')));assert.equal(c.portable(b).sequence,1);
 for(const x of [new Uint8Array([0xef,0xbb,0xbf,...b]),new Uint8Array([0xc0,0xaf]),new Uint8Array(131073),enc.encode(' '+dec.decode(b)),new Uint8Array([0xef,0xbf,0xbd])])assert.throws(()=>c.portable(x));
 assert.throws(()=>exactUTF8(new Uint8Array([0xff])));
});
test('forensic UTF-16LE preserves exact odd surrogate strings without normalization',()=>{
 const s='a\u0000\ud800x\udfff';assert.equal(decodeUnits(encodeUnits(s)),s);assert.throws(()=>decodeUnits(new Uint8Array(3)));
});
test('bounded journal limit and explicit original reset',()=>{
 let a=c.blankRaw();const events=Array.from({length:LIMIT},()=>e('reset'));let j=JSON.parse(a);j.events=events;a=JSON.stringify(j);
 // Every reset leaves the exact blank checkpoint; full history remains durable.
 assert.equal(c.parseRaw(a).sequence,LIMIT);assert.throws(()=>c.appendRaw(a,e('measure')));
 j.events.push(e('reset'));assert.throws(()=>c.parseRaw(JSON.stringify(j)));
});
function mock(initial=null){
 let stored=initial,reads=0,writes=0,releases=0,denyRead=false,denyWrite=false,mismatch=false,events=[];
 const io={read(){reads++;if(denyRead)throw Error('denied');return stored},write(v){if(denyWrite)throw Error('denied');writes++;stored=mismatch?'foreign':v}};
 const x=createCustody(c,io,w=>events.push(w));
 return {x,get stored(){return stored},get reads(){return reads},get writes(){return writes},get releases(){return releases},get events(){return events},grant:()=>x.grantWriter(()=>releases++),external:v=>stored=v,denyRead:()=>denyRead=true,denyWrite:()=>denyWrite=true,mismatch:()=>mismatch=true};
}
test('writer and reader exclusive state: reader preview, no writes; writer one durable transition',()=>{
 const m=mock();assert(m.x.init());assert(m.x.snapshot());assert.equal(m.x.status().writer,false);assert.equal(m.x.dispatch(e('measure')),false);assert.equal(m.writes,0);
 assert(m.grant());assert(m.x.dispatch(e('measure')));assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,1);assert.deepEqual(m.x.exportReport(),solver.action(solver.blank(),e('measure')).report);
});
test('active getter catches drift before returning data, retires and releases once',()=>{
 const m=mock();m.x.init();m.grant();m.x.dispatch(e('measure'));m.external(raw(e('cycle')));assert.equal(m.x.snapshot(),null);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1);assert.equal(m.x.exportJournal(),null);
});
test('native storage event exact captured area and ABA invalidation',()=>{
 let m=mock(),area={};m.x.init();m.grant();let prior=m.stored;const native={isTrusted:true,storageArea:area,key:KEY};
 assert.equal(sourceStorageEvent({isTrusted:false,storageArea:area,key:KEY},area),false);assert.equal(sourceStorageEvent({...native,storageArea:{}},area),false);assert.equal(sourceStorageEvent({...native,key:'other'},area),false);
 m.external(raw(e('measure')));m.external(prior);assert.equal(m.x.notifyStorage(native,area),false);assert.equal(m.x.status().phase,'held');assert.equal(m.x.snapshot(),null);assert.equal(m.releases,1);
});
test('storage denial cannot be interpreted as a valid blank',()=>{
 const m=mock();m.denyRead();assert.equal(m.x.init(),false);assert.equal(m.x.snapshot(),null);assert.equal(m.grant(),false);assert.equal(m.releases,1);assert.equal(m.writes,0);
});
test('writer write failure or readback mismatch retires without claiming success',()=>{
 for(const k of ['denyWrite','mismatch']){const m=mock();m.x.init();m.grant();m[k]();assert.equal(m.x.dispatch(e('measure')),false);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1)}
});
test('replacement consent exact proposal capability, cancellation, identical no-write',()=>{
 const m=mock();m.x.init();m.grant();let b=c.exportBytes(raw(e('cycle'),e('measure'))),p=m.x.prepareReplacement(b);
 assert.equal(m.x.confirmReplacement({...p}),false);assert(m.x.cancelReplacement(p));assert.equal(m.x.confirmReplacement(p),false);assert.equal(m.writes,0);
 p=m.x.prepareReplacement(b);assert(m.x.confirmReplacement(p));assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,2);
 p=m.x.prepareReplacement(b);assert(m.x.confirmReplacement(p));assert.equal(m.writes,1);
});
test('replacement refuses stale baseline and preserves raw peer record',()=>{
 const m=mock();m.x.init();m.grant();let p=m.x.prepareReplacement(c.exportBytes(raw(e('cycle')))),foreign=raw(e('measure'));m.external(foreign);
 assert.equal(m.x.confirmReplacement(p),false);assert.equal(m.stored,foreign);assert.equal(m.writes,0);assert.equal(m.releases,1);
});
test('corrupt original exact forensic custody and explicit replacement only',()=>{
 const original='broken\u0000\ud800';const m=mock(original);assert(m.x.init());assert(m.grant());assert.equal(m.x.status().phase,'corrupt');assert.equal(m.x.snapshot(),null);assert.equal(decodeUnits(m.x.forensic()),original);assert.equal(m.x.dispatch(e('measure')),false);
 let p=m.x.prepareReplacement(c.exportBytes(null));assert(m.x.confirmReplacement(p));assert.equal(m.x.status().phase,'ready');assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,0);
});
test('known-held renderer loss suppresses source reads/writes until same raw restore',()=>{
 const m=mock();m.x.init();m.grant();assert(m.x.lost());let n=m.reads;
 assert.equal(m.x.snapshot(),null);assert.equal(m.x.dispatch(e('measure')),false);assert.equal(m.x.exportJournal(),null);m.x.status();assert.equal(m.reads,n);assert.equal(m.writes,0);assert(m.x.restored());assert(m.x.dispatch(e('measure')));
});
test('renderer restore after foreign raw drift retires, late lease after departure refused',()=>{
 const m=mock();m.x.init();m.grant();m.x.lost();m.external(raw(e('measure')));assert.equal(m.x.restored(),false);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1);
 const n=mock();n.x.depart();assert.equal(n.x.init(),false);assert.equal(n.grant(),false);assert.equal(n.releases,1);assert.equal(n.x.snapshot(),null);
});
test('original source model binary bytes, raw geometry and separate history',async()=>{
 for(const name of ['direct','history']){
  const p=ASSETS[name],b=bytes(p.path);assert.equal(sha(b),p.sha256);
  const m=await decodeAsset(name,b,async q=>sha(q),async q=>new Uint8Array(gunzipSync(q)));
  assert.equal(m.nodes.length,p.nodes);assert.equal(m.primitives,p.primitives);assert.equal(m.triangles,p.triangles);
  close(m.table.max[1],.86,1e-5);close(m.table.max[0]-m.table.min[0],1.2,1e-5);close(m.table.max[2]-m.table.min[2],.9,1e-5);
  if(name==='direct'){assert.deepEqual(m.rigidOffset,[0,0,0]);assert.deepEqual(m.nodes.filter(x=>x.action).map(x=>[x.index,x.name,x.action]),[[56,'plane_select_overlay','cycle']]);assert.equal(m.nodes.filter(x=>x.name==='section_display_anchor').length,1)}
  else {assert.deepEqual(m.rigidOffset,[.3167495465278626,0,1.2890002810955048]);assert(m.nodes.every(x=>!x.action));assert(m.nodes.some(x=>x.name==='76_by_26_mm_synthetic_slide_glass'));assert(m.nodes.some(x=>x.name==='LSM_Key_collect'))}
 }
});
test('native verified source byte alteration rejected before parse',async()=>{
 const b=bytes(ASSETS.direct.path);b[0]^=1;await assert.rejects(()=>verifyBytes(b,ASSETS.direct,async q=>sha(q)));assert.throws(()=>parseGLB('direct',b));
});

import * as T from '../public/vendor/three/three.module.js';
import {createRig,viewFor} from '../public/equipment-prototypes/12-03/current/rig.mjs';
test('actual source Three geometry, nearest-owned pad, real occluders and passive historical control',async()=>{
 const decoded=await Promise.all(['direct','history'].map(name=>decodeAsset(name,bytes(ASSETS[name].path),async q=>sha(q),async q=>new Uint8Array(gunzipSync(q)))));
 const [d,h]=decoded,rig=createRig(T,d,h,{width:700,height:430});
 for(const [asset,model,group] of [['direct',d,rig.direct],['history',h,rig.history]]){
  let triangles=0,parts=0;
  for(const [mesh,tag] of group.tags){
   if(!tag.source){assert.equal(tag.authored,true);assert.equal(tag.action,null);continue}
   assert.equal(tag.asset,asset);assert.equal(tag.authored,false);
   const n=model.nodes.find(x=>x.index===tag.node),p=n.parts.find(x=>x.index===tag.primitive);
   assert.equal(tag.name,n.name);assert.equal(tag.action,n.action);
   assert.deepEqual(mesh.geometry.getAttribute('position').array,p.positions);assert.deepEqual(mesh.geometry.index.array,p.indices);
   assert.equal(mesh.geometry.getAttribute('normal').array.length,p.normals.length);
   triangles+=p.indices.length/3;parts++;
  }
  assert.equal(triangles,model.triangles);assert.equal(parts,model.primitives)
 }
 assert.equal(rig.direct.tags.size,d.primitives+1);assert.equal(rig.history.tags.size,h.primitives);
 const rayAt=(group,name,direction)=>{const c=new T.Box3().setFromObject(group.byName.get(name)).getCenter(new T.Vector3()),n=new T.Vector3(...direction);return rig.nearest(new T.Raycaster(c.clone().addScaledVector(n,2),n.negate()))};
 for(const dir of [[0,1,0],[0,0,1],[1,0,0]]){const hit=rayAt(rig.direct,'plane_select_overlay',dir);assert.deepEqual([hit.name,hit.node,hit.action,hit.source,hit.authored],['plane_select_overlay',56,'cycle',true,false])}
 for(const dir of [[0,0,-1],[-1,0,0]]){const hit=rayAt(rig.direct,'plane_select_overlay',dir);assert(hit&&hit.name!=='plane_select_overlay');assert.equal(hit.action,null)}
 rig.choose('history');assert.equal(rig.direct.root.visible,false);assert.equal(rig.history.root.visible,true);
 for(const dir of [[0,1,0],[0,0,1],[1,0,0]]){const hit=rayAt(rig.history,'LSM_Key_collect',dir);assert(hit?.source);assert.equal(hit.asset,'history');assert.equal(hit.action,null)}
 rig.choose('phantom');assert.equal(rig.direct.root.visible,false);assert.equal(rig.history.root.visible,false);assert.equal(rig.nearest(new T.Raycaster(new T.Vector3(0,0,2),new T.Vector3(0,0,-1))),null);
 for(const name of ['whole','front','rear','side','top','scan','detector','stage','display','phantom']){const v=viewFor(name);assert(v.width>0&&v.height>0&&v.near>0&&v.far>v.near);assert(v.eye.every(Number.isFinite)&&v.target.every(Number.isFinite))}
 assert.throws(()=>viewFor('unverified'));assert.throws(()=>rig.choose('unverified'));
});
test('detached phantom plane positions and exact source raster update without model replacement',async()=>{
 const [d,h]=await Promise.all(['direct','history'].map(name=>decodeAsset(name,bytes(ASSETS[name].path),async q=>sha(q),async q=>new Uint8Array(gunzipSync(q)))));
 const original=documentStub();
 function documentStub(){return {createElement(tag){assert.equal(tag,'canvas');const c={};c.getContext=kind=>{assert.equal(kind,'2d');return{createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4),width:w,height:h}},putImageData(img,x,y){assert.equal(x,0);assert.equal(y,0);c.raster=img}}};return c}}}
 const old=globalThis.document;globalThis.document=original;
 try{
  const rig=createRig(T,d,h,{width:700,height:430}),p=createPlanes(solver);
  rig.choose('phantom');const m=p.model('XZ',18,'signal');rig.refresh(m,'dark');
  const group=rig.root.children.find(x=>x.name==='Detached_analytic_volume');assert.equal(group.visible,true);const planes=group.children.filter(x=>x.isMesh);assert.equal(planes.length,3);
  for(const row of m.planes){
   const o=planes.find(x=>x.name==='Analytic '+row.name+' section');assert(o);
   assert.deepEqual([...o.geometry.attributes.position.array],row.cornersMagnifiedM.flat().map(Math.fround));
   assert.equal(o.material.map.minFilter,T.NearestFilter);assert.equal(o.material.map.magFilter,T.NearestFilter);assert.equal(o.material.opacity,row.selected?.91:.36);
   const [nx,ny]=row.plane.shape,img=o.material.map.image.raster;assert.equal(img.width,nx);assert.equal(img.height,ny);
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const u=Math.max(0,Math.min(1,row.plane.values[i+nx*j]-.04)),k=4*(i+nx*(ny-1-j));assert.deepEqual([...img.data.slice(k,k+4)],[Math.round(35+(237-35)*u),Math.round(34+(224-34)*u),Math.round(31+(195-31)*u),255]);}
  }
  const saved=rig.direct.root.children.map(x=>x.uuid);let disposed=0;for(const o of group.children)o.geometry.addEventListener('dispose',()=>disposed++);
  const previous=group.children.length;rig.refresh(p.model('YZ',20,'background'),'light');assert.equal(disposed,previous);assert.deepEqual(rig.direct.root.children.map(x=>x.uuid),saved);
  for(const o of group.children.filter(x=>x.isMesh)){const img=o.material.map.image.raster;for(let k=0;k<img.data.length;k+=4)assert.deepEqual([...img.data.slice(k,k+4)],[231,222,206,255]);}
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});

import {OrbitControls as RealOrbitControls} from '../public/vendor/three/OrbitControls.js';
import {bindStationPointers,guardNativeGL} from '../public/equipment-prototypes/12-03/current/pointer.mjs';
// Deterministic DOM listener harness with actual immutable r182 camera/OrbitControls.
// Events are modeled shapes, not native browser input. Browser qualification is separate.
class LsmTarget{
 constructor(){this.handlers=new Map()}
 addEventListener(t,fn,opt){const cap=typeof opt==='boolean'?opt:!!opt?.capture;let a=this.handlers.get(t)||[];if(!a.some(x=>x.fn===fn&&x.cap===cap))a.push({fn,cap});this.handlers.set(t,a)}
 removeEventListener(t,fn,opt){const cap=typeof opt==='boolean'?opt:!!opt?.capture;this.handlers.set(t,(this.handlers.get(t)||[]).filter(x=>x.fn!==fn||x.cap!==cap))}
 count(t){return (this.handlers.get(t)||[]).length}
 fire(ev,cap){for(const x of [...(this.handlers.get(ev.type)||[])]){if(ev.stopped)return;if(x.cap===cap&&(this.handlers.get(ev.type)||[]).includes(x)){ev.currentTarget=this;x.fn.call(this,ev)}}}
}
function lsmHarness(){
 const win=new LsmTarget(),doc=new LsmTarget(),can=new LsmTarget(),other=new LsmTarget(),captured=new Set();
 doc.defaultView=win;can.ownerDocument=doc;other.ownerDocument=doc;can.isConnected=true;can.style={};can.clientWidth=800;can.clientHeight=600;can.getRootNode=()=>doc;can.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:800,bottom:600,width:800,height:600});
 doc.elementFromPoint=(x,y)=>x>=0&&x<800&&y>=0&&y<600?can:null;
 can.setPointerCapture=id=>captured.add(id);can.releasePointerCapture=id=>captured.delete(id);can.hasPointerCapture=id=>captured.has(id);
 function emit(type,target=can,props={}){
  let ev={type,target,isTrusted:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:400,clientY:300,pageX:400,pageY:300,ctrlKey:false,shiftKey:false,altKey:false,metaKey:false,deltaMode:0,deltaY:-100,stopped:false,prevented:false,stopImmediatePropagation(){this.stopped=true},preventDefault(){this.prevented=true},...props};
  if('clientX'in props&&!('pageX'in props))ev.pageX=ev.clientX;if('clientY'in props&&!('pageY'in props))ev.pageY=ev.clientY;
  const path=target===win?[win]:target===doc?[win,doc]:[win,doc,target];
  for(const x of path)x.fire(ev,true);
  for(const x of path.slice().reverse())x.fire(ev,false);
  return ev;
 }
 const camera=new T.OrthographicCamera(-1,1,1,-1,.00004,15);camera.position.set(3.05,2.60,4.15);const orbit=new RealOrbitControls(camera,can);orbit.enableDamping=false;orbit.target.set(.15,.75,0);orbit.update();camera.updateMatrixWorld(true);orbit.addEventListener('change',()=>camera.updateMatrixWorld(true));
 let selected=[],record=null,live=true;
 const frame=()=>[...camera.matrixWorld.elements,...camera.projectionMatrix.elements];
 const hit={uuid:'original-direct-pad',asset:'direct',node:56,primitive:0,name:'plane_select_overlay',source:true,authored:false,action:'cycle'};
 const binding=bindStationPointers(orbit,can,{live:()=>live,frame,pick:()=>({...hit}),select(x){selected.push(x);record=c.appendRaw(record,e('cycle'))}});
 const mouseDown=(p={})=>emit('pointerdown',can,p),up=(p={},target=can)=>emit('pointerup',target,{buttons:0,...p}),move=(p={},target=can)=>emit('pointermove',target,p);
 return {win,doc,can,other,captured,camera,orbit,binding,emit,mouseDown,move,up,frame,stop:()=>live=false,get selected(){return selected.length},get record(){return record}};
}
test('actual pinned r182 ordinary mouse, pen and single-touch source tap remains one journal cycle',()=>{
 for(const kind of ['mouse','pen','touch']){const h=lsmHarness();h.mouseDown({pointerType:kind});h.up({pointerType:kind});assert.equal(h.selected,1);assert.equal(c.parseRaw(h.record).state.orientation,'XZ');assert.equal(h.orbit._pointers.length,0);h.binding.dispose()}
});

test('trusted descendant focus loss cannot retire a source tap; only the actual trusted window blur retires',()=>{
 for(const kind of ['mouse','pen','touch']){
  const normal=lsmHarness();normal.mouseDown({pointerType:kind});normal.emit('blur',normal.other);normal.up({pointerType:kind});assert.equal(normal.selected,1);assert.equal(c.parseRaw(normal.record).state.orientation,'XZ');normal.binding.dispose();
  const lost=lsmHarness();lost.mouseDown({pointerType:kind});lost.emit('blur',lost.win);lost.up({pointerType:kind});assert.equal(lost.selected,0);assert.equal(lost.record,null);lost.binding.dispose();
  const untrusted=lsmHarness();untrusted.mouseDown({pointerType:kind});untrusted.emit('blur',untrusted.win,{isTrusted:false});untrusted.up({pointerType:kind});assert.equal(untrusted.selected,1);untrusted.binding.dispose();
 }
 const armed=lsmHarness();armed.emit('keydown',armed.doc,{key:'Control'});assert.equal(armed.orbit._controlActive,true);armed.emit('blur',armed.other);assert.equal(armed.orbit._controlActive,true);assert.equal(armed.doc.count('keyup'),1);armed.emit('blur',armed.win);assert.equal(armed.orbit._controlActive,false);assert.equal(armed.doc.count('keyup'),0);armed.binding.dispose();
});
test('actual pinned r182 same owner chord 1→3→1 permanently retires source tap',()=>{
 const h=lsmHarness();h.mouseDown();h.move({buttons:3});h.move({buttons:1});h.up();assert.equal(h.selected,0);assert.equal(h.record,null);assert.equal(h.orbit._pointers.length,0);h.binding.dispose()
});
test('actual pinned r182 mixed modality down and foreign up/cancel/move cannot enter vendor or disturb owner',()=>{
 const h=lsmHarness();h.mouseDown();const f=h.frame();
 h.mouseDown({pointerId:2,pointerType:'touch',isPrimary:false});assert.deepEqual(h.orbit._pointers,[1]);
 h.up({pointerId:99,isTrusted:false},h.other);h.up({pointerId:99},h.other);h.up({pointerId:1,pointerType:'touch'},h.other);
 h.move({pointerId:99,isTrusted:false,clientX:420},h.other);h.move({pointerId:99,clientX:430},h.other);h.emit('pointercancel',h.other,{pointerId:99,buttons:0});
 assert.deepEqual(h.frame(),f);assert.deepEqual(h.orbit._pointers,[1]);assert.equal(h.selected,0);
 h.up();assert.equal(h.selected,1);h.binding.dispose();
});
test('actual pinned r182 compatible native-shaped touch pinch remains useful, but not source action',()=>{
 const h=lsmHarness();h.mouseDown({pointerId:1,pointerType:'touch',clientX:350});h.mouseDown({pointerId:2,pointerType:'touch',isPrimary:false,clientX:450});
 assert.deepEqual(h.orbit._pointers,[1,2]);let f=h.frame();h.move({pointerId:2,pointerType:'touch',isPrimary:false,clientX:470});assert.notDeepEqual(h.frame(),f);
 h.up({pointerId:2,pointerType:'touch',isPrimary:false,clientX:470});h.up({pointerId:1,pointerType:'touch',clientX:350});assert.equal(h.selected,0);assert.equal(h.orbit._pointers.length,0);h.binding.dispose()
});
test('actual pinned r182 unheld same owner cleanup cannot rotate or later commit',()=>{
 for(const modality of ['mouse','pen']){const h=lsmHarness();h.mouseDown({pointerType:modality});const f=h.frame();h.move({pointerType:modality,buttons:0,clientX:450});
  assert.deepEqual(h.frame(),f);assert.deepEqual(h.orbit._pointers,[]);assert.equal(h.captured.size,0);h.up({pointerType:modality});assert.equal(h.selected,0);h.binding.dispose()}
});
test('actual pinned r182 held drags, right pan, capture loss, same-frame ABA never act',()=>{
 const h=lsmHarness();h.mouseDown();const f=h.frame();h.move({clientX:440});assert.notDeepEqual(h.frame(),f);h.up({clientX:440});assert.equal(h.selected,0);
 h.mouseDown({button:2,buttons:2});const g=h.frame();h.move({button:-1,buttons:2,clientX:430});assert.notDeepEqual(h.frame(),g);h.up({button:2,clientX:430});assert.equal(h.selected,0);
 h.mouseDown();h.emit('lostpointercapture',h.can);h.up();assert.equal(h.selected,0);
 h.mouseDown();const eye=h.camera.position.clone();h.camera.position.x+=.01;h.camera.updateMatrixWorld(true);h.orbit.dispatchEvent({type:'change'});h.camera.position.copy(eye);h.camera.updateMatrixWorld(true);h.orbit.dispatchEvent({type:'change'});h.up();assert.equal(h.selected,0);h.binding.dispose()
});
test('actual pinned r182 synthetic Control cannot poison native-shaped wheel, cleanup own keyup',()=>{
 const a=lsmHarness(),b=lsmHarness(),d=lsmHarness();
 a.emit('wheel',a.can,{ctrlKey:true});b.emit('keydown',b.doc,{key:'Control',isTrusted:false});assert.equal(b.orbit._controlActive,false);assert.equal(b.doc.count('keyup'),0);b.emit('wheel',b.can,{ctrlKey:true});
 assert.equal(a.camera.zoom,b.camera.zoom);assert(a.camera.zoom>1.6);
 d.emit('keydown',d.doc,{key:'Control'});assert.equal(d.orbit._controlActive,true);assert.equal(d.doc.count('keyup'),1);d.emit('wheel',d.can,{ctrlKey:true});assert(d.camera.zoom>1&&d.camera.zoom<1.1);
 const old=d.camera.zoom;d.emit('wheel',d.can,{isTrusted:false,ctrlKey:true});assert.equal(d.camera.zoom,old);
 d.binding.dispose();assert.equal(d.doc.count('keyup'),0);assert.equal(d.doc.count('keydown'),0);assert.equal(d.orbit._controlActive,false);a.binding.dispose();b.binding.dispose()
});
test('native GL gate installed before vendor-shaped loss/restore listener, synthetic and contradictory events inert',()=>{
 const h=lsmHarness();let lost=false,c={canvas:h.can,isContextLost:()=>lost},calls=[];const undo=guardNativeGL(h.can,()=>c);
 // Native renderer callback registered after the guard, as actual source boot.
 for(const t of ['webglcontextlost','webglcontextrestored'])h.can.addEventListener(t,x=>calls.push(x.type));
 h.emit('webglcontextlost',h.can,{isTrusted:false});h.emit('webglcontextlost',h.can);assert.deepEqual(calls,[]);
 lost=true;h.emit('webglcontextlost',h.can);h.emit('webglcontextrestored',h.can);h.emit('webglcontextrestored',h.can,{isTrusted:false});assert.deepEqual(calls,['webglcontextlost']);
 lost=false;h.emit('webglcontextrestored',h.can);assert.deepEqual(calls,['webglcontextlost','webglcontextrestored']);undo();h.binding.dispose();
 const src=appSource(),a=src.indexOf('dropGL=guardNativeGL(canvas,()=>gl)'),b=src.indexOf('new T.WebGLRenderer'),z=src.indexOf("canvas.addEventListener('webglcontextlost',onNativeLoss)");assert(a>=0&&a<b&&b<z)
});
test('late writer grants during native-shaped held graphics make no storage read/write and release exactly once',()=>{
 for(const scenario of ['same','foreign','denied']){
  const m=mock();m.x.init();m.x.lost();if(scenario==='foreign')m.external(raw(e('measure')));if(scenario==='denied')m.denyRead();const n=m.reads;
  assert.equal(m.grant(),false);assert.equal(m.reads,n);assert.equal(m.writes,0);assert.equal(m.releases,1);assert.equal(m.x.status().graphics,false);assert.equal(m.reads,n);
  if(scenario==='same'){assert(m.x.restored());assert(m.grant());assert(m.x.dispatch(e('cycle')))}else{assert.equal(m.x.restored(),false);assert.equal(m.x.status().phase,'held')}
 }
});
test('PNG capture capability binds exact raw and epoch even equal count/report or same-record replacement',()=>{
 let a=raw(e('cycle'),e('reset'),e('measure')),b=raw(e('orientation','YZ'),e('reset'),e('measure'));assert.notEqual(a,b);assert.deepEqual(c.inspection(a).report,c.inspection(b).report);
 const m=mock(a);m.x.init();m.grant();
 let t=m.x.captureGuard();assert.equal(m.x.matchesGuard({...t}),false);assert(m.x.matchesGuard(t));assert.equal(m.x.matchesGuard(t),false);
 t=m.x.captureGuard();let ticket=m.x.prepareReplacement(c.exportBytes(b));assert(m.x.confirmReplacement(ticket));assert.equal(m.x.matchesGuard(t),false);
 t=m.x.captureGuard();ticket=m.x.prepareReplacement(c.exportBytes(b));assert(m.x.confirmReplacement(ticket));assert.equal(m.x.matchesGuard(t),false);
 t=m.x.captureGuard();assert(m.x.lost());const n=m.reads;assert.equal(m.x.matchesGuard(t),false);assert.equal(m.reads,n);assert(m.x.restored());
 t=m.x.captureGuard();m.x.depart();assert.equal(m.x.matchesGuard(t),false)
});
const appSource=()=>read(new URL('../public/equipment-prototypes/12-03/current/app.mjs',import.meta.url),'utf8');
function sourceBlock(s,start,end){const p=s.indexOf(start),q=s.indexOf(end,p+start.length);assert(p>=0&&q>p);return s.slice(p,q)}
test('extracted exact source storage handler rejects unrelated synthetic/captured wrong area before any synchronization',()=>{
 const s=appSource(),body=sourceBlock(s,'function onStorage(ev){',"window.addEventListener('pagehide'");let area={},foreign={},calls=[];
 const f=new Function('area','sourceStorageEvent','custody','syncAuthority','departed',body+'\nreturn onStorage')(area,sourceStorageEvent,{notifyStorage:(e,a)=>calls.push(['notify',e,a])},()=>calls.push(['sync']),false);
 for(const v of [{isTrusted:false,storageArea:area,key:KEY},{isTrusted:true,storageArea:foreign,key:KEY},{isTrusted:true,storageArea:area,key:'foreign'},{isTrusted:false,storageArea:area,key:null}])f(v);
 assert.equal(calls.length,0);f({isTrusted:true,storageArea:area,key:KEY});assert.deepEqual(calls.map(x=>x[0]),['notify','sync']);
});
test('extracted exact source trusted pagehide makes BFCache-visible surface inert and disposes own camera/handler/lease once',()=>{
 const s=appSource(),body=sourceBlock(s,'function cleanupSurface(){','function onStorage(ev)')+sourceBlock(s,'function disableAll(){','function fail(why)');const win=new LsmTarget(),nodes=new Map(),events=[],els=['orientation','channel','slice','cycle','measure','reset','download','report','csv','png','import','new','forensic'];
 const el=id=>{if(!nodes.has(id))nodes.set(id,{id,hidden:false,disabled:false,open:false,dataset:{},textContent:'',close(){this.open=false;events.push('dialog-close')}});return nodes.get(id)};
 const canvas=el('lsm-model');canvas.removeEventListener=()=>{};el('consent').open=true;
 const doc={querySelectorAll:()=>[el('asset-button'),el('view-button')]},noop=()=>{},P={cancel:()=>events.push('pointer-cancel'),dispose:()=>events.push('pointer-dispose')},O={enabled:true,removeEventListener:()=>events.push('orbit-listener-remove'),dispose:()=>events.push('unexpected-double-orbit-dispose')};
 const f=new Function('window','document','canvas','$','txt','sourceActions','exportActions','initial','let {custody,pointerBinding,orbit,renderer,ro,dropGL}=initial;let departed=false,live=true,lastHit={},proposal={},pendingRead=null,importGeneration=0;const onStorage=()=>{},onTheme=()=>{},onNativeLoss=()=>{},onNativeRestore=()=>{},draw=()=>{};'+body+'\nreturn {leave,state:()=>({departed,live,pointerBinding,orbit,renderer,proposal})}')(win,doc,canvas,el,(id,v)=>el(id).textContent=v,els.slice(0,6),els.slice(6,10),{custody:{depart:()=>events.push('lease-depart')},pointerBinding:P,orbit:O,renderer:{dispose:()=>events.push('renderer-dispose')},ro:{disconnect:()=>events.push('resize-disconnect')},dropGL:()=>events.push('gl-gate-remove')});
 f.leave({isTrusted:false,currentTarget:win,persisted:true});assert.equal(events.length,0);assert.equal(f.state().departed,false);f.leave({isTrusted:true,currentTarget:win,persisted:true});assert.equal(f.state().departed,true);assert.equal(f.state().live,false);assert.equal(f.state().proposal,null);
 for(const id of ['lsm-model','data','plaque'])assert.equal(el(id).hidden,true);assert.equal(el('hold').hidden,false);for(const id of [...els,'asset-button','view-button'])assert.equal(el(id).disabled,true);assert.equal(el('custody').dataset.phase,'departed');assert.equal(el('consent').open,false);
 assert(events.includes('lease-depart')&&events.includes('pointer-dispose')&&events.includes('renderer-dispose')&&events.includes('gl-gate-remove'));assert(!events.includes('unexpected-double-orbit-dispose'));const n=events.length;f.leave({isTrusted:true,currentTarget:win,persisted:true});assert.equal(events.length,n)
});

test('replacement read capability is authentic newest-only, one-shot and bound before bytes arrive',()=>{
 const m=mock();m.x.init();m.grant();
 const a=m.x.beginReplacementRead(),b=m.x.beginReplacementRead(),bytes=c.exportBytes(raw(e('cycle')));
 let n=m.reads;assert.equal(m.x.prepareReplacementFromRead(a,bytes),null);assert.equal(m.x.prepareReplacementFromRead({},bytes),null);assert.equal(m.reads,n);
 const ticket=m.x.prepareReplacementFromRead(b,bytes);assert(ticket);n=m.reads;assert.equal(m.x.prepareReplacementFromRead(b,bytes),null);assert.equal(m.reads,n);assert(m.x.confirmReplacement(ticket));assert.equal(m.writes,1);
 const old=m.x.beginReplacementRead();assert(m.x.discardReplacementRead(old));n=m.reads;assert.equal(m.x.prepareReplacementFromRead(old,bytes),null);assert.equal(m.reads,n);
});
test('replacement read refuses old raw/epoch/context and uncooperative current drift without implicit rebase',()=>{
 const bytes=c.exportBytes(raw(e('measure')));
 for(const scenario of ['own-change','same-replacement','graphics-held','same-raw-restore','departed']){
  const m=mock();m.x.init();m.grant();const a=m.x.beginReplacementRead();
  if(scenario==='own-change')assert(m.x.dispatch(e('cycle')));
  else if(scenario==='same-replacement'){let t=m.x.prepareReplacement(c.exportBytes(null));assert(m.x.confirmReplacement(t))}
  else if(scenario==='graphics-held')m.x.lost();else if(scenario==='same-raw-restore'){m.x.lost();assert(m.x.restored())}else m.x.depart();
  const n=m.reads,w=m.writes;assert.equal(m.x.prepareReplacementFromRead(a,bytes),null,scenario);assert.equal(m.reads,n);assert.equal(m.writes,w)
 }
 const m=mock();m.x.init();m.grant();const a=m.x.beginReplacementRead(),other=raw(e('orientation','YZ'));m.external(other);
 assert.equal(m.x.prepareReplacementFromRead(a,bytes),null);assert.equal(m.stored,other);assert.equal(m.writes,0);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1);
});
test('replacement read allows explicit corrupt repair and rejects invalid current bytes one-shot',()=>{
 const initial='bad\u0000\ud800';const m=mock(initial);m.x.init();m.grant();assert.equal(m.x.status().phase,'corrupt');
 const invalid=m.x.beginReplacementRead();assert.throws(()=>m.x.prepareReplacementFromRead(invalid,new Uint8Array([0xff])));const n=m.reads;assert.equal(m.x.prepareReplacementFromRead(invalid,c.exportBytes(null)),null);assert.equal(m.reads,n);assert.equal(m.stored,initial);assert.equal(m.writes,0);
 const a=m.x.beginReplacementRead(),t=m.x.prepareReplacementFromRead(a,c.exportBytes(null));assert(t);assert.equal(decodeUnits(m.x.forensic()),initial);assert(m.x.confirmReplacement(t));assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,0);
});
function importAppHarness(m){
 const s=appSource(),body=sourceBlock(s,'function invalidateImport(){','function hold(why)')+sourceBlock(s,'function offerProposal(t){','function onTheme(){');
 const nodes=new Map(),status=[],calls=[];
 const el=id=>{if(!nodes.has(id))nodes.set(id,{id,files:[],value:'',open:false,handlers:{},addEventListener(type,fn){this.handlers[type]=fn},showModal(){assert(!this.open,'Old modal must never be silently replaced');this.open=true;calls.push('modal-open')},close(){this.open=false;calls.push('modal-close')},focus(){}});return nodes.get(id)};
 const txt=(id,value)=>{el(id).textContent=String(value);status.push([id,String(value)])},syncAuthority=()=>calls.push('sync'),renderState=()=>calls.push('render');
 const f=new Function('$','txt','custody','codec','syncAuthority','renderState','let departed=false,proposal=null,pendingRead=null,importGeneration=0;'+body+'\nreturn {state:()=>({departed,proposal,pendingRead,importGeneration}),invalidateImport,leave(){departed=true;custody.depart();closeConsent()}}')(el,txt,m.x,c,syncAuthority,renderState);
 const event=(id,type,extra={})=>{const target=el(id);return target.handlers[type]({isTrusted:true,currentTarget:target,target,...extra})};
 const select=file=>{el('import').files=[file];return event('import','change')};
 const defer=bytes=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {file:{size:bytes.length,arrayBuffer:()=>promise},resolve:()=>resolve(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)),reject:()=>reject(Error('stale native file read'))}};
 return {f,el,status,calls,event,select,defer};
}
test('exact extracted async file handler, older A after newer equal-count B cannot replace visible consent',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('cycle')))),b=h.defer(c.exportBytes(raw(e('measure')))),pa=h.select(a.file),pb=h.select(b.file);
 b.resolve();await pb;assert.equal(h.calls.filter(x=>x==='modal-open').length,1);assert.equal(h.f.state().proposal.next,raw(e('measure')));const text=h.el('consent-text').textContent,n=m.reads;
 a.resolve();await pa;assert.equal(m.reads,n);assert.equal(h.el('consent-text').textContent,text);assert.equal(h.calls.filter(x=>x==='modal-open').length,1);
 h.event('affirm','click');assert.equal(m.stored,raw(e('measure')));assert.equal(m.writes,1);
});
test('exact extracted async import: new blank, invalid newest, stale error and native chooser cancel supersede older read',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('cycle'))));let pa=h.select(a.file);
 h.event('new','click');assert(h.el('consent').open);assert.equal(h.f.state().proposal.next,c.blankRaw());let n=m.reads;a.resolve();await pa;assert.equal(m.reads,n);assert.equal(h.f.state().proposal.next,c.blankRaw());h.event('cancel','click');
 const old=h.defer(c.exportBytes(raw(e('cycle')))),invalid=h.defer(new Uint8Array([0xff]));pa=h.select(old.file);const pb=h.select(invalid.file);invalid.resolve();await pb;assert.equal(h.f.state().proposal,null);assert.equal(h.el('consent').open,false);const msg=h.el('replace-status').textContent;assert(msg);n=m.reads;old.reject();await pa;assert.equal(m.reads,n);assert.equal(h.el('replace-status').textContent,msg);
 const q=h.defer(c.exportBytes(raw(e('measure')))),pq=h.select(q.file);h.event('import','cancel');n=m.reads;q.resolve();await pq;assert.equal(m.reads,n);assert.equal(h.el('consent').open,false);assert.equal(m.writes,0)
});
test('exact extracted async file handler refuses own raw change, held/restored graphics and departure before consent',async()=>{
 for(const scenario of ['own','held','restore','depart','cancel']){
  const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('measure')))),p=h.select(a.file);
  if(scenario==='own')assert(m.x.dispatch(e('cycle')));else if(scenario==='held')m.x.lost();else if(scenario==='restore'){m.x.lost();assert(m.x.restored())}else if(scenario==='depart')h.f.leave();else h.f.invalidateImport();
  const n=m.reads,w=m.writes;a.resolve();await p;assert.equal(m.reads,n,scenario);assert.equal(m.writes,w,scenario);assert.equal(h.el('consent').open,false,scenario);assert.equal(h.f.state().proposal,null,scenario)
 }
});
test('exact extracted current corrupt file read requires explicit consent and preserves exact previous raw',async()=>{
 const bad='broken\u0000\ud800';const m=mock(bad);m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(null)),p=h.select(a.file);a.resolve();await p;
 assert.equal(m.stored,bad);assert.equal(m.writes,0);assert.equal(decodeUnits(m.x.forensic()),bad);assert(h.el('consent').open);h.event('affirm','click');assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,0);
});

test('exact extracted trusted chooser activation supersedes earlier pending read before a later cancel, without IO',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('cycle')))),pa=h.select(a.file);
 const prior=h.f.state(),n=m.reads,w=m.writes;
 h.event('import','click',{isTrusted:false});h.event('import','click',{target:h.el('new')});h.event('import','click',{currentTarget:h.el('new')});
 assert.equal(h.f.state().pendingRead,prior.pendingRead);assert.equal(h.f.state().importGeneration,prior.importGeneration);
 h.event('import','click',{detail:0});assert.equal(h.f.state().pendingRead,null);assert(h.f.state().importGeneration>prior.importGeneration);
 a.resolve();await pa;assert.equal(m.reads,n);assert.equal(m.writes,w);assert.equal(h.el('consent').open,false);assert.equal(h.f.state().proposal,null);
 h.event('import','cancel');h.event('affirm','click');assert.equal(m.reads,n);assert.equal(m.writes,w);assert.equal(h.el('consent').open,false);assert.equal(h.f.state().proposal,null);
 const b=h.defer(c.exportBytes(raw(e('measure'))));h.event('import','click');const pb=h.select(b.file);b.resolve();await pb;assert(h.el('consent').open);assert.equal(h.f.state().proposal.next,raw(e('measure')));h.event('affirm','click');assert.equal(m.stored,raw(e('measure')));assert.equal(m.writes,w+1);
});
test('exact trusted chooser cancel retires an obsolete proposal; rejected native identity does not alter it',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('cycle')))),pa=h.select(a.file);a.resolve();await pa;
 assert(h.el('consent').open);const p=h.f.state().proposal,g=h.f.state().importGeneration,n=m.reads,w=m.writes;
 h.event('import','cancel',{isTrusted:false});h.event('import','cancel',{target:h.el('new')});h.event('import','cancel',{currentTarget:h.el('new')});
 assert.equal(h.f.state().proposal,p);assert.equal(h.f.state().importGeneration,g);assert(h.el('consent').open);
 h.event('import','cancel');assert.equal(h.f.state().proposal,null);assert.equal(h.el('consent').open,false);h.event('affirm','click');assert.equal(m.reads,n);assert.equal(m.writes,w);assert.equal(m.x.confirmReplacement(p),false);assert.equal(m.writes,w);
});

test('responsive profile labels retain exact scientific data and allocate separate legible label gutters',()=>{
 const app=appSource();const code=sourceBlock(app,'function profileSvg(channel){','function renderState()');let children=[];
 const root={replaceChildren(...nodes){children=nodes}};
 const doc={createElementNS(ns,tag){assert.equal(ns,'http://www.w3.org/2000/svg');return {tag,a:{},textContent:'',setAttribute(k,v){this.a[k]=String(v)}}}};
 const colors={grid:'#80746a',ink:'#f3e9d2',accent:'#c19a61'};
 const fn=new Function('$','document','planes','colorSet',code+'\nreturn profileSvg')(()=>root,doc,planes,()=>colors);
 for(const channel of ['signal','background']){
  fn(channel);const rows=planes.centerLines(channel);assert.equal(children.length,channel==='signal'?18:15);
  let i=0;
  for(const [k,row]of rows.entries()){
   const y=15+k*80,base=y+51,left=88,right=581,min=row.coordinateUm[0],max=row.coordinateUm.at(-1),X=v=>left+(v-min)/(max-min)*(right-left),Y=v=>base-(v-.04)*48;
   const line=children[i++],axis=children[i++],curve=children[i++];assert.deepEqual(line.a,{x1:String(left),y1:String(base),x2:String(right),y2:String(base),stroke:colors.grid});
   assert.deepEqual([axis.tag,axis.a,axis.textContent],['text',{x:'7',y:String(y+24)},row.axis+' µm']);
   assert.deepEqual(curve.a,{points:row.values.map((v,n)=>X(row.coordinateUm[n])+','+Y(v)).join(' '),fill:'none',stroke:colors.ink,'stroke-width':'1.5'});
   if(row.width.crossingsUm){const [a,b]=row.width.crossingsUm,mark=children[i++];assert.deepEqual(mark.a,{x1:String(X(a)),x2:String(X(b)),y1:String(Y(.54)),y2:String(Y(.54)),stroke:colors.accent,'stroke-width':'2'})}
   const start=children[i++],end=children[i++];assert.deepEqual([start.a,start.textContent],[{x:String(left),y:String(base+23)},min.toFixed(2)]);assert.deepEqual([end.a,end.textContent],[{x:String(right),y:String(base+23),'text-anchor':'end'},max.toFixed(2)]);
   assert(left-7>=81&&base+23<=249&&260-(base+23)>=11);
  }assert.equal(i,children.length);
 }
 const css=read(new URL('../public/equipment-prototypes/12-03/current/station.css',import.meta.url),'utf8'),html=read(new URL('../public/equipment-prototypes/12-03/current/index.html',import.meta.url),'utf8');
 assert(css.includes('#profiles{aspect-ratio:600/260}#profiles text{fill:var(--ink);font:700 18px BTS Gothic,sans-serif}#scope-footer{font-size:18px;font-weight:700}@media(max-width:600px){#profiles text{font-size:30px}}'));
 assert(html.includes('id="profiles" viewBox="0 0 600 260"'));assert(!html.includes('id="profiles" viewBox="0 0 600 250"'));
});
