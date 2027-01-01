import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {PINS,MODEL,views,fit,pickVisible,createPhysical} from '../src/lib/equipment/03-03/physical-detail.mjs';
import {loadSources,geometryRows} from '../scripts/equipment-models/03-03/source-geometry.mjs';
const {direct,history,images,physical:m}=await loadSources(),state={door:0,latch:0,stage:0,shutter:0,pressed:null};
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e, a+' != '+b);
const v=a=>new T.Vector3(...a),mesh=n=>{const o=m.root.getObjectByName(n);assert(o,n);return o};
const bounds=o=>new T.Box3().setFromObject(o);
function ray(o,from,dir){return new T.Raycaster(v(from),v(dir)).intersectObject(o,true)}
test('Exact original donor and installed archive remain separately pinned and parsed',()=>{assert.equal(images.length,2);assert.equal(direct.getObjectByName('sample_wafer').scale.x,.1);assert.equal(geometryRows(direct).length,159);assert.equal(geometryRows(history).length,229);assert.equal(geometryRows(m.root).length,m.metrics().meshes);assert(m.metrics().triangles>80000);assert.equal(m.metrics().measured,false);assert.equal(new Set(m.parts.map(o=>o.name)).size,m.parts.length);assert(m.parts.every(o=>m.owners.has(o)));});
test('Actual D chamber opening and flange, top/floor heights and no solid fake front wall',()=>{m.apply(state);const c=MODEL.chamberX;const side=mesh('Curved wall segment 2');assert(bounds(side).max.y>1.50);assert.equal(ray(mesh('Front closure flange '+c+':1.515'),[c,1.2,.6],[0,0,-1]).length,0);assert(ray(mesh('Chamber floor plate'),[c,1.3,.05],[0,-1,0]).length>0);assert(ray(mesh('Chamber roof plate'),[c,1.7,.05],[0,-1,0]).length>0);const outer=bounds(mesh('Plinth with eased steel rim'));near(outer.max.x-outer.min.x,MODEL.width);near(outer.max.z-outer.min.z,MODEL.depth)});
test('Observed viewport and two closure bodies have true apertures, not white painted shapes',()=>{m.apply(state);const x=MODEL.doorPivot[0]+.272,y=MODEL.doorPivot[1]+.001;for(const n of ['Enclosure door shell with sight aperture','Opaque observed viewport plate','Small steel viewport frame','Inner aluminum vacuum closure'])assert.equal(ray(mesh(n),[x,y,.8],[0,0,-1]).length,0,n);assert(ray(mesh('Viewport glass pane'),[x,y,.8],[0,0,-1]).length>0);assert(ray(mesh('Inner viewing pane'),[x,y,.8],[0,0,-1]).length>0);near(bounds(mesh('Inner representative seal 0.295:-0.337')).min.z,.2755,1e-5)});
test('Attached moving door clears cabinet right divider and left side during full inferred sweep',()=>{const p=m.pivot;for(let i=0;i<=64;i++){m.apply({...state,latch:1,door:i/64});p.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let j=0;j<a.count;j++){const q=new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);assert(q.x<-.005,o.name+' enters right console');if(q.x<-.59)assert(q.z>.43,o.name+' penetrates left side');assert(q.y<1.805&&q.y>.74,o.name+' strikes header or lower band')}})}m.apply(state)});
test('Exact original sample geometry clone and actual backing/retention tangent, same body under rotation',()=>{m.apply(state);const source=direct.getObjectByName('sample_wafer'),b=bounds(m.wafer);assert.deepEqual(m.wafer.scale.toArray(),source.scale.toArray());assert.deepEqual(Array.from(m.wafer.geometry.attributes.position.array),Array.from(source.geometry.attributes.position.array));assert.notEqual(m.wafer.geometry,source.geometry);near(b.max.x-b.min.x,.1);near(bounds(mesh('Inferred wafer backing face')).min.y,b.max.y,1e-6);const id=m.wafer.uuid;for(const a of [0,.3,1.2,Math.PI*2]){m.apply({...state,stage:a,door:1,latch:1});assert.equal(m.wafer.uuid,id);assert.equal(m.wafer.parent,m.stage);near(bounds(m.wafer).max.y,b.max.y);assert.equal(source.parent.name,'stage_pivot')}m.apply(state)});
test('Dry shutter sweep is continuously separated by Y from targets and stage, and stays inside mouth',()=>{for(let i=0;i<=40;i++){m.apply({...state,door:1,latch:1,shutter:i/40});const b=bounds(m.flap);assert(b.min.y>1.11&&b.max.y<1.40&&b.max.z<MODEL.chamberFront&&b.min.x>MODEL.chamberX-.178&&b.max.x<MODEL.chamberX+.178)}m.apply(state)});
test('Each physical action owns exact visible source mesh; keyboard and red relief move but no output',()=>{m.apply(state);const keys=m.parts.filter(o=>o.userData.action?.startsWith('key-'));assert.equal(keys.length,70);const first=keys[0],old=first.position.y;m.apply({...state,pressed:first.userData.action});assert(first.position.y<old);m.apply(state);near(first.position.y,old);const stop=mesh('Inert red relief'),z=stop.position.z;m.apply({...state,pressed:'stop'});assert(stop.position.z<z);m.apply(state);near(stop.position.z,z);assert.throws(()=>m.apply({...state,door:1.1}));assert.throws(()=>m.apply({...state,pressed:'unknown'}))});
test('Native-style actual orthographic source rays identify visible owners in matched named views',()=>{let count=0;for(const [view,owner] of [['front','viewport'],['controls','controls'],['latch','latch'],['rear','service'],['chamber','chamber'],['platen','stage'],['targets','target']]){m.apply({...state,door:view==='chamber'||view==='platen'||view==='targets'?1:0,latch:view==='chamber'||view==='platen'||view==='targets'?1:0});const c=new T.OrthographicCamera(-1,1,1,-1,.01,30);fit(c,view,1.2);let hit=null;for(let y=-.8;y<=.8&&!hit;y+=.08)for(let x=-.8;x<=.8&&!hit;x+=.08){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x,y),c);const q=pickVisible(r,m.root);if(q&&m.owners.get(q.object)===owner)hit=q}assert(hit,view+' '+owner);count++}assert.equal(count,7);m.apply(state)});
test('Source client uses current-frame scroll guard and trusted exact source gesture, no storage or process invocation',()=>{const s=readFileSync('src/lib/equipment/03-03/physical-client.mjs','utf8');for(const q of ['!lastFrame','motion||cv.width!==v.w','currentFrame()','gesture=createGesture','guardCanvasPointers(cv)','e.isTrusted','webglcontextlost','webglcontextrestored','crypto.subtle.digest','document.fonts.load','pickVisible(ray,active)'])assert(s.includes(q),q);assert(!/localStorage|sessionStorage|navigator\.locks|calculate\(|defaultRecipe\(/.test(s));const original=readFileSync('src/lib/equipment/03-03/solver.mjs');assert.equal(createHash('sha256').update(original).digest('hex'),'e4c3671ee8ed1c28b9ef6bb079ec8d6431265c356485ba6abc9d371c3d95658f')});

test('Actual source current-frame refresh admits translated CSS canvas, rejects stale size and held translation',async()=>{
 const s=readFileSync('src/lib/equipment/03-03/physical-client.mjs','utf8'),slice=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
 const viewport=slice('function viewport(){','const same='),same=slice('const same=','function hide()'),current=slice('function currentFrame(){','function go(');
 const doc={hidden:false},box={x:7,y:12,width:300,height:460},cv={isConnected:true,ownerDocument:doc,getRootNode:()=>doc,width:300,height:460,getBoundingClientRect:()=>box};let gl=false;
 const renderer={domElement:cv,getContext:()=>({isContextLost:()=>gl})};const camera={updateMatrixWorld(){},matrixWorld:new T.Matrix4(),projectionMatrix:new T.Matrix4()};
 const q=new Function('document','cv','renderer','camera','devicePixelRatio',viewport+same+current+'let departed=false,lost=false,active={uuid:"source"},lastFrame=null,motion=null,asset="physical",view="overview",serial=0,draws=0;function draw(){draws++;lastFrame=viewport();return !!lastFrame}return {viewport,witness,draws:()=>draws,set(k,v){if(k==="lastFrame")lastFrame=v;if(k==="lost")lost=v;if(k==="motion")motion=v}}')(doc,cv,renderer,camera,1);
 q.set('lastFrame',q.viewport());assert(q.witness());box.y-=32;assert.equal(q.witness().box.y,-20);assert.equal(q.draws(),1);box.width=301;assert.equal(q.witness(),null);box.width=300;gl=true;assert.equal(q.witness(),null);gl=false;q.set('motion',{});assert.equal(q.witness(),null);q.set('motion',null);
 const {createGesture}=await import('../src/lib/equipment/03-03/gesture.mjs'),oldD=globalThis.document,oldW=globalThis.window,win={document:doc};doc.defaultView=win;doc.elementFromPoint=()=>cv;globalThis.document=doc;globalThis.window=win;let actions=0;
 try{const g=createGesture(cv,q.witness,()=>actions++,()=>!!q.witness()),e=(buttons)=>({isTrusted:true,target:cv,isPrimary:true,button:0,buttons,pointerId:1,pointerType:'mouse',clientX:125,clientY:160});g.down(e(1));g.up(e(0));assert.equal(actions,1);g.down(e(1));box.y-=16;g.up(e(0));assert.equal(actions,1);g.down(e(1));g.up(e(0));assert.equal(actions,2)}finally{if(oldD===undefined)delete globalThis.document;else globalThis.document=oldD;if(oldW===undefined)delete globalThis.window;else globalThis.window=oldW}
});

// V2 source mechanical seats and joints. Append to original V1 test file.
test('Actual source cabinet chassis rails and chamber shelf/floor structural seats have exact mating surfaces',()=>{
 m.apply(state);const plinth=bounds(mesh('Plinth with eased steel rim'));
 for(const x of [-.585,.585]){const rail=bounds(mesh('Side lower bearing rail '+x)),side=bounds(mesh('Side cabinet '+x));near(rail.min.y,plinth.max.y);near(rail.max.y,side.min.y)}
 for(const [a,b]of [['Divider lower bearing rail','Central structural divider'],['Rear lower bearing rail','Rear panel chassis']]){const rail=bounds(mesh(a));near(rail.min.y,plinth.max.y);near(rail.max.y,bounds(mesh(b)).min.y)}
 const shelf=mesh('Chamber support shelf'),floor=mesh('Chamber floor plate'),s=bounds(shelf),f=bounds(floor);
 for(const x of [MODEL.chamberX-.10,MODEL.chamberX+.10]){const rail=mesh('Inferred chamber bearing rail '+x),b=bounds(rail);near(b.min.y,s.max.y);near(b.max.y,f.min.y);const q=ray(shelf,[x,.9,.095],[0,-1,0])[0].point;near(q.y,b.min.y);const z=ray(floor,[x,.85,.095],[0,1,0])[0].point;near(z.y,b.max.y)}
 const l=bounds(mesh('Left shelf chassis seat')),r=bounds(mesh('Right shelf chassis seat'));near(l.max.x,s.min.x);near(r.min.x,s.max.x);near(l.min.x,bounds(mesh('Side cabinet -0.585')).max.x);near(r.max.x,bounds(mesh('Central structural divider')).min.x);
});
test('Actual source platen hub connects exact shaft and flange, shutter mount spans chamber wall and bearing',()=>{
 m.apply(state);const flange=bounds(mesh('Platen flange')),hub=bounds(mesh('Inferred platen bearing hub')),shaft=bounds(mesh('Platen shaft'));near(hub.min.y,flange.max.y);near(hub.max.y,shaft.min.y);
 const b=bounds(mesh('Inferred shutter wall mounting bracket')),s=bounds(mesh('Shutter shaft')),collar=mesh('Inferred shutter fixed shaft bearing'),c=bounds(collar);near(b.max.x,s.min.x);assert(c.min.x<b.max.x&&c.max.x>s.min.x);
 const x=MODEL.chamberX-.139,z=.079;assert.equal(ray(collar,[x,1.15,z],[0,1,0]).length,0);assert(ray(collar,[x+.016,1.15,z],[0,1,0]).length>0);
 const walls=m.parts.filter(o=>o.name.startsWith('Curved wall segment'));const hits=new T.Raycaster(v([b.max.x,1.172,.079]),v([-1,0,0])).intersectObjects(walls);assert(hits.length);assert(Math.abs(hits[0].point.x-b.min.x)<.0015);
 for(let i=0;i<=40;i++){m.apply({...state,latch:1,door:1,shutter:i/40});assert(bounds(m.flap).min.y>b.max.y);const o=mesh('Inert shutter plate'),a=o.geometry.attributes.position;for(let j=0;j<a.count;j++){const q=new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);assert(Math.hypot(q.x-x,q.z-z)>=.013-1e-7)}}m.apply(state)
});
test('Connected inner closure standoffs and concentric hinge pin/bore clearance across actual 65 source poses',()=>{
 m.apply(state);const inner=bounds(mesh('Inner aluminum vacuum closure')),outer=bounds(mesh('Enclosure door shell with sight aperture'));
 for(const x of [.127,.462])for(const y of [-.305,.260]){const b=bounds(mesh('Inferred closure standoff '+x+':'+y));near(b.min.z,inner.max.z);near(b.max.z,outer.min.z)}
 for(const y of [-.36,.37]){const pin=mesh('Moving hinge pin '+y),moving=mesh('Moving hinge hollow knuckle '+y),worldY=MODEL.doorPivot[1]+y,x=MODEL.doorPivot[0],z=MODEL.doorPivot[2];
  for(const k of [-1,1]){const fixed=mesh('Fixed hinge hollow knuckle '+y+':'+k),b=bounds(fixed),mov=bounds(moving);near((b.min.x+b.max.x)/2,x);near((b.min.z+b.max.z)/2,z);assert.equal(ray(fixed,[x,worldY-.08,z],[0,1,0]).length,0);assert.equal(ray(fixed,[x+.0099,worldY-.08,z],[0,1,0]).length,0);assert(ray(fixed,[x+.016,worldY-.08,z],[0,1,0]).length>0);near(k===-1?mov.min.y-b.max.y:b.min.y-mov.max.y,.001)}
  for(let i=0;i<=64;i++){m.apply({...state,latch:1,door:i/64});const b=bounds(pin);const center=pin.getWorldPosition(new T.Vector3());near(center.x,x);near(center.z,z);const a=pin.geometry.attributes.position;for(let j=0;j<a.count;j++){const q=new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(pin.matrixWorld);assert(Math.hypot(q.x-x,q.z-z)<=.01000001)}assert.equal(ray(moving,[x,worldY-.08,z],[0,1,0]).length,0);assert.equal(ray(moving,[x+.0099,worldY-.08,z],[0,1,0]).length,0)}
  m.apply(state)
 }
});
test('Observed coil is seated to inert inferred exterior mounting plate and strain relief, no detached upper end',()=>{
 m.apply(state);const wall=bounds(mesh('Side cabinet 0.585')),plate=bounds(mesh('Inferred exterior jacket mounting plate')),strain=bounds(mesh('Inferred jacket passive strain relief')),upper=bounds(mesh('External passive jacket upper end')),curve=mesh('Inferred top jacket attached elbow').geometry.parameters.path;
 near(plate.min.x,wall.max.x);near(strain.min.x,plate.max.x);near(curve.getPoint(0).y,upper.max.y);near(curve.getPoint(1).x,strain.max.x);near(curve.getPoint(1).y,.944);near(curve.getPoint(1).z,.315);
});

test('Donor wafer backing and retaining clips are mechanically connected to same rotating platen, exact source plane retained',()=>{
 m.apply(state);const backing=bounds(mesh('Inferred wafer backing face')),boss=bounds(mesh('Inferred backing-to-flange boss')),flange=bounds(mesh('Platen flange')),ring=mesh('Platen underside annular recess'),rb=bounds(ring);near(boss.min.y,backing.max.y);near(boss.max.y,flange.min.y);
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3,s=mesh('Inferred platen clip seated stem '+i),b=bounds(s),clip=bounds(mesh('Inert platen retention clip '+i));near(b.min.y,clip.max.y);near(b.max.y,rb.min.y);const x=MODEL.chamberX+.057*Math.cos(a),z=.075+.057*Math.sin(a);near(ray(ring,[x,1.410,z],[0,1,0])[0].point.y,b.max.y);near(ray(mesh('Inert platen retention clip '+i),[x,1.420,z],[0,-1,0])[0].point.y,b.min.y);assert(Math.hypot(x-MODEL.chamberX,z-.075)-.0025>.05)}
 for(const n of ['Legacy model header','Manufacturer text header'])near(bounds(mesh(n)).min.z,bounds(mesh('Legacy header band')).max.z+.0001,1e-6);
});


