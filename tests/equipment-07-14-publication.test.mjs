import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader as ActualLoader} from 'three/addons/loaders/GLTFLoader.js';
import {adaptThreeSource} from '../scripts/viewer-publication.mjs';
import {createStation,exportDrawing,targets} from '../public/equipment/07-14/drawing.mjs';
import * as D from '../src/lib/equipment/07-14/documentary.mjs';
import * as S from '../src/lib/equipment/07-14/archive-ledger.mjs';
import {pickFrontmost} from '../src/lib/equipment/07-14/gesture.mjs';
const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const publisherRaw=file('public/scripts/viewer-theme.js');
const sourceRaw=kind=>file(kind==='documentary'?'src/lib/equipment/07-14/client.mjs':'src/lib/equipment/07-14/archive-rig.mjs');
const markup=kind=>file(kind==='documentary'?'src/pages/simulations/equipment/07-14/simulator.astro':'src/components/equipment/TSXArchive.astro');
const canvasId=kind=>kind==='documentary'?'tsx-model':'tsx-archive-model';
const direct=readFileSync(new URL('../public/equipment/07-14/tsx60086a-documentary.glb',import.meta.url));
function target(){return {handlers:{},dataset:{},style:{},children:[],value:'',textContent:'',disabled:false,hidden:false,checked:true,width:0,height:0,
 addEventListener(k,f,capture=false){(this.handlers[k]??=[]).push({f,capture:!!capture})},
 removeEventListener(k,f){this.handlers[k]=(this.handlers[k]??[]).filter(x=>x.f!==f)},
 emit(k,v={}){const e={type:k,isTrusted:true,target:this,currentTarget:this,cancelable:true,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...v};for(const x of [...(this.handlers[k]??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(e.stopped)break;x.f(e)}return e},
 dispatchEvent(e){return this.emit(e.type,{isTrusted:false})},setAttribute(){},querySelectorAll(){return []},querySelector(){return this.button??=target()},replaceChildren(...v){this.children=v},
 getContext(){return new Proxy({font:'bold 42px Twentieth Century',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*n*.58,actualBoundingBoxAscent:n*.72,actualBoundingBoxDescent:n*.06}}},{get:(o,k)=>k in o?o[k]:()=>{}})}}}
