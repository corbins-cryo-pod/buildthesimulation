import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as S from '../src/lib/equipment/08-05/registration-ledger.mjs';
import {pickFrontmost} from '../src/lib/equipment/08-05/gesture.mjs';
import {plaqueRasterSize,plaqueRegions,fitPlaqueLine} from '../src/lib/equipment/08-05/registration-rig.mjs';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {guardCanvasPointers,bindNativeOrbitPointers} from '../src/lib/equipment/08-05/camera-input.mjs';
function target(){
 return {events:new Map(),addEventListener(type,fn,options=false){const capture=options===true||options?.capture===true;const a=this.events.get(type)??[];if(!a.some(x=>x.fn===fn&&x.capture===capture))a.push({fn,capture});this.events.set(type,a)},
 removeEventListener(type,fn,options=false){const capture=options===true||options?.capture===true;this.events.set(type,(this.events.get(type)??[]).filter(x=>x.fn!==fn||x.capture!==capture))},
 dispatch(type,init={}){const event={type,isTrusted:true,target:this,currentTarget:this,clientX:200,clientY:180,pageX:200,pageY:180,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,deltaX:0,deltaY:0,deltaZ:0,deltaMode:0,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...init};for(const x of [...(this.events.get(type)??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(event.stopped)break;x.fn(event)}return event},
 count(type){return this.events.get(type)?.length??0}};
}
function create(){
 const doc=target(),win=target();doc.defaultView=win;win.document=doc;doc.hidden=false;const captures=new Set();
 const canvas=Object.assign(target(),{ownerDocument:doc,isConnected:true,style:{},clientWidth:800,clientHeight:600,getRootNode:()=>doc,getBoundingClientRect:()=>({x:0,y:0,left:0,top:0,right:800,bottom:600,width:800,height:600}),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>{if(!captures.has(id)){const e=Error('No capture');e.name='NotFoundError';throw e}captures.delete(id)}});
 let physical=canvas;doc.elementFromPoint=()=>physical;
 const camera=new T.PerspectiveCamera(42,800/600,.01,10);camera.position.set(1,1,2);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const remove=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);
 let admitted=true,clears=0;
 const gate=bindNativeOrbitPointers(orbit,canvas,()=>clears++,()=>admitted);
 const pose=()=>[...camera.position.toArray(),...camera.quaternion.toArray(),...orbit.target.toArray(),camera.zoom];
 return {doc,win,canvas,orbit,gate,camera,captures,pose,clear:()=>clears,admit:v=>{admitted=v},physical:v=>{physical=v},dispose(){gate.dispose();remove()}};
}
const down=(h,v={})=>h.canvas.dispatch('pointerdown',v);
const move=(h,v={})=>h.doc.dispatch('pointermove',{target:h.canvas,...v});
const up=(h,v={})=>h.doc.dispatch('pointerup',{target:h.canvas,...v});
test('Actual pinned r182 wheel, mouse and right-button pan preserve native behavior; synthetic and foreign input inert',()=>{
 const h=create();try{
  let p=h.pose();h.canvas.dispatch('wheel',{isTrusted:false,deltaY:-120});assert.deepEqual(h.pose(),p);
  h.canvas.dispatch('wheel',{deltaY:-120,target:{ownerDocument:h.doc}});assert.deepEqual(h.pose(),p);
  h.canvas.dispatch('wheel',{deltaY:-120});assert.notDeepEqual(h.pose(),p);
  p=h.pose();down(h,{isTrusted:false});move(h,{pageX:250,clientX:250});assert.deepEqual(h.pose(),p);assert.equal(h.orbit._pointers.length,0);
  down(h,{buttons:0});assert.equal(h.orbit._pointers.length,0);
  down(h);assert.deepEqual(h.orbit._pointers,[1]);move(h,{isTrusted:false,pageX:250,clientX:250});assert.deepEqual(h.pose(),p);
  move(h,{pageX:250,clientX:250});assert.notDeepEqual(h.pose(),p);up(h);assert.equal(h.orbit._pointers.length,0);assert.equal(h.doc.count('pointermove'),0);
  p=h.pose();const t=h.orbit.target.toArray();down(h,{button:2,buttons:2});move(h,{button:-1,buttons:2,pageY:230,clientY:230});assert.notDeepEqual(h.pose(),p);assert.notDeepEqual(h.orbit.target.toArray(),t);up(h,{button:2});assert.equal(h.orbit._pointers.length,0);
  p=h.pose();const q=h.orbit.target.toArray();down(h,{ctrlKey:true});move(h,{ctrlKey:true,clientX:250,pageX:250});assert.notDeepEqual(h.pose(),p);assert.notDeepEqual(h.orbit.target.toArray(),q);up(h,{ctrlKey:true});
 }finally{h.dispose()}
});
test('Actual r182 mouse/pen hover, cross-owner event, capture loss and genuine window blur retire without camera movement',()=>{
 for(const pointerType of ['mouse','pen'])for(const variant of ['unheld','wrong-mask','foreign','lost','leave','blur','hidden','disabled']){
  const h=create();try{
   down(h,{pointerType});const p=h.pose(),base=h.clear();assert.equal(h.captures.has(1),true);
   if(variant==='unheld')move(h,{pointerType,buttons:0,pageX:270,clientX:270});
   if(variant==='wrong-mask')move(h,{pointerType,buttons:3,pageX:270,clientX:270});
   if(variant==='foreign')move(h,{pointerType,target:{ownerDocument:h.doc},pageX:270,clientX:270});
   if(variant==='lost')h.canvas.dispatch('lostpointercapture',{pointerType});
   if(variant==='leave')h.canvas.dispatch('pointerleave',{pointerType});
   if(variant==='blur'){h.win.dispatch('blur',{target:h.canvas});assert.deepEqual(h.orbit._pointers,[1]);h.win.dispatch('blur',{isTrusted:false});assert.deepEqual(h.orbit._pointers,[1]);h.win.dispatch('blur')}
   if(variant==='hidden'){h.doc.hidden=true;h.doc.dispatch('visibilitychange')}
   if(variant==='disabled'){h.admit(false);move(h,{pointerType,pageX:270,clientX:270})}
   assert.deepEqual(h.pose(),p,variant);assert.equal(h.orbit._pointers.length,0,variant);assert.equal(h.doc.count('pointermove'),0);assert.equal(h.captures.size,0);assert.ok(h.clear()>base);
   move(h,{pointerType,pageX:290,clientX:290});assert.deepEqual(h.pose(),p);
   h.admit(true);h.doc.hidden=false;down(h,{pointerType});move(h,{pointerType,pageX:250,clientX:250});assert.notDeepEqual(h.pose(),p);up(h,{pointerType});
  }finally{h.dispose()}
 }
});
test('Actual r182 genuine multi-touch pinch/pan then independent one-finger orbit, cancellation and cleanup',()=>{
 const h=create(),touch={pointerType:'touch'};try{
  down(h,{...touch,clientX:180,pageX:180});down(h,{...touch,pointerId:2,isPrimary:false,clientX:280,pageX:280});assert.deepEqual(h.orbit._pointers,[1,2]);let p=h.pose();
  move(h,{...touch,pointerId:2,isPrimary:false,clientX:330,pageX:330});assert.notDeepEqual(h.pose(),p);up(h,{...touch,pointerId:2,isPrimary:false});assert.deepEqual(h.orbit._pointers,[1]);p=h.pose();
  move(h,{...touch,clientX:220,pageX:220});assert.notDeepEqual(h.pose(),p);up(h,touch);assert.equal(h.orbit._pointers.length,0);
  down(h,touch);down(h,{...touch,pointerId:2,isPrimary:false,clientX:280,pageX:280});p=h.pose();h.canvas.dispatch('pointercancel',{...touch,pointerId:2,isPrimary:false});assert.deepEqual(h.pose(),p);assert.equal(h.orbit._pointers.length,0);assert.equal(h.captures.size,0);
  down(h,{...touch,isPrimary:false});assert.equal(h.orbit._pointers.length,0);down(h,touch);p=h.pose();move(h,{...touch,buttons:0,clientX:290,pageX:290});assert.deepEqual(h.pose(),p);assert.equal(h.orbit._pointers.length,0);
 }finally{h.dispose()}
});
test('Actual r182 native Control modifier, synthetic and foreign provenance, and teardown listeners',()=>{
 const h=create();try{
  h.doc.dispatch('keydown',{key:'Control',isTrusted:false});assert.equal(h.orbit._controlActive,false);assert.equal(h.doc.count('keyup'),0);
  h.doc.dispatch('keydown',{key:'Control',target:{ownerDocument:{}}});assert.equal(h.orbit._controlActive,false);
  h.doc.dispatch('keydown',{key:'Control'});assert.equal(h.orbit._controlActive,true);assert.equal(h.doc.count('keyup'),1);
  h.doc.dispatch('keyup',{key:'Control',isTrusted:false});assert.equal(h.orbit._controlActive,true);
  h.doc.dispatch('keyup',{key:'Control'});assert.equal(h.orbit._controlActive,false);assert.equal(h.doc.count('keyup'),0);
  h.doc.dispatch('keydown',{key:'Control'});down(h);h.win.dispatch('pagehide');assert.equal(h.orbit._controlActive,false);assert.equal(h.doc.count('keyup'),0);assert.equal(h.orbit._pointers.length,0);
  h.doc.dispatch('keydown',{key:'Control'});down(h);h.dispose();assert.equal(h.orbit._controlActive,false);assert.equal(h.captures.size,0);
  for(const k of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','pointerleave','wheel','contextmenu'])assert.equal(h.canvas.count(k),0,k);
  for(const k of ['pointermove','pointerup','keydown','keyup','visibilitychange'])assert.equal(h.doc.count(k),0,k);for(const k of ['blur','pagehide'])assert.equal(h.win.count(k),0,k);
 }finally{h.dispose()}
});

test('Actual fictional registration viewer wiring uses pinned real native camera gate, not merely the standalone helper',()=>{
 const h=create();h.dispose();let actual,scene,camera,draws=0,gestureClears=0;const {doc,win,canvas}=h;
 doc.documentElement={dataset:{theme:'light'}};doc.createElement=()=>({getContext:()=>new Proxy({font:'bold 42px Twentieth Century',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*n*.58,actualBoundingBoxAscent:n*.72,actualBoundingBoxDescent:n*.06}}},{get:(o,k)=>k in o?o[k]:()=>{}})});
 class Controls extends OrbitControls{constructor(c,e){super(c,e);actual=this}}
 class Renderer{constructor(){this.ratio=1}getContext(){return{isContextLost:()=>false}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,v){canvas.width=Math.floor(w*this.ratio);canvas.height=Math.floor(v*this.ratio)}setClearColor(){}render(s,c){scene=s;camera=c;draws++;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}dispose(){}}
 const source=readFileSync(new URL('../src/lib/equipment/08-05/registration-rig.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 const gestureSource=readFileSync(new URL('../src/lib/equipment/08-05/gesture.mjs',import.meta.url),'utf8').replace(/export /g,'');
 const realGesture=new Function('document','window',gestureSource+'\nreturn createGesture;')(doc,win),fired=[];
 const makeGesture=(...args)=>{const g=realGesture(...args),clear=g.clear;g.clear=()=>{gestureClears++;clear()};return g};
 const build=new Function('T','OrbitControls','ports','offsets','angles','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver',source+'\nreturn createRig;')({...T,WebGLRenderer:Renderer},Controls,S.ports,S.offsets,S.angles,S.targets,makeGesture,pickFrontmost,guardCanvasPointers,bindNativeOrbitPointers,doc,win,class{observe(){}disconnect(){}},class{observe(){}disconnect(){}});
 const rig=build(canvas,(...a)=>fired.push(a),()=>true,()=>true);try{
  rig.update(S.initial(),S.solve(S.initial()));
  const expectedFaces=[['Board identity',1.10,.068],['Legend source',.18,.054],['Legend target',.18,.054],...S.ports.flatMap(p=>[['Source plaque '+p,.102,.054],['Receiver plaque '+p,.102,.054]]),...['x-minus','x-plus','y-minus','y-plus','reset','angle-minus','angle-plus'].map(k=>['Control Key '+k,.174,.064]),...S.ports.map(p=>['Control Select '+p,.174,.064])];
  assert.equal(expectedFaces.length,19);for(const [name,w,d]of expectedFaces){const mesh=scene.getObjectByName(name),c=mesh.material.map.image;assert.deepEqual([mesh.geometry.parameters.width,mesh.geometry.parameters.height],[w,d],name);assert.deepEqual([c.width,c.height],plaqueRasterSize(w,d),name);assert.equal(mesh.material.toneMapped,false)}
  const title=new T.Box3().setFromObject(scene.getObjectByName('Board identity')),base=new T.Box3().setFromObject(scene.getObjectByName('Fictional transverse registration base')),coupon=new T.Box3().setFromObject(scene.getObjectByName('Detached source surface'));
  assert.ok(title.min.x>=base.min.x-1e-7&&title.max.x<=base.max.x+1e-7&&title.min.z>=base.min.z-1e-7&&title.max.z<coupon.min.z);
  for(const name of ['Legend source','Legend target']){const q=new T.Box3().setFromObject(scene.getObjectByName(name));assert.equal(q.intersectsBox(coupon),false);assert.ok(q.min.x>=base.min.x-1e-7&&q.max.x<=base.max.x+1e-7)}
  const actionNames=[...['x-minus','x-plus','y-minus','y-plus','reset','angle-minus','angle-plus'].map(x=>'Key '+x),...S.ports.map(x=>'Select '+x)],boxes=actionNames.map(name=>new T.Box3().setFromObject(scene.getObjectByName(name)));
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.equal(boxes[i].intersectsBox(boxes[j]),false,actionNames[i]+'/'+actionNames[j]);
  let n=0;
  for(const x of S.offsets)for(const y of S.offsets)for(const angle of S.angles)for(const selected of S.ports){
   const state={...S.initial(),revision:++n,x,y,angle,selected},r=S.solve(state);rig.update(state,r);
   for(const [kind,list,Y]of [['Source',r.source,.076],['Receiver',r.target,.205]])for(const v of list){
    const m=scene.getObjectByName(kind+' port '+v.id),label=scene.getObjectByName(kind+' plaque '+v.id),ring=scene.getObjectByName(kind+' ring '+v.id);
    assert.deepEqual(m.position.toArray(),[v.xy[0]*.025,Y,-.16-v.xy[1]*.025]);
    assert.equal(new T.Box3().setFromObject(label).intersectsBox(new T.Box3().setFromObject(ring)),false);
    const a=new T.Box3().setFromObject(label);assert.ok(a.min.x>=base.min.x-1e-7&&a.max.x<=base.max.x+1e-7&&a.min.z>=base.min.z-1e-7&&a.max.z<=base.max.z+1e-7);
   }
   for(const kind of ['Source','Receiver']){const a=S.ports.map(id=>new T.Box3().setFromObject(scene.getObjectByName(kind+' plaque '+id)));for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)assert.equal(a[i].intersectsBox(a[j]),false)}
   for(const [i,t]of r.target.entries()){
    const a=r.source.find(p=>p.id===selected),m=scene.getObjectByName('Selected geometric difference '+t.id),worldA=new T.Vector3(.025*a.xy[0],.076,-.16-.025*a.xy[1]),worldB=new T.Vector3(.025*t.xy[0],.205,-.16-.025*t.xy[1]);
    assert.ok(Math.abs(m.scale.y-worldA.distanceTo(worldB))<1e-10);assert.ok(m.position.distanceTo(worldA.clone().add(worldB).multiplyScalar(.5))<1e-10)
   }
  }
  assert.equal(n,225);rig.update({...S.initial(),revision:n+1},S.solve({...S.initial(),revision:n+1}));
  // Execute the exact station source native gesture and actual
  // Three foreground ray against the actual source-owned key geometry.
  rig.setView('cards');const tap=name=>{
   const mesh=scene.getObjectByName(name),v=mesh.getWorldPosition(new T.Vector3()).project(camera),x=(v.x+1)*400,y=(1-v.y)*300;
   assert.ok(x>0&&x<800&&y>0&&y<600,name);
   const ray=new T.Raycaster();ray.setFromCamera({x:v.x,y:v.y},camera);const hit=ray.intersectObjects(scene.children.filter(o=>o.isMesh&&o.visible),false)[0];assert.equal(hit?.object.name,name);
   const e={clientX:x,clientY:y,pageX:x,pageY:y};canvas.dispatch('pointerdown',e);doc.dispatch('pointerup',{...e,target:canvas,buttons:0});canvas.dispatch('pointerup',{...e,buttons:0})
  };
  tap('Control Key x-plus');assert.deepEqual(fired,[['x-plus']]);
  tap('Control Select A');assert.deepEqual(fired,[['x-plus'],['selected','A']]);
  tap('Board identity');assert.equal(fired.length,2);
  const m=scene.getObjectByName('Control Key x-plus'),v=m.getWorldPosition(new T.Vector3()).project(camera),e={clientX:(v.x+1)*400,clientY:(1-v.y)*300,pageX:(v.x+1)*400,pageY:(1-v.y)*300};
  const foreign={ownerDocument:doc};canvas.dispatch('pointerdown',e);h.physical(foreign);doc.dispatch('pointerup',{...e,target:canvas,buttons:0});canvas.dispatch('pointerup',{...e,buttons:0});h.physical(canvas);assert.equal(fired.length,2);
const pose=()=>[...camera.position.toArray(),...camera.quaternion.toArray(),...actual.target.toArray()];
  let p=pose();canvas.dispatch('wheel',{isTrusted:false,deltaY:-120});assert.deepEqual(pose(),p);canvas.dispatch('wheel',{deltaY:-120});assert.notDeepEqual(pose(),p);
  p=pose();canvas.dispatch('pointerdown');doc.dispatch('pointermove',{target:canvas,buttons:0,clientX:260,pageX:260});assert.deepEqual(pose(),p);assert.equal(actual._pointers.length,0);
  canvas.dispatch('pointerdown');doc.dispatch('pointermove',{target:canvas,clientX:260,pageX:260});assert.notDeepEqual(pose(),p);doc.dispatch('pointerup',{target:canvas});assert.equal(actual._pointers.length,0);assert.ok(draws>0&&gestureClears>0&&scene);
 }finally{rig.dispose()}
});


test('Exact aspect-matched plaque density and maximal native ink fit for all source face dimensions',()=>{
 const faces=[['board',1.10,.068,'FICTIONAL REGISTRATION / TWO PLANES'],['source',.20,.054,'SOURCE'],['receiver',.20,.054,'RECEIVER'],...S.ports.flatMap(id=>[['S '+id,.102,.054,'S '+id],['R '+id,.102,.054,'R '+id]]),...['X -','X +','Y -','Y +','RESET','TURN -','TURN +',...S.ports].map(v=>[v,.174,.064,v])];
 const ctx={font:'',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:-.02*n,actualBoundingBoxRight:text.length*.57*n,actualBoundingBoxAscent:.73*n,actualBoundingBoxDescent:.04*n}}};
 for(const [id,w,d,text]of faces){
  const raster=plaqueRasterSize(w,d);assert.deepEqual(raster,[Math.round(w*2048),Math.round(d*2048)],id);
  assert.ok(Math.abs(raster[0]/2048-w)<=.5/2048&&Math.abs(raster[1]/2048-d)<=.5/2048,id);
  const reg=plaqueRegions(...raster,1)[0],fit=fitPlaqueLine(ctx,text,reg),m=ctx.measureText(text);
  assert.equal(ctx.textAlign,'left');assert.equal(ctx.textBaseline,'alphabetic');assert.ok(fit.inkWidth<=reg.width&&fit.inkHeight<=reg.height,id);
  assert.ok(Math.abs((fit.x-m.actualBoundingBoxLeft+fit.x+m.actualBoundingBoxRight)/2-(reg.x+reg.width/2))<1e-10,id);
  assert.ok(Math.abs((fit.y-m.actualBoundingBoxAscent+fit.y+m.actualBoundingBoxDescent)/2-(reg.y+reg.height/2))<1e-10,id);
  ctx.font='bold '+(fit.fontSize+1)+'px Twentieth Century';const next=ctx.measureText(text);assert.ok(next.actualBoundingBoxLeft+next.actualBoundingBoxRight>reg.width||next.actualBoundingBoxAscent+next.actualBoundingBoxDescent>reg.height,id);
 }
 assert.deepEqual(plaqueRasterSize(1.10,.068),[2253,139]);assert.deepEqual(plaqueRasterSize(.102,.054),[209,111]);
 for(const q of [[0,.2],[.2,Infinity],[-.1,.2],[5,1]])assert.throws(()=>plaqueRasterSize(...q));assert.throws(()=>fitPlaqueLine({measureText:()=>({})},'W1',{x:0,y:0,width:10,height:10}));
 const raw=readFileSync(new URL('../src/lib/equipment/08-05/registration-rig.mjs',import.meta.url),'utf8');assert.match(raw,/g\.measureText\(text\)/);assert.match(raw,/g\.fillText\(text,fit\.x,fit\.y\)/);assert.doesNotMatch(raw,/g\.fillText\(text,fit\.x,fit\.y,/);
});

