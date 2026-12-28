import {Box3, Float32BufferAttribute, Group, Matrix4, Mesh, Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createPalaceFinishes} from './palace-finishes.js';
import {cabinetBevel, instrumentFinish, usesCabinetBevel} from './instrument-finishes.js';
import {instrumentDefinition,stationIds} from './instrument-definitions.js';
import {observeNativeWedgeAnchorSource,observeNativeWedgeNominalAnchor} from './native-wedge-host.js';
import {sourceOwn,sourcePathToRoot} from './scene-source-membership.js';
import * as T from 'three';
import {describePinnedOriginal08_01,describePalaceGltfOriginal08_01} from './gltf-source-root-provenance.js';
import {inspectNominalStockLocalTransform} from './original-08-01-nominal-source.js';
import {parseWorking08RestSource,captureWorking08FinishPredecessors,captureWorking08RestBatches,observeWorking08RestSource} from './working-08-01-rest-source.js';

const workingRootOwners=new WeakMap(),workingNominalAnchorOwners=new WeakMap(),workingRest08Owners=new WeakMap(),workingRest08Handles=new WeakMap();
export function observeWorkingDetailResting08Source(owner,scene){
 try{return workingRest08Owners.get(owner)?.(scene)??null;}catch{return null;}
}
export function observeWorkingDetailNominalAnchor(owner,scene){
 try{return workingNominalAnchorOwners.get(owner)?.(scene)??null;}catch{return null;}
}
export function observeWorkingDetailRootRoster(owner,scene){const observe=workingRootOwners.get(owner);return observe?observe(scene):null;}


const enterDistance=15,leaveDistance=18;
const maxTransfers=2;
const triangleBudget=1_000_000,drawBudget=1100;
const cacheTriangles=1_600_000;

// applyMatrix4 writes into the attribute's own storage. A quantized native
// position cannot hold an arbitrary exhibit-space translation.
function restingGeometry(mesh) {
  const copy=mesh.geometry.clone();
  for(const name of ['position','normal','tangent']){
    const attribute=copy.getAttribute(name);
    if(!attribute||attribute.array instanceof Float32Array||attribute.array instanceof Float64Array)continue;
    const data=new Float32Array(attribute.count*attribute.itemSize);
    for(let i=0;i<attribute.count;i++)for(let k=0;k<attribute.itemSize;k++){
      data[i*attribute.itemSize+k]=attribute.getComponent(i,k);
    }
    copy.setAttribute(name,new Float32BufferAttribute(data,attribute.itemSize));
  }
  return copy.applyMatrix4(mesh.matrixWorld);
}

// Collect resting opaque meshes by material and layout. Keep the originals for
// live transforms and readouts. Transparent parts retain their original sort order.
function batchRestingModel(group,sourceCapture=false) {
  const sets=new Map(),batches=[],originals=[],sourceBatches=sourceCapture?[]:null;
  group.traverseVisible(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.morphTargetInfluences||
      mesh.matrixWorld.determinant()<=0||Array.isArray(mesh.material)||mesh.material.transparent)return;
    const geometry=mesh.geometry;
    const layout=Object.entries(geometry.attributes).sort(([a],[b])=>a.localeCompare(b))
      .map(([key,a])=>[key,a.array.constructor.name,a.itemSize,a.normalized].join('/')).join(' ');
    const key=[mesh.material.uuid,!!geometry.index,layout].join('|');
    if(!sets.has(key))sets.set(key,[]);
    sets.get(key).push(mesh);
  });
  for(const members of sets.values()){
    if(members.length<3)continue;
    const copies=members.map(restingGeometry);
    const geometry=mergeGeometries(copies);
    for(const copy of copies)copy.dispose();
    if(!geometry)continue;
    const batch=new Mesh(geometry,members[0].material);
    batch.castShadow=members.some(mesh=>mesh.castShadow);
    batch.receiveShadow=members.some(mesh=>mesh.receiveShadow);
    group.add(batch);batches.push(batch);originals.push(...members);
    if(sourceBatches)sourceBatches.push(Object.freeze({mesh:batch,members:Object.freeze(members.slice())}));
    for(const mesh of members)mesh.visible=false;
  }
  return {sourceBatches,setLive(live){
    for(const batch of batches)batch.visible=!live;
    for(const mesh of originals)mesh.visible=live;
  }};
}

