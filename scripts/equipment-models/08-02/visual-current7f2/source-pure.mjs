// Exact actual source data, synthetic CPU transforms only. No WebGL/browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {admittedURL,rigidFrame,technicalCamera,POSES,paintedInputGate,createVisualReview} from './review.mjs';
const dir=resolve(process.argv[2]),archive=process.argv[3];
const T=await import(pathToFileURL(resolve(dir,'build/three.module.js')));
const {GLTFLoader}=await import(pathToFileURL(resolve(dir,'examples/jsm/loaders/GLTFLoader.js')));
assert.equal(T.REVISION,'182');
const raw=readFileSync(archive),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw),'0e4ad197ce8a6947157f2dee0d537376cdf7ceedd8522eafaa3ff1a966224316');
const bytes=Buffer.from(raw.toString().match(/globalThis\.BTS_MODEL="data:model\/gltf-binary;base64,([A-Za-z0-9+/=]+)"/)[1],'base64');
assert.equal(sha(bytes),'50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c');
const source=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
const scene=new T.Scene();scene.add(source);source.position.set(0,.9,0);scene.updateMatrixWorld(true);
const size=new T.Box3().setFromObject(source,true).getSize(new T.Vector3()).toArray();
assert.ok(size.every((v,i)=>Math.abs(v-[.68,.53,.7][i])<1e-6));
const frame=rigidFrame(T,source,scene);assert.ok(frame);
const original={};
for(const [name,spec] of Object.entries(POSES)){
 const c=technicalCamera(T,frame,name);assert.ok(c.isOrthographicCamera);
 assert.equal(c.right-c.left,spec.width);assert.equal(c.top-c.bottom,spec.width*3/4);
 original[name]={width:c.right-c.left,projection:c.projectionMatrix.toArray()};
 // Project exact authored target; it must be at center of the fixed camera.
 const v=new T.Vector3(...spec.target).applyMatrix4(frame).project(c);assert.ok(Math.abs(v.x)<1e-9&&Math.abs(v.y)<1e-9);
}
source.position.x=2;assert.equal(rigidFrame(T,source,scene),null,'pending transform refused');
source.rotation.y=.6;scene.updateMatrixWorld(true);const synthetic=rigidFrame(T,source,scene);assert.ok(synthetic);
for(const name of Object.keys(POSES))assert.deepEqual(technicalCamera(T,synthetic,name).projectionMatrix.toArray(),original[name].projection);
source.scale.setScalar(1.001);scene.updateMatrixWorld(true);assert.equal(rigidFrame(T,source,scene),null,'scaled donor refused');
source.scale.setScalar(1);scene.updateMatrixWorld(true);assert.ok(rigidFrame(T,source,scene));scene.remove(source);assert.equal(rigidFrame(T,source,scene),null,'detached refused');
const good='http://127.0.0.1:4321/equipment-prototypes/08-02/current/?visual7f2QA=1';
assert.ok(admittedURL(good));for(const bad of [good+'&visual7f2QA=1',good+'&other=1',good.replace('127.0.0.1','buildthesimulation.com'),good.split('?')[0],good.replace('http:','https:')])assert.equal(admittedURL(bad),false);
console.log('actual pinned GLB nominal source size',size,'eight fixed ortho (last fixed parked-only source datum) camera projections; synthetic rigid transform same scale; stale/scaled/detached/URL negatives PASS (no installed or browser claim)');

