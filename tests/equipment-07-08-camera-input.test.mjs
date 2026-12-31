import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as S from '../src/lib/equipment/07-08/ledger.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createStation,targets as shapeTargets} from '../public/equipment/07-08/shapes.mjs';
import {parts,partById} from '../src/lib/equipment/07-08/documentary.mjs';
import {pickFrontmost} from '../src/lib/equipment/07-08/gesture.mjs';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {guardCanvasPointers,bindNativeOrbitPointers} from '../src/lib/equipment/07-08/camera-input.mjs';
function target(){
 return {events:new Map(),addEventListener(type,fn,options=false){const capture=options===true||options?.capture===true;const a=this.events.get(type)??[];if(!a.some(x=>x.fn===fn&&x.capture===capture))a.push({fn,capture});this.events.set(type,a)},
 removeEventListener(type,fn,options=false){const capture=options===true||options?.capture===true;this.events.set(type,(this.events.get(type)??[]).filter(x=>x.fn!==fn||x.capture!==capture))},
 dispatch(type,init={}){const event={type,isTrusted:true,target:this,currentTarget:this,clientX:200,clientY:180,pageX:200,pageY:180,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,deltaX:0,deltaY:0,deltaZ:0,deltaMode:0,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...init};for(const x of [...(this.events.get(type)??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(event.stopped)break;x.fn(event)}return event},
 count(type){return this.events.get(type)?.length??0}};
}
function create(){
 const doc=target(),win=target();doc.defaultView=win;win.document=doc;doc.hidden=false;const captures=new Set();
 const canvas=Object.assign(target(),{ownerDocument:doc,isConnected:true,style:{},clientWidth:800,clientHeight:600,getRootNode:()=>doc,getBoundingClientRect:()=>({x:0,y:0,left:0,top:0,right:800,bottom:600,width:800,height:600}),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>{if(!captures.has(id)){const e=Error('No capture');e.name='NotFoundError';throw e}captures.delete(id)}});
 const camera=new T.PerspectiveCamera(42,800/600,.01,10);camera.position.set(1,1,2);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const remove=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);
 let admitted=true,clears=0;
 const gate=bindNativeOrbitPointers(orbit,canvas,()=>clears++,()=>admitted);
 const pose=()=>[...camera.position.toArray(),...camera.quaternion.toArray(),...orbit.target.toArray(),camera.zoom];
 return {doc,win,canvas,orbit,gate,camera,captures,pose,clear:()=>clears,admit:v=>{admitted=v},dispose(){gate.dispose();remove()}};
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

// Raw actual run 53045893310 mouse and pen departure sequence, using pinned
// r182 itself and the precise actual desk pose, client height, coordinates.
test('Exact observed focus departure: bare vendor jumps to the actual recorded pose, private gate preserves it',()=>{
 for(const pointerType of ['mouse','pen'])for(const gated of [false,true]){
  const h=create();h.gate.dispose();const {canvas,doc,win}=h;canvas.clientWidth=604;canvas.clientHeight=470;
  const camera=new T.PerspectiveCamera(42,604.40625/470,.01,8);
  const unguard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);camera.position.set(.02,1.05,.43);orbit.target.set(0,.04,.025);orbit.update();camera.updateMatrixWorld();
  let gate=gated?bindNativeOrbitPointers(orbit,canvas):null;
  const initial=camera.position.toArray();const id=pointerType==='mouse'?1:2;
  canvas.dispatch('pointerdown',{pointerId:id,pointerType,clientX:441,clientY:717,pageX:441,pageY:717});
  win.dispatch('blur');doc.hidden=true;doc.dispatch('visibilitychange');doc.hidden=false;doc.dispatch('visibilitychange');
  doc.dispatch('pointermove',{target:{ownerDocument:doc},pointerId:1,pointerType:'mouse',buttons:0,button:-1,clientX:790,clientY:503,pageX:790,pageY:503});
  doc.dispatch('pointerup',{target:canvas,pointerId:id,pointerType,clientX:441,clientY:717,pageX:441,pageY:717});
  if(gated){assert.deepEqual(camera.position.toArray(),initial);assert.deepEqual(orbit._pointers,[]);assert.equal(h.captures.size,0)}
  else assert.deepEqual(camera.position.toArray(),[1.0833337370534575e-06,-1.0483588562596506,0.024999895534624006]);
  if(gate)gate.dispose();else orbit.dispose();unguard();h.dispose()
 }
});
function sourceHarness(){
 const h=create();h.dispose();const {doc,win,canvas}=h;let actual,camera,scene,draws=0,clears=0;canvas.dataset={};canvas.width=canvas.height=0;canvas.clientWidth=604;canvas.clientHeight=470;canvas.getBoundingClientRect=()=>({x:86.296875,y:529.125,width:604.40625,height:470});
 const elements=new Map([['octo-model',canvas]]);const elem=id=>{if(!elements.has(id))elements.set(id,Object.assign(target(),{dataset:{},width:480,height:336,textContent:'',getContext:()=>new Proxy({},{get:()=>()=>{}})}));return elements.get(id)};
 win.devicePixelRatio=1;doc.documentElement={dataset:{theme:'light'}};doc.createElement=()=>elem('paper'+elements.size);doc.querySelectorAll=()=>[];
 class Controls extends OrbitControls{constructor(c,e){super(c,e);actual=this}}
 class Renderer{constructor(){this.ratio=1}getContext(){return{isContextLost:()=>false}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,z){canvas.width=Math.floor(w*this.ratio);canvas.height=Math.floor(z*this.ratio)}setClearColor(){}render(s,c){scene=s;camera=c;draws++;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}dispose(){}}
 const gesture=()=>({install(){},clear(){clears++},dispose(){}});const pose=()=>[...camera.position.toArray(),...camera.quaternion.toArray(),...actual.target.toArray(),camera.zoom];
 const mouseFocus=()=>{const p=pose();canvas.dispatch('pointerdown',{clientX:441,clientY:717,pageX:441,pageY:717});win.dispatch('blur');doc.hidden=true;doc.dispatch('visibilitychange');doc.hidden=false;doc.dispatch('visibilitychange');doc.dispatch('pointermove',{target:{ownerDocument:doc},buttons:0,button:-1,clientX:790,clientY:503,pageX:790,pageY:503});doc.dispatch('pointerup',{target:canvas,clientX:441,clientY:717,pageX:441,pageY:717});assert.deepEqual(pose(),p);assert.equal(actual._pointers.length,0);assert.equal(h.captures.size,0);canvas.dispatch('pointerdown');doc.dispatch('pointermove',{target:canvas,pageX:250,clientX:250});assert.notDeepEqual(pose(),p);doc.dispatch('pointerup',{target:canvas})};
 return{h,doc,win,canvas,elem,Controls,Renderer,gesture,pose,mouseFocus,draws:()=>draws,clears:()=>clears};
}
test('Exact detached record desk source wiring uses real r182 private camera gate and preserves fresh orbit',()=>{
 const h=sourceHarness(),raw=readFileSync(new URL('../src/lib/equipment/07-08/ledger-rig.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 const build=new Function('T','OrbitControls','groups','fixtures','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver',raw+'\nreturn createRig;')({...T,WebGLRenderer:h.Renderer},h.Controls,S.groups,S.fixtures,S.targets,h.gesture,pickFrontmost,guardCanvasPointers,bindNativeOrbitPointers,h.doc,h.win,class{observe(){}disconnect(){}},class{observe(){}disconnect(){}});
 const rig=build(h.canvas,()=>{},()=>true,()=>true);try{rig.update(S.initial(),S.solve(S.initial()));rig.setView('records');h.mouseFocus();assert.ok(h.draws()>0&&h.clears()>0)}finally{rig.dispose()}
});
test('Exact documentary model source wiring uses real r182 private camera gate after original donor load',async()=>{
 const h=sourceHarness(),raw=readFileSync(new URL('../src/lib/equipment/07-08/client.mjs',import.meta.url),'utf8'),model=raw.slice(raw.indexOf('async function model(){'),raw.indexOf("window.addEventListener('pagehide'")),b=readFileSync(new URL('../public/equipment/07-08/octo-documentary.glb',import.meta.url)),loaded=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const env=new Function('T','OrbitControls','GLTFLoader','$','station','dark','chart','parts','partById','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver',`let departed=false,dispose=()=>{},sync3D=()=>{};${model}return {done:model(),depart(){departed=true;dispose()}}`)({...T,WebGLRenderer:h.Renderer},h.Controls,class{loadAsync(){return Promise.resolve(loaded)}},h.elem,createStation(),()=>false,()=>{},parts,partById,shapeTargets,h.gesture,pickFrontmost,guardCanvasPointers,bindNativeOrbitPointers,h.doc,Object.assign(h.win,{devicePixelRatio:1}),class{observe(){}disconnect(){}});
 try{await env.done;h.mouseFocus();assert.ok(h.draws()>0&&h.clears()>0)}finally{env.depart()}
});
