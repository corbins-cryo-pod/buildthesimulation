import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as S from '../src/lib/equipment/07-15/tracer.mjs';
import * as D from '../src/lib/equipment/07-15/documentary.mjs';
import {sectorPosition,deskFov,deskViews,plaqueRasterSize,plaqueRegions,fitPlaqueLine} from '../src/lib/equipment/07-15/tracer-rig.mjs';
import {pickFrontmost,createGesture} from '../src/lib/equipment/07-15/gesture.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=p=>readFileSync(new URL('../'+p,import.meta.url));
const direct=load('public/equipment/07-15/synthecon-rccs4d.glb'),history=load('public/simulations/crystal-palace/working-models/07-15.glb.gz');
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
test('Immutable original direct and installed archive exact bytes, full raw index associations, passive historical source',async()=>{
 assert.equal(direct.length,49656);assert.equal(history.length,45390);
 assert.equal(sha(direct),'988dd1bf4eac0d08d4b35e8390b4ff1f08c5c5979458ba14a4c99c92cd0986ee');
 assert.equal(sha(history),'36917455f58c8496f3093feaeac798530373778c912cdf605cacb5857fbd685e');
 for(const [asset,b,roster] of [['direct',direct,D.directNodes],['history',gunzipSync(history),D.installedNodes]]){
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))),g=await parse(b),nodes=D.resolveNodes(g,asset);
  assert.deepEqual(j.nodes.map(x=>x.name),roster);assert.equal(nodes.size,roster.length);assert.equal(j.animations,undefined);let triangles=0;g.scene.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});assert.equal(triangles,asset==='direct'?616:4675);
  const bbox=new T.Box3().setFromObject(g.scene),bounds=asset==='direct'?D.directBounds.whole:D.historicalBounds;
  for(let i=0;i<3;i++){assert.ok(Math.abs(bbox.min.getComponent(i)-bounds[0][i])<1e-7);assert.ok(Math.abs(bbox.max.getComponent(i)-bounds[1][i])<1e-7)}
  if(asset==='direct'){
   const owners=D.documentaryOwners(nodes);assert.deepEqual(new Set(owners.values()),new Set(['view','select:rectangle','select:notched','select:flat']));
   const ray=new T.Raycaster();for(const i of [6,7,8]){const p=new T.Box3().setFromObject(nodes.get(i)).getCenter(new T.Vector3());ray.set(new T.Vector3(p.x,3,p.z),new T.Vector3(0,-1,0));assert.equal(pickFrontmost(ray.intersectObject(g.scene,true),owners),j.nodes[i].extras.action)}
   const p=new T.Box3().setFromObject(nodes.get(0)).getCenter(new T.Vector3());ray.set(new T.Vector3(p.x,3,p.z),new T.Vector3(0,-1,0));assert.equal(pickFrontmost(ray.intersectObject(g.scene,true),owners),null)
  }else assert.ok(j.nodes.every(x=>!x.extras?.action))
 }
});
test('All documentary and tracer presets frame exact declared envelope at narrow and wide aspects',()=>{
 const check=(cam,b)=>{cam.updateMatrixWorld(true);for(const x of [b[0][0],b[1][0]])for(const y of [b[0][1],b[1][1]])for(const z of [b[0][2],b[1][2]]){const p=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(p.x)<=.88000001&&Math.abs(p.y)<=.88000001)}};
 for(const [asset,views,bounds] of [['direct',D.directViews,D.directBounds],['history',D.historyViews,null]])for(const name of Object.keys(views))for(const aspect of [.35,.6,1,2.5]){
  const p=D.viewPlan(asset,name,aspect),c=new T.PerspectiveCamera(p.fov,aspect,.002,15);c.position.set(...p.position);c.lookAt(...p.target);check(c,bounds?.[name]??D.historicalBounds)
 }
 for(const [name,[p,t]]of Object.entries(deskViews))for(const aspect of [.35,.6,1,2.5]){const c=new T.PerspectiveCamera(deskFov(name,aspect),aspect,.01,8);c.position.set(...p);c.lookAt(...t);check(c,[[-.53,0,-.53],[.53,.30,.53]])}
 for(const v of [0,-1,NaN,Infinity]){assert.equal(D.viewPlan('direct','whole',v),null);assert.equal(deskFov('plan',v),null)}
 assert.equal(D.viewPlan('history','chart',1),null);assert.throws(()=>sectorPosition('bad'));
});
test('Exact independent integer walk: all 208 states, every step conservative and both rule histories equal independently enumerated weights',()=>{
 for(const seed of S.sectors)for(const rule of S.rules)for(let step=0;step<=S.maxStep;step++){
  const s={...S.initial(),seed,rule,step},r=S.solve(s);
  const independent=(type)=>{let a=Array(8).fill(0n);a[S.sectors.indexOf(seed)]=1n;let denom=1n;const out=[a.map(Number)];for(let k=0;k<step;k++){
    const b=Array(8).fill(0n);for(let i=0;i<8;i++){if(type==='carry')b[(i+1)%8]+=a[i];else{b[i]+=a[i];b[(i+1)%8]+=2n*a[i];b[(i+2)%8]+=a[i]}}
    a=b;if(type==='share')denom*=4n;assert.equal(a.reduce((x,y)=>x+y,0n),denom);out.push(a.map(x=>Number(x)/Number(denom)))
   }return out};
  assert.deepEqual(r.active,independent(rule));assert.deepEqual(r.reference,independent(r.other));assert.equal(r.total,1);assert.equal(r.comparisonTotal,1);assert.equal(r.rows.reduce((x,y)=>x+y.weight,0),1);
  assert.deepEqual(S.decodeBytes(new TextEncoder().encode(S.encode(s))),s);assert.equal(r.measured,false);assert.equal(r.prediction,false);assert.equal(r.calibrated,false);
 }
});
test('Strict portable graph schema, bounds, deterministic revision and rejection',()=>{
 const s=S.initial();for(const x of [{...s,seed:['S1']},{...s,rule:['carry']},{...s,step:'1'},{...s,step:13},{...s,step:-1},{...s,step:NaN},{...s,revision:true},{...s,revision:-1},{...s,extra:1},Object.create(s)])assert.throws(()=>S.validate(x));
 let n=s;for(let i=0;i<12;i++)n=S.transition(n,'step');assert.equal(n.step,12);assert.throws(()=>S.transition(n,'step'));assert.equal(S.transition(n,'seed','S8').step,0);assert.equal(S.transition(n,'rule','share').step,0);assert.equal(S.transition(n,'reset').revision,13);assert.throws(()=>S.transition(s,'reset','extra'));assert.throws(()=>S.transition(s,'step','extra'));assert.throws(()=>S.transition(s,'bad'));
 assert.throws(()=>S.transition({...s,revision:Number.MAX_SAFE_INTEGER},'reset'));for(const x of [S.encode(s)+'\n','\ufeff'+S.encode(s),JSON.stringify(S.report(s))])assert.throws(()=>S.decodeBytes(new TextEncoder().encode(x)));assert.throws(()=>S.decodeBytes(new Uint8Array([255])));
 assert.equal(S.encode(s),S.encode(S.initial()));assert.equal(S.report(n).total,1);
});
test('Actual authored ring mesh/ray: each numbered sector and each trusted graph operation maps source owner; geometry follows exact fractions',()=>{
 const source=load('src/lib/equipment/07-15/tracer-rig.mjs').toString().replace(/^import .*;$/gm,'').replace(/export /g,'');
 const canvas={width:800,height:600,getBoundingClientRect:()=>({x:0,y:0,width:800,height:600})};let scene,cam,fire,action,witness;
 class Renderer{constructor(){this.ratio=1}getContext(){return{isContextLost:()=>false}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,h){canvas.width=Math.floor(w*this.ratio);canvas.height=Math.floor(h*this.ratio)}setClearColor(){}render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}dispose(){}}
 class Controls{constructor(c){this.cam=c;this.target=new T.Vector3()}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const doc={documentElement:{dataset:{}},createElement:()=>({getContext:()=>new Proxy({font:'bold 42px Twentieth Century',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*n*.58,actualBoundingBoxAscent:n*.72,actualBoundingBoxDescent:n*.06}}},{get:(o,k)=>k in o?o[k]:()=>{}})})};
 const build=new Function('T','OrbitControls','sectors','rules','targets','maxStep','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver',source+'\nreturn createRig')({...T,WebGLRenderer:Renderer},Controls,S.sectors,S.rules,S.targets,S.maxStep,(_c,w,f)=>{witness=w;fire=f;return{clear(){},install(){},dispose(){}}},pickFrontmost,()=>()=>{},(c,_e,clear)=>({retire:clear,dispose(){c.dispose()}}),doc,{devicePixelRatio:1},class{observe(){}disconnect(){}},class{observe(){}disconnect(){}});
 const rig=build(canvas,(...a)=>action=a,()=>true,()=>true),initial=S.initial();rig.update(initial,S.solve(initial));rig.setView('plan');
 const check=(name,w,d)=>{const o=scene.getObjectByName(name),c=o.material.map.image;assert.deepEqual([c.width,c.height],plaqueRasterSize(w,d),name);assert.deepEqual([o.geometry.parameters.width,o.geometry.parameters.height],[w,d],name);assert.equal(o.material.toneMapped,false);return new T.Box3().setFromObject(o)};
 const base=new T.Box3().setFromObject(scene.getObjectByName('Fictional closed ring base')),title=check('Tray identity',.92,.056),legend=check('Active legend',.92,.056);
 for(const t of [title,legend])assert.ok(t.min.x>=base.min.x&&t.max.x<=base.max.x&&t.min.z>=base.min.z&&t.max.z<=base.max.z);
 for(const id of S.sectors){const b=check('Sector identifier '+id,.095,.040);assert.ok(title.max.z+.0049<b.min.z&&legend.min.z-.0049>b.max.z,id);}
 for(const id of S.rules)check('Rule label '+id,.19,.065);check('Advance step key',.42,.065);
 const passive=name=>{const o=scene.getObjectByName(name),p=new T.Box3().setFromObject(o).getCenter(new T.Vector3()),q=p.project(cam),w=witness();action=null;fire({clientX:(q.x+1)*w.box.width/2,clientY:(1-q.y)*w.box.height/2},w);assert.equal(action,null,name)};passive('Tray identity');passive('Active legend');
 const tap=(name,target)=>{const o=scene.getObjectByName(name),p=new T.Box3().setFromObject(o).getCenter(new T.Vector3()),q=p.project(cam),w=witness();fire({clientX:(q.x+1)*w.box.width/2,clientY:(1-q.y)*w.box.height/2},w);assert.deepEqual(action,target,name);action=null};
 for(const id of S.sectors)tap('Sector identifier '+id,['seed',id]);tap('Rule label carry',['rule','carry']);tap('Rule label share',['rule','share']);tap('Advance step key',['step']);
 const s=S.transition(S.transition(initial,'rule','share'),'step'),result=S.solve(s);rig.update(s,result);
 for(const row of result.rows){const p=sectorPosition(row.id);assert.ok(scene.getObjectByName('Sector_'+row.id).position.distanceTo(new T.Vector3(p.x,.048,p.z))<1e-12);
  for(const [name,v]of [['Active fraction ',row.weight],['Comparison fraction ',row.comparison]]){let o=scene.getObjectByName(name+row.id);assert.equal(o.scale.y,(.012+.20*v)/.012);assert.equal(o.position.y,.060+(.012+.20*v)/2)}
 }
 rig.dispose();
});

