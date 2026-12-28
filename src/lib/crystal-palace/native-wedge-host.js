import {readVirtualReferenceXRPowerPermit} from './native-wedge-route.js';
import {isReferenceXRSample,sameReferenceXRPair} from './native-reference-xr.js';
// Palace host for the single 08-02 metric root. No renderer, canvas, iframe,
// globe-wide state, fit-to-box scale or copy of the instrument reducer.
import {observeNativeReferenceAnchorCurrent,hasNativeReferenceSceneMembership} from './native-reference-geometry.js';
import {scopedInventoryReferenceHit} from './native-scoped-opaque-hit.js';
import {inspectPhaseWedge} from './assembly/wedge-native-witness.js';
import {NATIVE_WEDGE_ID,NATIVE_WEDGE_METRIC,isNativeWedgeMount} from './assembly/wedge-native-layout.js';

const route='/equipment-prototypes/08-02/current/';
export async function loadNativeWedgeModules(origin=globalThis.location?.origin){
  if(!origin)throw Error('Supply the browser origin for the station modules.');
  const load=name=>import(/* @vite-ignore */ new URL(route+name,origin).href);
  const [asset,rig,session,raw,device,program]=await Promise.all([load('model-asset.mjs'),load('native-rig.mjs'),load('session.mjs'),load('raw-recovery.mjs'),load('device.mjs'),load('program-controls.mjs')]);
  return {asset,rig,session,raw,device,program};
}
const closeEnough=(a,b)=>Math.abs(a-b)<1e-5;
const finiteRow=row=>Array.isArray(row)&&row.length===7&&row.every(Number.isFinite)&&
  closeEnough(row[2]*2,NATIVE_WEDGE_METRIC[0])&&closeEnough(row[3]*2,NATIVE_WEDGE_METRIC[2])&&
  closeEnough(row[5]-row[6],NATIVE_WEDGE_METRIC[1]);
const discardMeshGroup=group=>{group.traverse(o=>{if(o.geometry)o.geometry.dispose();});group.clear();};

