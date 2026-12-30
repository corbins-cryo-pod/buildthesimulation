import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildPassiveRig,sourceMembership,displayFractions,mixFractions,POSES,LIFT,ROCKER} from '../src/lib/equipment/10-02/passive-rig.mjs';
import {parseRaw,appendRaw} from '../public/equipment/10-02/passive-session.mjs';
globalThis.ProgressEvent??=class ProgressEvent{constructor(type,init={}){Object.assign(this,{type},init)}};
globalThis.self??=globalThis;
// CPU geometry qualification only. Actual source embedded PNG bytes are read,
// their headers checked, and a bitmap stand-in provides their dimensions to the
// original Three loader; no native rendered texture/pixel claim here.
globalThis.createImageBitmap??=async function(blob){const b=new Uint8Array(await blob.arrayBuffer());assert.deepEqual([...b.slice(0,8)],[137,80,78,71,13,10,26,10]);const d=new DataView(b.buffer,b.byteOffset,b.byteLength);assert.equal(d.getUint32(8),13);assert.equal(String.fromCharCode(...b.slice(12,16)),'IHDR');return {width:d.getUint32(16),height:d.getUint32(20),close(){}}};
const dir=new URL('../public/equipment/10-02/',import.meta.url),bytes=readFileSync(new URL('digidata-1550b.glb',dir)),manifest=JSON.parse(readFileSync(new URL('xr-manifest.json',dir),'utf8')),e=(action,value=null)=>({action,value}),state=(...ev)=>parseRaw(ev.reduce((raw,x)=>appendRaw(raw,x),null)).state,vec=(...a)=>new T.Vector3(...a);
async function donor(){return (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene}
const close=(a,b,eps=2e-7)=>assert.ok(Math.abs(a-b)<=eps,[a,b,eps]);
const cast=(r,x,y,z,dir)=>r.firstHit(new T.Raycaster(vec(x,y,z),vec(...dir).normalize()));
test('exact source original rendered vs empty semantic nodes, metric envelope and source triangles',async()=>{
 const d=await donor();assert.equal(d.children.length,46);assert.equal(d.getObjectByName('AI0').children.length,0);assert.equal(d.getObjectByName('AI0').isMesh,undefined);
 const fixed=d.getObjectByName('fixed_hardware');assert.ok(fixed.children.length===9);const m=sourceMembership(fixed,manifest);assert.equal(m.fixedTriangles,12528);assert.equal(m.staticTriangles,9752);
 for(let i=0;i<8;i++)assert.deepEqual(m.counts['AI'+i],{steel:184,cream:96,gold:64});assert.deepEqual(m.counts.USB_B,{black:12,steel:12});
 let total=0;d.traverse(n=>{if(n.isMesh) total+=n.geometry.getIndex().count/3});assert.equal(total,13468);
 const box=new T.Box3().setFromObject(fixed,true);close(box.max.x-box.min.x,.483,1e-6);close(box.max.y-box.min.y,.109,1e-6);close(box.max.z-box.min.z,.363,1e-6);
});
test('actual source nearest eight visible port triangles; mapped plug occlusion refuses through-pick',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest);const s=state();r.pose(s,displayFractions(s),null);
 const cable=cast(r,.116,.072,.6,[0,0,-1]);assert.equal(cable.source,'signal_patch');assert.equal(cable.action,null);const plug=cast(r,.120,.072,.6,[0,0,-1]);assert.equal(plug.source,'signal_patch');assert.equal(plug.action,'connected');assert.equal(plug.value,null);
 // Port AI0 is genuinely covered by the connected plug at center, while
 // other original visible port annuli are real source nearest triangles.
 const covered5=cast(r,.116+.0207+.0044,.045,.6,[0,0,-1]);assert.equal(covered5.source,'signal_patch');assert.equal(covered5.action,null);
 for(let i=1;i<8;i++){const x=.116+.0207*(i%4),y=i<4?.072:.045,ring=Array.from({length:8},(_,k)=>cast(r,x+.0044*Math.cos(k*Math.PI/4),y+.0044*Math.sin(k*Math.PI/4),.6,[0,0,-1]));const exposed=ring.filter(h=>h?.source==='AI'+i);assert.ok(exposed.length>0,JSON.stringify(ring));for(const h of exposed){assert.equal(h.action,'map');assert.equal(h.value,i);assert.ok(Number.isInteger(h.faceIndex));}}
 const m=state(e('map',7));r.pose(m,displayFractions(m),null);const free=cast(r,.116+.0044,.072,.6,[0,0,-1]);assert.equal(free.source,'AI0');assert.equal(free.value,0);
});
test('source physical rocker and rear USB-B first hit, static AO/TELEGRAPH and opposite face refuse',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest);const s=state();r.pose(s,displayFractions(s),null);
 const rock=cast(r,-.190,.045,.6,[0,0,-1]);assert.equal(rock.source,'power_switch');assert.equal(rock.action,'power');
 r.setView('rear');const usb=cast(r,.051,.051,-.5,[0,0,1]);assert.equal(usb.source,'USB_B');assert.equal(usb.action,'usb');
 const rear=cast(r,.157+.004,.052,-.5,[0,0,1]);assert.equal(rear.action,null);
 const ao=cast(r,.013+.0044,.072,.6,[0,0,-1]);assert.equal(ao.action,null);
 const opposite=cast(r,.051,.051,.6,[0,0,-1]);assert.notEqual(opposite?.action,'usb');
});
test('original connected AI0 source geometry exactly retained; dry park only steel plug and inferred cable flex move',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest),original=r.source.originalFlex,base=Array.from(original.getAttribute('position').array),normal=Array.from(original.getAttribute('normal').array);
 let s=state();r.pose(s,displayFractions(s),null);assert.deepEqual(Array.from(r.source.flex.geometry.getAttribute('position').array),base);assert.deepEqual(Array.from(r.source.flex.geometry.getAttribute('normal').array),normal);assert.equal(r.source.steel.position.z,0);assert.equal(r.source.patch.position.x,0);
 s=state(e('connected'));r.pose(s,displayFractions(s),null);close(r.source.steel.position.z,LIFT,1e-12);assert.notDeepEqual(Array.from(r.source.flex.geometry.getAttribute('position').array),base);assert.deepEqual(Array.from(original.getAttribute('position').array),base);assert.deepEqual(Array.from(original.getAttribute('normal').array),normal);
 s=state();r.pose(s,displayFractions(s),null);assert.equal(r.source.steel.position.z,0);assert.deepEqual(Array.from(r.source.flex.geometry.getAttribute('position').array),base);assert.deepEqual(Array.from(r.source.flex.geometry.getAttribute('normal').array),normal);
});
test('dry virtual source mapping path retracts before translating then seats exact source position, no nonfinite frames',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest),a=displayFractions(state()),s=state(e('map',7)),b=displayFractions(s);
 const first=mixFractions(a,b,1/3),second=mixFractions(a,b,2/3),final=mixFractions(a,b,1);
 assert.deepEqual(first,{power:0,usb:1,lift:1,x:0,y:0});assert.equal(second.lift,1);close(second.x,.0621,1e-12);close(second.y,-.027,1e-12);assert.equal(final,b);
 for(let i=0;i<=100;i++){const t=i/100,f=mixFractions(a,b,t);assert.ok(Object.values(f).every(Number.isFinite));if(f.x>0&&f.x<b.x)assert.equal(f.lift,1);r.pose(s,f,null)}
 close(r.source.patch.position.x,.0621,1e-12);close(r.source.patch.position.y,-.027,1e-12);assert.equal(r.source.steel.position.z,0);
 assert.deepEqual(mixFractions(a,b,-1),a);assert.deepEqual(mixFractions(a,b,4),b);
});
test('rocker only dark primitive inferred off rotation; generic host/cable source context separate',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest),s=state();r.pose(s,displayFractions(s),null);assert.equal(r.source.rocker.rotation.x,0);assert.equal(r.source.host.visible,false);assert.equal(r.source.usb.visible,false);
 r.setView('station');assert.equal(r.source.host.visible,true);assert.equal(r.source.usb.visible,true);
 const off=state(e('power'),e('usb'));r.pose(off,displayFractions(off),null);assert.equal(r.source.rocker.rotation.x,ROCKER);assert.equal(r.source.usb.visible,false);assert.equal(r.source.host.visible,true);
 r.pose(s,displayFractions(s),null);assert.equal(r.source.rocker.rotation.x,0);assert.ok(r.source.rocker.position.equals(vec(0,0,0)));assert.equal(r.source.usb.visible,true);
 r.setView('front');assert.equal(r.source.host.visible,false);assert.equal(r.source.usb.visible,false);
});
test('nearest visible foreign solid rejects through target, hidden foreign surface cannot block',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest),s=state();r.pose(s,displayFractions(s),null);const x=.1367+.0044;
 const shield=new T.Mesh(new T.BoxGeometry(.02,.02,.01),new T.MeshBasicMaterial());shield.name='inert test shield';shield.position.set(x,.072,.30);r.root.add(shield);
 const front=cast(r,x,.072,.6,[0,0,-1]);assert.equal(front.action,null);assert.equal(front.object,shield.name);shield.visible=false;const h=cast(r,x,.072,.6,[0,0,-1]);assert.equal(h.action,'map');assert.equal(h.value,1);
});
test('source manifest dimensions or ownership cannot be substituted',async()=>{
 const d=await donor();const other=structuredClone(manifest);other.interactionNodes.AI0.boundsM.min=other.interactionNodes.AI1.boundsM.min;assert.throws(()=>sourceMembership(d.getObjectByName('fixed_hardware'),other));assert.throws(()=>buildPassiveRig(d,{...manifest,device:'fake'}));assert.deepEqual(Object.keys(POSES),['bench','front','inputs','rear','station']);
});
test('fixed ordinary inspection cameras retain complete visible source geometry at ordinary and narrow aspect ratios',async()=>{
 const d=await donor(),r=buildPassiveRig(d,manifest),s=state();r.pose(s,displayFractions(s),null);
 const p=vec(),bounds=[];
 for(const view of ['bench','front','rear','station'])for(const [w,h]of [[253,260],[323,260],[600,450],[700,510]]){
  r.setView(view);r.root.updateMatrixWorld(true);const camera=new T.PerspectiveCamera(35,w/h,.003,5),pose=POSES[view];camera.position.fromArray(pose.from);camera.lookAt(vec(...pose.target));camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  r.root.traverse(o=>{if(!o.isMesh)return;for(let k=o;k;k=k.parent)if(!k.visible)return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p.getComponent(j));hi[j]=Math.max(hi[j],p.getComponent(j))}}});
  bounds.push({view,w,h,lo,hi});assert.ok(lo[0]>-1&&lo[1]>-1&&hi[0]<1&&hi[1]<1&&lo[2]>-1&&hi[2]<1,JSON.stringify(bounds.at(-1)));
 }
});