test('Shutter fixed and moving concentric actual indexed bearings have clear bore and axial gap at all 41 preserved poses',()=>{
 const fixed=mesh('Inferred shutter fixed shaft bearing'),bracket=mesh('Inferred shutter wall mounting bracket'),shaft=mesh('Shutter shaft'),moving=mesh('Inferred shutter moving annular collar'),arm=mesh('Shutter arm'),plate=mesh('Inert shutter plate'),x=MODEL.chamberX-.139,z=.079;
 function inside(o,p){const prior=o.material.side;o.material.side=T.DoubleSide;try{const r=new T.Raycaster(p,new T.Vector3(.813,.331,.479).normalize()),hits=r.intersectObject(o,true);const ds=[];for(const h of hits)if(h.distance>1e-8&&!ds.some(d=>Math.abs(d-h.distance)<1e-8))ds.push(h.distance);return ds.length%2===1}finally{o.material.side=prior}}
 m.apply(state);near(bounds(fixed).min.y,bounds(shaft).min.y);near(bounds(fixed).max.y,bounds(bracket).max.y);near(bounds(fixed).max.y,1.178);near(bounds(moving).min.y-bounds(fixed).max.y,.001);
 for(let i=0;i<=40;i++){
  m.apply({...state,door:1,latch:1,shutter:i/40});near(m.flap.rotation.y,-.27*i/40);near(bounds(moving).min.y-bounds(fixed).max.y,.001);assert(bounds(arm).min.y>bounds(bracket).max.y);assert(bounds(arm).min.y>bounds(fixed).max.y);
  // Exact bore rays pass through both actual annuli at shaft radius; ring face is present beyond it.
  for(const ring of [fixed,moving]){assert.equal(ray(ring,[x,1.15,z],[0,1,0]).length,0);assert.equal(ray(ring,[x+.0129,1.15,z],[0,1,0]).length,0);assert(ray(ring,[x+.016,1.15,z],[0,1,0]).length>0)}
  const a=arm.geometry.attributes.position;for(let j=0;j<a.count;j++){const q=new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(arm.matrixWorld);assert(Math.hypot(q.x-x,q.z-z)>=.016-1e-8)}
  // Former V2 overlap witnesses: r=.006 is shaft only, r=.017 belongs solely
  // to the attached moving collar+arm (intentional structural joint).
  const shaftPoint=m.flap.localToWorld(v([.006,0,0])),mountPoint=m.flap.localToWorld(v([.017,0,0]));
  assert(inside(shaft,shaftPoint)&&!inside(arm,shaftPoint)&&!inside(moving,shaftPoint));
  assert(inside(arm,mountPoint)&&inside(moving,mountPoint)&&!inside(fixed,mountPoint)&&!inside(bracket,mountPoint)&&!inside(shaft,mountPoint));
  assert.equal(plate.parent,m.flap)
 }
 m.apply(state)
});