test('Aspect-correct exact source tracer plaque raster and largest whole-pixel native ink fit',()=>{
 const faces=[['title',.92,.056,'FICTIONAL TRACER / NO VESSEL',[1884,115]],['legend',.92,.056,'TAN: ACTIVE / BLUE: COMPARISON',[1884,115]],['sector',.095,.040,'S8',[195,82]],['rule',.19,.065,'SHARE',[389,133]],['advance',.42,.065,'NEXT ABSTRACT STEP',[860,133]]];
 const ctx={font:'',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:-.02*n,actualBoundingBoxRight:text.length*.57*n,actualBoundingBoxAscent:.73*n,actualBoundingBoxDescent:.04*n}}};
 for(const [id,w,d,text,expected]of faces){
  const raster=plaqueRasterSize(w,d);assert.deepEqual(raster,expected,id);assert.ok(Math.abs(raster[0]/2048-w)<=.5/2048&&Math.abs(raster[1]/2048-d)<=.5/2048,id);
  const [reg]=plaqueRegions(...raster,1),fit=fitPlaqueLine(ctx,text,reg),m=ctx.measureText(text);
  assert.equal(ctx.textAlign,'left');assert.equal(ctx.textBaseline,'alphabetic');assert.ok(fit.inkWidth<=reg.width&&fit.inkHeight<=reg.height,id);
  assert.ok(Math.abs((fit.x-m.actualBoundingBoxLeft+fit.x+m.actualBoundingBoxRight)/2-(reg.x+reg.width/2))<1e-10,id);
  assert.ok(Math.abs((fit.y-m.actualBoundingBoxAscent+fit.y+m.actualBoundingBoxDescent)/2-(reg.y+reg.height/2))<1e-10,id);
  ctx.font='bold '+(fit.fontSize+1)+'px Twentieth Century';const next=ctx.measureText(text);assert.ok(next.actualBoundingBoxLeft+next.actualBoundingBoxRight>reg.width||next.actualBoundingBoxAscent+next.actualBoundingBoxDescent>reg.height,id);
 }
 for(const values of [[0,.2],[.2,Infinity],[-.1,.2],[5,1]])assert.throws(()=>plaqueRasterSize(...values));
 assert.throws(()=>plaqueRegions(195,82,3));assert.throws(()=>fitPlaqueLine({measureText:()=>({})},'S1',{x:0,y:0,width:10,height:10}));
 const raw=load('src/lib/equipment/07-15/tracer-rig.mjs').toString();assert.match(raw,/g\.measureText\(text\)/);assert.match(raw,/g\.fillText\(text,fit\.x,fit\.y\)/);assert.doesNotMatch(raw,/g\.fillText\(text,fit\.x,fit\.y,/);
});
