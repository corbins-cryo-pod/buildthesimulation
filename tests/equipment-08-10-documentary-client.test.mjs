import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader as ActualLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls as ActualOrbitControls} from 'three/addons/controls/OrbitControls.js';
import {guardCanvasPointers,bindNativeOrbitPointers} from '../src/lib/equipment/08-10/camera-input.mjs';
import * as D from '../src/lib/equipment/08-10/documentary.mjs';
const raw=readFileSync(new URL('../src/lib/equipment/08-10/review-client.mjs',import.meta.url),'utf8');
const source=raw.replace(/^import .*;$/gm,'').replace(/\nsetup\(\);\s*$/,'');
const direct=readFileSync(new URL('../public/equipment/08-10/ultimus-v.glb',import.meta.url)),history=readFileSync(new URL('../public/simulations/crystal-palace/working-models/08-10.glb.gz',import.meta.url));
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const task=()=>new Promise(r=>setTimeout(r,20));
function target(){return {handlers:{},dataset:{},style:{},children:[],value:'',textContent:'',disabled:false,hidden:false,checked:true,width:0,height:0,
 addEventListener(k,f,capture=false){(this.handlers[k]??=[]).push({f,capture:!!capture})},
 removeEventListener(k,f){this.handlers[k]=(this.handlers[k]??[]).filter(x=>x.f!==f)},
 emit(k,v={}){const e={type:k,isTrusted:true,target:this,currentTarget:this,cancelable:true,clientX:200,clientY:180,pageX:200,pageY:180,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:k==='pointerup'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,deltaX:0,deltaY:0,deltaZ:0,deltaMode:0,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...v};for(const x of [...(this.handlers[k]??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(e.stopped)break;x.f(e)}return e},
 setAttribute(){},querySelectorAll(){return []},querySelector(){return this.button??=target()},replaceChildren(...v){this.children=v},
 getContext(){return new Proxy({},{get:()=>()=>{}})}}}
async function harness(){
 let width=600,height=400,originX=0,originY=0,labelOverride=null,layoutRead=null,lost=false,vendorLost=false,disposed=0,draws=[],ro,mo,orbit,witness,enabled,clear=0,fireTap;
 const E=new Map(),get=id=>{if(!E.has(id))E.set(id,target());return E.get(id)},can=get('model');can.getBoundingClientRect=()=>({x:originX,y:originY,width,height});get('viewport').getBoundingClientRect=()=>({x:originX,y:originY,width,height});
 const doc=Object.assign(target(),{hidden:false,documentElement:{dataset:{theme:'light'}},getElementById:id=>get(id.slice(8)),createElement:()=>target()});
 const win=Object.assign(target(),{devicePixelRatio:1,document:doc});doc.defaultView=win;doc.elementFromPoint=()=>can;
 // Actual source client, modeled native border-box measurement. The four
 // historical label widths are independent reviewer pinned Schola metrics.
 const root=get('viewport'),label=get('part-label');Object.assign(root,{isConnected:true,ownerDocument:doc});Object.assign(label,{isConnected:true,ownerDocument:doc,parentElement:root});can.parentElement=root;
 const natural={'Historical side module vent details':240.406,'Historical captive fastener silhouettes':262.297,'Historical outboard module silhouettes':269.313,'Historical shielded rear stub':198.063};
 const labelBox=()=>{if(label.hidden)return {x:0,y:0,width:0,height:0};const content=natural[label.textContent]??label.textContent.length*7.3,w=Math.min(Number.parseFloat(label.style.maxWidth),content+13.52),h=Math.ceil(content/Math.max(1,w-13.52))*18+9.04;const [W,H]=labelOverride??[w,h];return{x:originX+(Number.parseFloat(label.style.left)||0),y:originY+(Number.parseFloat(label.style.top)||0),width:W,height:H}};
 label.getBoundingClientRect=()=>{const b=labelBox();const f=layoutRead;if(f){layoutRead=null;f()}return b};
 Object.defineProperties(label,{offsetParent:{get:()=>label.hidden?null:root},clientWidth:{get:()=>Math.max(0,Math.round(labelBox().width-2))},scrollWidth:{get:()=>label.clientWidth},clientHeight:{get:()=>Math.max(0,Math.round(labelBox().height-2))},scrollHeight:{get:()=>label.clientHeight}});
 const captures=new Set();Object.assign(can,{ownerDocument:doc,isConnected:true,getRootNode:()=>doc,setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)});Object.defineProperties(can,{clientWidth:{get:()=>width},clientHeight:{get:()=>height}});let resolve;
 const pending=new Promise(r=>resolve=r);
 class Loader{parseAsync(b,path){return new ActualLoader().parseAsync(b,path)}}
 class Renderer{constructor(){this.xr={isPresenting:false,enabled:false};this.ratio=1;can.addEventListener('webglcontextlost',()=>vendorLost=true);can.addEventListener('webglcontextrestored',()=>vendorLost=false)}getContext(){return {isContextLost:()=>lost}}setPixelRatio(n){this.ratio=n}getPixelRatio(){return this.ratio}setSize(w,h){can.width=Math.floor(w*this.ratio);can.height=Math.floor(h*this.ratio)}
  render(scene,camera){assert.equal(lost,false);assert.equal(vendorLost,false);camera.updateMatrixWorld(true);draws.push({backing:[can.width,can.height],aspect:camera.aspect,fov:camera.fov,position:camera.position.toArray(),groups:scene.children[0].children.map(o=>o.uuid),background:scene.background?.getHexString(),detail:scene.getObjectByName('OEM photograph-informed exterior · nominal, inert')?.visible,capsule:scene.getObjectByName('Virtual_fixture_mount')?.visible,guard:scene.getObjectByName('Toe_guard')?.visible})}setAnimationLoop(){}dispose(){disposed++}}
 class Control extends ActualOrbitControls{constructor(cam,el){super(cam,el);orbit=this}change(){this.dispatchEvent({type:'change'})}}
 const createGesture=(c,w,fire,en)=>{witness=w;enabled=en;fireTap=fire;return {clear(){clear++},install(){},dispose(){}}};
 const env=new Function('T','GLTFLoader','OrbitControls','createGesture','guardCanvasPointers','bindNativeOrbitPointers','D','document','window','navigator','ResizeObserver','MutationObserver','fetch',`const {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,previewPose,directViews,historyViews,assets,addCoverDetails,partBounds,pickDocumentary,visiblePartPoint,pressable}=D;${source}\nreturn {done:setup()};`)({...T,WebGLRenderer:Renderer},Loader,Control,createGesture,guardCanvasPointers,bindNativeOrbitPointers,D,doc,win,{},class{constructor(cb){ro=cb}observe(){}disconnect(){}},class{constructor(cb){mo=cb}observe(){}disconnect(){}},async url=>url===D.assets.direct.url?pending:new Response(history));
 return {get,can,doc,win,finish:async()=>{resolve(new Response(direct));await env.done},lose:()=>{lost=true;can.emit('webglcontextlost')},restore:()=>{lost=false;can.emit('webglcontextrestored')},nativeLoss:()=>{lost=true},depart:()=>win.emit('pagehide'),resize:(w,h)=>{width=w;height=h},moveOrigin:(x,y)=>{originX=x;originY=y},labelMeasure:(b)=>{labelOverride=b},onLabelRead:f=>{layoutRead=f},observe:()=>ro(),theme:()=>mo(),orbit:()=>orbit.change(),redraw:()=>orbit.change(),witness:()=>witness(),enabled:()=>enabled(),tap:(x,y)=>fireTap({clientX:x,clientY:y},witness()),cameraPose:()=>[...orbit.object.position.toArray(),...orbit.object.quaternion.toArray(),...orbit.target.toArray()],pointers:()=>[...orbit._pointers],state:()=>({draws:[...draws],disposed,clear,vendorLost})};
}
test('Actual documentary source native loss before pending GLB cannot render before genuine next-task restore',async()=>{
 const h=await harness();h.lose();assert.equal(h.state().vendorLost,true);await h.finish();assert.equal(h.state().draws.length,0);assert.equal(h.witness(),null);
 h.resize(227.4,300);h.restore();assert.equal(h.state().draws.length,0);await task();assert.ok(h.state().draws.length>0);assert.deepEqual(h.state().draws.at(-1).backing,[227,300]);assert.equal(h.witness().asset,'direct');assert.match(h.get('asset').textContent,/Original metric GLB loaded/);
});
test('Actual documentary source pending load can restore while unavailable; loaded scene draws only at positive native viewport',async()=>{
 const h=await harness();h.lose();h.restore();await task();assert.equal(h.state().draws.length,0);
 h.resize(0,300);await h.finish();assert.equal(h.state().draws.length,0);h.theme();h.orbit();assert.equal(h.witness(),null);
 h.resize(242.4,300);h.redraw();assert.deepEqual(h.state().draws.at(-1).backing,[242,300]);assert.equal(h.state().draws.at(-1).aspect,242.4/300);
 const n=h.state().draws.length;for(const [w,b]of [[.25,.25],[0,300],[NaN,300]]){h.resize(w,b);h.observe();h.theme();h.orbit();h.redraw();assert.equal(h.enabled(),false);assert.equal(h.state().draws.length,n)}
 h.resize(270,300);h.theme();assert.deepEqual(h.witness().backing,[270,300]);assert.ok(h.state().draws.length>n);
});
test('Actual documentary source pagehide before asynchronous asset or restore completion disposes once, no stale draw',async()=>{
 const h=await harness();h.lose();h.restore();h.depart();await task();assert.equal(h.state().disposed,1);await h.finish();assert.equal(h.state().draws.length,0);assert.equal(h.state().disposed,1);h.depart();assert.equal(h.state().disposed,1);
});
test('Actual documentary source installed historical mode loads exact passive original-coordinate geometry without rescaling',async()=>{
 const h=await harness();await h.finish();const original=h.state().draws.at(-1).groups[0];h.get('asset-mode').value='history';h.get('asset-mode').emit('change');
 for(let i=0;i<80&&!h.get('asset').textContent.includes('Installed Palace geometry');i++)await task();
 assert.match(h.get('asset').textContent,/Installed Palace geometry/);assert.equal(h.enabled(),true);assert.equal(h.witness().asset,'history');assert.notEqual(h.state().draws.at(-1).groups[0],original);
 const n=h.state().draws.length;h.get('asset-mode').value='direct';h.get('asset-mode').emit('change');await task();assert.equal(h.witness().asset,'direct');assert.equal(h.state().draws.at(-1).groups[0],original);assert.ok(h.state().draws.length>n);
});


test('Actual documentary viewer wiring blocks synthetic zoom and unheld native camera motion while preserving trusted orbit',async()=>{
 const h=await harness();await h.finish();let p=h.cameraPose();h.can.emit('wheel',{isTrusted:false,deltaY:-120});assert.deepEqual(h.cameraPose(),p);
 h.can.emit('wheel',{deltaY:-120});assert.notDeepEqual(h.cameraPose(),p);p=h.cameraPose();h.can.emit('pointerdown');h.doc.emit('pointermove',{target:h.can,buttons:0,pageX:260,clientX:260});assert.deepEqual(h.cameraPose(),p);assert.deepEqual(h.pointers(),[]);
 h.can.emit('pointerdown');h.doc.emit('pointermove',{target:h.can,pageX:260,clientX:260});assert.notDeepEqual(h.cameraPose(),p);h.doc.emit('pointerup',{target:h.can});assert.deepEqual(h.pointers(),[]);h.depart();
});

test('Trusted current Document visibility return redraws exact hidden theme at same positive viewport, not hidden/zero/lost/retired',async()=>{
 const h=await harness();await h.finish();const start=h.state().draws.at(-1),n=h.state().draws.length,pose=h.cameraPose();assert.equal(start.background,'e8dfce');
 h.doc.hidden=true;h.doc.emit('visibilitychange');h.doc.documentElement.dataset.theme='dark';h.theme();assert.equal(h.state().draws.length,n);assert.equal(h.witness(),null);
 h.doc.hidden=false;h.doc.emit('visibilitychange',{isTrusted:false});h.doc.emit('visibilitychange',{target:h.get('other')});assert.equal(h.state().draws.length,n);
 h.doc.emit('visibilitychange');assert.equal(h.state().draws.length,n+1);assert.equal(h.state().draws.at(-1).background,'302f2d');assert.deepEqual(h.state().draws.at(-1).backing,start.backing);assert.deepEqual(h.cameraPose(),pose);
 h.doc.hidden=true;h.doc.emit('visibilitychange');h.doc.documentElement.dataset.theme='light';h.theme();const m=h.state().draws.length;
 h.resize(0,300);h.doc.hidden=false;h.doc.emit('visibilitychange');assert.equal(h.state().draws.length,m);
 h.resize(600,400);h.lose();h.doc.emit('visibilitychange');assert.equal(h.state().draws.length,m);h.restore();await task();assert.equal(h.state().draws.at(-1).background,'e8dfce');
 const z=h.state().draws.length;h.depart();h.doc.emit('visibilitychange');assert.equal(h.state().draws.length,z);assert.equal((h.doc.handlers.visibilitychange??[]).length,0);
});



test('Actual source selection and key preview require trusted current direct geometry; asset swap and ordinary click preserve source',async()=>{
 const h=await harness();await h.finish();assert.equal(h.state().draws.at(-1).detail,true);
 const select=h.get('part');select.value='58';select.emit('change');assert.match(h.get('part-info').textContent,/Function key F1/);assert.equal(h.get('part-label').hidden,false);assert.equal(h.get('key-preview').disabled,false);
 const n=h.state().draws.length;h.get('key-preview').emit('click',{isTrusted:false});assert.equal(h.state().draws.length,n);
 h.get('key-preview').emit('click');assert.match(h.get('key-preview').textContent,/Release selected/);h.get('key-preview').emit('click');assert.match(h.get('key-preview').textContent,/Press selected/);
 h.get('exterior-preview').emit('click');assert.equal(h.state().draws.at(-1).detail,false);assert.equal(h.get('key-preview').disabled,true);
 h.get('exterior-preview').emit('click');assert.equal(h.state().draws.at(-1).detail,true);h.resize(255,340);h.observe();
 const b=h.get('part-label').getBoundingClientRect(),c=h.can.getBoundingClientRect();assert.ok(b.x>=c.x&&b.y>=c.y&&b.x+b.width<=c.x+c.width&&b.y+b.height<=c.y+c.height);
 h.nativeLoss();h.get('key-preview').emit('click');assert.equal(h.get('part-label').hidden,true);assert.equal(h.get('key-preview').disabled,true);h.lose();h.restore();await task();assert.equal(h.get('part-label').hidden,false);assert.match(h.get('key-preview').textContent,/Press selected/);
 h.depart();assert.equal(h.get('part-label').hidden,true);
});
