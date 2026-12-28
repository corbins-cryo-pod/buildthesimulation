import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {parsePinnedPalaceSourceRoot,createObservedPalaceSourceLoader} from '../src/lib/crystal-palace/gltf-source-root-provenance.js';
import {createWorkingDetail,observeWorkingDetailResting08Source} from '../src/lib/crystal-palace/working-detail.js';
import {createPalaceLamps,observeOwnedWorking08NominalVertexHook} from '../src/lib/crystal-palace/palace-lamps.js';
import {WORKING08_SOURCE,parseWorking08RestSource,observeRestReceiptIdentities} from '../src/lib/crystal-palace/working-08-01-rest-source.js';
import layout from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import approved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import views from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};
import {cupId,cupFootprint,cupView} from '../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../src/lib/crystal-palace/palace-loose-items.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
const room={...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}},plan=createApprovedPalaceLayout(room,layout,[...views,cupView,handlingView],approved);
const base=new URL('https://buildthesimulation.com/simulations/crystal-palace/working-models/');
const rawAsset=await readFile(new URL('../public/simulations/crystal-palace/working-models/08-01.glb.gz',import.meta.url));
const decoded=gunzipSync(rawAsset),sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
assert.equal(sha(rawAsset),WORKING08_SOURCE.gzipSha);assert.equal(sha(decoded),WORKING08_SOURCE.glbSha);
const world=n=>{const chain=[];for(let p=n;p;p=p.parent)chain.push(p);const m=new T.Matrix4();for(const p of chain.reverse())m.multiply(p.matrixAutoUpdate?new T.Matrix4().compose(p.position,p.quaternion,p.scale):p.matrix);return m;};
const cache=scene=>{const r=[];scene.traverse(n=>r.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate,n.visible,n.layers.mask]));return r;};
async function fixture(t,{alreadyDecoded=false,lamps=false,plugin=null,beforeRequest=null,claimLighting=false,wrongLighting=false}={}){
 const scene=new T.Scene(),original=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
 const overviewOwner=await parsePinnedPalaceSourceRoot('machines','https://buildthesimulation.com/models/crystal-palace-vr/machines-grab.glb?v=atrium1',ab(original),scene);
 assert.ok(overviewOwner);scene.add(overviewOwner.root);
 const targets=createEquipmentTargets({sourceNominalQA:true});targets.setDefaultPoses(plan.defaultPoses);targets.register(overviewOwner.root);
 const loader=createObservedPalaceSourceLoader(scene).loader;if(plugin)loader.register(plugin);
 beforeRequest?.(overviewOwner.root,targets);
 const old=globalThis.fetch,fetches=[],other=[];
 globalThis.fetch=async(url,{signal}={})=>{
   if(String(url)===new URL('08-01.glb.gz',base).href){fetches.push(String(url));return new Response(alreadyDecoded?decoded:rawAsset);}
   // The scoped local fixture has only this one exact working source.
   // Other ordinary proximity loads remain pending and are aborted on exit.
   other.push(String(url));return new Promise((_,reject)=>signal?.addEventListener('abort',()=>reject(new Error('disposable fixture aborted')),{once:true}));
 };
 const lights=lamps?createPalaceLamps(scene):null,foreignLights=wrongLighting?createPalaceLamps(wrongLighting==='same-scene'?scene:new T.Scene()):null;
 const detail=createWorkingDetail({scene,targets,loader,disposeModel:()=>{},base,sourceResting08QA:{overviewOwner,...(claimLighting?{lightingOwner:foreignLights??lights}:{})},...(lights?{prepareLighting:lights.prepare}:{})});
 t.after(()=>{detail.dispose();lights?.dispose();foreignLights?.dispose();globalThis.fetch=old;});
 const eye=new T.Vector3(9.13,1.62,3.09);
 const handle=await detail.request('08-01');assert.ok(handle);detail.update(300,eye,true,true);assert.ok(handle.anchor.visible);
 assert.equal(fetches.length,1);
 return {scene,targets,overviewOwner,detail,handle,loader,lights,fetches,other,eye,observe:()=>observeWorkingDetailResting08Source(detail,scene)};
}
function referenceCheck(f,q){
 const bound=new T.Box3(new T.Vector3(...q.nominalWorldBox.slice(0,3)),new T.Vector3(...q.nominalWorldBox.slice(3)));
 const corridor=new T.Box3().setFromPoints([new T.Vector3(8.987608520195181,1.05699998,2.067628612965633),new T.Vector3(8.992365813820632,1.05699998,2.027912517555877)]).expandByScalar(1e-7);
 let refs=0,shown=0,hidden=0;
 for(const n of f.handle.group.children){if(!n.visible){hidden++;continue;}shown++;const g=n.geometry,w=world(n);for(let i=0;i<g.index.count;i++){const p=new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(w);assert.ok(bound.containsPoint(p));refs++;}}
 assert.deepEqual([refs,shown,hidden],[72351,14,157]);assert.ok(!bound.intersectsBox(corridor));
}
test('actual exact 08-01 working source resting 164 originals + 7 real batches, authentic pre-lamp finish owner and current installed placement',async t=>{
 const f=await fixture(t),before=cache(f.scene),q=f.observe();assert.ok(q);
 assert.deepEqual([q.originalNodes,q.batches,q.visibleMeshes,q.hiddenOriginals,q.indexReferences,q.batchIndexReferences],[164,7,14,157,72351,68007]);assert.ok(q.maxBatchReferenceResidualM<1e-7);
 assert.deepEqual(q.finishMaterialIds,[0,1,2,4,6,9,10]);assert.deepEqual(q.stockMaterialIds,[3,5,7,8,11]);
 assert.deepEqual([q.lampChainVerified,q.actualUploadVerified,q.renderedVisibilityVerified,q.completeScene,q.inputAuthority,q.operationQualified],[false,false,false,false,false,false]);
 referenceCheck(f,q);assert.deepEqual(cache(f.scene),before);
 const times=[];for(let i=0;i<10;i++){const t=performance.now();assert.ok(f.observe());times.push(performance.now()-t);}times.sort((a,b)=>a-b);
 console.log('Actual resting 08-01 pre-lamp nominal source scope',JSON.stringify(q),'edge median/p90 Node ms',times[5],times[8]);
 // Genuine source registry movement does not authorize observer to move
 // the installed WorkingDetail. It must refuse stale until normal update.
 const pose=plan.defaultPoses['08-01'].slice();pose[0]+=.75;f.targets.restore({'08-01':{pose}});assert.equal(f.observe(),null);
 f.detail.update(700,f.eye,true,true);const moved=f.observe();assert.ok(moved);assert.ok(Math.abs(moved.nominalWorldBox[0]-q.nominalWorldBox[0]-.75)<1e-8);referenceCheck(f,moved);
});
test('actual source resting current geometry, batch/source material hook, membership, visibility and live substitutions refuse without observer writes',async t=>{
 const f=await fixture(t,{alreadyDecoded:true}),h=f.handle,q=f.observe();assert.ok(q);
 assert.equal(observeWorkingDetailResting08Source({...f.detail},f.scene),null);assert.equal(observeWorkingDetailResting08Source(f.detail,new T.Scene()),null);
 const original=h.group.children.find(n=>n.userData.benchMeshIndex===0),batch=h.group.children.find(n=>!Number.isInteger(n.userData.benchMeshIndex));
 const raw=original.geometry.attributes.position.array,value=raw[0];raw[0]=value+.01;assert.equal(f.observe(),null);raw[0]=value;assert.ok(f.observe());
 const idx=batch.geometry.index.array,index=idx[0];idx[0]=index===0?1:0;assert.equal(f.observe(),null);idx[0]=index;assert.ok(f.observe());
 original.visible=true;assert.equal(f.observe(),null);original.visible=false;assert.ok(f.observe());
 batch.visible=false;assert.equal(f.observe(),null);batch.visible=true;assert.ok(f.observe());
 const m=batch.material,hook=m.onBeforeCompile;let calls=0;m.onBeforeCompile=()=>{calls++;};assert.equal(f.observe(),null);m.onBeforeCompile=hook;assert.equal(calls,0);assert.ok(f.observe());
 m.depthWrite=false;assert.equal(f.observe(),null);m.depthWrite=true;assert.ok(f.observe());
 const g=original.geometry;original.geometry=g.clone();assert.equal(f.observe(),null);original.geometry.dispose();original.geometry=g;assert.ok(f.observe());
 const foreign=new T.Mesh(g,m);h.group.add(foreign);assert.equal(f.observe(),null);h.group.remove(foreign);assert.ok(f.observe());
 const rawMask=batch.layers.mask;batch.layers.mask=0;assert.equal(f.observe(),null);batch.layers.mask=rawMask;assert.ok(f.observe());
 const x=h.group.position.x;h.group.position.x+=.01;assert.equal(f.observe(),null);h.group.position.x=x;assert.ok(f.observe());
 f.targets.coverInstrument('08-01',false);assert.equal(f.observe(),null);f.targets.coverInstrument('08-01',true);assert.ok(f.observe());
 h.setLive(h.group);assert.equal(f.observe(),null);
 h.reset();assert.ok(f.observe(),'actual original resting reset restores exact source');
});
test('actual lamp-prepared resting replacement remains explicitly unqualified in first source-only stage',async t=>{
 const f=await fixture(t,{lamps:true});assert.ok(f.handle.anchor.visible);assert.equal(f.observe(),null);
});

