import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/three.module.js';
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {guardCanvasPointers,bindNativeOrbitPointers} from '../public/equipment-prototypes/02-01/current/camera-input.mjs';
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


test('Exact MA6 static app native source control wiring and actual trusted gesture identity',()=>{
 const app=readFileSync(new URL('../public/equipment-prototypes/02-01/current/app.mjs',import.meta.url),'utf8');
 assert.ok(app.includes('const unguardCanvas=guardCanvasPointers(cv);')&&app.includes('gesture.install();'));
 assert.ok(app.includes('bindNativeOrbitPointers(controls,cv,gesture.clear,currentGraphics)')&&app.includes('epoch:store.view().epoch,source:rig.root.uuid'));
 assert.ok(app.includes('if(!currentGraphics()||flight)return;const h=hits(x,y)[0];')&&app.includes('if(!currentGraphics())return;if(flight)'));
 assert.ok(app.includes('cameraInput?.dispose();gesture.dispose();unguardCanvas();')&&app.includes('function graphicsEventAdmitted(e,restoring)')&&app.includes('e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()'));
 const h=create();h.dispose();const {doc,win,canvas}=h;
 const code=readFileSync(new URL('../public/equipment-prototypes/02-01/current/gesture.mjs',import.meta.url),'utf8').replace(/export /g,'');
 const createGesture=new Function('document','window',code+'\nreturn createGesture;')(doc,win);
 let fired=0,epoch=1,enabled=true;
 const source=()=>({box:{x:0,y:0,width:800,height:600},epoch,camera:[1,2,3],source:'same-wafer-holder-source'});
 const g=createGesture(canvas,source,()=>fired++,()=>enabled);
 try{
  g.install();const tap=(down={},up={})=>{canvas.dispatch('pointerdown',down);canvas.dispatch('pointerup',up)};
  tap();assert.equal(fired,1);
  tap({isTrusted:false});tap({}, {isTrusted:false});assert.equal(fired,1);
  canvas.dispatch('pointerdown');epoch++;canvas.dispatch('pointerup');assert.equal(fired,1);
  canvas.dispatch('pointerdown');h.physical({ownerDocument:doc});canvas.dispatch('pointerup');assert.equal(fired,1);h.physical(canvas);
  canvas.dispatch('pointerdown');doc.dispatch('pointermove',{target:canvas,buttons:0,clientX:200,pageX:200});canvas.dispatch('pointerup');assert.equal(fired,1);
  canvas.dispatch('pointerdown');win.dispatch('blur',{target:canvas});canvas.dispatch('pointerup');assert.equal(fired,2);
  canvas.dispatch('pointerdown');win.dispatch('blur');canvas.dispatch('pointerup');assert.equal(fired,2);
  canvas.dispatch('pointerdown');doc.hidden=true;doc.dispatch('visibilitychange');canvas.dispatch('pointerup');assert.equal(fired,2);doc.hidden=false;
  canvas.dispatch('pointerdown');enabled=false;canvas.dispatch('pointerup');assert.equal(fired,2);enabled=true;
  tap({pointerType:'pen'},{pointerType:'pen'});assert.equal(fired,3);
 }finally{g.dispose();}
 assert.equal(canvas.count('pointerdown'),0);assert.equal(doc.count('pointermove'),0);assert.equal(win.count('blur'),0);
});