function createHandle(id,group,station,prepare,prepareLighting,invalidateShadows,restingSource=null,finishOwner=null,authoredPlacement=null,restingLightingOwner=null,restingFrameOwner=null) {
  const native=group.userData.equipmentBounds;
  if(!Array.isArray(native)||native.length!==6||!native.every(Number.isFinite))throw Error('Missing instrument bounds');
  const nativeBox=new Box3(new Vector3().fromArray(native),new Vector3().fromArray(native,3));
  const local=station.userData.equipmentLocalBounds;
  const box=new Box3(new Vector3().fromArray(local),new Vector3().fromArray(local,3));
  if(nativeBox.isEmpty())throw Error('Invalid instrument bounds');
  const anchor=new Group(),bounds=new Box3(),pickBounds=new Box3(),pose=new Matrix4();
  const byKey=new Map(),byIndex=new Map(),bindings=[],extras=new Map();
  let live=false;
  group.updateMatrixWorld(true);
  group.traverse(node=>{
    prepare(node);
    if(!Number.isInteger(node.userData.benchMeshIndex))return;
    const bevel=cabinetBevel(node);
    const originalBox=bevel && node.geometry.boundingBox;
    if(bevel)node.geometry=bevel;
    const binding={node,originalBox,position:node.position.clone(),quaternion:node.quaternion.clone(),scale:node.scale.clone(),
      geometry:node.geometry,material:node.material,visible:node.visible,castShadow:node.castShadow,receiveShadow:node.receiveShadow,
      morph:node.morphTargetInfluences,instances:node.instanceMatrix,colors:node.instanceColor,count:node.count};
    bindings.push(binding);
    if(node.userData.benchMeshKey)byKey.set(node.userData.benchMeshKey,binding);
    byIndex.set(node.userData.benchMeshIndex,binding);
  });
  const restCapture=restingSource!==null&&authoredPlacement!==null&&captureWorking08FinishPredecessors(restingSource,group,finishOwner);
  prepareLighting?.(group);
  const batch=batchRestingModel(group,restCapture);
  const restComplete=restCapture&&captureWorking08RestBatches(restingSource,group,batch.sourceBatches);
  let draws=0,triangles=0;
  group.traverseVisible(node=>{
    if(!node.geometry)return;
    draws+=Array.isArray(node.material)?node.geometry.groups.length:1;
    if(node.isMesh)triangles+=Math.ceil((node.geometry.index?.count??node.geometry.attributes.position.count)/3)*(node.count??1);
  });
  // Source world coordinates already use metres. The distant overview
  // supplies a floor and a center, including for revised tools with sidecars.
  // Only translate the instrument. A companion monitor must never scale it.
  const restingPick=new Box3().setFromObject(group),nativePick=restingPick.clone(),piece=new Box3();
  group.position.copy(box.getCenter(new Vector3())).sub(nativeBox.getCenter(new Vector3()));
  group.position.y=box.min.y-nativeBox.min.y;
  anchor.add(group);
  anchor.name=(station.userData.equipmentLabel||id)+' · Working instrument';
  anchor.matrixAutoUpdate=false;anchor.visible=false;

  function place(station){
    station.updateWorldMatrix(true,false);
    pose.fromArray(station.userData.equipmentBasis).premultiply(station.matrixWorld);
    if(!anchor.matrix.equals(pose)||bounds.isEmpty()){
      anchor.matrix.copy(pose);anchor.matrixWorldNeedsUpdate=true;
      anchor.updateMatrixWorld(true);
      bounds.copy(nativeBox).applyMatrix4(group.matrixWorld);
      pickBounds.copy(nativePick).applyMatrix4(group.matrixWorld);
    }
  }
  let visibleDraws=draws,visibleTriangles=triangles;
  function setLive(mirror) {
    let newMaterials=false,shadowsChanged=!live;
    const previousDraws=visibleDraws;
    visibleDraws=0;visibleTriangles=0;nativePick.makeEmpty();
    if(!live){batch.setLive(true);live=true;}
    for(const binding of bindings)binding.node.visible=false;
    for(const extra of extras.values())extra.visible=false;
    for(const [index,source] of mirror.children.entries()){
      if(!source.visible)continue;
      visibleDraws+=Array.isArray(source.material)?source.geometry.groups.length:1;
      const shape=source.isInstancedMesh||source.isSkinnedMesh?source:source.geometry;
      if(shape&&!shape.boundingBox)shape.computeBoundingBox();
      if(shape?.boundingBox)nativePick.union(piece.copy(shape.boundingBox).applyMatrix4(source.matrix));
      const key=source.userData.benchMeshKey;
      const binding=key&&byKey.size?byKey.get(key):byIndex.get(index);
      let node=binding?.node,added=false;
      // Multi-material imports may be split into a group of glTF primitives.
      if(!node?.geometry||!!node.isInstancedMesh!==!!source.isInstancedMesh){
        node=extras.get(source);
        if(!node){node=source.clone(false);group.add(node);extras.set(source,node);added=true;}
      }
      if(node.castShadow && !node.matrix.equals(source.matrix))shadowsChanged=true;
      node.visible=true;node.matrixAutoUpdate=false;node.matrix.copy(source.matrix);node.matrixWorldNeedsUpdate=true;
      node.geometry=usesCabinetBevel(binding,source)?binding.geometry:source.geometry;
      if(source.isMesh)visibleTriangles+=Math.ceil((node.geometry.index?.count??node.geometry.attributes.position.count)/3)*(source.count??1);
      if(added || node.material!==source.material){
        node.material=source.material;
        if(prepare(node))newMaterials=true;
      }
      if(source.morphTargetInfluences)node.morphTargetInfluences=source.morphTargetInfluences;
      if(source.isInstancedMesh){node.instanceMatrix=source.instanceMatrix;node.instanceColor=source.instanceColor;node.count=source.count;}
    }
    if(newMaterials)prepareLighting?.(group);
    if(shadowsChanged||previousDraws!==visibleDraws)invalidateShadows?.();
    anchor.updateMatrixWorld(true);
    pickBounds.copy(nativePick).applyMatrix4(group.matrixWorld);
  }
  function reset(){
    if(!live)return;
    invalidateShadows?.();
    live=false;visibleDraws=draws;visibleTriangles=triangles;
    for(const node of extras.values())node.removeFromParent();
    extras.clear();
    for(const b of bindings){
      const n=b.node;
      b.sourceBox=null;
      if(n.geometry){
        n.geometry=b.geometry;n.material=b.material;n.castShadow=b.castShadow;n.receiveShadow=b.receiveShadow;
        if(b.morph)n.morphTargetInfluences=b.morph;
        if(n.isInstancedMesh){n.instanceMatrix=b.instances;n.instanceColor=b.colors;n.count=b.count;}
      }
      n.visible=b.visible;
      n.position.copy(b.position);n.quaternion.copy(b.quaternion);n.scale.copy(b.scale);
      n.matrixAutoUpdate=true;n.updateMatrix();
    }
    batch.setLive(false);nativePick.copy(restingPick);
    pickBounds.copy(nativePick).applyMatrix4(group.matrixWorld);
  }
  place(station);
  const handle={anchor,group,bounds,pickBounds,get draws(){return visibleDraws;},get triangles(){return visibleTriangles;},setLive,reset,place};
  if(restComplete){
    const expectedGroup=inspectNominalStockLocalTransform(T,group)?.matrix;
    workingRest08Handles.set(handle,(scene,currentStation,currentPlacement)=>{
      if(live||extras.size!==0||currentStation!==station||!expectedGroup||!anchor.visible)return null;
      const chain=sourcePathToRoot(station,scene);
      if(!chain)return null;
      const src=authoredPlacement.basis;
      const world=new Matrix4();
      for(const n of chain.slice().reverse()){const tr=inspectNominalStockLocalTransform(T,n,n===scene?restingFrameOwner:null);if(!tr||!tr.visible)return null;world.multiply(new Matrix4().fromArray(tr.matrix));}
      const expectedAnchor=world.multiply(new Matrix4().fromArray(src)).toArray();
      return observeWorking08RestSource(restingSource,scene,anchor,group,station,expectedGroup,expectedAnchor,restingLightingOwner,restingFrameOwner,currentPlacement);
    });
  }
  return handle;
}

