import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as D from '../src/lib/equipment/08-05/documentary.mjs';
import {deskViews,deskFov,scenePoint} from '../src/lib/equipment/08-05/registration-rig.mjs';
import * as S from '../src/lib/equipment/08-05/registration-ledger.mjs';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});
globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const read=p=>readFileSync(new URL(p,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const direct=read('../public/equipment/08-05/fl300.glb'),packed=read('../public/simulations/crystal-palace/working-models/08-05.glb.gz'),history=gunzipSync(packed);
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' != '+b);
function glb(b){const n=b.readUInt32LE(12);return {json:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)}}
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
test('Original metric model, historical installed coordinates, and exact original two embedded screen images are preserved',()=>{
 assert.equal(direct.length,490040);assert.equal(sha(direct),'9977e0a4d69bca4f1f69af406b7cef5cadd97e28d398c5206ef8ecd57b898402');
 assert.equal(packed.length,153355);assert.equal(sha(packed),'b96bbb59a0a6c972b48b29ea50a881b239360e02e402630d836715b39a3e731f');
 assert.equal(history.length,1412872);assert.equal(sha(history),'20de89cd739d4ee8b5feef49b255c63255c8f4c21b5210d4a8c60562f7ab9086');
 for(const [buf,n,nm,ntri,names]of [[direct,34,23,7458,D.directNodes],[history,183,183,20577,D.installedNodes]]){
  const j=glb(buf).json;assert.equal(j.nodes.length,n);assert.equal(j.meshes.length,nm);assert.deepEqual(j.nodes.map(q=>q.name??null),names);
  const count=j.meshes.flatMap(m=>m.primitives).reduce((c,p)=>c+j.accessors[p.indices??p.attributes.POSITION].count/3,0);assert.equal(count,ntri)
 }
 const q=glb(history),hashes=q.json.images.map(i=>{const v=q.json.bufferViews[i.bufferView],a=q.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);return [a.length,sha(a)]});
 assert.deepEqual(hashes,[[27244,'4ba558044cde05c3ab8bd9d20514517fbf059faa924e2c942181f0927169f52e'],[13932,'fd7de859eb389db5beb11745e0bd6d5ca76ad5c02805e6cc343325ac8baa99e6']]);
});
test('Actual pinned Three parser retains both original static models, exact source node association and passive named ownership',async()=>{
 for(const [b,asset,min,max,parts]of [[direct,'direct',[-.480,0,-.4005],[1.156,1.7085,.4175],D.directParts],[history,'history',[-.790,0,-1.205],[.846,1.7085,-.3995],D.installedParts]]){
  const g=await parse(b),nodes=D.resolveNodes(g,asset),owners=D.documentaryOwners(nodes,asset),bounds=new T.Box3().setFromObject(g.scene);
  assert.equal(nodes.size,asset==='direct'?34:183);bounds.min.toArray().forEach((v,i)=>close(v,min[i],2e-4));bounds.max.toArray().forEach((v,i)=>close(v,max[i],2e-4));
  assert.equal(new Set(owners.values()).size,parts.length);assert.equal(new Set(parts.map(p=>p.id)).size,parts.length);
  let meshes=0;g.scene.traverse(o=>{if(o.isMesh)meshes++});assert.equal(meshes,asset==='direct'?23:183);
  if(asset==='history'){for(const i of [64,66]){let found=false;nodes.get(i).traverse(o=>{if(o.isMesh){found=true;assert.ok(o.material.map);assert.equal(o.material.map.flipY,false)}});assert.equal(found,true)}}
  const wrong=asset==='direct'?'history':'direct';assert.throws(()=>D.resolveNodes(g,wrong),/roster/);
 }
});
test('Original direct virtual guard and pickup pose previews affect only named source joint descendants and reset exactly',async()=>{
 const g=await parse(direct),nodes=D.resolveNodes(g,'direct'),before=new Map();
 g.scene.updateMatrixWorld(true);for(const [i,n]of nodes)before.set(i,n.matrixWorld.elements.slice());
 const interactions=JSON.parse(read('../public/equipment/08-05/interaction.json'));
 assert.equal(interactions.motion.guardOpenDeg,D.preview.guardDegrees);assert.equal(interactions.motion.headApproachM,D.preview.headVisualApproachM);
 assert.equal(D.previewPose(nodes,'direct',true,true),true);g.scene.updateMatrixWorld(true);
 for(const [i,n]of nodes){const moved=[2,3,4,5,15,16,17].includes(i);assert.equal(n.matrixWorld.elements.some((v,j)=>Math.abs(v-before.get(i)[j])>1e-9),moved,String(i))}
 close(nodes.get(5).rotation.y,-72*Math.PI/180);close(nodes.get(17).position.y,1.2079999446868896-.0295);
 const b=new T.Box3().setFromObject(nodes.get(5));assert.ok(b.max.z>1&&b.max.z<1.22);assert.ok(b.min.x>=-.481);
 assert.equal(D.previewPose(nodes,'direct',false,false),true);g.scene.updateMatrixWorld(true);
 for(const [i,n]of nodes)n.matrixWorld.elements.forEach((v,j)=>close(v,before.get(i)[j],1e-11));
 assert.equal(D.previewPose(nodes,'history',true,true),false);assert.equal(D.previewPose(nodes,'direct',1,true),false);
});
test('Exact source view presets and detached board adapt projection without rescaling original geometry',()=>{
 for(const [asset,views,bounds]of [['direct',D.directViews,D.directBounds],['history',D.historyViews,D.historicalBounds]])for(const view of Object.keys(views))for(const aspect of [.35,.55,.8,1.3,2.2]){
  const plan=D.viewPlan(asset,view,aspect);assert.ok(plan&&plan.fov>=40&&plan.fov<179,asset+view+aspect);assert.deepEqual(plan.position,views[view][0]);
  const cam=new T.PerspectiveCamera(plan.fov,aspect,.006,15);cam.position.set(...plan.position);cam.lookAt(...plan.target);cam.updateMatrixWorld();
  const [lo,hi]=bounds[view];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){const v=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(v.x)<=.881&&Math.abs(v.y)<=.881&&Math.abs(v.z)<1,asset+view)}
 }
 assert.equal(D.viewPlan('direct','whole',0),null);assert.equal(D.viewPlan('history','head',1),null);
 for(const view of Object.keys(deskViews))for(const aspect of [.35,.55,.8,1.3,2.2]){const f=deskFov(view,aspect);assert.ok(f>=42&&f<179)}
 assert.equal(deskFov('cards',0),null);
 const p=scenePoint([-8,0],false),q=scenePoint([-8,0],true);assert.deepEqual(p,[-.2,.076,-.16]);assert.deepEqual(q,[-.2,.205,-.16]);assert.throws(()=>scenePoint([0,Infinity]));assert.throws(()=>scenePoint([,1]));const inherited=[0,1];Object.setPrototypeOf(inherited,{});assert.throws(()=>scenePoint(inherited));
});
test('Source review route preserves the original legacy controls and uses canonical backdrop and explicit evidence separation',()=>{
 const old=read('../src/pages/simulations/equipment/08-05/simulator.astro').toString(),page=read('../src/pages/simulations/equipment/08-05/review.astro').toString(),m=JSON.parse(read('../public/equipment/08-05/interaction.json'));
 assert.ok(old.includes("import '../../../../lib/equipment/08-05/client.mjs'"));assert.ok(old.includes('/simulations/equipment/08-05/review/'));assert.equal(m.motion.headApproachM,.0295);
 assert.equal((page.match(/data-bts-preserve-backdrop="true"/g)||[]).length,2);assert.match(page,/#e8dfce/);assert.match(page,/#302f2d/);
 assert.match(page,/No actual|Nothing is measured/);assert.match(page,/not an optical coupling coefficient/);assert.match(page,/Original historical installed GLB/);assert.equal(S.ports.length,3)
});

test('Review-only narrow heading wraps on the actual review route without changing shared typography',()=>{
 const page=read('../src/pages/simulations/equipment/08-05/review.astro').toString(),layout=read('../src/layouts/Layout.astro').toString();
 const routeClass=/^\/simulations\/equipment\/\d{2}-\d{2}\/simulator\/?$/;
 assert.ok(layout.includes(routeClass.toString()+' .test'.trimStart())||layout.includes(routeClass.toString()+'.test(pathname)'));
 assert.equal(routeClass.test('/simulations/equipment/08-05/review/'),false);assert.equal(routeClass.test('/simulations/equipment/08-05/simulator/'),true);
 assert.ok(layout.includes('<h1 class="pageTitle">{pageTitle}</h1>'));
 assert.ok(page.includes('<article id="flr0805" class="flr0805">'));
 assert.ok(page.includes('@media(max-width:480px){'));
 assert.ok(page.includes(':global(body:has(#flr0805) .pageTitle){overflow-wrap:anywhere;word-break:normal;min-width:0}'));
 assert.ok(!page.includes('body.equipment-instrument:has(#flr0805)'));
 const retained={client:305,rootScroll:311,bodyScroll:311,h1:{left:25,width:255,scroll:286},article:{left:25,width:255,scroll:255}};
 assert.equal(retained.h1.left+retained.h1.scroll,retained.rootScroll);assert.equal(retained.rootScroll-retained.client,6);
 assert.equal(retained.h1.scroll-retained.h1.width,31);assert.equal(retained.article.width,retained.article.scroll);
 assert.ok(retained.h1.left+retained.h1.width<=retained.client);
});

test('Curve negative endpoint uses the exact pinned chart font glyph roster without fallback',()=>{
 const page=read('../src/pages/simulations/equipment/08-05/review.astro').toString(),layout=read('../src/layouts/Layout.astro').toString(),curve=page.match(/<svg id="flr-reg-curve"[^>]*>([\s\S]*?)<\/svg>/)[1];
 assert.deepEqual([...curve.matchAll(/<text x="([^"]+)" y="([^"]+)" text-anchor="([^"]+)">([^<]+)<\/text>/g)].map(v=>v.slice(1)),[
  ['160','20','middle','Geometric score / X'],['33','54','end','1.0'],['33','135','end','0.5'],['33','216','end','0'],['38','232','start','-12'],['161','232','middle','0'],['284','232','end','12'],['160','252','middle','X at fixed Y / turn']
 ]);
 assert.ok(!curve.includes('−'));assert.ok(page.includes('X −</button>'));assert.ok(page.includes('exp[−d²'));
 assert.match(layout,/:global\(strong\),\s*:global\(b\)\s*\{[^}]*font-style:\s*italic/);
 assert.ok(page.includes('.flr-authority strong{font-family:var(--font-heading,"Twentieth Century",Arial,sans-serif);font-weight:700;font-style:normal}'));

 assert.deepEqual(S.solve(S.initial()).curve.map(v=>v.x),Array.from({length:25},(_,i)=>i-12));
 const font=read('../public/fonts/twentieth-century/Twentieth-Century-Bold.ttf');assert.equal(sha(font),'67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7');
 const num=font.readUInt16BE(4),cmapDir=Array.from({length:num},(_,i)=>12+16*i).find(i=>font.toString('ascii',i,i+4)==='cmap');assert.notEqual(cmapDir,undefined);
 const c=font.readUInt32BE(cmapDir+8),entries=Array.from({length:font.readUInt16BE(c+2)},(_,i)=>c+4+8*i).filter(i=>font.readUInt16BE(i)===0||font.readUInt16BE(i)===3&&font.readUInt16BE(i+2)===1);
 assert.equal(entries.length,2);
 for(const entry of entries){
  const q=c+font.readUInt32BE(entry+4);assert.equal(font.readUInt16BE(q),4);
  const n=font.readUInt16BE(q+6)/2,end=q+14,start=end+2*n+2,delta=start+2*n,range=delta+2*n;
  const glyph=code=>{for(let i=0;i<n;i++)if(code<=font.readUInt16BE(end+2*i)){
   const lo=font.readUInt16BE(start+2*i);if(code<lo)return 0;const d=font.readInt16BE(delta+2*i),at=range+2*i,off=font.readUInt16BE(at);
   if(!off)return(code+d)&65535;const g=font.readUInt16BE(at+off+2*(code-lo));return g?(g+d)&65535:0;
  }return 0};
  assert.equal(glyph(0x2212),0);for(const ch of '-12')assert.ok(glyph(ch.codePointAt(0))>0,ch);
 }
});
