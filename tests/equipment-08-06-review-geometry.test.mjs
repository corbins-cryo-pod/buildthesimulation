import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as D from '../src/lib/equipment/08-06/documentary.mjs';import {scenePoint,deskFov,deskViews} from '../src/lib/equipment/08-06/tension-rig.mjs';import {createStation,pose} from '../public/equipment/08-06/pull.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const read=p=>readFileSync(new URL(p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const direct=read('../public/equipment/08-06/dage-4000.glb'),packed=read('../public/simulations/crystal-palace/working-models/08-06.glb.gz'),history=gunzipSync(packed);
const close=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,a+' != '+b);
function glb(b){const n=b.readUInt32LE(12);return {json:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
test('Original direct and installed GLB raw donors are immutable, with exact unique mesh and rendered-instance topology',()=>{
 assert.equal(direct.length,41868);assert.equal(sha(direct),'7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e');
 assert.equal(packed.length,124026);assert.equal(sha(packed),'093f72bda4c708dd6a6bca867cdab7728cc6ce1137c3b21a64033869f257288a');
 assert.equal(history.length,1404432);assert.equal(sha(history),'ea1fab5c4f78e0b0d981a0c2713b0cc7e75f6758b5b8f005294d26b26291230b');
 for(const [buf,n,nm,ninstances,ntri,ni,names]of [[direct,105,15,98,2528,19232,D.directNodes],[history,185,185,185,20661,20661,D.installedNodes]]){
  const j=glb(buf).json;assert.equal(j.nodes.length,n);assert.equal(j.meshes.length,nm);assert.deepEqual(j.nodes.map(q=>q.name??null),names);assert.equal((j.images??[]).length,0);
  const count=m=>m.primitives.reduce((c,p)=>c+j.accessors[p.indices??p.attributes.POSITION].count/3,0);
  assert.equal(j.meshes.reduce((c,m)=>c+count(m),0),ntri);const instances=j.nodes.filter(x=>x.mesh!==undefined);assert.equal(instances.length,ninstances);assert.equal(instances.reduce((c,n)=>c+count(j.meshes[n.mesh]),0),ni)
 }
});
test('Actual pinned Three parses both original exact donors, preserved metric world bounds and complete unique visible label ownership',async()=>{
 for(const [b,asset,min,max,parts,mc,tri]of [[direct,'direct',[-.2125,0,-.365],[.2125,.67,.365],D.directParts,98,19232],[history,'history',[-.2125,.9215,-1.085],[.2125,1.591,-.355],D.installedParts,185,20661]]){
  const g=await parse(b),nodes=D.resolveNodes(g,asset),owners=D.documentaryOwners(nodes,asset),bounds=new T.Box3().setFromObject(g.scene);
  assert.equal(nodes.size,asset==='direct'?105:185);bounds.min.toArray().forEach((v,i)=>close(v,min[i],3e-7));bounds.max.toArray().forEach((v,i)=>close(v,max[i],3e-7));
  assert.equal(new Set(owners.values()).size,parts.length);assert.equal(owners.size,parts.length);assert.equal(new Set(parts.map(p=>p.id)).size,parts.length);
  let meshes=0,t=0;g.scene.traverse(o=>{if(o.isMesh){meshes++;t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.equal(meshes,mc);assert.equal(t,tri);
  assert.throws(()=>D.resolveNodes(g,asset==='direct'?'history':'direct'),/roster/);
 }
});
test('Direct legacy visual preview equals exact old stage/hook pose and intact visibility without destructive replay',async()=>{
 const g=await parse(direct),nodes=D.resolveNodes(g,'direct'),old=createStation(),initialMatrices=new Map();g.scene.updateMatrixWorld(true);
 for(const [i,n]of nodes)initialMatrices.set(i,n.matrixWorld.elements.slice());
 const stageDesc=new Set(),hookDesc=new Set();for(const [i,set]of [[55,stageDesc],[93,hookDesc]])nodes.get(i).traverse(o=>set.add(g.parser.associations.get(o).nodes));
 assert.equal(D.previewPose(nodes,'direct','B2',false,true),true);
 for(const id of ['B1','B2','B3']){
  old.dispatch('select',id);const expect=pose(old.read());assert.equal(D.previewPose(nodes,'direct',id,false,true),true);close(nodes.get(55).position.x,expect.stageOffsetM,0);assert.equal(nodes.get(93).position.y,expect.hookDropM);
  old.dispatch('engage');const down=pose(old.read());assert.equal(D.previewPose(nodes,'direct',id,true,true),true);assert.equal(nodes.get(93).position.y,down.hookDropM);g.scene.updateMatrixWorld(true);
  for(const [i,n]of nodes)if(!stageDesc.has(i)&&!hookDesc.has(i))assert.deepEqual(n.matrixWorld.elements,initialMatrices.get(i));
  old.dispatch('engage');
 }
 assert.equal(D.previewPose(nodes,'direct','B2',false,false),true);assert.equal(nodes.get(57).visible,false);assert.equal(D.previewPose(nodes,'direct','B2',true,false),false);assert.equal(nodes.get(93).position.y,0);
 assert.equal(D.previewPose(nodes,'direct','B2',false,true),true);g.scene.updateMatrixWorld(true);
 for(const [i,n]of nodes)assert.deepEqual(n.matrixWorld.elements,initialMatrices.get(i));
 for(const i of [62,73,84])assert.equal(nodes.get(i).visible,true);for(const i of [68,69,79,80,90,91])assert.equal(nodes.get(i).visible,false);
 for(const bad of [null,{},0,{toString:()=> 'B1'},'B4'])assert.equal(D.previewPose(nodes,'direct',bad,false,true),false);
 const h=await parse(history),hist=D.resolveNodes(h,'history'),before=hist.get(11).matrixWorld.elements.slice();assert.equal(D.previewPose(hist,'history','B1',true,true),false);assert.deepEqual(hist.get(11).matrixWorld.elements,before);
});
test('Every declared original and historical preset frames the exact documentary bounds at narrow and desktop aspects',()=>{
 for(const [asset,poses,bounds]of [['direct',D.directViews,D.directBounds],['history',D.historyViews,D.historicalBounds]])for(const name of Object.keys(poses))for(const aspect of [.40,.65,1,1.5,2,3]){
  const p=D.viewPlan(asset,name,aspect);assert.ok(p&&p.fov>=40&&p.fov<180,asset+' '+name+' '+aspect);
  const cam=new T.PerspectiveCamera(p.fov,aspect,.003,8);cam.position.set(...p.position);cam.lookAt(...p.target);cam.updateMatrixWorld(true);const [lo,hi]=bounds[name];
  for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){const q=new T.Vector3(x,y,z).project(cam);assert.ok(q.z>-1&&q.z<1&&Math.abs(q.x)<=.86000001&&Math.abs(q.y)<=.86000001,asset+' '+name+' '+aspect+' '+q.toArray())}
 }
 assert.equal(D.viewPlan('unknown','whole',1),null);assert.equal(D.viewPlan('direct','whole',0),null);assert.equal(D.viewPlan('direct','none',1),null)
});
test('Detached schematic point mapping, dense input and adaptive desk bounds are explicit and independent of original machine metric scale',()=>{
 assert.deepEqual(scenePoint([-4,0]),[-.26,.078,.06]);assert.deepEqual(scenePoint([4,5]),[.26,.078,.06-5*.065]);
 const sparse=new Array(2);sparse[0]=1;const inherited=Object.setPrototypeOf([1,2],Object.create(Array.prototype));const surplus=[1,2];surplus.foo=1;
 for(const v of [[],[1],[1,2,3],[1,NaN],[1,Infinity],sparse,inherited,surplus,{0:1,1:2,length:2}])assert.throws(()=>scenePoint(v));
 for(const name of Object.keys(deskViews))for(const aspect of [.4,.65,1,1.5,2]){const fov=deskFov(name,aspect),[p,t]=deskViews[name];assert.ok(fov>=42&&fov<180);const cam=new T.PerspectiveCamera(fov,aspect,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();for(const x of [-.62,.62])for(const y of [0,.24])for(const z of [-.58,.52]){const q=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(q.x)<=.88000001&&Math.abs(q.y)<=.88000001)}}
});
test('Review page retains legacy simulator entry and explicit isolated source provenance with theme backdrops and unknown choices',()=>{
 const p=read('../src/pages/simulations/equipment/08-06/review.astro').toString(),legacy=read('../src/pages/simulations/equipment/08-06/simulator.astro').toString();
 assert.ok(p.includes('Original virtual pull replay')&&p.includes('Lateral analogy')&&p.includes('not an installed shear cartridge')&&p.includes('No current fictional geometry.'));
 assert.equal((p.match(/data-bts-preserve-backdrop="true"/g)||[]).length,2);assert.equal((p.match(/<option value="" disabled selected>Unknown<\/option>/g)||[]).length,3);assert.match(p,/font-size:18px/);assert.match(p,/overflow-wrap:anywhere;word-break:normal;min-width:0/);assert.match(p,/ific\.uv\.es\/elec\/files\/dage4000\.pdf/);
 assert.ok(legacy.includes("import '../../../../lib/equipment/08-06/client.mjs'")&&legacy.includes('/simulations/equipment/08-06/review/'));
});

test('Review-only narrow title and authority text match actual Layout scope and canonical upright font',()=>{
 const page=read('../src/pages/simulations/equipment/08-06/review.astro').toString(),layout=read('../src/layouts/Layout.astro').toString();
 const simulator=/^\/simulations\/equipment\/\d{2}-\d{2}\/simulator\/?$/;
 assert.ok(layout.includes(simulator.toString()+'.test(pathname)'));
 assert.equal(simulator.test('/simulations/equipment/08-06/review/'),false);
 assert.equal(simulator.test('/simulations/equipment/08-06/simulator/'),true);
 assert.ok(layout.includes('<h1 class="pageTitle">{pageTitle}</h1>'));
 assert.ok(page.includes('<article id="dage0806" class="dage0806">'));
 assert.ok(page.includes('@media(max-width:480px){'));
 assert.ok(page.includes(':global(body:has(#dage0806) .pageTitle){overflow-wrap:anywhere;word-break:normal;min-width:0}'));
 assert.ok(!page.includes('body.equipment-instrument:has(#dage0806)'));
 assert.match(layout,/:global\(strong\),\s*:global\(b\)\s*\{[^}]*font-style:\s*italic/);
 assert.ok(page.includes('<strong id="dage-ten-authority">Read only</strong>'));
 assert.ok(page.includes('.dage-authority strong{font-family:var(--font-heading,"Twentieth Century",Arial,sans-serif);font-style:normal;font-weight:700}'));
 // All visible graph text is canonical glyphs. Negative numeric coordinates
 // in paths are geometry attributes, not text needing a fallback minus glyph.
 const charts=read('../src/lib/equipment/08-06/tension-charts.mjs').toString();
 const svgTexts=[...page.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map(x=>x[1]);
 assert.equal(svgTexts.length,11);assert.ok(svgTexts.every(x=>/^[A-Za-z0-9 /]+$/.test(x)));
 assert.ok(charts.includes("l.anchor[1]+26],l.id"));assert.ok(charts.includes("g.node[1]-17],'NODE'"));
});