test('actual pinned loaded model bytes wrong gzip header or unapproved URL is still ordinary one parse but has no source receipt',async()=>{
 const loader=createObservedPalaceSourceLoader(new T.Scene()).loader;
 const changed=Buffer.from(rawAsset);changed[4]^=1;assert.equal(sha(gunzipSync(changed)),WORKING08_SOURCE.glbSha);
 const first=await parseWorking08RestSource(loader,new URL('08-01.glb.gz',base).href,ab(changed),base.href);
 assert.equal(first.source,null);assert.equal(first.gltf.scene.children.length,164);
 const other=await parseWorking08RestSource(loader,'https://example.test/simulations/crystal-palace/working-models/08-01.glb.gz',ab(decoded),base.href);
 assert.equal(other.source,null);assert.equal(other.gltf.scene.children.length,164);
});

test('actual ordinary registered afterRoot plugin still parses once and changes source but receives no receipt; restored original plugins and genuine stock positive',async t=>{
 let calls=0,changed=null;
 const plugin=()=>({name:'local-actual-mutation-repro',afterRoot(gltf){calls++;const a=gltf.scene.children[0].geometry.attributes.position.array,prior=a[0];a[0]=prior+.001;changed=[prior,a[0]];}});
 const f=await fixture(t,{plugin});assert.equal(calls,1);assert.ok(changed[1]>changed[0]);assert.equal(f.observe(),null);
 f.loader.unregister(plugin);const p=await parseWorking08RestSource(f.loader,new URL('08-01.glb.gz',base).href,ab(rawAsset),base.href);
 assert.ok(p.source);assert.equal(calls,1);assert.equal(p.gltf.scene.children[0].geometry.attributes.position.array[0],changed[0]);
 const ordinary=new GLTFLoader();ordinary.setMeshoptDecoder(MeshoptDecoder);
 const q=await parseWorking08RestSource(ordinary,new URL('08-01.glb.gz',base).href,ab(rawAsset),base.href);assert.equal(q.source,null);
});
test('authentic earlier pinned station basis and local bounds refuse ordinary altered placement before capture and after source update',async t=>{
 const f=await fixture(t),q=f.observe();assert.ok(q);const station=f.targets.portFrame('08-01'),basis=station.userData.equipmentBasis,bounds=station.userData.equipmentLocalBounds;
 const v=basis[12];basis[12]+=.75;f.detail.update(700,f.eye,true,true);assert.equal(f.observe(),null);
 basis[12]=v;f.detail.update(1100,f.eye,true,true);assert.deepEqual(f.observe().nominalWorldBox,q.nominalWorldBox);
 const b=bounds[0];bounds[0]+=.1;assert.equal(f.observe(),null);bounds[0]=b;assert.ok(f.observe());
 const pose=plan.defaultPoses['08-01'].slice();pose[0]+=.75;f.targets.restore({'08-01':{pose}});f.detail.update(1500,f.eye,true,true);assert.ok(Math.abs(f.observe().nominalWorldBox[0]-q.nominalWorldBox[0]-.75)<1e-8);
});