test('Actual source startup suspension and resize do not initialize or mutate retired/native-lost graphics',async()=>{
 const src=readFileSync(new URL('../public/equipment-prototypes/02-01/current/app.mjs',import.meta.url),'utf8');
 const start=src.slice(src.indexOf('async function start(){'),src.indexOf('renderer=new T.WebGLRenderer(',src.indexOf('async function start(){')));
 const model=new Function('originalBuffers','loadRig','T','readStopped','observe', 'let rig;return ('+start.replaceAll('if(stopped)','if(readStopped())')+'observe(rig); }catch(e){throw e}})') ;
 for(const stage of [0,1,2,-1]){let stopped=stage===0,loads=0,observes=0; const run=model(async()=>{if(stage===1)stopped=true;return 7},async(t,b)=>{loads++;assert.equal(b,7);if(stage===2)stopped=true;return {source:true}}, {},()=>stopped,()=>observes++);await run();assert.equal(loads,stage===0||stage===1?0:1);assert.equal(observes,stage===-1?1:0)}
 const resize=src.slice(src.indexOf('function resize(){'),src.indexOf('function loop('));
 for(const [stopped,contextLost,nativeLost] of [[true,false,false],[false,true,false],[false,false,true],[false,false,false]]){
  let sizes=0,retired=0,chart=0;const renderer={getContext:()=>({isContextLost:()=>nativeLost}),setSize:(w,h,css)=>{assert.deepEqual([w,h,css],[321,340,false]);sizes++}};
  const camera={updateProjectionMatrix(){}};const run=new Function('stopped','renderer','contextLost','cv','cameraInput','camera','drawCharts','let dirty=false;'+resize+';resize()');
  run(stopped,renderer,contextLost,{clientWidth:321,clientHeight:340},{retire(){retired++}},camera,()=>chart++);
  const expected=stopped||contextLost||nativeLost?0:1;assert.deepEqual([sizes,retired,chart],[expected,expected,expected]);
 }
});
test('exact source capture gate keeps synthetic or inconsistent graphics events from mutating the actual pinned Three vendor callbacks; native loss/restore retained',()=>{
 const app=readFileSync('public/equipment-prototypes/02-01/current/app.mjs','utf8'),vendor=readFileSync('public/vendor/three/three.module.js','utf8');
 const hooks=app.slice(app.indexOf('function graphicsEventAdmitted('),app.indexOf("\naddEventListener('storage'"));
 const lost=vendor.slice(vendor.indexOf('function onContextLost( event )'),vendor.indexOf('function onContextRestore( /* event */ )'));
 const restored=vendor.slice(vendor.indexOf('function onContextRestore( /* event */ )'),vendor.indexOf('function onContextCreationError( event )'));
 assert.ok(hooks&&lost&&restored);
 const run=new Function('sequence',`
 const listeners={},cv={addEventListener(type,fn,capture=false){(listeners[type]??=[]).push({fn,capture})}},document={};
 let nativeLost=false,contextLost=false,_isContextLost=false,rig={},vendorRestore=0,sourceLose=0,sourceRestore=0,holdStatus='',stopped=false,healthy=true;
 const renderer={domElement:cv,getContext:()=>({isContextLost:()=>nativeLost})},store={setHealthy(v){healthy=v}};let dirty=false;
 const trustedControl=e=>e.isTrusted===true&&e.currentTarget===cv;
 const lose=()=>{if(contextLost)return;sourceLose++;contextLost=true;healthy=false},sync=()=>{},applyPose=()=>sourceRestore++,state=()=>{},T={},$=()=>({});
 const log=()=>{},info={autoReset:true},shadowMap={enabled:false,autoUpdate:false,needsUpdate:false,type:0},initGLContext=()=>vendorRestore++;
 ${hooks}
 ${lost}
 ${restored}
 cv.addEventListener('webglcontextlost',onContextLost,false);cv.addEventListener('webglcontextrestored',onContextRestore,false);
 const out=[];
 for(const q of sequence){nativeLost=q.nativeLost;stopped=q.stopped===true;renderer.domElement=q.otherRenderer?{}:cv;
 const e={isTrusted:q.trusted,target:q.otherTarget?{}:cv,currentTarget:cv,cancelable:true,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true}};
 const type=q.type==='restore'?'webglcontextrestored':'webglcontextlost';
 for(const x of listeners[type].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(e.stopped)break;x.fn(e)}
 out.push({stopped:!!e.stopped,prevented:!!e.prevented,nativeLost,sourceContextLost:contextLost,vendorInternalLost:_isContextLost,sourceLose,sourceRestore,vendorRestore,healthy,dirty});
 }return out;
 `);
 const [bad,foreign,wrong,dead,foreignRenderer,loss,syntheticRestore,wrongRestore,restore,duplicate]=run([
 {type:'loss',trusted:false,nativeLost:false},{type:'loss',trusted:true,nativeLost:true,otherTarget:true},{type:'loss',trusted:true,nativeLost:false},{type:'loss',trusted:true,nativeLost:true,stopped:true},{type:'loss',trusted:true,nativeLost:true,otherRenderer:true},
 {type:'loss',trusted:true,nativeLost:true},{type:'restore',trusted:false,nativeLost:true},{type:'restore',trusted:true,nativeLost:true},{type:'restore',trusted:true,nativeLost:false},{type:'restore',trusted:true,nativeLost:false}
 ]);
 for(const v of [bad,foreign,wrong,dead,foreignRenderer]){assert.equal(v.stopped,true);assert.equal(v.vendorInternalLost,false);assert.equal(v.sourceLose,0);assert.equal(v.sourceRestore,0);assert.equal(v.vendorRestore,0)}
 assert.equal(loss.stopped,false);assert.equal(loss.prevented,true);assert.equal(loss.vendorInternalLost,true);assert.equal(loss.sourceContextLost,true);assert.equal(loss.sourceLose,1);assert.equal(loss.healthy,false);
 for(const v of [syntheticRestore,wrongRestore]){assert.equal(v.stopped,true);assert.equal(v.vendorInternalLost,true);assert.equal(v.sourceContextLost,true);assert.equal(v.vendorRestore,0);assert.equal(v.sourceRestore,0)}
 assert.equal(restore.stopped,false);assert.equal(restore.vendorInternalLost,false);assert.equal(restore.sourceContextLost,false);assert.equal(restore.sourceRestore,1);assert.equal(restore.vendorRestore,1);assert.equal(restore.healthy,false);assert.equal(restore.dirty,true);
 assert.equal(duplicate.stopped,true);assert.equal(duplicate.vendorRestore,1);assert.equal(duplicate.sourceRestore,1);
});