test('Actual gesture source rejects captured canvas release under foreign physical overlay; same owner remains usable',()=>{
 const doc={},win={document:doc},canvas={ownerDocument:doc,isConnected:true,getRootNode:()=>doc};doc.defaultView=win;
 const foreign={ownerDocument:doc};let physical=canvas,postChange=false,calls=0,writes=0;doc.elementFromPoint=()=>physical;
 const raw=readFileSync(new URL('../src/lib/equipment/08-05/gesture.mjs',import.meta.url),'utf8').replace(/export /g,'');
 const factory=new Function('document','window',raw+'\nreturn createGesture;')(doc,win);
 const witness=()=>{calls++;if(postChange){physical=foreign;postChange=false}return {box:{x:0,y:0,width:100,height:100},pose:[1,2]}};
 const g=factory(canvas,witness,()=>writes++);
 const e=(v={})=>({isTrusted:true,target:canvas,currentTarget:canvas,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:20,clientY:20,...v});
 for(const pointerType of ['mouse','pen','touch']){
  const down=(v={})=>g.down(e({pointerType,...v})),up=(v={})=>g.up(e({pointerType,buttons:0,...v}));
  const before=writes;physical=canvas;down();up();assert.equal(writes,before+1);
  physical=foreign;down();physical=canvas;up();assert.equal(writes,before+1);
  down();physical=foreign;up();physical=canvas;assert.equal(writes,before+1);
  down();physical=foreign;g.guard(e({type:'pointermove',pointerType}));physical=canvas;up();assert.equal(writes,before+1);
  down();postChange=true;up();physical=canvas;assert.equal(writes,before+1);
  down();canvas.isConnected=false;up();canvas.isConnected=true;assert.equal(writes,before+1);
  down();g.guard(e({type:'pointerup',pointerType,target:foreign,buttons:0}));up();assert.equal(writes,before+1);
  down();const get=doc.elementFromPoint;doc.elementFromPoint=()=>{throw Error('hit test unavailable')};up();doc.elementFromPoint=get;assert.equal(writes,before+1);
  down({isTrusted:false});up();assert.equal(writes,before+1);
  down();up();assert.equal(writes,before+2);
 }
 assert.equal(writes,6);assert.ok(calls>=15);
});