test('actual changed authored local bounds before ordinary WorkingDetail load never gains source receipt even after metadata restore',async t=>{
 let station,prior;
 const f=await fixture(t,{beforeRequest(root,targets){station=targets.portFrame('08-01');prior=station.userData.equipmentLocalBounds[0];station.userData.equipmentLocalBounds[0]+=.1;}});
 assert.equal(f.observe(),null);station.userData.equipmentLocalBounds[0]=prior;
 f.detail.update(700,f.eye,true,true);assert.equal(f.observe(),null);
});

test('actual authenticated 08-01 resting lamp-prepared all source materials and generated batches retain exact nominal CPU source bound',async t=>{
 const f=await fixture(t,{lamps:true,claimLighting:true}),q=f.observe();assert.ok(q);assert.equal(q.lampChainVerified,true);
 assert.deepEqual([q.originalNodes,q.batches,q.visibleMeshes,q.hiddenOriginals,q.indexReferences,q.batchIndexReferences],[164,7,14,157,72351,68007]);referenceCheck(f,q);
 assert.deepEqual([q.actualUploadVerified,q.renderedVisibilityVerified,q.completeScene,q.inputAuthority,q.operationQualified],[false,false,false,false,false]);
 const h=f.handle,material=h.group.children[0].material,old=material.onBeforeCompile;let calls=0;
 const gltf=JSON.parse(decoded.subarray(20,20+decoded.readUInt32LE(12)).toString()),ids=new Map();
 for(let i=0;i<164;i++){const id=gltf.meshes[gltf.nodes[i].mesh].primitives[0].material,m=h.group.children[i].material;
  if(ids.has(id))assert.equal(ids.get(id),m);else ids.set(id,m);}
 const receipts=[...ids.entries()].sort(([a],[b])=>a-b).map(([id,m])=>{const r=observeOwnedWorking08NominalVertexHook(f.lights,h.group,m,id);assert.ok(r);assert.equal(r.id,id);assert.equal(r.lampWorldPositionVaryingOnly,true);return [id,r.profile,r.fragmentProbe];});
 assert.equal(receipts.length,12);assert.ok(receipts.filter(r=>r[1]!==null).length===7);console.log('Actual source material hook IDs/profile/probe',JSON.stringify(receipts));
 material.onBeforeCompile=()=>calls++;assert.equal(f.observe(),null);assert.equal(calls,0);material.onBeforeCompile=old;assert.ok(f.observe());
 const foreign=new T.Group();assert.equal(observeOwnedWorking08NominalVertexHook(f.lights,foreign,material,0),null);
 assert.equal(observeOwnedWorking08NominalVertexHook(f.lights,h.group,material.clone(),0),null);
 assert.equal(observeOwnedWorking08NominalVertexHook(f.lights,h.group,material,99),null);
 const batch=h.group.children[170],m=batch.material;batch.material=m.clone();assert.equal(f.observe(),null);batch.material.dispose();batch.material=m;assert.ok(f.observe());
 const a=batch.geometry.attributes.position.array,v=a[0];a[0]+=.01;assert.equal(f.observe(),null);a[0]=v;assert.ok(f.observe());
 const stage=h.group.children[0],depth=stage.material.depthWrite;stage.material.depthWrite=false;assert.equal(f.observe(),null);stage.material.depthWrite=depth;assert.ok(f.observe());
 h.setLive(h.group);assert.equal(f.observe(),null);h.reset();assert.ok(f.observe());
 const before=cache(f.scene),times=[];for(let i=0;i<10;i++){const t=performance.now();assert.ok(f.observe());times.push(performance.now()-t);}
 times.sort((a,b)=>a-b);assert.deepEqual(cache(f.scene),before);console.log('Actual lit 08-01 nominal edge median/p90 Node ms',times[5],times[8],JSON.stringify(q));
});
test('actual correct source prepared by one lamp owner cannot claim distinct other scene owner',async t=>{
 const f=await fixture(t,{lamps:true,claimLighting:true,wrongLighting:true});assert.ok(f.handle.anchor.visible);assert.equal(f.observe(),null);
});

