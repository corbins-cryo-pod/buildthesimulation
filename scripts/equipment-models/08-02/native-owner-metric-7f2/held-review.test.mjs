// Pure synthetic fixture only. No browser, actual source render or physical
// contact claim. The real harness supplies genuine source and renderer.
import assert from 'node:assert/strict';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {createHeldMacroReview,exactSourceFrame,heldMacroURL,MACRO} from './held-review.mjs';
import {SOURCE_FRAME} from './review.mjs';
const T=await import(pathToFileURL(process.env.BTS_PRODUCT_ROOT+'/node_modules/three/build/three.module.js').href);
function fixture(){
 const win=new EventTarget(),canvas={width:1600,height:1200,clientWidth:1600,clientHeight:1200,hasPointerCapture:id=>id===17,getBoundingClientRect:()=>({left:100,top:100,width:1600,height:1200}),toDataURL(){pngReads++;return 'data:image/png;base64,'+'A'.repeat(200);}};
 const gl={drawingBufferWidth:1600,drawingBufferHeight:1200,isContextLost:()=>false};
 Object.assign(globalThis,{window:win,document:{hidden:false,elementFromPoint:()=>canvas},innerWidth:2200,innerHeight:1600,devicePixelRatio:1});
 const raw=new Map([['bts.instrument.08-02.session.v2','raw fixture'],['palace.foundry.1','bench fixture']]);
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>raw.get(k)??null},configurable:true});
 const scene=new T.Scene(),anchor=new T.Group(),group=new T.Group(),installed=new T.Group();scene.add(anchor,installed);anchor.add(group);anchor.matrixAutoUpdate=false;anchor.matrix.fromArray(SOURCE_FRAME.matrix);
 const material=new T.MeshBasicMaterial({color:0xd1a029});
 const pad=new T.Mesh(new T.BoxGeometry(.0002,.00002,.00018),material);pad.position.set(-.0003,.155,.164);group.add(pad);
 const tool=new T.Mesh(new T.BoxGeometry(.0001,.0001,.0001),material);tool.position.set(.0003,.155,.164);group.add(tool);
 const tipMarker=new T.Object3D();tipMarker.position.copy(tool.position);group.add(tipMarker);scene.updateMatrixWorld(true);
 const position=n=>n.getWorldPosition(new T.Vector3()).toArray();
 const o={owner:Symbol(),claim:{},session:{},lease:{},journal:{},hold:{},installed,group,anchor,pad,tool,tipMarker,source:SOURCE_FRAME.source,placement:SOURCE_FRAME.placement,matrix:SOURCE_FRAME.matrix.slice(),holdState:{key:'mouse',kind:'manual',requested:1,contactAttempted:true,cycleOwner:'mouse'},contact:{padId:'PAD-A',padWorld:position(pad),tipWorld:position(tipMarker),residualUm:[0,0,0],actualHeadUm:0},state:{phase:'manualContact1',revision:0,pending:true,apex:120}};
 let eligible=true,owner=o,mouse={valid:true,held:true,pointerId:17},calls=0,pngReads=0,normalCalls=0,macroCalls=0,callbacks=0;
 const normal=new T.PerspectiveCamera(60,4/3,.01,100);normal.position.set(6,2,5);normal.lookAt(9,.9,2);normal.updateMatrixWorld(true);normal.updateProjectionMatrix();
 const renderer={domElement:canvas,getContext:()=>gl,info:{render:{frame:0}}};
 const original=function(){callbacks++};pad.onAfterRender=original;tool.onAfterRender=original;
 const render=c=>{calls++;if(c===normal)normalCalls++;else macroCalls++;renderer.info.render.frame++;for(const n of [pad,tool])n.onAfterRender(renderer,scene,c,n.geometry,n.material,null);};
 const review=createHeldMacroReview({T,renderer,scene,canvas,enabled:true,owner:()=>owner,eligible:()=>eligible,mouseState:()=>mouse});
 return {review,draw:()=>review.draw(normal,render),normal,raw,win,pad,tool,original,scene,owner:o,
  get counts(){return {calls,pngReads,normalCalls,macroCalls,callbacks};},
  replaceOwner(v){owner=v;},setMouse(v){mouse=v;},setEligible(v){eligible=v;}};
}
test('exact distinct loopback URL, no access by normal or prior parked URL',()=>{
 const url='http://127.0.0.1:4321/simulations/crystal-palace/?wedgeQA=1&wedgeHeldMacroQA=1&route=bond&stop=4&wedgePlacement=installed&graphics=fast';
 assert(heldMacroURL(url));assert(!heldMacroURL(url.replace('wedgeHeldMacroQA','wedgeReferenceQA')));assert(!heldMacroURL(url.replace('127.0.0.1','example.com')));assert(!heldMacroURL(url+'&other=1'));assert(!heldMacroURL(url.replace('http:','https:')));
});
test('one natural metric draw, immediate canvas pixels, next natural normal restore with same held owner and no extra render',()=>{
 const f=fixture();assert(exactSourceFrame(f.owner));f.draw();const normal=f.review.read().lastNormal.camera;assert(f.review.request('held120'));f.draw();
 let s=f.review.read();assert.equal(s.status,'restoring');assert.equal(s.receipt.width,MACRO.width);assert.equal(s.receipt.height,MACRO.height);assert.ok(s.receipt.padRays.visible.length&&s.receipt.toolRays.visible.length);assert.equal(s.receipt.mouse.pointerCapture,true);
 assert.deepEqual(f.counts,{calls:2,pngReads:1,normalCalls:1,macroCalls:1,callbacks:4});assert.equal(f.pad.onAfterRender,f.original);assert.equal(f.tool.onAfterRender,f.original);
 f.draw();s=f.review.read();assert.equal(s.status,'complete');assert.equal(s.receipt.frame,2);assert.equal(s.receipt.restored.normal.frame,3);assert.deepEqual(s.receipt.restored.normal.camera,normal);assert.deepEqual(s.receipt.raw,s.receipt.restored.raw);assert.deepEqual(f.counts,{calls:3,pngReads:1,normalCalls:2,macroCalls:1,callbacks:6});assert.equal(f.review.request('held120'),false);
 f.review.dispose();
});
test('input before draw or before restoration retires capture without suppressing actual event, no rerender',()=>{
 for(const after of [false,true]){
  const f=fixture();f.draw();assert(f.review.request('held120'));if(after)f.draw();
  let passed=0;f.win.addEventListener('pointerup',()=>passed++);const e=new Event('pointerup',{cancelable:true});assert(f.win.dispatchEvent(e));assert.equal(e.defaultPrevented,false);assert.equal(passed,1);
  assert.equal(f.review.read().status,'failed');f.draw();assert.equal(f.counts.macroCalls,after?1:0);assert.equal(f.counts.pngReads,after?1:0);assert.equal(f.counts.normalCalls,2);assert.equal(f.review.request('held120'),false);f.review.dispose();
 }
});
test('raw, exact owner, pointer capture, live matrix and normal-view changes refuse without extra rendering',()=>{
 for(const mutate of [
  f=>f.raw.set('bts.instrument.08-02.session.v2','peer'),
  f=>f.replaceOwner({...f.owner,owner:Symbol()}),
  f=>f.replaceOwner({...f.owner,lease:{}}),
  f=>f.replaceOwner({...f.owner,claim:{}}),
  f=>f.replaceOwner({...f.owner,session:{}}),
  f=>f.setMouse({valid:true,held:true,pointerId:18}),
  f=>f.owner.group.matrixWorld.elements[12]+=2e-9,
  f=>{f.normal.position.x+=.01;f.normal.updateMatrixWorld(true);},
  f=>f.setEligible(false)
 ]){
  const f=fixture();f.draw();assert(f.review.request('held120'));mutate(f);f.draw();assert.equal(f.review.read().status,'failed');assert.deepEqual(f.counts,{calls:2,pngReads:0,normalCalls:2,macroCalls:0,callbacks:4});f.review.dispose();
 }
});
test('opaque foreground occlusion retains partial actual synthetic macro but does not certify visibility',()=>{
 const f=fixture();const cover=new T.Mesh(new T.BoxGeometry(.008,.008,.001),new T.MeshBasicMaterial({color:0x777777}));
 // The fixture blocker is intentionally test-only, directly between the
 // calibrated fixed macro camera and actual synthetic target point.
 const M=new T.Matrix4().fromArray(SOURCE_FRAME.matrix),eye=new T.Vector3().fromArray(MACRO.eye).applyMatrix4(M),target=new T.Vector3().fromArray(MACRO.target).applyMatrix4(M);
 cover.position.copy(eye).lerp(target,.4);cover.lookAt(eye);f.scene.add(cover);f.scene.updateMatrixWorld(true);
 f.draw();assert(f.review.request('held120'));f.draw();assert.equal(f.review.read().status,'failed');assert.ok(f.review.read().receipt?.png);assert.equal(f.review.read().receipt.padRays.visible.length,0);const rays=f.review.read().receipt.padRays;assert.equal(rays.attempts.length,12);assert(rays.supplement.attempts.length>0&&rays.supplement.attempts.every(a=>a.first?.uuid===cover.uuid&&!a.target));assert.equal(f.counts.macroCalls,1);f.draw();assert.equal(f.counts.normalCalls,2);f.review.dispose();
});
test('center occluded by actual synthetic source fixture, exposed rim only passes by full-scene pixel-center ray',()=>{
 const f=fixture(),cover=new T.Mesh(new T.BoxGeometry(.00017,.000025,.00015),new T.MeshBasicMaterial({color:0x915e22}));
 // Synthetic lead-like blocker. Never modifies original fixture target or
 // fake visibility. The exact fixed camera and actual ray caster decide.
 cover.name='Synthetic tentative ribbon';cover.position.copy(f.pad.position).add(new T.Vector3(.0000225,.0000225,.000039));f.owner.group.add(cover);f.scene.updateMatrixWorld(true);
 f.draw();const normal=f.review.read().lastNormal.camera;assert(f.review.request('held120'));f.draw();let s=f.review.read();
 assert.equal(s.status,'restoring',s.reason);const p=s.receipt.padRays,g=p.supplement;
 assert.equal(p.attempts.length,12);assert.equal(p.centerVisible.length,0);
 assert(p.attempts.every(a=>a.first?.uuid===cover.uuid&&!a.target));assert.equal(g.reason,null);
 assert(g.footprintPixels>g.pixels.length&&g.ringCounts.length===3&&g.ringSampleCounts.every(n=>n<=96)&&g.gridStride===8&&g.gridSamples<=128&&g.pixels.length<=416);
 assert.equal(new Set(g.pixels.map(a=>a.pixel.join(','))).size,g.pixels.length);assert.equal(g.attempts.length+g.targetCandidateMisses.length,g.pixels.length);
 assert(g.visible.length>0);for(const a of g.visible){assert.equal(a.first.uuid,f.pad.uuid);assert.equal(a.target,true);assert.equal(a.ndc[0],(a.pixel[0]+.5)/800-1);assert.equal(a.ndc[1],1-(a.pixel[1]+.5)/600);}
 assert.deepEqual(p.visible,g.visible);assert.deepEqual(f.counts,{calls:2,pngReads:1,normalCalls:1,macroCalls:1,callbacks:4});
 assert.equal(f.pad.onAfterRender,f.original);assert.equal(f.tool.onAfterRender,f.original);
 f.draw();s=f.review.read();assert.equal(s.status,'complete');assert.deepEqual(s.receipt.restored.normal.camera,normal);assert.deepEqual(s.receipt.raw,s.receipt.restored.raw);assert.deepEqual(f.counts,{calls:3,pngReads:1,normalCalls:2,macroCalls:1,callbacks:6});f.review.dispose();
});