// Explicit source-only protocol tests: no real browser event or renderer.
let retire=0;const guard=paintedInputGate(()=>{retire++;guard.release();});
const e=(type,extra={})=>({type,isTrusted:true,prevented:0,stopped:0,preventDefault(){this.prevented++;},stopImmediatePropagation(){this.stopped++;},...extra});
function swallowed(v){assert.equal(guard.input(v),true);assert.equal(v.prevented,1);assert.equal(v.stopped,1);}
guard.begin();assert.equal(guard.input(e('pointerdown',{isTrusted:false,pointerId:1})),false);
swallowed(e('pointerdown',{pointerId:1}));assert.equal(retire,1);
assert.equal(guard.read().returning,true);
swallowed(e('wheel'));swallowed(e('keydown',{code:'KeyQ'}));
guard.normalReturned();assert.equal(guard.read().painted,false);
swallowed(e('pointerup',{pointerId:1}));swallowed(e('mouseup'));swallowed(e('click',{pointerId:1}));swallowed(e('keyup',{code:'KeyQ'}));
assert.equal(guard.input(e('pointerdown',{pointerId:2})),false);
guard.begin();guard.release();swallowed(e('wheel'));guard.normalReturned();assert.equal(guard.input(e('wheel')),false);
assert.equal(retire,1);assert.equal(guard.read().paired,0);
// Exact actual THREE objects with injected renderer callback protocol only.
// Source observer must not call scene audits or world update getters.
scene.add(source);scene.updateMatrixWorld(true);
const gl={drawingBufferWidth:1600,drawingBufferHeight:1200,isContextLost:()=>false};
const host={},canvas={isConnected:true,parentNode:host,width:1600,height:1200,getBoundingClientRect:()=>({x:100,y:100,width:1600,height:1200})};
const renderer={domElement:canvas,getContext:()=>gl,xr:{isPresenting:false},info:{render:{frame:0,calls:1,triangles:1}}};
globalThis.location={href:good};globalThis.document={hidden:false,documentElement:{dataset:{theme:'light'}}};globalThis.devicePixelRatio=1;
const events=new Map();globalThis.window={addEventListener:(k,f)=>events.set(k,f),removeEventListener:k=>events.delete(k)};
Object.defineProperty(window,'wedgeAudit',{get(){throw Error('forbidden original mutating scene audit');}});
scene.background=new T.Color(0xe8dfce);const normal=new T.PerspectiveCamera(50,4/3,.01,20);normal.position.z=2;normal.updateMatrixWorld(true);
const owner={},session={},state={};const ownerRaw={lease:true,current:true,storageBlocked:false,graphicsLost:false,recoveryBlocked:false,readyAt:0,phase:'reset',raw:null,revision:0,events:0};
let settled=true,clock=0;const logical={phase:'reset',searchReadyAt:10,stageReadyAt:9,headReadyAt:8,manualReadyAt:7};
// Execute the exact small projected scene predicate with explicit synthetic
// clock/pose inputs; this is not an actual browser or a motion claim.
const body=readFileSync(new URL('./capture.py',import.meta.url),'utf8').match(/^  parked:(.*),$/m)?.[1];assert.ok(body);
const parked=new Function('get','physicalHeld','manualInput','scopeActive','sourceActive','machine','performance','directQA','handQA','activeSession','xrRequestPending','renderer','return ('+body+')')(()=>logical,()=>false,null,false,()=>false,{cyclePoseReady:()=>settled},{now:()=>clock},null,null,null,false,renderer);
for(const extras of [[{},null,null,false,renderer],[null,{},null,false,renderer],[null,null,{},false,renderer],[null,null,null,true,renderer],[null,null,null,false,{xr:{isPresenting:true}}]]){
 const pred=new Function('get','physicalHeld','manualInput','scopeActive','sourceActive','machine','performance','directQA','handQA','activeSession','xrRequestPending','renderer','return ('+body+')')(()=>logical,()=>false,null,false,()=>false,{cyclePoseReady:()=>true},{now:()=>10},...extras);
 assert.equal(pred(),false,'XR/hand capture must be refused');
}
const review=createVisualReview({T,renderer,scene,root:source,host,getOwner:()=>({owner,session,state,raw:ownerRaw}),sceneState:()=>({physicalInput:null}),parked,normalAllowed:()=>true,ready:()=>true,invalidate:()=>{}});
assert.equal(review.request('front'),false,'wall time before current readiness refused');
clock=10;settled=false;assert.equal(review.request('front'),false,'unsettled reset refused');
settled=true;assert.equal(review.request('front'),true);
settled=false;assert.equal(review.before(normal),null);assert.equal(review.read().receipt,null);
assert.equal(review.stateRead().interlock.painted,false);
settled=true;assert.equal(review.request('front'),true);const token=review.before(normal);assert.ok(token);
const mesh=token.restore[0][0];mesh.onAfterRender(renderer,scene,token.camera,mesh.geometry,mesh.material,null);
renderer.info.render.frame++;review.after(token,true);
assert.equal(review.read().receipt?.name,'front');assert.equal(review.read().receipt.ordinaryCamera.uuid,normal.uuid);
review.release();assert.equal(review.stateRead().interlock.painted,true);
review.normalReturned(normal,token.camera,true);assert.equal(review.stateRead().interlock.painted,true);assert.equal(review.normalRead().witness,null,'technical draw never a normal witness');
review.normalReturned(normal,normal,false);assert.equal(review.stateRead().interlock.painted,true);assert.equal(review.normalRead().witness,null,'incomplete draw never a normal witness');
const blockedEvent=e('pointerdown',{pointerId:17});events.get('pointerdown')(blockedEvent);assert.equal(blockedEvent.stopped,1);
const fence=review.normalRead().frame;renderer.info.render.frame++;review.normalReturned(normal,normal,true);assert.equal(review.stateRead().interlock.painted,false);const witness=review.normalRead();assert.equal(witness.frame,fence+1);assert.equal(witness.witness.actualCamera.uuid,normal.uuid);assert.equal(witness.witness.raw.lease,true);assert.equal(witness.witness.sourceDrawsOnly,false);assert.equal(witness.witness.rendererFrame,fence+1);
renderer.info.render.frame++;assert.equal(review.normalRead().witness,null,'stale actual renderer frame refused');renderer.info.render.frame--;normal.position.x+=.1;normal.updateMatrixWorld(true);assert.equal(review.normalRead().witness,null,'changed camera refused');normal.position.x-=.1;normal.updateMatrixWorld(true);assert.ok(review.normalRead().witness);ownerRaw.storageBlocked=true;assert.equal(review.normalRead().witness,null,'changed authority refused');ownerRaw.storageBlocked=false;
const up=e('pointerup',{pointerId:17});events.get('pointerup')(up);assert.equal(up.stopped,1);
review.dispose();assert.equal(events.size,0);
console.log('Synthetic source-owner callback and painted input interlock protocol PASS (not browser)');