test('Actual pinned r182 captured pointer down, move and release require physically current source canvas',()=>{
 for(const pointerType of ['mouse','pen','touch']){
  const h=create(),foreign={ownerDocument:h.doc};try{
   let p=h.pose();h.physical(foreign);down(h,{pointerType});assert.deepEqual(h.pose(),p);assert.equal(h.orbit._pointers.length,0);
   h.canvas.dispatch('wheel',{deltaY:-120});assert.deepEqual(h.pose(),p);
   h.physical(h.canvas);down(h,{pointerType});assert.deepEqual(h.orbit._pointers,[1]);h.physical(foreign);
   move(h,{pointerType,clientX:250,pageX:250});assert.deepEqual(h.pose(),p);assert.equal(h.orbit._pointers.length,0);assert.equal(h.captures.size,0);
   h.physical(h.canvas);move(h,{pointerType,clientX:275,pageX:275});assert.deepEqual(h.pose(),p);
   down(h,{pointerType});h.physical(foreign);up(h,{pointerType});assert.equal(h.orbit._pointers.length,0);assert.deepEqual(h.pose(),p);
   h.physical(h.canvas);down(h,{pointerType});move(h,{pointerType,clientX:250,pageX:250});assert.notDeepEqual(h.pose(),p);up(h,{pointerType});assert.equal(h.orbit._pointers.length,0);
  }finally{h.dispose()}
 }
});
