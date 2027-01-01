import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader as ActualLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls as ActualOrbitControls} from 'three/addons/controls/OrbitControls.js';
import {guardCanvasPointers,bindNativeOrbitPointers} from '../src/lib/equipment/08-11/camera-input.mjs';
import * as D from '../src/lib/equipment/08-11/documentary.mjs';
import * as H from '../src/lib/equipment/08-11/enhanced-model.mjs';
import {inspect} from '../public/equipment/08-11/solver.mjs';
const artwork=JSON.parse(readFileSync(new URL('../public/equipment/08-11/example-artwork.json',import.meta.url)));
const raw=readFileSync(new URL('../src/lib/equipment/08-11/review-client.mjs',import.meta.url),'utf8');
const source=raw.replace(/^import .*;$/gm,'').replace(/\nsetup\(\);/,'');
const direct=readFileSync(new URL('../public/equipment/08-11/protomat-s104.glb',import.meta.url)),history=readFileSync(new URL('../public/simulations/crystal-palace/working-models/08-11.glb.gz',import.meta.url));
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const task=()=>new Promise(r=>setTimeout(r,20));
function target(){return {handlers:{},dataset:{},style:{},children:[],value:'',textContent:'',disabled:false,hidden:false,checked:true,width:0,height:0,
 addEventListener(k,f,capture=false){(this.handlers[k]??=[]).push({f,capture:!!capture})},
 removeEventListener(k,f){this.handlers[k]=(this.handlers[k]??[]).filter(x=>x.f!==f)},
 emit(k,v={}){const e={type:k,isTrusted:true,target:this,currentTarget:this,cancelable:true,clientX:200,clientY:180,pageX:200,pageY:180,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:k==='pointerup'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,deltaX:0,deltaY:0,deltaZ:0,deltaMode:0,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...v};for(const x of [...(this.handlers[k]??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(e.stopped)break;x.f(e)}return e},
 setAttribute(){},querySelectorAll(){return []},querySelector(){return this.button??=target()},replaceChildren(...v){this.children=v},
 getContext(){return new Proxy({},{get:()=>()=>{}})}}}
// The existing cases isolate the exact original-asset startup path using the
// same source with only the initial named asset selection changed. New default
// cases below use the unmodified production source entry and live Three geometry.
async function harness({initial='direct'}={}){
 let width=600,height=400,lost=false,vendorLost=false,disposed=0,draws=[],ro,mo,orbit,witness,enabled,clear=0,fireTap,renderedScene;
 const E=new Map(),get=id=>{if(!E.has(id))E.set(id,target());return E.get(id)},can=get('model');can.getBoundingClientRect=()=>({x:0,y:0,width,height});get('viewport').getBoundingClientRect=()=>({x:0,y:0,width,height});get('part-label').getBoundingClientRect=()=>({x:0,y:0,width:Math.min(130,width*.8),height:24});
 get('gauge').value='.8';
 const doc=Object.assign(target(),{hidden:false,documentElement:{dataset:{theme:'light'}},getElementById:id=>get(id.slice(8)),createElement:()=>target()});
 const win=Object.assign(target(),{devicePixelRatio:1,document:doc});doc.defaultView=win;doc.elementFromPoint=()=>can;const captures=new Set();Object.assign(can,{ownerDocument:doc,isConnected:true,getRootNode:()=>doc,setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)});Object.defineProperties(can,{clientWidth:{get:()=>width},clientHeight:{get:()=>height}});let resolve;
 const pending=new Promise(r=>resolve=r);const asset=await new ActualLoader().parseAsync(direct.buffer.slice(direct.byteOffset,direct.byteOffset+direct.byteLength),'');
 class Loader{loadAsync(){return pending}parseAsync(b,path){return new ActualLoader().parseAsync(b,path)}}
 class Renderer{constructor(){this.xr={isPresenting:false,enabled:false};this.ratio=1;can.addEventListener('webglcontextlost',()=>vendorLost=true);can.addEventListener('webglcontextrestored',()=>vendorLost=false)}getContext(){return {isContextLost:()=>lost}}setPixelRatio(n){this.ratio=n}getPixelRatio(){return this.ratio}setSize(w,h){can.width=Math.floor(w*this.ratio);can.height=Math.floor(h*this.ratio)}
  render(scene,camera){renderedScene=scene;assert.equal(lost,false);assert.equal(vendorLost,false);camera.updateMatrixWorld(true);draws.push({backing:[can.width,can.height],aspect:camera.aspect,fov:camera.fov,position:camera.position.toArray(),groups:scene.children[0].children.map(o=>o.uuid),background:scene.background?.getHexString()})}setAnimationLoop(){}dispose(){disposed++}}
 class Control extends ActualOrbitControls{constructor(cam,el){super(cam,el);orbit=this}change(){this.dispatchEvent({type:'change'})}}
 const createGesture=(c,w,fire,en)=>{witness=w;enabled=en;fireTap=fire;return {clear(){clear++},install(){},dispose(){}}};
 const entry=initial==='direct'?source.replace("await setAsset('enhanced');","await setAsset('direct');"):source;assert.ok(initial==='enhanced'||entry!==source);
 const env=new Function('T','GLTFLoader','OrbitControls','createGesture','artwork','inspect','guardCanvasPointers','bindNativeOrbitPointers','D','H','document','window','navigator','ResizeObserver','MutationObserver','fetch',`const {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,previewPose,directViews,historyViews,enhancedViews,visibleAnchor,frontmost}=D;const {createEnhancedModel,enhancedParts}=H;${entry}\nreturn {done:setup()};`)({...T,WebGLRenderer:Renderer},Loader,Control,createGesture,artwork,inspect,guardCanvasPointers,bindNativeOrbitPointers,D,H,doc,win,{},class{constructor(cb){ro=cb}observe(){}disconnect(){}},class{constructor(cb){mo=cb}observe(){}disconnect(){}},async()=>new Response(history));
 return {get,can,doc,win,model:()=>renderedScene?.children[0].children[0],finish:async()=>{resolve(asset);await env.done},lose:()=>{lost=true;can.emit('webglcontextlost')},restore:()=>{lost=false;can.emit('webglcontextrestored')},nativeLoss:()=>{lost=true},depart:()=>win.emit('pagehide'),resize:(w,h)=>{width=w;height=h},observe:()=>ro(),theme:()=>mo(),orbit:()=>orbit.change(),redraw:()=>orbit.change(),witness:()=>witness(),enabled:()=>enabled(),tap:(x,y)=>fireTap({clientX:x,clientY:y},witness()),cameraPose:()=>[...orbit.object.position.toArray(),...orbit.object.quaternion.toArray(),...orbit.target.toArray()],pointers:()=>[...orbit._pointers],state:()=>({draws:[...draws],disposed,clear,vendorLost})};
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
test('Actual documentary source native pre-event loss immediately retires old floating label, preserves passive selection, and admits only a genuine restored frame',async()=>{
 const h=await harness();await h.finish();const n=h.state().draws.length,label=h.get('part-label'),status=h.get('asset');assert.equal(label.hidden,false);assert.match(status.textContent,/Original metric GLB loaded/);const old=[label.style.left,label.style.top];
 h.nativeLoss();h.get('part').value='head';h.get('part').emit('change');assert.match(h.get('part-info').textContent,/Stationary head/);assert.equal(label.hidden,true);assert.match(status.textContent,/no current documentary frame/);assert.deepEqual([label.style.left,label.style.top],old);assert.equal(h.state().draws.length,n);
 h.theme();h.orbit();h.observe();assert.equal(label.hidden,true);assert.equal(h.witness(),null);assert.equal(h.state().draws.length,n);h.can.emit('webglcontextrestored',{isTrusted:false});assert.equal(h.state().draws.length,n);
 h.lose();h.restore();assert.equal(label.hidden,true);assert.equal(h.state().draws.length,n);await task();assert.ok(h.state().draws.length>n);assert.match(status.textContent,/Original metric GLB loaded/);assert.equal(label.hidden,false);assert.match(label.textContent,/Stationary head/);assert.match(h.get('part-info').textContent,/Stationary head/);
 h.depart();assert.equal(label.hidden,true);
});
test('Positive documentary frame is required for selected label and loaded status during zero extent and trusted visibility changes',async()=>{
 const h=await harness();await h.finish();const n=h.state().draws.length,label=h.get('part-label'),status=h.get('asset');assert.equal(label.hidden,false);
 h.resize(0,300);h.get('part').value='head';h.get('part').emit('change');assert.equal(label.hidden,true);assert.match(status.textContent,/Viewport unavailable/);assert.match(h.get('part-info').textContent,/Stationary head/);h.orbit();h.theme();assert.equal(h.state().draws.length,n);
 h.resize(600,400);h.redraw();assert.ok(h.state().draws.length>n);assert.equal(label.hidden,false);assert.match(status.textContent,/Original metric GLB loaded/);const m=h.state().draws.length;
 h.doc.hidden=true;h.doc.emit('visibilitychange');assert.equal(label.hidden,true);assert.match(status.textContent,/Document hidden/);h.theme();h.orbit();assert.equal(h.state().draws.length,m);h.doc.hidden=false;h.doc.emit('visibilitychange');assert.equal(label.hidden,false);assert.match(status.textContent,/Original metric GLB loaded/);
 h.can.isConnected=false;const z=h.state().draws.length;assert.equal(h.enabled(),false);assert.equal(label.hidden,true);assert.match(status.textContent,/Document canvas unavailable/);assert.equal(h.state().draws.length,z);h.can.isConnected=true;h.redraw();assert.equal(label.hidden,false);
 h.depart();assert.equal(label.hidden,true);
});
test('Actual documentary source installed historical mode loads exact passive original-coordinate geometry without rescaling',async()=>{
 const h=await harness();await h.finish();const original=h.state().draws.at(-1).groups[0];h.get('asset-mode').value='history';h.get('asset-mode').emit('change');
 for(let i=0;i<30&&!h.get('asset').textContent.includes('Installed Palace geometry');i++)await task();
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

test('Original direct dry hood preview is trusted, only source direct hood moves, history remains passive',async()=>{
 const h=await harness();await h.finish();const before=h.state().draws.length,hood=h.model().getObjectByName('acoustic_hood');assert(hood);
 h.get('guard-preview').emit('click',{isTrusted:false});assert.equal(h.state().draws.length,before);h.get('guard-preview').emit('click');assert.equal(hood.rotation.x,-.78);assert.match(h.get('guard-preview').textContent,/Close dry hood/);assert.equal(h.get('head-preview').disabled,true);
 h.get('asset-mode').value='history';h.get('asset-mode').emit('change');for(let i=0;i<30&&h.witness()?.asset!=='history';i++)await task();assert.equal(hood.rotation.x,0);assert.equal(h.get('guard-preview').disabled,true);assert.equal(h.get('head-preview').disabled,true);assert.equal(h.get('coupon-preview').disabled,true);const n=h.state().draws.length;h.get('head-preview').emit('click');assert.equal(h.state().draws.length,n);h.depart()
});
test('Actual production enhanced source guard and same inert head/cable/coupon geometry; three exact selectable modes',async()=>{
 const h=await harness({initial:'enhanced'});await h.finish();assert.equal(h.witness().asset,'enhanced');assert.match(h.get('asset').textContent,/Photo-informed S104/);assert.equal(h.get('part').children.length,20);
 const model=h.model(),hood=model.getObjectByName('Dry documentary hood pivot'),head=model.getObjectByName('Dry horizontal inspection head carrier'),coupon=model.getObjectByName('Exact source artwork specimen'),display=model.getObjectByName('Illustrative copper display panel');assert(hood&&head&&coupon&&display);
 const n=h.state().draws.length;h.get('guard-preview').emit('click',{isTrusted:false});h.get('head-preview').emit('click');assert.equal(hood.rotation.x,0);assert.equal(head.position.x,0);assert.equal(h.state().draws.length,n);
 h.get('guard-preview').emit('click');assert.equal(hood.rotation.x,H.dryPose.hoodAngle);assert.equal(h.get('head-preview').disabled,false);h.get('head-preview').emit('click');assert.equal(head.position.x,H.dryPose.headOffset);assert.equal(h.get('part').value,'1110');
 h.get('coupon-preview').emit('click');assert.equal(coupon.visible,true);assert.equal(display.visible,false);assert.equal(head.position.x,H.dryPose.headOffset);assert.equal(h.get('part').value,'1116');
 h.get('guard-preview').emit('click');assert.equal(hood.rotation.x,0);assert.equal(head.position.x,0);assert.equal(h.get('head-preview').disabled,true);
 h.get('asset-mode').value='direct';h.get('asset-mode').emit('change');await task();assert.equal(h.witness().asset,'direct');assert.notEqual(h.model(),model);assert.equal(coupon.visible,false);
 h.get('asset-mode').value='history';h.get('asset-mode').emit('change');for(let i=0;i<30&&h.witness()?.asset!=='history';i++)await task();assert.equal(h.witness().asset,'history');assert.notEqual(h.model(),model);
 h.get('asset-mode').value='enhanced';h.get('asset-mode').emit('change');await task();assert.equal(h.witness().asset,'enhanced');assert.equal(h.model(),model);assert.equal(hood.rotation.x,0);assert.equal(head.position.x,0);assert.equal(coupon.visible,false);h.depart()
});
test('Enhanced source rejects physical pose changes during held context, hidden/zero canvas and retired document',async()=>{
 const h=await harness({initial:'enhanced'});await h.finish();const m=h.model(),hood=m.getObjectByName('Dry documentary hood pivot'),head=m.getObjectByName('Dry horizontal inspection head carrier'),coupon=m.getObjectByName('Exact source artwork specimen');
 const reject=()=>{const n=h.state().draws.length;h.get('guard-preview').emit('click');h.get('head-preview').emit('click');h.get('coupon-preview').emit('click');h.get('part').value='1116';h.get('part').emit('change');assert.equal(hood.rotation.x,0);assert.equal(head.position.x,0);assert.equal(coupon.visible,false);assert.equal(h.state().draws.length,n)};
 h.lose();reject();h.restore();await task();h.doc.hidden=true;h.doc.emit('visibilitychange');reject();h.doc.hidden=false;h.doc.emit('visibilitychange');h.resize(0,300);h.observe();reject();h.resize(600,400);h.redraw();h.depart();reject()
});