export async function createNativeWedgeDetail({T,loader,modules,station,disposeModel,prepareLighting,
  invalidateShadows,announce=()=>{},storage,locks,signal,graphicsAvailable=()=>true,
  observeGraphics=()=>false,observationScene=null,
  leaseScope={retired:Promise.resolve()},now=()=>performance.now()}){
  const interrupted=()=>{if(signal?.aborted||!graphicsAvailable())throw Error('Native 08-02 source load canceled.');};
  interrupted();
  const api=modules??await loadNativeWedgeModules();
  interrupted();
  // The original self-contained prototype is read as bytes and checked by
  // model-asset.mjs. Only one exact scene is parsed by the existing loader.
  // The existing working-detail lifetime signal cancels its source request.
  // If parsing cannot be aborted, a late private donor is disposed before
  // the rig or light resources are bound and before any editor is acquired.
  const group=await api.asset.detailedModel(loader,signal?{fetchAsset:url=>globalThis.fetch(url,{signal})}:undefined);
  let rig;
  try {
    interrupted();
    group.updateMatrixWorld(true);
    const neutral=new T.Box3().setFromObject(group,true);
    const size=neutral.getSize(new T.Vector3());
    if(!NATIVE_WEDGE_METRIC.every((value,i)=>closeEnough(size.toArray()[i],value)))
      throw Error('The recovered 4523D is not its metric donor envelope.');
    const center=neutral.getCenter(new T.Vector3()),base=group.position.clone(),sourceLocal=group.matrix.clone();
    const anchor=new T.Group();
    anchor.name='08-02 · K&S 4523D · native metric geometry';
    anchor.userData={stationId:NATIVE_WEDGE_ID,stationKey:'palace.bench.v1.08-02',nativeWedge:true,modelSha256:api.asset.MODEL_SHA256};
    anchor.matrixAutoUpdate=false;anchor.visible=false;
    anchor.add(group);
    // Materials and named objects remain the exact donor. Do not invoke
    // static geometry batching, cabinet bevel replacements or setLive().
    // The actual LCD's memory provider follows the current verified
    // coupon editor. A Phase III dry visit never reads or writes its bank.
    let installed=station,owner=null,lease=null,journal=null,session=null,claim=null,hold=null,cycleOwner=null;
    let referenceBlock=null,inputEpoch=null,referenceStorageRetired=false;
    const retiredReferences=new WeakSet(),staleReferenceJournals=new WeakSet();
    const inputAllowed=epoch=>referenceBlock===null&&!referenceStorageRetired&&(inputEpoch===null?epoch===undefined:epoch===inputEpoch);
    const blockedInput=()=>({ok:false,notice:'Close the equipment reference and acquire a fresh physical input.'});
    let readonly=true,disposed=false,notice='',dryWitness=null,dryKey='',dryMotionRefusal=null,dryProgramRefusal=null,opticalObservation=null,installedFrameLost=false;
    const programScreen=d=>api.program.programScreen(d,api.device.panelOf(d));
    function memoryFor(d){
      if(claim?.mode!=='coupon'||!journal||journal.programUnavailable||!journal.isCurrent())return null;
      return journal.programInfo(programScreen(d).slot);
    }
    rig=api.rig.createNativeRig(T,group,{programMemory:memoryFor});
    const referenceCycleReady=rig.cyclePoseReady,referenceGrossReady=rig.grossPoseReady;
    // Prepare the Palace lamp fields exactly once AFTER the rig binds its
    // source-owned print material, so both original porcelain and the
    // actual cloned printed face receive room light without another finish,
    // face, renderer or material mutation outside this private instrument.
    prepareLighting?.(group);
    const opticKnobs=['focusLeft','focusRight','zoomLeft','zoomRight'];
    const originalAccessoryPose=new Map(opticKnobs.map(key=>[key,rig.optics.controlFor(key).quaternion.clone()]));
    const originalLeverPose=rig.parts.lifter.quaternion.clone();
    const dry=new T.Group(),dryMat=new T.MeshStandardMaterial({color:0xc4a25b,metalness:.52,roughness:.35});
    dry.name='08-02 · actual die-pad dry witness, no qualified bond';
    rig.parts.origin.add(dry);
    const bounds=new T.Box3(),pickBounds=new T.Box3();
    const say=value=>{notice=value;announce(value);};
    const fail=value=>{say(value);return {ok:false,notice:value};};
    function align(matrix,offset){
      anchor.matrix.copy(matrix);anchor.matrixWorldNeedsUpdate=true;
      group.position.copy(base).add(offset);
      anchor.updateMatrixWorld(true);
      api.rig.validateMetricRoot(group);
      updateBounds();
      invalidateShadows?.();
    }
    function updateBounds(){
      anchor.updateMatrixWorld(true);
      pickBounds.setFromObject(group);
      bounds.copy(pickBounds);
    }
    function place(frame){
      if(disposed||!frame)return;
      installed=frame;
      // The temporary route mount may not write the saved furniture pose.
      if(owner)return;
      frame.updateWorldMatrix(true,false);
      const d=frame.userData,b=d.equipmentLocalBounds;
      if(!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||
         !Array.isArray(d.equipmentBasis)||d.equipmentBasis.length!==16)
        throw Error('Missing installed 08-02 station frame.');
      const local=new T.Box3(new T.Vector3().fromArray(b),new T.Vector3().fromArray(b,3));
      const offset=local.getCenter(new T.Vector3()).sub(center);offset.y=local.min.y-neutral.min.y;
      align(new T.Matrix4().fromArray(d.equipmentBasis).premultiply(frame.matrixWorld),offset);
    }
    // The certified installed row is a witness of the live actual scene
    // frame, not permission to put a second root at the certificate numbers.
    function matchesInstalledFrame(row,observedWorld=null){
      if(!installed||!finiteRow(row))return false;
      const b=installed.userData?.equipmentLocalBounds,basis=installed.userData?.equipmentBasis;
      if(!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||
         !Array.isArray(basis)||basis.length!==16||!basis.every(Number.isFinite))return false;
      if(!closeEnough(b[3]-b[0],NATIVE_WEDGE_METRIC[0])||!closeEnough(b[5]-b[2],NATIVE_WEDGE_METRIC[2])||
         !closeEnough(b[4]-b[1],NATIVE_WEDGE_METRIC[1]))return false;
      if(!observedWorld)installed.updateWorldMatrix(true,false);
      const m=new T.Matrix4().fromArray(basis).premultiply(observedWorld??installed.matrixWorld),e=m.elements,
        point=new T.Vector3((b[0]+b[3])/2,b[1],(b[2]+b[5])/2).applyMatrix4(m);
      const yaw=Math.atan2(e[8],e[0]),expected=new T.Matrix4().makeRotationY(row[4]).elements;
      // The original GLB basis is rounded relative to the source register;
      // 0.1mm/1e-5 matrix-element tolerance is much smaller than the pad.
      return point.distanceTo(new T.Vector3(row[0],row[6],row[1]))<.0001&&
        Math.abs(Math.atan2(Math.sin(yaw-row[4]),Math.cos(yaw-row[4])))<1e-5&&
        [0,1,2,4,5,6,8,9,10].every(i=>Math.abs(e[i]-expected[i])<1e-5);
    }
    // Pure current frame observation: compose stock local transforms into
    // private matrices instead of updating scene caches. Unsupported manual
    // world matrices are not a positive direct-observation witness.
    function observedChain(node){
      if(!node?.isObject3D||!observationScene?.isScene||observationScene.parent!==null)return null;
      const chain=[];
      for(let n=node;n;n=n.parent){
        if(!n.isObject3D||chain.includes(n))return null;
        chain.push(n);
        if(n===observationScene)return chain;
        // Require the actual scene graph edge, not only a parent pointer or
        // identical world matrix on some unrelated detached subtree.
        if(!n.parent?.children.includes(n))return null;
      }
      return null;
    }
    function observedMatrix(node){
      const chain=observedChain(node);
      if(!chain||chain.some(n=>n.matrixWorldAutoUpdate!==true))return null;
      const result=new T.Matrix4();
      for(let i=chain.length-1;i>=0;i--){
        const n=chain[i],local=n.matrixAutoUpdate===true
          ?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix;
        if(!local?.elements||!local.elements.every(Number.isFinite))return null;
        result.multiply(local);
      }
      return result.elements.every(Number.isFinite)?result:null;
    }
    // This is not an editor, operational or input permit. In particular,
    // never call the existing interruption-capable graphics/placement gates,
    // the lease, journal, pose, pick, or render/update from this observation.
    const observation=(valid,reason)=>Object.freeze({
      kind:'08-02-observational-validity',valid,reason,inputAuthority:false,
      operationQualified:false,editorVerified:false
    });
    const sameMatrix=(x,y)=>x&&y&&x.elements.every((v,i)=>Math.abs(v-y.elements[i])<=1e-8);
    const sameChain=(a,b)=>a&&b&&a.length===b.length&&a.every((n,i)=>n===b[i]);
    function observeGeometry(placement){
      const aChain=observedChain(anchor),gChain=observedChain(group),fChain=observedChain(installed);
      // The exact WorkingDetail scene is injected by its actual Palace
      // owner. A replacement Scene or detached identity Group is not it.
      if(anchor.parent!==observationScene||group.parent!==anchor||rig.root!==group||
         !aChain||!gChain||gChain.some(n=>!n.visible))return {reason:'source-root-unavailable'};
      if(!fChain)return {reason:'installed-frame-unavailable'};
      const row=placement.row;
      if(!finiteRow(row)||installedFrameLost)return {reason:'current-placement-unavailable'};
      const frame=observedMatrix(installed);
      if(!frame)return {reason:'installed-frame-unavailable'};
      let expectedAnchor,expectedOffset,b=null,basis=null;
      if(placement.placementMode==='installed-owner'){
        if(!matchesInstalledFrame(row,frame))return {reason:'installed-frame-mismatch'};
        b=installed.userData.equipmentLocalBounds.slice();
        basis=installed.userData.equipmentBasis.slice();
        expectedAnchor=new T.Matrix4().fromArray(basis).premultiply(frame);
        const local=new T.Box3(new T.Vector3().fromArray(b,0),new T.Vector3().fromArray(b,3));
        expectedOffset=local.getCenter(new T.Vector3()).sub(center);expectedOffset.y=local.min.y-neutral.min.y;
      }else{
        expectedAnchor=new T.Matrix4().makeRotationY(row[4]).setPosition(row[0],row[6],row[1]);
        expectedOffset=new T.Vector3(-center.x,-neutral.min.y,-center.z);
      }
      const a=observedMatrix(anchor),g=observedMatrix(group);
      const expectedLocal=sourceLocal.clone().setPosition(base.clone().add(expectedOffset));
      const expectedGroup=expectedAnchor.clone().multiply(expectedLocal);
      if(!sameMatrix(a,expectedAnchor)||!sameMatrix(g,expectedGroup))
        return {reason:'source-root-transform-mismatch'};
      return {aChain,gChain,fChain,a,g,frame,b,basis};
    }
    function observeValidity(expectedToken,expectedPlacement){
      try{
        const currentOwner=owner,currentClaim=claim,currentSession=session,currentInstalled=installed;
        if(disposed||signal?.aborted||typeof expectedToken!=='symbol'||currentOwner!==expectedToken||
           !currentSession||!currentClaim||!isNativeWedgeMount(currentClaim.placement)||
           !isNativeWedgeMount(expectedPlacement)||
           (currentClaim.placement!==expectedPlacement&&JSON.stringify(currentClaim.placement)!==JSON.stringify(expectedPlacement)))
          return observation(false,'current-owner-or-certificate-unavailable');
        if(observeGraphics()!==true)return observation(false,'graphics-observation-unavailable');
        const placement=currentClaim.placement,first=observeGeometry(placement);
        if(first.reason)return observation(false,first.reason);
        if(observeGraphics()!==true||owner!==currentOwner||claim!==currentClaim||session!==currentSession||
           installed!==currentInstalled||disposed||signal?.aborted||currentClaim.placement!==placement)
          return observation(false,'current-observation-changed');
        // Recheck the complete scene membership and pending transform after
        // the raw graphics callback. The previous sample grants no authority.
        const second=observeGeometry(placement);
        if(second.reason)return observation(false,second.reason);
        const exactArray=(a,b)=>a===b||a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
        if(!sameChain(first.aChain,second.aChain)||!sameChain(first.gChain,second.gChain)||!sameChain(first.fChain,second.fChain)||
           !first.a.equals(second.a)||!first.g.equals(second.g)||!first.frame.equals(second.frame)||
           !exactArray(first.b,second.b)||!exactArray(first.basis,second.basis))
          return observation(false,'current-observation-changed');
        return observation(true,'current-metric-scene-observed');
      }catch{return observation(false,'current-observation-unavailable');}
    }
    // Local reference prerequisite only. Never interrupt/cancel, acquire or
    // inspect a lease, apply a reducer, save, advance, or update scene caches.
    function observeReferenceParked(expectedToken,expectedPlacement){
      const invalid=reason=>Object.freeze({kind:'08-02-parked-reference-observation',valid:false,reason,inputAuthority:false,operationQualified:false});
      const observed=session,currentClaim=claim;
      if(!observed||!currentClaim||owner!==expectedToken||hold!==null||cycleOwner!==null)
        return invalid('current-parked-owner-unavailable');
      const d=observed.device,parked=()=>d.phase==='reset'&&!d.assembly.pending&&
        (d.manualDemand??0)===0&&!d.program?.dialog&&!api.device.panelOf(d).stitchPending&&
        now()>=Math.max(d.headReadyAt,d.stageReadyAt)&&rig.cyclePoseReady===referenceCycleReady&&rig.grossPoseReady===referenceGrossReady&&
        referenceCycleReady(d)&&referenceGrossReady(d);
      if(!parked())return invalid('source-not-parked');
      const first=observeValidity(expectedToken,expectedPlacement);
      if(!first.valid)return invalid(first.reason);
      if(session!==observed||claim!==currentClaim||owner!==expectedToken||hold!==null||cycleOwner!==null||
         !parked())return invalid('parked-source-changed');
      return Object.freeze({kind:'08-02-parked-reference-observation',valid:true,reason:'current-source-parked',
        phase:'reset',inputAuthority:false,operationQualified:false,editorVerified:false});
    }
    // Host-only modal interlock fixture. No live panel, input or route wiring.
    // Do not change owner, lease, journal, source pose or reducer on open/close.
    const currentReferenceJournal=()=>!journal||journal.isCurrent();
    function retireReferenceJournal(r){
      if(!r||referenceBlock!==r||owner!==r.owner||claim!==r.claim||journal!==r.journal)return;
      retiredReferences.add(r);staleReferenceJournals.add(r);referenceStorageRetired=true;
    }
    function parkStaleStorage(){
      if(readonly)return;
      readonly=true;session=api.session.abortForStorage(session,now());hold=null;cycleOwner=null;opticalObservation=null;
      say('Station storage changed. Head parked; inspect or export before reload.');
    }
    function observeReferenceModal(expectedOwner,modalToken){
      const r=referenceBlock,invalid=reason=>Object.freeze({valid:false,reason,inputAuthority:false,operationQualified:false});
      if(!r||r.virtual===true||r.token!==modalToken||r.owner!==expectedOwner||owner!==expectedOwner||claim!==r.claim||journal!==r.journal)
        return invalid('reference-modal-identity-unavailable');
      if(staleReferenceJournals.has(r)||!currentReferenceJournal()){
        // Observation revokes only local modal/input authority. The old
        // storage-current safety path still owns the parked readonly state.
        retireReferenceJournal(r);return invalid('reference-storage-retired');
      }
      if(session!==r.session)return invalid('reference-modal-identity-unavailable');
      const parked=()=>observeReferenceParked(expectedOwner,r.placement).valid;
      const geometry=()=>observeNativeReferenceAnchorCurrent(r.plan,{T,scene:observationScene,placement:r.placement,donor:group});
      if(retiredReferences.has(r))return invalid('reference-modal-retired');
      const fresh=parked()&&geometry()&&parked();
      if(!currentReferenceJournal()){retireReferenceJournal(r);return invalid('reference-storage-retired');}
      if(!fresh||!geometry()||referenceBlock!==r||owner!==r.owner||claim!==r.claim||session!==r.session||journal!==r.journal){
        retiredReferences.add(r);return invalid('reference-source-no-longer-current');
      }
      return Object.freeze({valid:true,reason:'parked-reference-modal-current',inputAuthority:false,operationQualified:false});
    }
    function beginReferenceModal(expectedOwner,plan){
      const c=claim,s=session,j=journal;
      if(referenceBlock!==null||referenceStorageRetired||typeof expectedOwner!=='symbol'||owner!==expectedOwner||!c||!s||
         c.placement?.placementMode!=='installed-owner'||!currentReferenceJournal())return null;
      const parked=()=>observeReferenceParked(expectedOwner,c.placement).valid;
      const geometry=()=>observeNativeReferenceAnchorCurrent(plan,{T,scene:observationScene,placement:c.placement,donor:group});
      if(!parked()||!geometry()||!parked()||!currentReferenceJournal()||!geometry()||
         owner!==expectedOwner||claim!==c||session!==s||journal!==j||referenceBlock!==null||referenceStorageRetired)return null;
      const token=Symbol('08-02 reference modality');
      referenceBlock=Object.freeze({token,owner:expectedOwner,claim:c,session:s,journal:j,placement:c.placement,plan});
      return Object.freeze({token,inputAuthority:false,operationQualified:false});
    }
    const virtualReferenceReceipt=(valid,reason)=>Object.freeze({kind:'08-02-virtual-source-reference',valid,reason,
      nonphysical:true,clearanceCurrent:false,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
    function virtualSourceCurrent(expectedOwner,placement,expectedLease){
      try{
        const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,'value'))throw Error('unsupported');return d.value;};
        const stable=()=>{const data=own(anchor,'userData');return owner===expectedOwner&&claim?.mode==='coupon'&&claim.placement===placement&&readonly===false&&lease===expectedLease&&lease?.held()===true&&
          own(data,'stationId')===NATIVE_WEDGE_ID&&own(data,'stationKey')==='palace.bench.v1.08-02'&&own(data,'modelSha256')===api.asset.MODEL_SHA256&&
          hasNativeReferenceSceneMembership(observationScene,anchor,{direct:true})&&hasNativeReferenceSceneMembership(observationScene,group)&&
          hasNativeReferenceSceneMembership(observationScene,installed);};
        return stable()&&observeReferenceParked(expectedOwner,placement).valid&&stable();
      }catch{return false;}
    }
    // Distinct unbound, nonphysical reader modality. The existing certified
    // physical modal remains unchanged and cannot consume this token. The
    // initial nominal plan is admission only, never a current clearance claim.
    // Read-only local attribution; never returns a machine action or
    // substitutes caller-supplied inventory verification for the actual rig.
    function observeVirtualReferenceNameplate(expectedOwner,{scene,roots,origin,direction,layerMask,lightingOwner}={},epoch){
      const c=claim,s=session,j=journal,l=lease;
      if(!inputAllowed(epoch)||scene!==observationScene||!c||!s||!j||!currentReferenceJournal()||!virtualSourceCurrent(expectedOwner,c.placement,l)||
         !Array.isArray(roots)||roots.some(r=>r===group||!hasNativeReferenceSceneMembership(scene,r)))return null;
      const hit=scopedInventoryReferenceHit({T,scene,donor:group,roots:[group,...roots],origin,direction,length:2.3,layerMask,lightingOwner},rig,api.rig.isNativeInventorySource);
      if(!hit.ok||!virtualSourceCurrent(expectedOwner,c.placement,l)||!currentReferenceJournal()||claim!==c||session!==s||journal!==j||!inputAllowed(epoch))return null;
      return hit;
    }
    function beginVirtualReferenceModal(expectedOwner,plan,epoch){
      const c=claim,s=session,j=journal,l=lease;
      if(!inputAllowed(epoch)||typeof expectedOwner!=='symbol'||owner!==expectedOwner||!c||!s||!j||c.placement?.placementMode!=='installed-owner'||
         !currentReferenceJournal()||!virtualSourceCurrent(expectedOwner,c.placement,l)||
         !observeNativeReferenceAnchorCurrent(plan,{T,scene:observationScene,placement:c.placement,donor:group})||
         !virtualSourceCurrent(expectedOwner,c.placement,l)||!currentReferenceJournal()||claim!==c||session!==s||journal!==j||referenceBlock!==null)return null;
      const token=Symbol('08-02 virtual source reader');
      referenceBlock=Object.freeze({virtual:true,token,owner:expectedOwner,claim:c,session:s,journal:j,placement:c.placement,lease:l});
      return Object.freeze({token,kind:'08-02-virtual-source-reference',nonphysical:true,clearanceCurrent:false,inputAuthority:false,operationQualified:false});
    }
    function observeVirtualReferenceModal(expectedOwner,modalToken){
      const r=referenceBlock;
      if(!r||r.virtual!==true||r.token!==modalToken||r.owner!==expectedOwner||owner!==expectedOwner||claim!==r.claim||journal!==r.journal||session!==r.session)
        return virtualReferenceReceipt(false,'virtual-reference-identity-unavailable');
      if(staleReferenceJournals.has(r)||!currentReferenceJournal()){
        retireReferenceJournal(r);return virtualReferenceReceipt(false,'reference-storage-retired');
      }
      if(retiredReferences.has(r))return virtualReferenceReceipt(false,'virtual-reference-retired');
      if(!virtualSourceCurrent(expectedOwner,r.placement,r.lease)||referenceBlock!==r||owner!==expectedOwner||claim!==r.claim||journal!==r.journal||session!==r.session){
        retiredReferences.add(r);return virtualReferenceReceipt(false,'virtual-reference-source-unavailable');
      }
      if(!currentReferenceJournal()){retireReferenceJournal(r);return virtualReferenceReceipt(false,'reference-storage-retired');}
      if(referenceBlock!==r||owner!==expectedOwner||claim!==r.claim||journal!==r.journal||session!==r.session||lease!==r.lease||lease?.held()!==true){
        retiredReferences.add(r);return virtualReferenceReceipt(false,'virtual-reference-source-unavailable');
      }
      return virtualReferenceReceipt(true,'current-readonly-virtual-source-no-clearance-claim');
    }
    function retireVirtualReferenceModal(expectedOwner,modalToken){
      const r=referenceBlock;if(!r||r.virtual!==true||r.token!==modalToken||r.owner!==expectedOwner||owner!==expectedOwner||claim!==r.claim||journal!==r.journal)return false;
      retiredReferences.add(r);return true;
    }
    function endVirtualReferenceModal(expectedOwner,modalToken){return finishReferenceModal(expectedOwner,modalToken,true);}
    function endReferenceModal(expectedOwner,modalToken){return finishReferenceModal(expectedOwner,modalToken,false);}
    function finishReferenceModal(expectedOwner,modalToken,virtual){
      const r=referenceBlock;
      const current=()=>r&&((r.virtual===true)===virtual)&&referenceBlock===r&&r.token===modalToken&&r.owner===expectedOwner&&owner===expectedOwner&&claim===r.claim&&journal===r.journal;
      if(!current())return null;
      const readonlyClose=()=>{
        if(!current())return null;
        retireReferenceJournal(r);parkStaleStorage();referenceBlock=null;
        // Safely close the local panel, but do not mint a usable epoch.
        // Reload/release the now-readonly editor through its existing path.
        inputEpoch=null;
        return Object.freeze({epoch:null,readonly:true,inputAuthority:false,operationQualified:false});
      };
      if(staleReferenceJournals.has(r)||!currentReferenceJournal())return readonlyClose();
      if(session!==r.session)return null;
      const parked=virtual?virtualSourceCurrent(expectedOwner,r.placement,r.lease):observeReferenceParked(expectedOwner,r.placement).valid;
      if(!current())return null;
      if(!currentReferenceJournal())return readonlyClose();
      if(virtual&&current()&&session===r.session&&(!parked||retiredReferences.has(r))){
        // Retired virtual display can close without an input epoch. A new
        // ordinary visit/lease claim must be explicitly acquired; no writer
        // is unblocked merely because the nonphysical graphic disappeared.
        referenceBlock=null;inputEpoch=Symbol('08-02 retired virtual reference (unissued)');
        return Object.freeze({epoch:null,readonly:readonly===true,revisitRequired:true,inputAuthority:false,operationQualified:false});
      }
      if(!parked||!current()||session!==r.session)return null;
      referenceBlock=null;inputEpoch=Symbol('08-02 fresh post-reference input');
      return Object.freeze({epoch:inputEpoch,inputAuthority:false,operationQualified:false});
    }
    function placementAvailable(){
      if(claim?.placement?.placementMode!=='installed-owner')return true;
      if(!installedFrameLost&&matchesInstalledFrame(claim.placement.row))return true;
      if(!installedFrameLost){
        installedFrameLost=true;
        // The actual owner may have moved between the frame check and a
        // routed layout event. Retire the editor and hide the stale metric
        // root now; never rebind it to an unverified frame.
        if(owner!==null)releaseOwner(owner,'Installed owner frame changed; input parked.',{restoreInstalled:false});
        anchor.visible=false;invalidateShadows?.();
      }
      return false;
    }
    const placeRoute=row=>{
      if(!finiteRow(row))throw Error('Metric station requires its full unsized 680 × 700 mm footprint.');
      const [x,z,,,yaw,,floor]=row;
      align(new T.Matrix4().makeRotationY(yaw).setPosition(x,floor,z),
        new T.Vector3(-center.x,-neutral.min.y,-center.z));
    };
    function dryRefresh(){
      let next;
      try{next=inspectPhaseWedge(claim?.bench?.(),claim?.selection?.()??{});}
      catch{next={kind:'phase-iii-dry-compatibility',stationId:NATIVE_WEDGE_ID,ok:false,parent:null,
        bondCreated:false,operationQualified:false,conductiveEdge:null,reason:'Actual carrier unavailable. No route is qualified.'};}
      const key=JSON.stringify(next);
      if(key===dryKey)return;
      if(hold)cancel(null,'Carrier identity or registration changed; input canceled.');
      dryKey=key;dryWitness=next;opticalObservation=null;discardMeshGroup(dry);
      // Render only the modeled wafer metal, at true micrometre dimensions.
      // Unknown package substrate outline, N landing aperture and elevation
      // are not invented; the current ribbon cannot fit these four pads.
      for(const p of next.pads??[]){
        const thickness=p.metalThicknessNm*1e-9;
        const mesh=new T.Mesh(new T.BoxGeometry(p.sizeUm[0]*1e-6,thickness,p.sizeUm[1]*1e-6),dryMat);
        mesh.name='Actual modeled '+p.padId+' dry metal';
        mesh.position.set(p.packageCenterUm[0]*1e-6,-thickness/2,-p.packageCenterUm[1]*1e-6);
        dry.add(mesh);
      }
      say(next.reason);
    }
    const accessoryAction=type=>['toolLifter','scopeLock','scopeSet'].includes(type);
    function accessoryParked(d){
      const t=now();
      // Optical and mechanical inspection at the installed native bench is
      // a deliberately conservative parked-only subset of the standalone
      // instrument. Never adjust the scope during a pending or held bond.
      return d.phase==='reset'&&!d.assembly.pending&&cycleOwner===null&&
        !claim?.selection?.()?.held?.includes('pkg')&&t>=Math.max(d.headReadyAt,d.stageReadyAt)&&
        rig.headMotionReady(d)&&rig.stagePoseReady(d);
    }
    function sourceVisualWitness(){
      if(!anchor.visible||!graphicsAvailable()||!placementAvailable())return null;
      const tag=rig.identity,lcd=rig.lcd,mesh=tag.mesh,groups=mesh.geometry.groups;
      const rows=lcd.rows(),glyphs=[];
      for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){
        const char=rows[r][c];
        if(char==='+'||char==='/')glyphs.push({row:r,column:c,char,bitmap:lcd.glyphAt(r,c)});
      }
      return {identityPrint:{sourceName:mesh.userData.name??mesh.name,attachedToOriginal:mesh.parent===tag.enclosure&&
          mesh.geometry===tag.geometry&&Array.isArray(mesh.material)&&mesh.material[0]===tag.oldMaterial&&mesh.material[1]===tag.material,
        indexedTriangles:mesh.geometry.index.count/3,printedTriangles:groups.filter(g=>g.materialIndex===1).reduce((n,g)=>n+g.count/3,0),
        groups:groups.map(g=>({start:g.start,count:g.count,materialIndex:g.materialIndex})),
        textureSize:[tag.texture.image.width,tag.texture.image.height],printRect:[...tag.rect.print]},
        lcd:{rows,glyphs,physicalDisplay:!!lcd.mesh.parent&&lcd.mesh.parent.name==='Digital_Control'}};
    }
    function renderedAccessories(){
      // Actual source node transforms, not reducer values. These are
      // authored virtual mechanism displacements, never OEM calibration.
      const deg=180/Math.PI,e=new T.Euler().setFromQuaternion(rig.optics.pivot.quaternion,'YXZ');
      return {focusCarriageMm:rig.optics.carrier.position.y*1000,pitchDeg:e.x*deg,yawDeg:e.y*deg,
        knobTurnDeg:Object.fromEntries(opticKnobs.map(key=>[key,rig.optics.controlFor(key).quaternion.angleTo(originalAccessoryPose.get(key))*deg])),
        lifterLeverTurnDeg:rig.parts.lifter.quaternion.angleTo(originalLeverPose)*deg,
        headHeightMm:rig.mechanism.actualH*1000};
    }
    function inspectScope(){
      if(!graphicsAvailable())return fail('Actual Palace graphics interrupted. Reload for a fresh instrument view.');
      if(!placementAvailable())return fail('Installed owner frame interrupted. Revisit for a fresh instrument view.');
      if(!owner||!session||!anchor.visible||hold||!accessoryParked(session.device))
        return fail('Park the actual head, holder and carrier before inspecting the microscope.');
      const d=session.device;
      // This is the actual source objective axis and the real rendered tip;
      // never claim an unoccluded microscope image, calibrated field or
      // stereo optics. No camera, canvas or second renderer is allocated.
      const witness=rig.optics.geometry(d,rig.parts.tip,null,1,{visibility:true});
      opticalObservation={schema:'bts.ks4523d-objective-geometry.v1',sampledAtMs:now(),
        settings:{...api.device.opticsOf(d)},toolProtected:api.device.toolLiftedOf(d),
        ...witness,model:'Authored objective-to-tip geometric ray; no calibrated optical image or through-objective Palace renderer.'};
      say('Objective geometry: '+witness.fieldDiameterMm.toFixed(2)+' mm virtual field; '+
        (witness.viewObstructed?'central ray obstructed by '+(witness.firstOpaqueSurface??'source geometry'):'central ray not obstructed in this authored pose')+
        '. No through-objective image or optical calibration.');
      return {ok:true,notice};
    }
    function accessories(){
      if(!session)return null;
      const d=session.device;
      return {schema:'bts.palace-native-wedge-accessories.v1',settings:{...api.device.opticsOf(d)},toolProtected:api.device.toolLiftedOf(d),
        custody:claim.mode==='coupon'?'Typed coupon station settings':'Local dry inspection settings only; not part of the coupon journal or Phase III assembly.',
        view:'Source objective geometric inspection only; through-objective rendering and calibrated optics are not implemented in the Palace.',
        observation:opticalObservation?structuredClone(opticalObservation):null};
    }
    function programStatus(){
      if(!session||!claim)return null;
      const mode=claim.mode,rawBlocked=!!journal?.recoveryBlocked;
      const memory=mode==='coupon'?memoryFor(session.device):null;
      const status=mode==='phase-dry'?'dry-no-memory':rawBlocked?'retained-raw':
        journal?.programUnavailable?'storage-unavailable':!memory?'stale-reload':readonly?'read-only':'editor';
      return {schema:'bts.palace-native-wedge-program.v1',status,available:memory!==null,
        screen:mode==='coupon'&&!rawBlocked?programScreen(session.device):null,memory,
        lcdRows:rig.lcd.rows(),units:'Source-informed raw display settings; no calibrated power, force, timing, weld quality or extra physical channels.',
        custody:mode==='phase-dry'?'No instrument memory loaded in the local dry inspection.':rawBlocked?'Retained raw save only; no saved programme or workpiece loaded.':
          journal?.programUnavailable?'Browser storage unavailable. Unsaved neutral inspection only; no instrument bank loaded.':
          !memory?'The instrument memory has changed or is unavailable. Reload to inspect its current version.':
          'Instrument-owned memory, separate from the portable v2 workpiece. Read-only when another editor owns the station.'};
    }
    function encodeProgramBank(){
      if(!placementAvailable()||claim?.mode!=='coupon'||!session||!memoryFor(session.device))return null;
      try{
        const bank=journal.programBank();
        if(!journal.isCurrent())return null;
        return {name:'08-02-program-bank-r'+bank.revision+'.json',type:'application/json;charset=utf-8',
          bytes:new TextEncoder().encode(JSON.stringify(bank,null,2)+'\n'),recovery:false,programBank:true};
      }catch(e){say('Instrument programme bank export refused: '+e.message);return null;}
    }
    function apply(action,{cancellation=false}={}){
      if(referenceBlock!==null&&!cancellation)return blockedInput();
      // WebGL can already be lost before its queued loss event. The host
      // checks the actual context and synchronously withdraws ownership.
      // Only the existing internally initiated park/ESC transition may
      // run during that one-shot interruption, never another contact or
      // a pending SAVE/LOAD confirmation.
      if(!cancellation&&!graphicsAvailable())return fail('Actual Palace graphics interrupted. Reload before operating.');
      if(!cancellation&&!placementAvailable())return fail('Installed owner frame interrupted. Revisit before operating.');
      if(!owner||!session||readonly||!lease?.held())return fail(lease?.notice||'08-02 is read-only. Open the station with its editor lease.');
      if(action.type==='unsupported')return fail(action.notice||'This named control is not modeled.');
      if(['programSave','programLoad','programAdopt'].includes(action.type))
        return fail('Use the physical SAVE/LOAD confirmation or explicit specimen handoff. Direct live memory events are not accepted.');
      if(claim.mode==='phase-dry'&&action.type==='programKey'){
        // Retain the prior local teaching Loop +/- only. No programme
        // cursor, prompt, slot save/load/adopt or Search motion in dry mode.
        if(action.key!=='loop'||![-1,1].includes(action.delta))
          return fail('The actual carrier is a dry geometric witness. Instrument programme memory is not loaded or writable here.');
        action={type:'loopDelta',deltaUm:10*action.delta};
      }
      const d=session.device;
      if(accessoryAction(action.type)&&!accessoryParked(d))
        return fail('Park the actual head, holder and carrier before using the microscope or manual Tool Lifter.');
      // Match the exact station reducer's geometric motion witnesses.
      const poseReady=action.type==='release'?rig.motionReady(d):
        action.type==='manualContact'?rig.manualContactReady(d):
        ['press','manualStart'].includes(action.type)?rig.cyclePoseReady(d):
        ['aim','jog','grossJog','rotate','toolLifter','scopeLock','scopeSet'].includes(action.type)?rig.headMotionReady(d):
        (['manualMove','searchDelta'].includes(action.type)||action.type==='programKey'&&action.key==='search')?rig.stagePoseReady(d):undefined;
      // Every live physical contact carries the exact contemporary raw
      // programme witness; omitted flags are reserved for historical replay.
      const cmd={...action,now:now(),poseReady,...(['release','manualContact'].includes(action.type)?{recordProgram:true}:{}),
        ...(action.type==='grossJog'?{grossPoseReady:rig.grossPoseReady(d)}:{})};
      // Recheck after the actual pose witness computation, immediately
      // before the synchronous reducer/store transition.
      if(!cancellation&&!graphicsAvailable())return fail('Actual Palace graphics interrupted. Reload before operating.');
      if(!cancellation&&!placementAvailable())return fail('Installed owner frame interrupted. Revisit before operating.');
      let result;
      if(claim.mode==='phase-dry'){
        // Do not write this incompatible real specimen into the coupon
        // journal. Power, loop-key and parked optics/lifter/light are
        // ephemeral local fixture actions, never edits of the actual carrier.
        // No fine/gross/rotary stage motion, press, contact, edge or revision.
        if(!['power','loopDelta','cancel','toolLifter','scopeLock','scopeSet','areaLight'].includes(action.type))
          return fail(dryWitness?.reason||'This carrier is restricted to a dry geometric witness.');
        result=api.session.advanceSession(session,cmd);
      }else{
        result=api.session.applyDurably(session,cmd,journal);
        if(result.blocked)readonly=true;
      }
      session=result.session;if(result.ok||result.blocked)opticalObservation=null;
      if(session.device.phase==='reset')cycleOwner=null;say(result.notice);
      rig.advance(session.device,cmd.now);updateBounds();invalidateShadows?.();
      return result;
    }
    function cancel(key=null,reason='Input canceled.'){
      if(!owner)return false;
      if(key!==null&&hold?.key!==key&&cycleOwner!==key)return false;
      const prompt=claim?.mode==='coupon'&&!!session?.device.program?.dialog;
      const had=!!hold||cycleOwner!==null||prompt;hold=null;cycleOwner=null;
      if(session&&session.device.phase!=='reset'){
        if(!readonly&&lease?.held())apply({type:'cancel'},{cancellation:true});
        else session=api.session.abortForStorage(session,now());
        if(session){rig.advance(session.device,now());updateBounds();}
      }else if(prompt&&!readonly&&lease?.held()){
        // A pending SAVE/LOAD/Stitch prompt is not an authorized memory
        // transaction. Real interruption/route exit explicitly ESCapes it.
        // Already committed slot history is untouched.
        const escaped=apply({type:'programKey',key:'escape'},{cancellation:true});
        if(!escaped.ok)return had; // preserve truthful storage/park failure notice
      }
      if(had||key===null)say(reason);
      return had;
    }
    async function acquire(token,options){
      if(!graphicsAvailable())return fail('Actual Palace graphics interrupted. No instrument editor acquired.');
      if(disposed||token==null||owner!==null)return fail('08-02 already has an active owner.');
      if(!['coupon','phase-dry'].includes(options?.mode)||
         options?.placement?.kind!=='native-phase-iii'||options.placement.stationId!==NATIVE_WEDGE_ID||
         !isNativeWedgeMount(options.placement)||!finiteRow(options.placement.row))
        return fail(options?.placement?.reason||'Safe metric operating placement is required. The installed owner pose is retained, not silently moved.');
      if(options.mode==='phase-dry'&&typeof options.bench!=='function')
        return fail('Dry witness needs the actual Phase III carrier state.');
      const installedMode=options.placement.placementMode==='installed-owner';
      if(installedMode&&!matchesInstalledFrame(options.placement.row))return fail('Installed owner frame differs from its verified placement.');
      if(installedMode)place(installed); // exact current scene transform, no teleport
      installedFrameLost=false;
      referenceBlock=null;inputEpoch=null;referenceStorageRetired=false;owner=token;claim=options;readonly=true;session=null;lease=null;journal=null;hold=null;cycleOwner=null;dryMotionRefusal=null;dryProgramRefusal=null;opticalObservation=null;
      if(!installedMode)placeRoute(options.placement.row);
      // The previous owner may have withdrawn this exact scene's claim while
      // Web Locks is still settling its callback. Do not mistake that known
      // local retirement for a competing editor. This scope belongs to the
      // host (not the donor root), so it survives switching to a comparator
      // or evicting/reloading the model. Other tabs remain ifAvailable-only.
      const predecessor=leaseScope.retired;
      let retire,requested=false;
      leaseScope.retired=new Promise(resolve=>{retire=resolve;});
      await predecessor;
      if(disposed||owner!==token||!graphicsAvailable()||!placementAvailable()){retire();return {ok:false,notice:'Mount canceled before acquiring the editor lease.'};}
      const observedLocks=typeof locks?.request==='function'?{request(...args){
        const result=locks.request(...args);
        requested=true;
        // This is actual request settlement, not lease.held() becoming false
        // immediately on release. Rejected requests are retired as well.
        void Promise.resolve(result).then(retire,retire);
        return result;
      }}:locks;
      let acquired;
      try{acquired=await api.session.acquireEditorLease(observedLocks,api.session.STORAGE_KEY);}
      finally{if(!requested)retire();}
      if(disposed||owner!==token||!graphicsAvailable()||!placementAvailable()){acquired.release();return {ok:false,notice:'Mount canceled before the editor lease arrived.'};}
      lease=acquired;
      if(options.mode==='coupon'){
        journal=api.session.createSessionStore(storage,api.session.STORAGE_KEY,lease.held);
        // No readable storage is not an empty bank. Release the unusable
        // editor and show the unsaved neutral inspection; retained corrupt
        // raw remains separately recoverable without overwrite.
        if(journal.programUnavailable&&!journal.recoveryBlocked)lease.release();
        session=journal.initial;readonly=!!journal.notice||!lease.held();
        say(journal.programUnavailable&&!journal.recoveryBlocked?
          'Browser storage unavailable. Unsaved neutral inert coupon inspection only; no saved workpiece or instrument programme bank loaded.':
          journal.notice||lease.notice||'08-02 · independent inert coupon. Saved locally.');
      }else{
        session=api.session.createSession();
        readonly=!lease.held();dryRefresh();
      }
      // Lease/replay has selected a parked historical state. Rebind the
      // same rig directly to that accepted pose; ordinary live commands
      // still animate. Do not interpolate an unrecorded gross sweep.
      rig.restoreParkedPose(session.device,now());updateBounds();invalidateShadows?.();
      return {ok:true,readonly,notice};
    }
    function releaseOwner(token,reason='Station owner released.',{restoreInstalled=true}={}){
      if(owner!==token)return false;
      cancel(null,reason);
      referenceBlock=null;inputEpoch=null;referenceStorageRetired=false;lease?.release();owner=null;lease=null;journal=null;session=null;claim=null;
      readonly=true;hold=null;cycleOwner=null;dryKey='';dryWitness=null;dryProgramRefusal=null;opticalObservation=null;discardMeshGroup(dry);
      // Restore the exact neutral rig without rebinding a moved donor.
      // A subsequent owner obtains a fresh typed session, not a stale pose.
      rig.restoreParkedPose(api.session.createSession().device,now());
      if(installed&&restoreInstalled)place(installed);
      invalidateShadows?.();return true;
    }
    function frameSafety(){
      if(disposed||!owner||!session||!graphicsAvailable()||!placementAvailable())return false;
      if(journal&&!journal.isCurrent()){
        if(referenceBlock!==null)retireReferenceJournal(referenceBlock);
        parkStaleStorage();
      }
      if(referenceBlock!==null){
        // Do not suppress the existing literal storage safety preflight.
        // Even a later restored literal cannot revive a known stale input.
        if(staleReferenceJournals.has(referenceBlock))parkStaleStorage();
      }
      return true;
    }
    // Named actual safety-only route path: never calls advance/rig.advance.
    function referenceModalSafety(expectedOwner,modalToken){
      const r=referenceBlock;
      if(!r||r.virtual===true||r.token!==modalToken||r.owner!==expectedOwner||owner!==expectedOwner)
        return Object.freeze({valid:false,reason:'reference-modal-identity-unavailable',inputAuthority:false,operationQualified:false});
      if(!frameSafety())return Object.freeze({valid:false,reason:'reference-modal-interrupted',inputAuthority:false,operationQualified:false});
      return observeReferenceModal(expectedOwner,modalToken);
    }
    function virtualReferenceModalSafety(expectedOwner,modalToken){
      const r=referenceBlock;if(!r||r.virtual!==true||r.token!==modalToken||r.owner!==expectedOwner||owner!==expectedOwner)return virtualReferenceReceipt(false,'virtual-reference-identity-unavailable');
      if(!frameSafety())return virtualReferenceReceipt(false,'reference-modal-interrupted');
      return observeVirtualReferenceModal(expectedOwner,modalToken);
    }
    function advance(time){
      if(!frameSafety()||referenceBlock!==null)return;
      if(claim.mode==='phase-dry')dryRefresh();
      rig.advance(session.device,Number.isFinite(time)?time:now());
      // Contact is never an effect of restoring or importing demand=1.
      // Only a still-held physical Manual Z input may complete the descent.
      const d=session.device;
      if(hold?.kind==='manual'&&!hold.contactAttempted&&['manualApproach1','manualApproach2'].includes(d.phase)&&
          d.manualDemand===1&&now()>=Math.max(d.manualReadyAt,d.stageReadyAt)&&rig.manualContactReady(d)){
        hold.contactAttempted=true;apply({type:'manualContact'});
      }
      updateBounds();
    }
    function pick(token,ray,occluders=[],epoch){
      if(!inputAllowed(epoch))return null;
      if(owner!==token||!session||!anchor.visible||disposed||!graphicsAvailable()||!placementAvailable())return null;
      return rig.pick(ray,occluders);
    }
    function pressReferenceXRPower(permit){
      const p=readVirtualReferenceXRPowerPermit(permit,owner,inputEpoch);
      if(!p||referenceBlock!==null||lease?.held()!==true||readonly||!currentReferenceJournal()||
         !p.valid()||!sameReferenceXRPair(p.start,p.sample)||!isReferenceXRSample(p.sample,{scope:p.scope,scene:observationScene,canvas:p.canvas,owner}))return false;
      // Same normal physical press implementation. The private grant is
      // still live after its final genuine pick, and only Power may dispatch.
      return pressBound(p.owner,p.key,p.ray,p.occluders,p.epoch,()=>readVirtualReferenceXRPowerPermit(permit,owner,inputEpoch)===p&&
        p.valid()&&lease?.held()===true&&!readonly&&currentReferenceJournal());
    }
    function press(token,key,ray,occluders=[],epoch){return pressBound(token,key,ray,occluders,epoch);}
    function pressBound(token,key,ray,occluders,epoch,referencePowerGuard){
      if(!inputAllowed(epoch))return false;
      const action=pick(token,ray,occluders,epoch);
      if(!action||referencePowerGuard&&(action.type!=='power'||!referencePowerGuard()))return false;
      // Ocular inspection is a read-only observation, available on an
      // already replayed parked model even when another tab owns the editor.
      if(action.type==='scopeView'){inspectScope();return true;}
      if(readonly||!lease?.held()){fail(lease?.notice||'Read-only station.');return true;}
      // One physical reservation, not one per tool or input modality. A
      // second pointer/controller cannot steal or release an earlier press.
      if(hold){fail('Release the active 08-02 input first.');return true;}
      if(cycleOwner!==null&&cycleOwner!==key){fail('The first contact is owned by another input. Cancel before changing hands.');return true;}
      if(action.type==='unsupported'){fail(action.notice);return true;}
      if(claim.mode==='phase-dry'&&['grossDrag','rotateDrag'].includes(action.type)){
        // Ephemeral read-only physical refusal witness for the opt-in QA
        // audit. It is not a reducer action, journal event or carrier change.
        dryMotionRefusal={count:(dryMotionRefusal?.count??0)+1,action:action.type};
        fail('Actual carrier is registered at the neutral dry holder. Gross and rotary motion are not qualified for this carrier.');return true;
      }
      if(claim.mode==='phase-dry'&&['gesture','mouseDrag','manualZ'].includes(action.type)){
        dryRefresh();fail(dryWitness.reason);return true;
      }
      if(claim.mode==='phase-dry'&&action.type==='programKey'&&
          (action.key!=='loop'||![-1,1].includes(action.delta))){
        // Opt-in evidence only from an actual resolved physical surface.
        // A repeated old notice or accessible reducer call cannot establish
        // a new physical refusal, and this counter never enters custody.
        dryProgramRefusal={count:(dryProgramRefusal?.count??0)+1,key:action.key,delta:action.delta??null};
        rig.pulseSurface(action,now());apply(action);return true;
      }
      if(action.type==='gesture'){
        if(apply({type:'press'}).ok){hold={key,kind:'gesture'};cycleOwner=key;}
      }else if(action.type==='manualZ'){
        const drag=rig.beginManualDrag(ray);
        if(drag&&apply({type:'manualStart'}).ok){
          hold={key,kind:'manual',drag,requested:0,contactAttempted:false};cycleOwner=key;
        }
      }else if(action.type==='mouseDrag'){
        const drag=rig.beginMouseDrag(ray,session.device.offset);
        if(drag)hold={key,kind:'drag',drag};
      }else if(action.type==='opticsTurn'){
        const d=session.device;
        if(!accessoryParked(d)){
          fail('Park the actual head, holder and carrier before turning the optical control.');return true;
        }
        const drag=rig.optics.beginTurn(action.control,ray,d);
        if(drag)hold={key,kind:'optics',drag,lastDemand:null};
        else fail('Turn the actual lateral knob around its source axis.');
      }else if(action.type==='grossDrag'||action.type==='rotateDrag'){
        const d=session.device;
        if(!d.power||d.phase!=='reset'||now()<d.headReadyAt||!rig.headMotionReady(d)||
            action.type==='rotateDrag'&&!d.mounted){
          fail('Park the raised head with power on, and seat the coupon before rotating. No coarse or rotary motion during an active cycle.');return true;
        }
        const drag=action.type==='grossDrag'?rig.beginGrossDrag(ray,api.device.grossOffsetOf(d)):
          rig.beginRotateDrag(ray,d.turnDeg);
        if(drag)hold={key,kind:action.type,drag,lastDemand:null};
      }else{
        rig.pulseSurface(action,now());apply(action);
      }
      return true;
    }
    function move(token,key,ray,epoch){
      if(!inputAllowed(epoch))return false;
      if(owner!==token||hold?.key!==key||readonly||!graphicsAvailable()||!placementAvailable())return false;
      if(hold.kind==='manual'){
        const demand=rig.manualDragDemand(ray,hold.drag);
        if(demand!==null&&demand!==hold.requested){
          hold.requested=demand;hold.contactAttempted=false;
          if(demand!==session.device.manualDemand)apply({type:'manualMove',value:demand});
        }
        return true;
      }
      if(hold.kind==='optics'){
        const d=session.device,field=hold.drag.key,value=rig.optics.turnValue(ray,hold.drag),opt=api.device.opticsOf(d);
        if(value===null||value===opt[field])return true;
        // As with coarse movement, an unchanged rejected optical demand
        // cannot fill the durable event log at renderer frame rate.
        const fingerprint=JSON.stringify([field,value,opt,d.phase,accessoryParked(d)]);
        if(hold.lastDemand===fingerprint)return true;
        hold.lastDemand=fingerprint;apply({type:'scopeSet',field,value});
        return true;
      }
      if(hold.kind==='grossDrag'){
        const d=session.device,current=api.device.grossOffsetOf(d),step=rig.grossDragStep(ray,hold.drag,current,d.offset);
        if(!step?.some(v=>Math.abs(v)>1e-8))return true;
        // Workbench tracks the same held ray each frame. Re-evaluate a new
        // physical target or changed actual settled witness, but an unchanged
        // refused target must not fill the typed custody log at frame rate.
        const fingerprint=JSON.stringify([current,step,d.grossHull,d.phase,
          rig.grossPoseReady(d),rig.headMotionReady(d),now()>=d.headReadyAt]);
        if(hold.lastDemand===fingerprint)return true;
        hold.lastDemand=fingerprint;apply({type:'grossJog',step});
        return true;
      }
      if(hold.kind==='rotateDrag'){
        const value=rig.rotateDragValue(ray,hold.drag),d=session.device;
        if(value===null||value===d.turnDeg)return true;
        const fingerprint=JSON.stringify([d.turnDeg,value,d.phase,rig.headMotionReady(d),now()>=d.headReadyAt]);
        if(hold.lastDemand===fingerprint)return true;
        hold.lastDemand=fingerprint;apply({type:'rotate',value});
        return true;
      }
      if(hold.kind!=='drag')return false;
      const delta=rig.mouseDragStep(ray,hold.drag,session.device.offset);
      if(delta?.some(x=>x!==0))apply({type:'jog',step:delta});
      return true;
    }
    function release(token,key,{lost=false,epoch}={}){
      if(!inputAllowed(epoch))return false;
      if(owner!==token)return false;
      if(lost&&(hold?.key===key||cycleOwner===key)){cancel(key,'Tracked input lost. No additional bond committed.');return true;}
      if(hold?.key!==key||!graphicsAvailable()||!placementAvailable())return false;
      const kind=hold.kind;hold=null;
      if(kind==='gesture')apply({type:'release'});
      else if(kind==='manual')apply({type:'manualRelease'});
      return true;
    }
    function action(token,command,epoch){
      if(!inputAllowed(epoch))return blockedInput();
      if(!graphicsAvailable())return fail('Actual Palace graphics interrupted. Reload before operating.');
      if(!placementAvailable())return fail('Installed owner frame interrupted. Revisit before operating.');
      if(owner!==token)return fail('08-02 owner mismatch.');
      if(hold)return fail('Release the physical control before changing setup.');
      if(command?.type==='scopeView')return inspectScope();
      // The same typed reducer services accessible setup (coupon seat, pad
      // selection, rotate and aim). Unknown commands are refused by reducer.
      if(!['mount','ids','rotate','grossJog','aim','height','trial','cancel','toolLifter','scopeLock','scopeSet','areaLight','programKey'].includes(command?.type))
        return fail('Use a named physical control for this operation.');
      if(command.type==='programKey'){
        // Accessible keys are the identical typed physical controls, never
        // raw SAVE/LOAD/ADOPT. Animate the actual source cap, not a duplicate.
        const directional={up:'keyUp',down:'keyDown',left:'keyLeft',right:'keyRight',plus:'keyPlus',minus:'keyMinus',
          add:'keyAdd',save:'keySave',load:'keyLoad',enter:'enter',escape:'escape',stitch:'stitch'};
        const dedicated=['search','loop','tail'].includes(command.key)&&[-1,1].includes(command.delta)?
          command.key+(command.delta===1?'Plus':'Minus'):null;
        const node=rig.physicalControl(dedicated||directional[command.key]);
        if(!node)return fail('Choose a named physical programme key.');
        if(!readonly&&lease?.held()&&claim.mode==='coupon')rig.pulseSurface({...command,surface:node.name},now());
      }
      return apply(command);
    }
    function opticalDragTarget(ray,control,delta,epoch){
      if(!inputAllowed(epoch))return null;
      if(!owner||!session||readonly||!anchor.visible||!graphicsAvailable()||!placementAvailable()||!accessoryParked(session.device)||!Number.isInteger(delta))return null;
      const drag=rig.optics.beginTurn(control,ray,session.device);
      return drag?rig.optics.turnTarget(drag,drag.base+delta):null;
    }
    function dispose(){
      if(disposed)return;
      if(owner!==null)releaseOwner(owner,'08-02 removed; input canceled.');
      disposed=true;discardMeshGroup(dry);dry.removeFromParent();dryMat.dispose();
      rig.dispose();group.removeFromParent();anchor.removeFromParent();disposeModel(group);
    }
    function cost(){
      let draws=0,triangles=0;
      group.traverseVisible(o=>{if(!o.isMesh)return;draws+=Array.isArray(o.material)?o.geometry.groups.length:1;
        triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
      return {draws,triangles};
    }
    if(station)place(station);
    return {native:true,anchor,group,rig,bounds,pickBounds,place,acquire,releaseOwner,advance,pick,press,move,release,action,cancel,accessories,opticalDragTarget,observeValidity,observeReferenceParked,beginReferenceModal,observeReferenceModal,endReferenceModal,referenceModalSafety,beginVirtualReferenceModal,observeVirtualReferenceNameplate,pressReferenceXRPower,observeVirtualReferenceModal,retireVirtualReferenceModal,endVirtualReferenceModal,virtualReferenceModalSafety,
      reset(){cancel(null);},setLive(){throw Error('08-02 native root may not be replaced by a hidden renderer or mirror.');},dispose,
      get owner(){return owner;},get readonly(){return readonly;},get holding(){return hold?.key??null;},get cycleOwner(){return cycleOwner;},
      get draws(){return cost().draws;},get triangles(){return cost().triangles;},
      programStatus,encodeProgramBank,
      report(){if(claim?.mode==='phase-dry')return dryWitness;
        if(journal?.recoveryBlocked)return {schema:'bts.ks4523d-retained-raw.v1',recoveryBlocked:true,
          raw:journal.recoveryRaw(),notice:journal.notice};
        return session?api.session.snapshotSession(session):null;},
      // Read-only actual mechanism witness for the opt-in browser route
      // acceptance. No advance, action, settle override or command is exposed.
      poseWitness(qa=false){
        if(!session||!graphicsAvailable()||!placementAvailable())return null;
        const d=session.device,t=now(),search=d.phase.startsWith('search');
        const stageReady=t>=d.stageReadyAt&&rig.stagePoseReady(d);
        const headReady=t>=d.headReadyAt&&rig.headMotionReady(d);
        const gross=api.device.grossOffsetOf(d),neutralHolder=d.phase==='reset'&&stageReady&&headReady&&
          gross.every(v=>v===0)&&d.offset.every(v=>v===0)&&d.turnDeg===90;
        return {phase:d.phase,visible:anchor.visible,readonly,stageReady,grossReady:rig.grossPoseReady(d),neutralHolder,toolProtected:api.device.toolLiftedOf(d),optics:{...api.device.opticsOf(d)},accessoryReady:accessoryParked(d),
          holding:hold?.key==='mouse'?'mouse':hold?'tracked':null,
          cycleOwner:cycleOwner==='mouse'?'mouse':cycleOwner!==null?'tracked':null,
          headReady,
          cycleReady:['reset','loop'].includes(d.phase)&&t>=Math.max(d.headReadyAt,d.stageReadyAt)&&rig.cyclePoseReady(d),
          releaseReady:search&&t>=Math.max(d.searchReadyAt,d.stageReadyAt)&&rig.motionReady(d),
          ...(qa?{renderedAccessories:renderedAccessories(),dryProgramRefusal:dryProgramRefusal?{...dryProgramRefusal}:null,
            visualSource:sourceVisualWitness()}:{}),dryMotionRefusal:dryMotionRefusal?{...dryMotionRefusal}:null,notice};
      },
      encodeRecovery(){if(!journal?.recoveryBlocked)return null;
        return api.raw.encodeRawRecovery('08-02-retained-raw.json',journal.recoveryRaw());},
      get notice(){return notice;}};
  }catch(error){rig?.dispose();group.removeFromParent();disposeModel(group);throw error;}
}
