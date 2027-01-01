import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as D from '../src/lib/equipment/08-03/documentary.mjs';
import {deskViews,deskFov,scenePoint} from '../src/lib/equipment/08-03/loop-rig.mjs';
import * as S from '../src/lib/equipment/08-03/loop-ledger.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const read=(p)=>readFileSync(new URL(p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex'),close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const orig=read('../public/equipment/08-03/bondtec-5630i.glb'),gz=read('../public/simulations/crystal-palace/working-models/08-03.glb.gz'),historical=gunzipSync(gz);
const source=read('../src/lib/equipment/08-03/review-client.mjs').toString(),rig=read('../src/lib/equipment/08-03/loop-rig.mjs').toString(),page=read('../src/pages/simulations/equipment/08-03/review.astro').toString();
const data=(b)=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const parsed=[];
test('immutable direct and installed source geometry identities, exact node association and mesh rosters',async()=>{
 assert.equal(orig.length,828544);assert.equal(sha(orig),'d524630c2c673d894964df67ec5d07e54d77be4998fe8580eee4cade5b4e45fe');
 assert.equal(gz.length,142517);assert.equal(sha(gz),'886bc7d2c8aa39e6a546ca31a051396ad3c65c8c7bcb2509adb9e30c2822e7ee');
 assert.equal(historical.length,1629684);assert.equal(sha(historical),'2ec2b1b613e727c3131361ee91d96a7a574e7bdcd62d9630e23d22ebdf4c162d');
 for(const [b,name,n,m,triNo,parts]of [[orig,'direct',116,111,11887,D.directParts],[historical,'history',239,239,22614,D.installedParts]]){
  const raw=data(b);assert.deepEqual(raw.nodes.map(x=>x.name??null),name==='direct'?D.directNodes:D.installedNodes);
  const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.updateMatrixWorld(true);
  const nodes=D.resolveNodes(g,name),owners=D.documentaryOwners(nodes,name);assert.equal(nodes.size,n);
  let meshes=0,tri=0;g.scene.traverse(o=>{if(o.isMesh){meshes++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
  assert.equal(meshes,m);assert.equal(tri,triNo);assert.equal(owners.size,parts.length);
  for(const p of parts){const node=nodes.get(p.index);assert.equal(owners.get(node),p.id);assert.ok(new T.Box3().setFromObject(node,true).getSize(new T.Vector3()).length()>0)}
  const full=name==='direct'?D.directBounds.whole:D.historicalBounds.whole,box=new T.Box3().setFromObject(g.scene,true);
  for(let i=0;i<3;i++){assert.ok(box.min.getComponent(i)>=full[0][i]);assert.ok(box.max.getComponent(i)<=full[1][i])}
  if(name==='direct'){
   const base=new T.Box3().setFromObject(nodes.get(67),true),body=new T.Box3().setFromObject(nodes.get(114),true),wedge=new T.Box3().setFromObject(nodes.get(77),true),chuck=new T.Box3().setFromObject(nodes.get(111),true);
   close(base.getSize(new T.Vector3()).x,.7);close(base.getSize(new T.Vector3()).z,.65);close(body.getSize(new T.Vector3()).y,.7);close(wedge.getSize(new T.Vector3()).y,.0254);close(chuck.getSize(new T.Vector3()).x,.1)
  }else{assert.equal(raw.nodes[183].name,undefined);close(box.min.y,.9);close(box.min.x,-.51);close(box.min.z,-1.105)}
  parsed.push([name,g,nodes,owners])
 }
});
test('adapted source documentary view frames maintain existing metric asset bounds across desktop and narrow aspect',()=>{
 for(const n of ['direct','history'])for(const view of ['whole','front','rear','stage','head','console'])for(const aspect of [.48,.65,.9,1,1.6,2.1]){
  const p=D.viewPlan(n,view,aspect);assert.ok(p&&Number.isFinite(p.fov)&&p.fov>0&&p.fov<175);
  const cam=new T.PerspectiveCamera(p.fov,aspect,.002,15);cam.position.set(...p.position);cam.lookAt(...p.target);cam.updateMatrixWorld(true);
  const b=(n==='direct'?D.directBounds:D.historicalBounds)[view];
  for(const x of [b[0][0],b[1][0]])for(const y of [b[0][1],b[1][1]])for(const z of [b[0][2],b[1][2]]){
   const q=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(q.x)<=.881&&Math.abs(q.y)<=.881&&Math.abs(q.z)<=1,`${n} ${view} ${aspect}: ${q.toArray()}`)
  }
 }
 assert.equal(D.viewPlan('direct','bad',1),null);assert.equal(D.viewPlan('history','whole',0),null);
});
test('detached board geometry is enlarged with explicitly exaggerated vertical scaling; no rescaling of original source',()=>{
 assert.deepEqual(scenePoint([0,0,0]),[0,.045,-.10]);const a=scenePoint([1000,0,0]),b=scenePoint([0,0,1000]);close(a[0],.075);close(b[1]-.045,.3);close((b[1]-.045)/a[0],4);
 for(const view of Object.keys(deskViews))for(const aspect of [.45,.8,1.4,2]){
  const f=deskFov(view,aspect);assert.ok(f&&f<175);
  const cam=new T.PerspectiveCamera(f,aspect,.01,8),[p,t]=deskViews[view];cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld(true);
  for(const x of [-.62,.62])for(const y of [0,.25])for(const z of [-.53,.53]){const q=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(q.x)<=.881&&Math.abs(q.y)<=.881)}
 }
 assert.match(source,/world\.add\(active\)/);assert.doesNotMatch(source,/active\.scale|gltf\.scene\.scale|normalize\(/);
 const targets=S.targets;assert.equal(Object.keys(targets).length,11);assert.deepEqual(targets.Wire_W2,['wire','W2']);assert.deepEqual(targets.Confirm_alignment,['align']);
 assert.match(rig,/w\.path\[i\]/);assert.match(rig,/w\.path\[i\+1\]/);assert.match(page,/vertical scale fourfold/);assert.match(page,/No control on this documentary model actuates hardware or writes the plan/);
});
test('publication controls and preserved route source IDs and no shared CSS or generic styling modifications',()=>{
 const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 for(const id of ['bond-doc-model','bond-loop-model','bond-loop-file','bond-loop-consent','bond-loop-plan','bond-loop-profile','bond-loop-authority','bond-loop-rise','bond-loop-alignment','bond-loop-wire'])assert.ok(ids.includes(id),id);
 assert.equal((page.match(/data-bts-preserve-backdrop=""/g)||[]).length,2);
 assert.match(page,/--bond-matte:#e8dfce/);assert.match(page,/--bond-matte:#302f2d/);assert.match(page,/Twentieth Century/);assert.match(page,/overflow-wrap:anywhere/);assert.match(page,/bond-scroll\{overflow:auto/);
 assert.match(page,/manufacturer handbook/i);assert.match(page,/No headset session tested/);
 const old=read('../src/pages/simulations/equipment/08-03/simulator.astro').toString();assert.match(old,/\/simulations\/equipment\/08-03\/review\//);assert.match(old,/window\.bondModule/);
});