async function harness(kind,forceUnprotected=false){
 // Extract the actual current canvas declaration; negative control removes
 // exactly the production opt-out attribute without changing either source renderer.
 const declaration=markup(kind).match(new RegExp('<canvas id="'+canvasId(kind)+'"[^>]*>'))?.[0];
 assert.ok(declaration);const protectedSource=/data-bts-preserve-backdrop=""/.test(declaration);assert.equal(protectedSource,true);
 const attrs=new Set(forceUnprotected?[]:['data-bts-preserve-backdrop']);let width=600,height=400,theme='light',publisherSync,sourceObserver,queue=[],nextRAF=1,draws=[];
 const E=new Map(),get=id=>{if(!E.has(id))E.set(id,target());return E.get(id)},can=get('model');can.getBoundingClientRect=()=>({x:0,y:0,width,height});
 Object.assign(can,{isConnected:true,setAttribute:k=>attrs.add(k),hasAttribute:k=>attrs.has(k)});
 get('viewport').getBoundingClientRect=()=>({x:0,y:0,width,height});
 const doc=Object.assign(target(),{hidden:false,documentElement:{dataset:{theme}},getElementById:id=>get(id==='tsx-model'?'model':id),createElement:()=>target()});
 const win=Object.assign(target(),{devicePixelRatio:1});const scope={};
 new Function('window','document','getComputedStyle','MutationObserver','requestAnimationFrame','cancelAnimationFrame','globalThis',publisherRaw)(win,doc,()=>({getPropertyValue:()=>theme==='dark'?'#302f2d':'#e8dfce'}),class{constructor(f){publisherSync=f}observe(){}},f=>{const id=nextRAF++;queue.push({id,f});return id},id=>{queue=queue.filter(x=>x.id!==id)},scope);
 scope.BTSViewer.color(); // actual initial palette before actual source constructor
 class Renderer{
  constructor(){this.domElement=can;this.xr={isPresenting:false,enabled:false};this.ratio=1;this.clear=new T.Color('#e8dfce')}
  getContext(){return{isContextLost:()=>false}}getRenderTarget(){return null}getScissorTest(){return false}getClearAlpha(){return 1}getClearColor(o){return o.copy(this.clear)}setClearColor(c){this.clear.set(c)}
  setPixelRatio(n){this.ratio=n}getPixelRatio(){return this.ratio}setSize(w,h){can.width=Math.floor(w*this.ratio);can.height=Math.floor(h*this.ratio)}
  render(scene,camera){camera.updateMatrixWorld(true);draws.push({css:[width,height],backing:[can.width,can.height],matte:(scene.background?.isColor?scene.background:this.clear).getHexString()})}
  setAnimationLoop(){}dispose(){}
 }
 class Controls{constructor(cam){this.cam=cam;this.target=new T.Vector3()}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const createGesture=()=>({clear(){},install(){},dispose(){}}),guard=()=>()=>{},bind=(c,el,clear)=>({retire:clear,dispose(){c.dispose()}}),RO=class{observe(){}disconnect(){}},MO=class{constructor(cb){sourceObserver=cb}observe(){}disconnect(){}};
 // Use the exact current build transform, not an equivalent handwritten replacement.
 let source=adaptThreeSource(sourceRaw(kind)).replace(/^import .*;$/gm,'');
 assert.ok(source.includes('globalThis.BTSViewer?.constructorFor(T.WebGLRenderer)'));
 if(kind==='documentary'){
  source=source.replace(/\nsetup\(\);\s*$/,'');
  const asset=await new ActualLoader().parseAsync(direct.buffer.slice(direct.byteOffset,direct.byteOffset+direct.byteLength),'');
  const run=new Function('T','GLTFLoader','OrbitControls','createStation','exportDrawing','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','D','document','window','navigator','ResizeObserver','MutationObserver','globalThis',`const {directParts,installedParts,viewPlan,resolveNodes,documentaryOwners,historicalBounds}=D;${source}\nreturn setup();`);
  await run({...T,WebGLRenderer:Renderer},class{loadAsync(){return Promise.resolve(asset)}},Controls,createStation,exportDrawing,targets,createGesture,pickFrontmost,guard,bind,D,doc,win,{},RO,MO,scope);
 }else{
  source=source.replace(/export /g,'');
  const build=new Function('T','OrbitControls','slots','items','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver','globalThis',source+'\nreturn createRig;');
  const rig=build({...T,WebGLRenderer:Renderer},Controls,S.slots,S.items,S.targets,createGesture,pickFrontmost,guard,bind,doc,win,RO,MO,scope)(can,()=>{},()=>true,()=>true);rig.update(S.initial(),S.solve(S.initial()));
 }
 assert.ok(draws.length>0);assert.equal(draws.at(-1).matte,'e8dfce');assert.ok(attrs.has('data-bts-3d'));
 function turn(t,w,h){
  width=w;height=h;theme=t;doc.documentElement.dataset.theme=t;
  publisherSync();sourceObserver(); // same producer order: Layout wrapper then source observer
  const pending=queue;queue=[];for(const q of pending)q.f();
 }
 return {draws,turn,attrs};
}
test('Exact unchanged production publisher reproduces both V2 stale-frame camera redraws without canvas opt-out',async()=>{
 for(const kind of ['documentary','point-tray']){
  const h=await harness(kind,true),before=h.draws.length;h.turn('dark',0,0);
  assert.equal(h.draws.length,before+1,kind);assert.deepEqual(h.draws.at(-1).css,[0,0]);assert.deepEqual(h.draws.at(-1).backing,[600,400]);assert.equal(h.draws.at(-1).matte,'302f2d');assert.equal(h.attrs.has('data-bts-preserve-backdrop'),false);
 }
});
test('Exact current source canvas opt-outs suppress publisher stale redraw; both real source render paths retain guarded light/dark matte',async()=>{
 for(const kind of ['documentary','point-tray']){
  const h=await harness(kind),before=h.draws.length;assert.ok(h.attrs.has('data-bts-preserve-backdrop'));
  h.turn('dark',0,0);assert.equal(h.draws.length,before,kind);h.turn('light',.25,.25);assert.equal(h.draws.length,before,kind);
  h.turn('dark',242.4,300);assert.ok(h.draws.length>before);assert.deepEqual(h.draws.at(-1).css,[242.4,300]);assert.deepEqual(h.draws.at(-1).backing,[242,300]);assert.equal(h.draws.at(-1).matte,'302f2d');
  const n=h.draws.length;h.turn('light',242.8,300);assert.ok(h.draws.length>n);assert.deepEqual(h.draws.at(-1).css,[242.8,300]);assert.deepEqual(h.draws.at(-1).backing,[242,300]);assert.equal(h.draws.at(-1).matte,'e8dfce');
  assert.ok(h.draws.every(d=>d.css[0]>=1&&d.css[1]>=1),kind);
 }
});


test('Canonical source typography is explicit on drawing and archive labels',()=>{
 const layout=file('src/layouts/Layout.astro');assert.match(layout,/--font-heading:\s*"Twentieth Century"/);
 assert.match(sourceRaw('documentary'),/28px Twentieth Century/);
 const tray=sourceRaw('point-tray');assert.match(tray,/g\.font='bold '\+size\+'px Twentieth Century, Arial, sans-serif'/);
 assert.match(tray,/document\.fonts\?\.load\('bold 42px "Twentieth Century"'\)/);
 assert.match(tray,/g\.measureText\(text\)/);assert.match(tray,/g\.fillText\(text,fit\.x,fit\.y\)/);assert.doesNotMatch(tray,/g\.fillText\(text,fit\.x,fit\.y,/);
 assert.match(markup('point-tray'),/font-family:var\(--font-heading,"Twentieth Century",Arial,sans-serif\)/);
});