export function createWorkingDetail({scene,targets,loader,disposeModel,invalidateShadows,prepareLighting,signal,
  base=new URL('/simulations/crystal-palace/working-models/',location.href),nativeWedgeFactory=null,sourceNominalQA=false,sourceResting08QA=null}) {
  const entries=new Map(stationIds.map(id=>[id,{id,retry:0,wanted:false,pinned:false,lastUse:0}])),nativeRootRecords=new Map();
  let nominalAnchorEverCreated=false;
  const restingOverviewOwner=sourceOwn(sourceResting08QA,'overviewOwner')??null;
  const restingLightingOwner=sourceOwn(sourceResting08QA,'lightingOwner')??null;
  const restingFrameOwner=sourceOwn(sourceResting08QA,'frameOwner')??null;
  const controller=new AbortController(),pose=new Matrix4(),box=new Box3(),lastEye=new Vector3();
  // Scene-local editor retirement survives native/comparator mesh eviction.
  const wedgeLeaseScope={retired:Promise.resolve()};
  let enabled=false,stopped=false,transfers=0,nextScan=0,queue=[];
  let visibleCount=0,allPreviouslyRequested=false;
  const finishes=createPalaceFinishes(),prepared=new WeakSet();
  const extent=new Vector3(),scale=new Vector3();
  // The resting GLB and the live exhibit have distinct materials. Attach the
  // same lamp fields and grain to both, leaving live readouts and tints intact.
  function prepare(node){
    if(!node.isMesh)return false;
    const materials=[].concat(node.material);
    let added=false;
    for(const material of materials){
      if(!material?.isMeshStandardMaterial||prepared.has(material))continue;
      prepared.add(material);added=true;
      const profile=instrumentFinish(material);
      if(profile)finishes.apply(material,profile);
    }
    node.receiveShadow=materials.every(m=>m?.isMeshStandardMaterial&&!m.transparent&&!m.emissiveMap);
    // Reserve shadow draws for broad surfaces. A moving dial or a row of
    // indicator lights shouldn't force a new capture of the entire room.
    node.castShadow=false;
    if(node.receiveShadow&&materials.every(m=>!m.map&&!m.emissive?.getHex())){
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      node.geometry.boundingBox.getSize(extent).multiply(scale.setFromMatrixScale(node.matrix));
      node.castShadow=extent.toArray().filter(span=>span>.08).length>=2;
    }
    return added;
  }
  // A hands-on station owns its visible parts and click targets at every LOD.
  const replacements=new Set();
  function replace(id,active){
    if(active===replacements.has(id))return;
    if(active)replacements.add(id);else replacements.delete(id);
    const e=entries.get(id);
    if(active&&e?.nativeOwner!==undefined)releaseNative(id,e.nativeOwner);
    if(e){e.wanted=false;show(e,false);}
    targets.coverInstrument(id,active);
    nextScan=0;
  }
  function show(entry,value) {
    if(replacements.has(entry.id))value=false;
    const anchor=entry.handle?.anchor;
    const native=nativeWedgeFactory&&entry.id==='08-02';
    if(native&&entry.nativeOwner!==undefined&&entry.handle?.owner!==entry.nativeOwner)value=false;
    if(native){
      // A native route owns the station even while loading or out of view.
      // Do not resurrect its installed proxy elsewhere in the room.
      targets.coverInstrument(entry.id,value||entry.nativeOwner!==undefined||replacements.has(entry.id));
    }
    if(!anchor||anchor.visible===value)return;
    if(!value&&entry.handle.native)entry.handle.cancel(null,'Native instrument hidden; input canceled.');
    visibleCount+=value?1:-1;
    anchor.visible=value;if(!native)targets.coverInstrument(entry.id,value);invalidateShadows?.();
  }
  function release(id) {
    const entry=entries.get(id);
    if(!entry||entry.nativeOwner!==undefined)return;
    entry.pinned=false;entry.handle?.reset();nextScan=0;
    if(!entry.loading&&!entry.handle&&entry.resolve){
      entry.resolve(null);entry.resolve=null;entry.pending=null;
    }
  }
  function unload(entry) {
    show(entry,false);
    if(entry.handle.native)entry.handle.dispose();
    else {entry.handle.reset();entry.handle.anchor.removeFromParent();disposeModel(entry.handle.group);}
    entry.handle=null;nativeRootRecords.delete(entry);
  }
  async function load(entry) {
    transfers++;entry.loading=true;
    let group,native,restingSource=null;
    const wantsNative=entry.id==='08-02'&&nativeWedgeFactory&&!entry.legacy08;
    try{
      if(wantsNative){
        const station=targets.portFrame(entry.id);
        if(!station)return;
        native=await nativeWedgeFactory({loader,station,disposeModel,prepareLighting,invalidateShadows,signal:controller.signal,leaseScope:wedgeLeaseScope});
        if(stopped||entry.legacy08||(!entry.wanted&&!entry.pinned))return;
        const handle=native;native=null;
        handle.clearLive=()=>release(entry.id);
        entry.cost={draws:handle.draws,triangles:handle.triangles};
        entry.handle=handle;nativeRootRecords.set(entry,Object.freeze({handle,anchor:sourceOwn(handle,'anchor'),group:sourceOwn(handle,'group')}));if(sourceNominalQA)nominalAnchorEverCreated=true;scene.add(handle.anchor);
        show(entry,enabled&&entry.wanted);
        return;
      }
      const url=new URL(instrumentDefinition(entry.id).model.split('/').pop(),base);
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw Error('HTTP '+response.status);
      // A CDN may have already decoded the asset based on Content-Encoding.
      let bytes=await response.arrayBuffer();
      if(restingOverviewOwner&&entry.id==='08-01'){
        if(stopped||(!entry.wanted&&!entry.pinned))return;
        const parsed=await parseWorking08RestSource(loader,url.href,bytes,base.href);
        group=parsed.gltf.scene;restingSource=parsed.source;
      }else{
        const prefix=new Uint8Array(bytes,0,Math.min(bytes.byteLength,2));
        if(prefix[0]===31&&prefix[1]===139){
          bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        }
        if(stopped||(!entry.wanted&&!entry.pinned))return;
        group=(await loader.parseAsync(bytes,base.href)).scene;
      }
      const station=targets.portFrame(entry.id);
      if(stopped||!station||entry.id==='08-02'&&nativeWedgeFactory&&!entry.legacy08||(!entry.wanted&&!entry.pinned))return;
      const original=restingSource!==null?(describePinnedOriginal08_01(restingOverviewOwner,scene,targets)??describePalaceGltfOriginal08_01(restingOverviewOwner,scene,targets)):null;
      const authoredPlacement=original?.station===station&&original.placementCurrent?original.authoredPlacement??null:null;
      const handle=createHandle(entry.id,group,station,prepare,prepareLighting,invalidateShadows,restingSource,finishes,authoredPlacement,restingLightingOwner,restingFrameOwner);group=null;
      handle.clearLive=()=>release(entry.id);
      entry.cost={draws:handle.draws,triangles:handle.triangles};
      entry.handle=handle;scene.add(handle.anchor);
      show(entry,enabled&&entry.wanted);
    }catch(error){
      if(!stopped){entry.retry=performance.now()+30000;console.warn('Working model '+entry.id,error);}
    }finally{
      native?.dispose();
      if(group)disposeModel(group);
      transfers--;entry.loading=false;nextScan=0;
      entry.resolve?.(entry.handle||null);entry.resolve=null;entry.pending=null;
      pump();
    }
  }
  function pump(){
    if(stopped||!enabled)return;
    while(transfers<maxTransfers){
      const candidate=queue.find(e=>(e.pinned||e.wanted)&&!e.loading&&!e.handle&&e.retry<=performance.now());
      if(!candidate)return;
      void load(candidate);
    }
  }
  function request(id){
    const entry=entries.get(id);
    if(!entry||stopped)return Promise.resolve(null);
    entry.pinned=true;
    if(entry.handle)return Promise.resolve(entry.handle);
    if(entry.pending)return entry.pending;
    if(!targets.portFrame(id)){release(id);return Promise.resolve(null);}
    entry.retry=0;
    const pending=entry.pending=new Promise(resolve=>{entry.resolve=resolve;});
    queue=[entry,...queue.filter(other=>other!==entry)];
    // A location-menu jump can precede the first parts-mode render.
    if(!entry.loading&&transfers<maxTransfers)void load(entry);
    return pending;
  }
  // An explicit native route claim is distinct from generic cover(). The
  // latter owns a legacy teaching insert; the former owns this exact root.
  // The caller must first disable the 08-02 teaching insert, never mount both.
  async function claimNative(id,token,claim){
    const entry=entries.get(id);
    if(id!=='08-02'||!nativeWedgeFactory||!entry||token==null||stopped||entry.legacy08||
       replacements.has(id)||entry.nativeOwner!==undefined)
      return {ok:false,notice:'Native 08-02 mount is unavailable or already owned.'};
    entry.nativeOwner=token;targets.coverInstrument(id,true);
    let handle=await request(id);
    if(!handle&&entry.nativeOwner===token&&!entry.legacy08)handle=await request(id);
    if(entry.nativeOwner!==token||!handle?.native){
      if(entry.nativeOwner===token)releaseNative(id,token);
      return {ok:false,notice:'Native 08-02 geometry not available.'};
    }
    let result;
    try{result=await handle.acquire(token,claim);}
    catch(error){result={ok:false,notice:error.message};}
    if(!result.ok||entry.nativeOwner!==token){
      handle.releaseOwner(token);
      if(entry.nativeOwner===token)releaseNative(id,token);
      return {...result,ok:false};
    }
    show(entry,true);nextScan=0;
    return {...result,handle};
  }
  function releaseNative(id,token){
    const entry=entries.get(id);
    if(!entry||entry.nativeOwner!==token)return false;
    entry.handle?.releaseOwner(token);
    delete entry.nativeOwner;
    entry.wanted=false;release(id);show(entry,false);
    nextScan=0;return true;
  }
  // The explicitly labeled historical Foundry dry comparator still uses its
  // legacy scene. Evict the metric root first, and vice versa; never show two.
  function selectLegacy08(active){
    const e=entries.get('08-02');
    if(!nativeWedgeFactory||!e||e.nativeOwner!==undefined)return !active;
    if(!!e.legacy08===!!active)return true;
    e.legacy08=!!active;
    e.pinned=false;e.wanted=false;
    if(e.handle&&!!e.handle.native===!!active)unload(e);
    nextScan=0;return true;
  }
  function update(time,eye,active=true,immersive=false,allDevices=false) {
    if(stopped)return;
    if(allDevices!==allPreviouslyRequested){allPreviouslyRequested=allDevices;nextScan=0;}
    if(enabled!==active){enabled=active;nextScan=0;}
    if(!enabled){
      for(const e of entries.values())if(e.wanted){e.wanted=false;show(e,false);}
      return;
    }
    if(time<nextScan&&lastEye.distanceToSquared(eye)<0.64)return;
    nextScan=time+220;lastEye.copy(eye);
    const candidates=[];
    for(const e of entries.values()){
      if(replacements.has(e.id))continue;
      if(e.nativeOwner!==undefined&&e.handle?.owner===e.nativeOwner){
        e.distance=e.handle.bounds.distanceToPoint(eye);
        if(allDevices||e.distance<=(e.wanted?leaveDistance:enterDistance)){
          candidates.push(e);continue;
        }
        e.wanted=false;show(e,false);continue;
      }
      const station=targets.portFrame(e.id);
      if(station){
        station.updateWorldMatrix(true,false);
        const data=station.userData;
        box.min.fromArray(data.equipmentLocalBounds);box.max.fromArray(data.equipmentLocalBounds,3);
        pose.fromArray(data.equipmentBasis).premultiply(station.matrixWorld);
        e.distance=box.applyMatrix4(pose).distanceToPoint(eye);
        if(allDevices||e.distance<=(e.wanted?leaveDistance:enterDistance)){
          e.handle?.place(station);candidates.push(e);continue;
        }
      }
      e.wanted=false;show(e,false);
    }
    candidates.sort((a,b)=>(a.distance-(a.wanted ? 0.6 : 0))-(b.distance-(b.wanted ? 0.6 : 0)));
    let draws=0,triangles=0;
    const maxDraws=immersive?Math.floor(drawBudget*.65):drawBudget;
    const maxTriangles=immersive?Math.floor(triangleBudget*.65):triangleBudget;
    for(const e of candidates){
      const cost=e.handle||e.cost||{draws:20,triangles:20000};
      const withinBudget=draws+cost.draws<=maxDraws&&triangles+cost.triangles<=maxTriangles;
      e.wanted=allDevices||e.distance<4.1||withinBudget;
      if(e.wanted){draws+=cost.draws;triangles+=cost.triangles;e.lastUse=time;}
      show(e,e.wanted);
    }
    queue=[...entries.values()].filter(e=>e.pinned&&!e.handle);
    queue.push(...candidates.filter(e=>e.wanted&&!e.pinned));
    const cached=[...entries.values()].filter(e=>e.handle&&!e.wanted&&!e.pinned).sort((a,b)=>b.lastUse-a.lastUse);
    let kept=0;
    for(const e of cached){
      kept+=e.handle.triangles;
      if(kept>cacheTriangles||time-e.lastUse>45000)unload(e);
    }
    pump();
  }
  function pick(ray,excludeId) {
    let best=null;
    for(const e of entries.values()){
      const h=e.handle;
      if(!h?.anchor.visible||e.id===excludeId||!ray.ray.intersectsBox(h.pickBounds))continue;
      const hits=[];
      h.group.traverseVisible(node=>{if(node.geometry&&node.layers.test(ray.layers))node.raycast(ray,hits);});
      for(const hit of hits){
        if(!best||hit.distance<best.distance)best={...hit,stationId:e.id,id:e.id,label:targets.portFrame(e.id)?.userData.equipmentLabel||e.id};
      }
    }
    return best;
  }
  function dispose(){
    if(stopped)return;
    stopped=true;controller.abort();signal?.removeEventListener('abort',dispose);
    for(const e of entries.values()){
      if(e.nativeOwner!==undefined)releaseNative(e.id,e.nativeOwner);
      e.resolve?.(null);e.resolve=null;
      if(e.handle)unload(e);
    }
    finishes.dispose();
  }
  signal?.addEventListener('abort',dispose,{once:true});
  if(signal?.aborted)dispose();
  const result={replace,get:id=>entries.get(id)?.handle,request,release,claimNative,releaseNative,selectLegacy08,update,pick,dispose,
    get visibleCount(){return visibleCount;},total:entries.size};
  workingRootOwners.set(result,currentScene=>{
    if(stopped||currentScene!==scene)return null;const roots=[];
    for(const [entry,q] of nativeRootRecords){
      if(entry.handle!==q.handle||entries.get(entry.id)!==entry)return null;
      const source=observeNativeWedgeAnchorSource(q.handle,scene,q.anchor,q.group);if(!source)return null;roots.push(source);
    }
    return Object.freeze(roots);
  });
  if(sourceNominalQA)workingNominalAnchorOwners.set(result,currentScene=>{
    if(stopped||currentScene!==scene)return null;
    const entry=entries.get('08-02'),q=nativeRootRecords.get(entry);
    // A known current loaded root lacking a current installed claim is
    // not pre-anchor, and cannot fall back to the nominal plan.
    if(!entry||entry.legacy08)return Object.freeze({status:'unknown'});
    if(!q&&!entry.handle)return Object.freeze({status:nominalAnchorEverCreated?'unknown':'pre-anchor'});
    if(!q||entry.handle!==q.handle)return Object.freeze({status:'unknown'});
    const source=observeNativeWedgeNominalAnchor(q.handle,scene);
    return source?Object.freeze({status:'current',source}):Object.freeze({status:'unknown'});
  });
  if(restingOverviewOwner)workingRest08Owners.set(result,currentScene=>{
    if(stopped||currentScene!==scene||!enabled||replacements.has('08-01'))return null;
    const entry=entries.get('08-01'),handle=entry?.handle;
    if(!handle||!entry.wanted||!handle.anchor.visible)return null;
    const original=describePinnedOriginal08_01(restingOverviewOwner,scene,targets)??describePalaceGltfOriginal08_01(restingOverviewOwner,scene,targets);
    if(!original||!original.placementCurrent||!original.covered||original.representations!==1||original.held||original.articulated||
       original.layerMasks[5]!==0||original.visibleFlags.some(v=>v!==true))return null;
    return workingRest08Handles.get(handle)?.(scene,original.station,Object.freeze({...original.authoredPlacement,...original.registeredPlacement}))??null;
  });
  return result;
}
