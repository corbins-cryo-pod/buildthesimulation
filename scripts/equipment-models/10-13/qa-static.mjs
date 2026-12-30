// Local CPU source-observer/independent-nearest verification ONLY, not browser or native evidence.
import assert from 'node:assert/strict';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {resolve} from 'node:path';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildRig,preserveHistoryMatrices,fixedView} from '../../../src/lib/equipment/10-13/passive-rig.mjs';import {SOURCES,initial} from '../../../public/equipment/10-13/passive-session.mjs';import {parseMap} from '../../../public/equipment/10-13/solver.mjs';
globalThis.self??=globalThis;globalThis.ProgressEvent??=class ProgressEvent{};globalThis.createImageBitmap??=async b=>{const a=new Uint8Array(await b.arrayBuffer()),d=new DataView(a.buffer);assert.deepEqual([...a.slice(0,8)],[137,80,78,71,13,10,26,10]);return {width:d.getUint32(16),height:d.getUint32(20),close(){}}};
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const root=process.cwd(),rt=readFileSync('scripts/equipment-models/10-13/qa-runtime.js','utf8'),slice=(a,b)=>{const i=rt.indexOf(a),j=rt.indexOf(b,i);assert.ok(i>=0&&j>i);return rt.slice(i,j)},bytes=k=>readFileSync('public'+SOURCES[k].path);
const parse=async(k)=>{let b=bytes(k);if(k==='history')b=gunzipSync(b);const a=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=await new GLTFLoader().parseAsync(a,'');return k==='history'?preserveHistoryMatrices(g,a):g.scene};
const map=parseMap(bytes('map').toString()),[shank,assembly,history]=await Promise.all(['shank','assembly','history'].map(parse)),rig=buildRig(shank,assembly,history,map),scene=new T.Scene();scene.add(rig.root);rig.pose(initial(),map);
const canvas={id:'nc-model',width:600,height:450,ownerDocument:{},isConnected:true,getBoundingClientRect(){return {x:0,y:0,width:600,height:450}}},doc=canvas.ownerDocument;
const frame=new Function('document','devicePixelRatio','rect',slice(' const encode=a=>',' function installGeometry')+'return geometryFrame')(doc,1,e=>({x:0,y:0,w:e.width,h:e.height}));const renderer={domElement:canvas};
function fixture(asset,view,visual=false,height=450){
 canvas.height=height;
 rig.selectAsset(asset);const f=fixedView(asset,view,map[7],0),c=new T.OrthographicCamera(-f.height*(600/height)/2,f.height*(600/height)/2,f.height/2,-f.height/2,f.near,f.far),o=new OrbitControls(c);c.position.fromArray(f.eye);o.target.fromArray(f.target);o.update();scene.updateMatrixWorld(true);c.updateMatrixWorld(true);c.updateProjectionMatrix();
 const lastDraw=frame(renderer,scene,c),data=frame(renderer,scene,c,true);return {geometry:{attached:1,ordinal:1,drawBefore:0,drawAfter:1,currentDraws:1,startedAt:1,endedAt:2,at:3,receiverSame:true,arity:2,nativeLost:false,contextSame:true,nativeMatte:{sameContext:true,method:'drawElements',drawOrdinal:1,at:1.5,rgba:[26/255,25/255,23/255,1]},lastDraw,data},asset,context:{view,site:7,shift:0,fixed:true,visual},field:f.height,points:[],planSite:view==='site'?7:null};
}
const checker=resolve('scripts/equipment-models/10-13/qa-geometry-check.mjs');
function run(name,x,ok=true){
 const f=resolve(out,name+'.json'),raw=JSON.stringify(x),digest=createHash('sha256').update(raw).digest('hex');writeFileSync(f,raw);const p=spawnSync(process.execPath,[checker,f],{cwd:root,encoding:'utf8',maxBuffer:4e6,timeout:90000});assert.equal(p.status===0,ok,p.stderr?.slice(0,1000));if(!ok){const reason=p.stderr.split('\n').find(x=>x.includes('AssertionError [ERR_ASSERTION]'));assert.ok(reason,p.stderr);return {name,rejected:true,reason,fixtureSHA256:digest}};
 const z=JSON.parse(p.stdout);if(x.planSite!==null)assert.ok(z.rays.every(r=>r.nearest?.siteId===7&&r.nearest.sourceUUID===z.planned.sourceUUID));if(x.asset==='history')assert.equal(z.projection.vertices,48949);const nativeShapedSourceRays=z.visual?.rays.filter(r=>r.nearest&&(x.context.view!=='site'||r.nearest.siteId===7)).length??null;if(x.context.visual)assert.ok(nativeShapedSourceRays>=8);return {name,verified:true,fixtureSHA256:digest,sourceVertices:z.projection?.vertices??null,nativeShapedSourceRays,rays:z.rays.map(r=>({site:r.nearest?.siteId??null,face:r.nearest?.faceIndex??null})),field:z.field};
}
const rows=[];for(const [a,v]of [['shank','whole'],['shank','side'],['shank','site'],['shank','tip'],['assembly','whole'],['assembly','side'],['assembly','site'],['history','whole']])rows.push(run(a+'-'+v,fixture(a,v)));
for(const [a,v]of [['shank','whole'],['shank','side'],['shank','site'],['shank','tip'],['assembly','whole'],['assembly','side'],['assembly','site'],['history','whole']])rows.push(run('visual-shape-'+a+'-'+v,fixture(a,v,true,510)));
rows.push(run('subpixel-side-no-source-centre',fixture('shank','side',true,450),false));
const bad=fixture('shank','site');
for(const [name,alter]of [
 ['no-current-draw',x=>x.geometry.currentDraws++],['wrong-canvas-owner',x=>x.geometry.data.canvas.owner=false],['wrong-last-camera',x=>x.geometry.lastDraw.camera.world[12]+=1],['wrong-original-instance',x=>{const k=Object.keys(x.geometry.data.instances)[0];x.geometry.data.instances[k].bytes='AAAA'}],
 ['wrong-historical-signed-matrix',x=>{const h=x.geometry.data.objects.find(o=>o.uuid===x.geometry.data.history),r=x.geometry.data.objects.find(o=>o.uuid===h.children[0]);r.matrix64='AAAA';x.geometry.lastDraw.objects.find(o=>o.uuid===r.uuid).matrix64='AAAA'}],
 ['wrong-source-identity',x=>{const r=x.geometry.data.objects.find(o=>o.siteId===7);r.siteId=8;x.geometry.lastDraw.objects.find(o=>o.uuid===r.uuid).siteId=8}],
 ['wrong-material',x=>{const r=x.geometry.data.objects.find(o=>o.siteId===7);r.materialRecord.roughness=.01;x.geometry.lastDraw.objects.find(o=>o.uuid===r.uuid).materialRecord.roughness=.01}],
 ['wrong-source-array',x=>{const r=x.geometry.data.objects.find(o=>o.siteId===7);x.geometry.data.meshArrays[r.geometry].attributes.position.bytes='AAAA'}],
 ['wrong-match-parent',x=>{const r=x.geometry.data.objects.find(o=>o.siteId===7);r.parent='foreign';x.geometry.lastDraw.objects.find(o=>o.uuid===r.uuid).parent='foreign'}],
 ['wrong-field',x=>x.field=.13],
 ['shifted-fixed-camera',x=>{for(const f of [x.geometry.data,x.geometry.lastDraw]){f.camera.position[0]+=.0002;f.camera.world[12]+=.0002}}],
 ['scaled-root',x=>{for(const f of [x.geometry.data,x.geometry.lastDraw]){const r=f.objects.find(o=>o.uuid===f.owner);r.matrix[0]=r.world[0]=.9;r.matrix64=Buffer.from(new Float64Array(r.matrix).buffer).toString('base64')}}],
 ['wrong-normal-array',x=>{const r=x.geometry.data.objects.find(o=>o.siteId===7);x.geometry.data.meshArrays[r.geometry].attributes.normal.bytes='AAAA'}],
 ['wrong-texture-coordinate-array',x=>{const r=x.geometry.data.objects.find(o=>x.geometry.data.meshArrays[o.geometry]?.attributes.uv);x.geometry.data.meshArrays[r.geometry].attributes.uv.bytes='AAAA'}],
 ['split-original-material-identity',x=>{const r=x.geometry.data.objects.find(o=>o.siteId===7);r.material='forged';x.geometry.lastDraw.objects.find(o=>o.uuid===r.uuid).material='forged'}],
 ['collapsed-original-texture-identity',x=>{const a=x.geometry.data.objects.filter(o=>o.materialRecord?.normalMap),r=a[0],other=a.find(s=>s.materialRecord.normalMap.uuid!==r.materialRecord.normalMap.uuid);assert.ok(r&&other);r.materialRecord.normalMap.uuid=other.materialRecord.normalMap.uuid;x.geometry.lastDraw.objects.find(o=>o.uuid===r.uuid).materialRecord.normalMap.uuid=other.materialRecord.normalMap.uuid}]
]){const x=structuredClone(bad);alter(x);rows.push(run(name,x,false))}
// Exact previous reviewer-shaped negative whole assembly geometry, not only
// a helper call. Old raw source/camera/arrays remain identical.
const assemblyClock=fixture('assembly','whole');
const tied=structuredClone(assemblyClock);Object.assign(tied.geometry,{startedAt:0,endedAt:0,at:0});tied.geometry.nativeMatte.at=0;rows.push(run('native-zero-clock-ties-valid',tied));
for(const [name,alter]of [
 ['native-negative-ordered-clocks',x=>{Object.assign(x.geometry,{startedAt:-4,endedAt:-2,at:-1});x.geometry.nativeMatte.at=-3}],
 ['native-bool-fractional-counters',x=>Object.assign(x.geometry,{drawBefore:false,drawAfter:2.5,currentDraws:2.5})],
 ['native-negative-draw-before',x=>{x.geometry.drawBefore=-1;x.geometry.nativeMatte.drawOrdinal=0}],
 ['native-bool-admitted-ordinal',x=>x.geometry.ordinal=true],
 ['native-fractional-admitted-ordinal',x=>x.geometry.ordinal=.5],
 ['native-negative-sample-clock',x=>x.geometry.nativeMatte.at=-1],
 ['native-bool-sample-ordinal',x=>x.geometry.nativeMatte.drawOrdinal=true],
 ['native-post-unobserved-draw-gap',x=>x.geometry.currentDraws=4]
]){const x=structuredClone(assemblyClock);alter(x);rows.push(run(name,x,false))}
const seamSource=slice(' function installGeometry',' if(captureGeometry&&location.pathname===route)');
const canvas0={},q0={draws:0},calls=[],expected={},err=new Error('original throw');let mode='healthy';
const original={domElement:canvas0,render(...args){calls.push(['original',this,args]);if(mode==='throw')throw err;if(mode==='healthy'||mode==='observer-throw')q0.draws++;return expected}};
const api=Object.freeze({other:123,attach(r){calls.push(['attach',this,r]);return r}});
const makeSeam=new Function('$','q','geometryFrame','performance',`let liveGeometry=null,geometryError=null,geometryAttached=0,geometryOrdinal=0,activeMatte=null;${seamSource}return {attach:installGeometry,get proof(){return {liveGeometry,geometryError,geometryAttached,geometryOrdinal}}}`);
const observation=(r,s,c)=>{calls.push(['observation',r,s,c]);if(mode==='observer-throw')throw Error('observer failure');return {s,c}};
const model=makeSeam(()=>canvas0,q0,observation,performance),wrapped=model.attach(api);assert.equal(wrapped.other,123);assert.equal(wrapped.attach(original),original);assert.deepEqual(calls[0],['attach',wrapped,original]);const S={},C={};
assert.equal(original.render(S,C),expected);assert.deepEqual(calls.slice(1),[['original',original,[S,C]],['observation',original,S,C]]);assert.equal(model.proof.geometryOrdinal,1);
mode='no-draw';assert.equal(original.render(S,C),expected);assert.equal(model.proof.geometryOrdinal,1);
mode='throw';assert.throws(()=>original.render(S,C),e=>e===err);assert.equal(model.proof.geometryOrdinal,1);
mode='observer-throw';assert.equal(original.render(S,C),expected);assert.equal(model.proof.geometryError,'Error: observer failure');assert.equal(model.proof.liveGeometry,null);
// Extract the actual native draw observer and admit only first draw of same context.
const glCode=slice(' let activeMatte=null;',' const clr=WebGL2RenderingContext.prototype.clearColor;');
const seenDraw=[];class ModelGL{COLOR_CLEAR_VALUE=0x0c22;getParameter(k){assert.equal(k,this.COLOR_CLEAR_VALUE);seenDraw.push('query');return new Float32Array([26/255,25/255,23/255,1])}drawElements(...a){seenDraw.push(['draw',this,a]);return expected}drawArrays(...a){seenDraw.push(['array',this,a]);return expected}}
const gl=new ModelGL(),foreign=new ModelGL(),qa0={context:gl,draws:0};
const glModel=new Function('q','WebGL2RenderingContext','performance',glCode+'return {arm(){activeMatte={sample:null}},get sample(){return activeMatte?.sample},retire(){activeMatte=null}}')(qa0,ModelGL,performance);
glModel.arm();assert.equal(foreign.drawElements(1),expected);assert.equal(qa0.draws,0);assert.equal(glModel.sample,null);assert.equal(gl.drawElements(2),expected);assert.equal(gl.drawArrays(3),expected);assert.equal(qa0.draws,2);assert.equal(glModel.sample.drawOrdinal,1);assert.equal(glModel.sample.method,'drawElements');assert.equal(glModel.sample.sameContext,true);assert.deepEqual(glModel.sample.rgba.map(x=>Math.round(x*255)),[26,25,23,255]);assert.equal(seenDraw.filter(x=>x==='query').length,1);glModel.retire();assert.equal(gl.drawElements(4),expected);assert.equal(qa0.draws,3);assert.equal(seenDraw.filter(x=>x==='query').length,1);
const seam={scope:'modeled exact extracted QA admitted-inner wrapper (not actual native render)',originalCalls:calls.filter(x=>x[0]==='original').length,observationCalls:calls.filter(x=>x[0]==='observation').length,originalReturnPreserved:true,originalThrowPreserved:true,observerThrowRetiredReceiptOnly:true,noDrawNoObservation:true,nativeMatteModeledFirstDrawOnly:true,foreignContextNoSample:true,originalDrawReturned:true};
// Exact extracted tail callback, tested with modeled native-shaped event
// targets. This is not an actual browser event or lifecycle receipt.
const targetSource=slice(' const targetOf=e=>',' // Passive native-capture qualification');
const tailSource=slice(' q.installTail=()=>',' q.addPeer=');
const pagehide=[];
for(const kind of ['Document','Window']){
 const W={},D={ownerDocument:null},q={tailInstalled:false,storageTail:[],pagehideTail:[],leases:[{kind:'modeled'}]},handlers={},retained=[];
 const state={at:1,raw:'modeled-raw',writes:0};
 const setup=new Function('q','addEventListener','eventRow','window','document','snap','retainSession','location','performance',targetSource+tailSource+'q.installTail()');
 setup(q,(type,cb,options)=>{(handlers[type]??=[]).push({cb,options})},()=>{},W,D,()=>({...state}),(...args)=>retained.push(args),{href:'http://127.0.0.1:1/simulations/equipment/10-13/simulator/'},{timeOrigin:1000});
 assert.equal(handlers.pagehide.length,1);assert.equal(handlers.pagehide[0].options,true);
 handlers.pagehide[0].cb({isTrusted:true,target:kind==='Document'?D:W,currentTarget:W});
 const row=q.pagehideTail[0];assert.deepEqual(row,{trusted:true,target:kind,targetTag:null,url:'http://127.0.0.1:1/simulations/equipment/10-13/simulator/',timeOrigin:1000,ownerDocument:false,currentWindow:true,...state,leases:[{kind:'modeled'}]});
 assert.deepEqual(retained,[['qa-nc-pagehide-tail',[row]]]);
 pagehide.push({target:kind,ownerDocument:row.ownerDocument,targetTag:row.targetTag,currentWindow:row.currentWindow,trusted:row.trusted,retained:retained.length===1})
}
console.log(JSON.stringify({scope:'CPU exact source model and extracted native observer/independent geometry predicate shape only; not actual native browser',runtime:process.version,three:T.REVISION,rows,seam,pagehide},null,2));
