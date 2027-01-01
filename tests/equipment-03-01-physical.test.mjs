import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makePhysical,PHYSICAL_VIEWS} from '../src/lib/equipment/03-01/physical-detail.mjs';
const p=makePhysical(T);
function triangles(mesh){
 const attr=mesh.geometry.attributes.position,idx=mesh.geometry.index,number=idx?.count??attr.count,t=[];
 for(let i=0;i<number;i+=3){const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(attr,idx?idx.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld));
  const box=new T.Box3().setFromPoints(v);t.push({v,box})}return t
}
const ray=new T.Ray(),dir=new T.Vector3(),point=new T.Vector3();
function edge(a,b,t){
 dir.copy(b).sub(a);const length=dir.length();if(length<1e-12)return false;
 ray.set(a,dir.divideScalar(length));const h=ray.intersectTriangle(...t,false,point);return !!h&&h.distanceTo(a)<=length+1e-9
}
function triHit(a,b){if(!a.box.intersectsBox(b.box))return false;for(let j=0;j<3;j++)if(edge(a.v[j],a.v[(j+1)%3],b.v)||edge(b.v[j],b.v[(j+1)%3],a.v))return true;return false}
function inside(v,faces){
 const d=new T.Vector3(.874391,.357913,.327811).normalize();ray.set(v,d);let hits=[];
 for(const q of faces){const h=ray.intersectTriangle(...q.v,false,point);if(h){const s=h.distanceTo(v);if(s>1e-8&&!hits.some(x=>Math.abs(x-s)<1e-7))hits.push(s)}}return hits.length%2===1
}
function contact(a,b,at=triangles(a),bt=triangles(b)){
 const aa=new T.Box3().setFromObject(a),bb=new T.Box3().setFromObject(b);if(!aa.intersectsBox(bb))return false;
 const intersection=aa.clone().intersect(bb),as=at.filter(t=>t.box.intersectsBox(intersection)),bs=bt.filter(t=>t.box.intersectsBox(intersection));
 for(const t of as)for(const u of bs)if(triHit(t,u))return true;
 // Nested decorative relief can overlap without exposing an intersecting surface.
 return (aa.containsPoint(bt[0].v[0])&&inside(bt[0].v[0],at))||(bb.containsPoint(at[0].v[0])&&inside(at[0].v[0],bt))
}
test('exact physical model topology, unique source-owned part IDs and source views',()=>{
 p.setOpen(false);assert(p.all.length>400);assert(p.all.every(x=>x.isMesh&&x.geometry.attributes.position.count>0));
 assert.equal(new Set(p.all.map(x=>x.uuid)).size,p.all.length);assert.equal(p.seats.length,6);assert.equal(p.seats.map(x=>x.userData.holder).join(','),'1,2,3,4,5,6');
 assert.equal(Object.keys(PHYSICAL_VIEWS).length,9);
 for(const x of p.all)assert.equal(p.action(x),x.parent===p.hinge||x.parent===p.lid?'documentary-cover':null);
});
test('actual source mesh contacts for mounted fronts, rack, chamber and holder',()=>{
 p.setOpen(false);const fails=[];
 for(const [a,b] of p.contacts)if(!contact(a,b))fails.push(a.name+' -> '+b.name);
 assert.deepEqual(fails,[]);assert(contact(p.shell,p.gasket));const linked=new Set(p.contacts.flat());assert.deepEqual(p.all.filter(x=>!linked.has(x)).map(x=>x.name),[]);
});
test('hinge moves the same shell, six discs and attached opaque boss; exact pose restore',()=>{
 p.setOpen(false);let q=p.all.map(x=>({uuid:x.uuid,m:x.matrixWorld.elements.slice()}));let parent=p.lid.parent;let move=p.all.filter(x=>x.parent===p.lid||x.parent===p.hinge),fixed=p.all.filter(x=>x.parent===p.fixed);
 p.setOpen(true);assert.equal(p.lid.parent,parent);for(const x of fixed)assert.deepEqual(x.matrixWorld.elements,q.find(v=>v.uuid===x.uuid).m);
 for(const x of move)assert.notDeepEqual(x.matrixWorld.elements,q.find(v=>v.uuid===x.uuid).m);
 p.setOpen(false);for(const [i,x] of p.all.entries()){assert.equal(x.uuid,q[i].uuid);assert.deepEqual(x.matrixWorld.elements,q[i].m)}assert.throws(()=>p.setProgress(NaN));assert.throws(()=>p.setProgress(1.01));
});
test('hollow shell lower opening distinct from six fitted passive discs',()=>{
 p.setOpen(false);const faces=triangles(p.shell);assert(!inside(new T.Vector3(.34,1.00,-.07),faces));assert(inside(new T.Vector3(.34+.240,.99,-.07),faces));
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){assert(p.seats[i].position.distanceTo(p.seats[j].position)>.102);assert(!contact(p.seats[i],p.seats[j]))}
});
test('indexed moving surfaces clear stationary mesh through bounded documentary sweep',()=>{
 const moving=p.all.filter(x=>x.parent===p.lid||x.parent===p.hinge),fixed=p.all.filter(x=>x.parent===p.fixed);
 const stationary=fixed.map(x=>({x,box:new T.Box3().setFromObject(x),faces:triangles(x)}));let checked=0;const blocked=new Set();
 // Exact closed gasket and mechanical axis contacts are intentionally named.
 const mate=(x,y,t)=>(y===p.gasket&&t===0&&/chamber lower bright rim|Hollow polished/.test(x.name));
 for(let j=0;j<=368;j++){
  const t=j/368;p.setProgress(t);
  for(const x of moving){const b=new T.Box3().setFromObject(x);let fs=null;
   for(const s of stationary){if(mate(x,s.x,t)||!b.intersectsBox(s.box))continue;checked++;fs??=triangles(x);
    if(contact(x,s.x,fs,s.faces))blocked.add(j+' '+x.name+' / '+s.x.name)
   }
  }
 }
 p.setOpen(false);assert(checked>0);assert.deepEqual([...blocked],[]);
});
test('raw physical source shell ray is actionable, front port and rack are passive',()=>{
 p.setOpen(false);const hit=(a,b)=>{const x=new T.Raycaster(new T.Vector3(...a),new T.Vector3(...b).sub(new T.Vector3(...a)).normalize());return x.intersectObject(p.root,true)[0]?.object};
 const housing=hit([.34,1.6,.9],[.34,1.28,-.07]);assert(housing);assert.equal(p.action(housing),'documentary-cover');
 const port=hit([.435,.626,2],[.435,.626,.376]);assert(port);assert.equal(p.action(port),null);assert(/Opaque inner face/.test(port.name));
 const rack=hit([-.458,1.565,2],[-.458,1.565,.265]);assert(rack);assert.equal(p.action(rack),null);assert(/red round inactive cap/.test(rack.name));
});
test('independent rack and cabinet are separate rigid solids and both seat on floor',()=>{
 p.setOpen(false);const rack=new T.Box3(),bench=new T.Box3();for(const x of p.rackParts)rack.union(new T.Box3().setFromObject(x));for(const x of p.all.filter(x=>!p.rackParts.includes(x)))bench.union(new T.Box3().setFromObject(x));assert(bench.min.x-rack.max.x>.008);assert(Math.abs(rack.min.y)<1e-7);assert(Math.abs(bench.min.y)<1e-7);
});
test('whole source-view camera keeps complete documentary silhouette fitted at narrow and desktop widths',()=>{
 for(const open of [false,true]){p.setOpen(open);for(const w of [255,325,706,1280])for(const name of ['physical-overview','physical-front','physical-side','physical-rear']){
  const v=PHYSICAL_VIEWS[name],ratio=w/460,h=v.span*Math.max(1,1/ratio),ww=h*ratio,c=new T.OrthographicCamera(-ww/2,ww/2,h/2,-h/2,.01,20);c.position.fromArray(v.p);c.lookAt(new T.Vector3(...v.t));c.updateMatrixWorld(true);
  for(const o of p.all){const attr=o.geometry.attributes.position;for(let j=0;j<attr.count;j++){const x=new T.Vector3().fromBufferAttribute(attr,j).applyMatrix4(o.matrixWorld).project(c);assert(Math.abs(x.x)<1&&Math.abs(x.y)<1,name+' '+w+' '+o.name)}}
 }}p.setOpen(false);
});
test('actual documentary client witnesses reject held, retired, unknown and stale pixel geometry',async()=>{
 const fs=await import('node:fs/promises'),s=await fs.readFile(new URL('../src/lib/equipment/03-01/physical-client.mjs',import.meta.url),'utf8');
 const get=(start,end)=>s.slice(s.indexOf(start),s.indexOf(end));
 const viewport=get('function viewport(){','const same='),same=get('const same=','function controls('),witness=get('function currentFrame(){','function go(');
 const doc={hidden:false},box={x:10,y:20,width:255,height:460};
 const cv={ownerDocument:doc,getRootNode:()=>doc,isConnected:true,getBoundingClientRect:()=>box,width:255,height:460};
 const camera={updateMatrixWorld(){},matrixWorld:new T.Matrix4(),projectionMatrix:new T.Matrix4()};
 let gl=false;const renderer={domElement:cv,getContext:()=>({isContextLost:()=>gl})};
 const q=new Function('document','cv','renderer','camera','devicePixelRatio',viewport+same+witness+
  'let departed=false,lost=false,active={uuid:"exact"},lastFrame=null,pose=null,asset="physical",view="physical-overview",serial=0,draws=0,drawAllowed=true;function draw(){draws++;if(!drawAllowed)return false;lastFrame=viewport();return !!lastFrame}return {viewport,witness,draws:()=>draws,set(k,v){if(k==="departed")departed=v;if(k==="lost")lost=v;if(k==="active")active=v;if(k==="lastFrame")lastFrame=v;if(k==="pose")pose=v;if(k==="drawAllowed")drawAllowed=v}}')(doc,cv,renderer,camera,1);
 const exact=q.viewport();assert(exact);q.set('lastFrame',exact);assert(q.witness());
 for(const [key,val,restore] of [['departed',true,false],['lost',true,false],['active',null,{uuid:'exact'}],['pose',{},null]]){q.set(key,val);assert.equal(q.witness(),null);q.set(key,restore);assert(q.witness())}
 gl=true;assert.equal(q.witness(),null);gl=false;doc.hidden=true;assert.equal(q.witness(),null);doc.hidden=false;
 box.width=.1;assert.equal(q.viewport(),null);box.width=256;assert.equal(q.witness(),null);box.width=255;cv.width=254;assert.equal(q.witness(),null);
 cv.width=255;box.x=31;box.y=-210;assert.deepEqual(q.witness().box,{x:31,y:-210,width:255,height:460});assert.equal(q.draws(),1);
 box.y=-211;q.set('drawAllowed',false);assert.equal(q.witness(),null);assert.equal(q.draws(),2);q.set('drawAllowed',true);
 assert.equal(q.witness().box.y,-211);assert.equal(q.draws(),3);assert(q.witness());assert.equal(q.draws(),3);
 const {createGesture}=await import('../src/lib/equipment/03-01/gesture.mjs');
 const oldDocument=globalThis.document,oldWindow=globalThis.window,win={document:doc};doc.defaultView=win;doc.elementFromPoint=()=>cv;
 globalThis.document=doc;globalThis.window=win;
 try{
  // Pinned actual source owner ray, from the source chamber camera and real indexed model.
  p.setOpen(false);const c=PHYSICAL_VIEWS['physical-chamber'],ratio=255/460,h=c.span*Math.max(1,1/ratio),w=h*ratio;
  const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,20);cam.position.fromArray(c.p);cam.lookAt(new T.Vector3(...c.t));cam.updateMatrixWorld(true);
  let actions=0,hit=null;const ray=new T.Raycaster();
  const gesture=createGesture(cv,q.witness,(e,v)=>{ray.setFromCamera(new T.Vector2((e.clientX-v.box.x)/v.box.width*2-1,1-(e.clientY-v.box.y)/v.box.height*2),cam);hit=ray.intersectObject(p.root,true)[0]?.object;actions++},()=>!!q.witness());
  const event=(buttons,x=127,y=263)=>({isTrusted:true,target:cv,isPrimary:true,button:0,buttons,pointerId:7,pointerType:'mouse',clientX:box.x+x,clientY:box.y+y});
  gesture.down(event(1));gesture.up(event(0));assert.equal(actions,1);assert.equal(p.action(hit),'documentary-cover');
  gesture.down(event(1));const old=event(0);box.y-=2;gesture.up(old);assert.equal(actions,1);
  gesture.down(event(1));gesture.up(event(0));assert.equal(actions,2);assert.equal(p.action(hit),'documentary-cover');
  gesture.down(event(1));box.width=256;gesture.up(event(0));assert.equal(actions,2);box.width=255;cv.width=255;
  gesture.down(event(1));gl=true;gesture.up(event(0));assert.equal(actions,2);gl=false;
 }finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow}
 assert.match(s,/webglcontextlost[\s\S]*?\},true\)/);assert.match(s,/webglcontextrestored[\s\S]*?setTimeout\(/);assert.match(s,/function reject\(e\)\{e.stopImmediatePropagation/);
 assert(!/localStorage|sessionStorage|navigator\.locks|getItem\(|setItem\(/.test(s));
});

test('full exact guarded rack macro includes red cap and both frame ends; source guard remains clear-looking and passive',()=>{
 p.setOpen(false);const q=PHYSICAL_VIEWS['physical-rack-detail'],guard=p.all.filter(x=>x.name.includes('Clear-looking guard')||x.name.includes('Stationary clear-looking guard')||x.name==='Upper red round inactive cap'||x.name==='Upper red round control motif fixed bezel'||x.name==='Upper separate blank module field');
 assert(guard.length>=10);const plate=guard.find(x=>x.name==='Stationary clear-looking guard plate');assert(plate.material.transparent&&plate.material.opacity===.045&&!plate.material.depthWrite&&plate.material.color.getHex()===0x34443f);assert.equal(p.action(plate),null);
 for(const w of [255,325,706,1280]){const r=w/460,h=q.span*Math.max(1,1/r),ww=h*r,c=new T.OrthographicCamera(-ww/2,ww/2,h/2,-h/2,.01,20);c.position.fromArray(q.p);c.lookAt(new T.Vector3(...q.t));c.updateMatrixWorld(true);for(const x of guard){let a=x.geometry.attributes.position;for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(x.matrixWorld).project(c);assert(Math.abs(v.x)<.97&&Math.abs(v.y)<.97,x.name+' '+w)}}}
});