test('actual same-scene distinct lamp owner cannot claim another actual prepared chain',async t=>{
 const f=await fixture(t,{lamps:true,claimLighting:true,wrongLighting:'same-scene'});assert.ok(f.handle.anchor.visible);assert.equal(f.observe(),null);
});

test('actual resting source receipt IDs and all 171 indexed source/batch rows satisfy independent raw-asset Python matcher (local injected roster/corridor, not browser)',async t=>{
 const f=await fixture(t,{lamps:true,claimLighting:true}),q=f.observe(),r=observeRestReceiptIdentities(q);assert.ok(r);
 const ids=new WeakMap();let i=300;const id=o=>{if(!ids.has(o))ids.set(o,++i);return ids.get(o);};
 const src={root:13,cell:17,station:id(r.station),mesh:19,covered:true,held:false,articulated:false,representations:1,visibleFlags:[true,true,true,true,true,true],layerMasks:[1,1,1,1,1,0]},c={currentAnchor:true,anchor:21,group:22,installed:23,claim:24,
  points:[[8.987608520195181,1.05699998,2.067628612965633],[8.992365813820632,1.05699998,2.027912517555877]]};
 const b={...q,anchor:id(r.anchor),group:id(r.group),station:id(r.station),anchorMask:r.anchorMask,groupMask:r.groupMask,anchorWorld:r.anchorWorld,groupWorld:r.groupWorld,groupLocal:r.groupLocal,registeredPlacement:r.registeredPlacement,
  rows:r.rows.map(v=>({...v,object:id(v.object),geometry:id(v.geometry),material:id(v.material)})),far:true};
 const roster={roots:[{identity:13,known:{source:'machines-gltf-source'}},{identity:21,known:{source:'native-working-detail-08-02',group:22}},{identity:b.anchor,visible:true,known:null}],
  gltfSources:[{}, {children:[{identity:17}]}],owners:[{owner:26}]};
 const payload={v:{bound:b,reason:null},obs:{source:src,corridor:c,cameraMasks:[3,5]},roster,scene:2};
 const code=`import runpy,json,sys,copy
m=runpy.run_path('scripts/equipment-models/08-02/test-palace-submitted-frame.py');p=json.load(sys.stdin)
check=lambda q:m['replacement_sample_ok'](q['v'],q['obs'],q['roster'],q['scene'])
assert check(p),'actual derived source row proof rejected'
for k,value in [('far',False),('anchor',21),('group',26),('station',19),('lampChainVerified',False),('nominalWorldBox',[0]*6)]:
 q=copy.deepcopy(p);q['v']['bound'][k]=value;assert not check(q),k
for k,value in [('object',24),('geometry',13),('material',26),('sourceIndex',1),('indexReferences',0),('visible',True),('mask',2)]:
 q=copy.deepcopy(p);q['v']['bound']['rows'][0][k]=value;assert not check(q),k
q=copy.deepcopy(p);q['v']['bound']['rows'][-1]['localBox'][0]+=1.;assert not check(q)
q=copy.deepcopy(p);q['v']['bound']['rows'][-1]['worldMatrix'][12]+=1.;assert not check(q)
q=copy.deepcopy(p);q['v']['bound']['rows'][0]['material']=q['v']['bound']['rows'][1]['object'];assert not check(q)
q=copy.deepcopy(p);q['v']={'bound':None,'reason':'current-authenticated-resting-replacement-unavailable'};assert check(q)
for k,val in [('held',True),('articulated',True),('representations',2),('visibleFlags',[False,True,True,True,True,True]),('layerMasks',[1,1,1,1,1,1])]:
 q=copy.deepcopy(p);q['obs']['source'][k]=val;assert not check(q),k
for singular in (False,True):
 q=copy.deepcopy(p);b=q['v']['bound']
 for k in ('anchorWorld','groupWorld'):
  b[k][12]+=100
  if singular:
   for i in (0,1,2,4,5,6,8,9,10):b[k][i]=0
 boxes=[]
 for r,(idx,mid,refs,visible,local,localmat) in zip(b['rows'],m['rest08_expected']()):
  if visible:
   r['worldMatrix']=m['matrix_mul'](b['groupWorld'],localmat)
   boxes.extend(m['xform_point'](r['worldMatrix'],pt) for pt in m['box_corners'](r['localBox']))
 box=m['bounds_points'](boxes);b['nominalWorldBox']=[x+(-1e-7 if i<3 else 1e-7) for i,x in enumerate(box)];b['far']=m['machine08_far'](b['nominalWorldBox'],q['obs']['corridor']['points'])
 assert not check(q),singular
for k in ('basis','localBounds','registeredDelta','homeDelta','currentStationWorld','originalStationWorld'):
 q=copy.deepcopy(p);q['v']['bound']['registeredPlacement'][k][0]+=.01;assert not check(q),k

print('Actual-derived 171-row source shape and 29 malformed negatives; no browser claim.')
`;
 const py=spawnSync('python',['-c',code],{input:JSON.stringify(payload),encoding:'utf8'});assert.equal(py.status,0,py.stderr);console.log(py.stdout);
});
