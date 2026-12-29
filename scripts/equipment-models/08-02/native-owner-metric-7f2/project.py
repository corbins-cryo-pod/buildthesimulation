"""QA-only reversible projection for exact frozen 7f2. Never run on main.
This creates a temporary stock-derived build in the isolated CI checkout only.
"""
import argparse, hashlib, json, pathlib, subprocess
ROOT=pathlib.Path(__file__).resolve().parent
HOST='src/lib/crystal-palace/native-wedge-host.js'
PAL='src/lib/crystal-palace/palace-vr.js'
MODULE='src/lib/crystal-palace/__qa-native-metric-review.mjs'
HEAD='7f2b0e034d6d07bc640d8a1397847e7ef7a4bb18'
TREE='156e27f384a2de900cb7fe9037165d055ab94f33'
PINS={
 HOST:'38d05387b6a01faf6f21afdccd444ac19d8be4de',
 PAL:'fbde7e221abc6351606037fa3b65bc20a134be05',
 'src/lib/crystal-palace/working-detail.js':'2ce508cef57b6786511416496218a93ce1c81ed4',
 'src/lib/crystal-palace/native-wedge-route.js':'9ca5423c83a6d5015d4b0ce15d49a428ee05fea0',
 'src/lib/crystal-palace/native-reference-desktop.js':'11fdfff4b6b6768e9c9ff0ec198a83cf58712c2c',
 'src/lib/crystal-palace/culture/room.js':'98c2946c9c1d8e7ebcd2ceb3de4b95dea1ae1848',
 'src/lib/crystal-palace/assembly/wedge-native-layout.js':'42aa966e7a2cb6c7e016cc2b6516b630919187d7',
 'scripts/equipment-models/08-02/test-palace-active-reference.py':'acaf36b0ffb73a4426be4cce647d6a9986eb1792',
 'public/equipment-prototypes/08-02/current/model-asset.mjs':'aa9a748a5e9d48dcbae8be3580dd515c6b8ebc9d',
}
SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
REVIEW_SHA='33cbf1457e21a14fbb052be1dfdb201a7c89f81b57443912022b2641b39488c2'
OLD_HOST=b'    return {native:true,anchor,group,rig,bounds,pickBounds,place,acquire,releaseOwner,advance,'
NEW_HOST=b"""    // Test-only read; closure identities never exposed to the external API.
    function nativeMetricOwner(){
      try{
        const c=claim,s=session,l=lease,j=journal,o=owner,f=installed;
        const stable=()=>c&&s&&l&&j&&o&&f&&claim===c&&session===s&&lease===l&&journal===j&&owner===o&&installed===f&&
          c.mode==='coupon'&&c.placement?.placementMode==='installed-owner'&&referenceBlock===null&&!referenceStorageRetired&&!j.recoveryBlocked&&
          readonly===false&&l.held()===true&&j.isCurrent()&&rig.root===group&&anchor.visible===true&&
          virtualSourceCurrent(o,c.placement,l);
        if(!stable())return null;
        const q=observeGeometry(c.placement);
        if(q.reason||!q.g||!stable())return null;
        const d=s.device,p=j.programBank();
        if(!p||!stable())return null;
        return {owner:o,claim:c,session:s,lease:l,journal:j,installed:f,group,anchor,
          source:api.asset.MODEL_SHA256,placement:{mode:c.placement.placementMode,row:[...c.placement.row],tableId:c.placement.operator?.tableId??null},
          matrix:q.g.elements.slice(),revision:d.assembly.revision,accepted:d.assembly.bonds.length,bankRevision:p.revision};
      }catch{return null;}
    }
    return {nativeMetricOwner,native:true,anchor,group,rig,bounds,pickBounds,place,acquire,releaseOwner,advance,"""
OLD_PAL=b'  let housingView=null;\n  const inspectInstrument=createInstrumentInspection();'
NEW_PAL=b"""  let housingView=null;
  const nativeMetricReview=createNativeMetricReview({T:THREE,renderer,scene,canvas,
    enabled:desktopReferenceEvidenceURL(location.href,'wedgeReferenceQA'),
    owner:()=>{const h=workingDetail?.get('08-02');return h?.native===true&&h.rig.root===h.group?h.nativeMetricOwner():null;},
    eligible:()=>referenceQAOuterClear()&&!referenceQA?.fixture&&!virtualQA&&!cinematic&&!housingView&&!referencePanel.isOpen});
  if(nativeMetricReview){
    Object.defineProperty(root,'nativeMetricQA',{value:Object.freeze({request:nativeMetricReview.request,release:nativeMetricReview.release,read:nativeMetricReview.read}),configurable:true});
    abort.signal.addEventListener('abort',()=>{nativeMetricReview.dispose();delete root.nativeMetricQA;},{once:true});
  }
  const inspectInstrument=createInstrumentInspection();"""
OLD_DRAW=b'    else renderer.render(scene,camera);\n  }\n  if (firstParams.get('
NEW_DRAW=b"""    else if(nativeMetricReview)nativeMetricReview.draw(camera,selected=>renderer.render(scene,selected));
    else renderer.render(scene,camera);
  }
  if (firstParams.get("""
PREFIX=b"import {createNativeMetricReview} from './__qa-native-metric-review.mjs';\n"

TRACE_HOST_PREFIX=b"import {metricTrace,metricTraceObservation,metricTraceError} from './__qa-native-metric-review.mjs';\n"
TRACE_PAL_PREFIX=b"import {createNativeMetricReview,metricTrace} from './__qa-native-metric-review.mjs';\n"
TRACE_HOST=[(b"const stable=()=>c&&s&&l&&j&&o&&f&&claim===c&&session===s&&lease===l&&journal===j&&owner===o&&installed===f&&\n          c.mode==='coupon'&&c.placement?.placementMode==='installed-owner'&&referenceBlock===null&&!referenceStorageRetired&&!j.recoveryBlocked&&\n          readonly===false&&l.held()===true&&j.isCurrent()&&rig.root===group&&anchor.visible===true&&\n          virtualSourceCurrent(o,c.placement,l);", b"const stable=()=>metricTrace('owner.stable.claim',c)&&metricTrace('owner.stable.session',s)&&metricTrace('owner.stable.lease',l)&&metricTrace('owner.stable.journal',j)&&metricTrace('owner.stable.owner',o)&&metricTrace('owner.stable.installed',f)&&metricTrace('owner.stable.claimSame',claim===c)&&metricTrace('owner.stable.sessionSame',session===s)&&metricTrace('owner.stable.leaseSame',lease===l)&&metricTrace('owner.stable.journalSame',journal===j)&&metricTrace('owner.stable.ownerSame',owner===o)&&metricTrace('owner.stable.installedSame',installed===f)&&metricTrace('owner.stable.coupon',c.mode==='coupon')&&metricTrace('owner.stable.installedOwner',c.placement?.placementMode==='installed-owner')&&metricTrace('owner.stable.referenceBlockClear',referenceBlock===null)&&metricTrace('owner.stable.referenceStorageCurrent',!referenceStorageRetired)&&metricTrace('owner.stable.recoveryClear',!j.recoveryBlocked)&&metricTrace('owner.stable.writable',readonly===false)&&metricTrace('owner.stable.leaseHeld',l.held()===true)&&metricTrace('owner.stable.journalCurrent',j.isCurrent())&&metricTrace('owner.stable.rigRoot',rig.root===group)&&metricTrace('owner.stable.visible',anchor.visible===true)&&metricTrace('owner.stable.virtualSourceCurrent',virtualSourceCurrent(o,c.placement,l));"), (b'if(!stable())return null;\n        const q=observeGeometry(c.placement);\n        if(q.reason||!q.g||!stable())return null;\n        const d=s.device,p=j.programBank();\n        if(!p||!stable())return null;', b"if(!metricTrace('owner.initialStable',stable()))return null;\n        const q=observeGeometry(c.placement);\n        if(metricTrace('owner.geometryReason',q.reason)||!metricTrace('owner.geometryMatrix',q.g)||!metricTrace('owner.geometryStable',stable()))return null;\n        const d=s.device,p=j.programBank();\n        if(!metricTrace('owner.programBank',p)||!metricTrace('owner.finalStable',stable()))return null;"), (b'}catch{return null;}\n    }\n    return {nativeMetricOwner,', b"}catch(e){metricTraceError('owner.exception',e);return null;}\n    }\n    return {nativeMetricOwner,"), (b"return owner===expectedOwner&&claim?.mode==='coupon'&&claim.placement===placement&&readonly===false&&lease===expectedLease&&lease?.held()===true&&\n          own(data,'stationId')===NATIVE_WEDGE_ID&&own(data,'stationKey')==='palace.bench.v1.08-02'&&own(data,'modelSha256')===api.asset.MODEL_SHA256&&\n          hasNativeReferenceSceneMembership(observationScene,anchor,{direct:true})&&hasNativeReferenceSceneMembership(observationScene,group)&&\n          hasNativeReferenceSceneMembership(observationScene,installed);", b"return metricTrace('virtual.stable.ownerSame',owner===expectedOwner)&&metricTrace('virtual.stable.coupon',claim?.mode==='coupon')&&metricTrace('virtual.stable.placementSame',claim.placement===placement)&&metricTrace('virtual.stable.writable',readonly===false)&&metricTrace('virtual.stable.leaseSame',lease===expectedLease)&&metricTrace('virtual.stable.leaseHeld',lease?.held()===true)&&metricTrace('virtual.stable.stationId',own(data,'stationId')===NATIVE_WEDGE_ID)&&metricTrace('virtual.stable.stationKey',own(data,'stationKey')==='palace.bench.v1.08-02')&&metricTrace('virtual.stable.sourceSHA',own(data,'modelSha256')===api.asset.MODEL_SHA256)&&metricTrace('virtual.stable.anchorMembership',hasNativeReferenceSceneMembership(observationScene,anchor,{direct:true}))&&metricTrace('virtual.stable.groupMembership',hasNativeReferenceSceneMembership(observationScene,group))&&metricTrace('virtual.stable.installedMembership',hasNativeReferenceSceneMembership(observationScene,installed));"), (b'return stable()&&observeReferenceParked(expectedOwner,placement).valid&&stable();\n      }catch{return false;}', b"return metricTrace('virtual.firstStable',stable())&&metricTrace('virtual.parkedValid',metricTraceObservation('virtual.parkedReceipt',observeReferenceParked(expectedOwner,placement)).valid)&&metricTrace('virtual.finalStable',stable());\n      }catch(e){metricTraceError('virtual.exception',e);return false;}"), (b"if(!observed||!currentClaim||owner!==expectedToken||hold!==null||cycleOwner!==null)\n        return invalid('current-parked-owner-unavailable');", b"if(metricTrace('parked.missingSession',!observed)||metricTrace('parked.missingClaim',!currentClaim)||metricTrace('parked.ownerChanged',owner!==expectedToken)||metricTrace('parked.holdPresent',hold!==null)||metricTrace('parked.cyclePresent',cycleOwner!==null))\n        return invalid('current-parked-owner-unavailable');"), (b"parked=()=>d.phase==='reset'&&!d.assembly.pending&&\n        (d.manualDemand??0)===0&&!d.program?.dialog&&!api.device.panelOf(d).stitchPending&&\n        now()>=Math.max(d.headReadyAt,d.stageReadyAt)&&rig.cyclePoseReady===referenceCycleReady&&rig.grossPoseReady===referenceGrossReady&&\n        referenceCycleReady(d)&&referenceGrossReady(d);", b"parked=()=>metricTrace('parked.check.reset',d.phase==='reset')&&metricTrace('parked.check.pendingClear',!d.assembly.pending)&&metricTrace('parked.check.manualDemandClear',(d.manualDemand??0)===0)&&metricTrace('parked.check.dialogClear',!d.program?.dialog)&&metricTrace('parked.check.stitchClear',!api.device.panelOf(d).stitchPending)&&metricTrace('parked.check.motionTimeReady',now()>=Math.max(d.headReadyAt,d.stageReadyAt))&&metricTrace('parked.check.cycleIdentity',rig.cyclePoseReady===referenceCycleReady)&&metricTrace('parked.check.grossIdentity',rig.grossPoseReady===referenceGrossReady)&&metricTrace('parked.check.cycleReady',referenceCycleReady(d))&&metricTrace('parked.check.grossReady',referenceGrossReady(d));"), (b"if(!parked())return invalid('source-not-parked');\n      const first=observeValidity(expectedToken,expectedPlacement);\n      if(!first.valid)return invalid(first.reason);", b"if(!metricTrace('parked.first',parked()))return invalid('source-not-parked');\n      const first=metricTraceObservation('parked.geometryReceipt',observeValidity(expectedToken,expectedPlacement));\n      if(!first.valid)return invalid(first.reason);"), (b"if(session!==observed||claim!==currentClaim||owner!==expectedToken||hold!==null||cycleOwner!==null||\n         !parked())return invalid('parked-source-changed');", b"if(metricTrace('parked.final.sessionChanged',session!==observed)||metricTrace('parked.final.claimChanged',claim!==currentClaim)||metricTrace('parked.final.ownerChanged',owner!==expectedToken)||metricTrace('parked.final.holdPresent',hold!==null)||metricTrace('parked.final.cyclePresent',cycleOwner!==null)||metricTrace('parked.final.notParked',!parked()))return invalid('parked-source-changed');")]
TRACE_PAL=[(b"return !!(mode&&(mode!==referenceQA||desktopReferenceEvidenceURL(location.href,'wedgeReferenceQA'))&&ready&&!closed&&!graphicsInterrupted&&!document.hidden&&isVisible&&\n      observePalaceGraphics()&&!renderer.xr.isPresenting&&performanceMode==='fast'&&!construction?.active&&\n      !commandMenu?.isOpen&&!environmentControls.isOpen&&!research?.visible&&!validation?.visible&&\n      !instruments.active&&!housingView&&targetMenu.value==='parts'&&culture?.active&&culture.pilotActive&&\n      !culture.mapOpen&&!culture.holding&&furniture?.group&&!pan&&!chairs.riding&&dragId===null&&\n      document.pointerLockElement===null&&!heldKeys.size&&!heldTouches.size&&!patch?.isHolding()&&\n      !equipmentGrab?.pointerHeld&&!controllers.some(hand=>equipmentGrab?.isHolding(hand.controller))&&\n      !hologram.grip.active&&!shiftHand);", b"return !!(metricTrace('outer.mode',mode)&&metricTrace('outer.correctURL',(mode!==referenceQA||desktopReferenceEvidenceURL(location.href,'wedgeReferenceQA')))&&metricTrace('outer.ready',ready)&&metricTrace('outer.notClosed',!closed)&&metricTrace('outer.noGraphicsInterruption',!graphicsInterrupted)&&metricTrace('outer.documentVisible',!document.hidden)&&metricTrace('outer.stageVisible',isVisible)&&metricTrace('outer.graphicsObserved',observePalaceGraphics())&&metricTrace('outer.notXR',!renderer.xr.isPresenting)&&metricTrace('outer.fast',performanceMode==='fast')&&metricTrace('outer.noConstruction',!construction?.active)&&metricTrace('outer.noCommandMenu',!commandMenu?.isOpen)&&metricTrace('outer.noEnvironment',!environmentControls.isOpen)&&metricTrace('outer.noResearch',!research?.visible)&&metricTrace('outer.noValidation',!validation?.visible)&&metricTrace('outer.noInstrumentOverlay',!instruments.active)&&metricTrace('outer.noHousing',!housingView)&&metricTrace('outer.partsTarget',targetMenu.value==='parts')&&metricTrace('outer.cultureActive',culture?.active)&&metricTrace('outer.pilotActive',culture.pilotActive)&&metricTrace('outer.noMap',!culture.mapOpen)&&metricTrace('outer.noCultureHold',!culture.holding)&&metricTrace('outer.furnitureGroup',furniture?.group)&&metricTrace('outer.noPan',!pan)&&metricTrace('outer.notRiding',!chairs.riding)&&metricTrace('outer.noDrag',dragId===null)&&metricTrace('outer.noPointerLock',document.pointerLockElement===null)&&metricTrace('outer.noHeldKeys',!heldKeys.size)&&metricTrace('outer.noHeldTouches',!heldTouches.size)&&metricTrace('outer.noPatchHold',!patch?.isHolding())&&metricTrace('outer.noGrabPointer',!equipmentGrab?.pointerHeld)&&metricTrace('outer.noControllerHold',!controllers.some(hand=>equipmentGrab?.isHolding(hand.controller)))&&metricTrace('outer.noHologramGrip',!hologram.grip.active)&&metricTrace('outer.noShiftHand',!shiftHand));"), (b"owner:()=>{const h=workingDetail?.get('08-02');return h?.native===true&&h.rig.root===h.group?h.nativeMetricOwner():null;},\n    eligible:()=>referenceQAOuterClear()&&!referenceQA?.fixture&&!virtualQA&&!cinematic&&!housingView&&!referencePanel.isOpen});", b"owner:()=>{const h=workingDetail?.get('08-02');return metricTrace('palace.nativeHandle',h?.native===true)&&metricTrace('palace.rigRoot',h.rig.root===h.group)?h.nativeMetricOwner():null;},\n    eligible:()=>metricTrace('palace.eligible.outer',referenceQAOuterClear())&&metricTrace('palace.eligible.noFixture',!referenceQA?.fixture)&&metricTrace('palace.eligible.noVirtual',!virtualQA)&&metricTrace('palace.eligible.noCinematic',!cinematic)&&metricTrace('palace.eligible.noHousing',!housingView)&&metricTrace('palace.eligible.noReferencePanel',!referencePanel.isOpen)});"), (b'release:nativeMetricReview.release,read:nativeMetricReview.read}),', b'release:nativeMetricReview.release,read:nativeMetricReview.read,traceRead:nativeMetricReview.traceRead}),'), (b'function renderPalace(){\n    if(housingView', b"function renderPalace(){\n    nativeMetricReview?.route('renderPalace-entry');\n    if(housingView"), (b'stage.clientWidth,stage.clientHeight,camera.zoom))return;\n    if (cinematic && !renderer.xr.isPresenting) {', b"stage.clientWidth,stage.clientHeight,camera.zoom)){nativeMetricReview?.route('housing-return');return;}\n    if (cinematic && !renderer.xr.isPresenting) {\n      nativeMetricReview?.route('cinematic-branch');"), (b'else if(nativeMetricReview)nativeMetricReview.draw(camera,selected=>renderer.render(scene,selected));', b"else if(nativeMetricReview){nativeMetricReview.route('normal-hook');nativeMetricReview.draw(camera,selected=>renderer.render(scene,selected));}")]
def sha(d):return hashlib.sha256(d).hexdigest()
def gitblob(d):return hashlib.sha1(b'blob '+str(len(d)).encode()+b'\0'+d).hexdigest()
def git(root,*args):return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()
def one(d,a,b):
 if d.count(a)!=1:raise ValueError('nonunique source seam')
 x=d.replace(a,b,1)
 if x.count(b)!=1 or x.replace(b,a,1)!=d:raise ValueError('nonreversible source seam')
 return x
def plan(root,review):
 pinned=(ROOT/'source-git-pins.json').read_bytes()
 if sha(pinned)!='43ea6b1fd06435050855f64f8030dcdc68a3eab7fe01ebecca990ece634b7d10':raise ValueError('complete immutable source-pin manifest mismatch')
 allpins=json.loads(pinned)
 if len(allpins)!=72 or any(allpins.get(p)!=h for p,h in PINS.items()):raise ValueError('incomplete source-pin manifest')
 original={}
 for p,h in allpins.items():
  d=(root/p).read_bytes()
  if gitblob(d)!=h:raise ValueError('immutable source mismatch '+p)
  original[p]=d
 if sha(review)!=REVIEW_SHA:raise ValueError('QA observer source mismatch')
 if (root/MODULE).exists():raise ValueError('already materialized or unexpected QA module')
 host=one(original[HOST],OLD_HOST,NEW_HOST)
 pal=PREFIX+one(one(original[PAL],OLD_PAL,NEW_PAL),OLD_DRAW,NEW_DRAW)
 if pal[len(PREFIX):].replace(NEW_DRAW,OLD_DRAW,1).replace(NEW_PAL,OLD_PAL,1)!=original[PAL]:raise ValueError('Palace projection did not invert')
 if gitblob(host)!='521de933c71e2075f3a6d2b8f9f871f12aa946ad' or sha(host)!='63dbcb356ade275dedc1f7b8b69be400f9752fb2a3e22f920406781c1c576666' or gitblob(pal)!='5342e8d67ec1402981b5d4d992696e151fc719a4' or sha(pal)!='8f2ca1d9fc28099f4ef76dfdd232e5e21b2aad3feac698b4d200496fc019d6e3':raise ValueError('projected source differs from independently computed expected bytes')
 # Exact reversible trace layer on the already reviewed prior projection.
 prior_host,prior_pal=host,pal
 host=TRACE_HOST_PREFIX+host
 for a,b in TRACE_HOST:host=one(host,a,b)
 pal=one(pal,PREFIX,TRACE_PAL_PREFIX)
 for a,b in TRACE_PAL:pal=one(pal,a,b)
 rh,rp=host,pal
 for a,b in reversed(TRACE_HOST):rh=one(rh,b,a)
 for a,b in reversed(TRACE_PAL):rp=one(rp,b,a)
 if not rh.startswith(TRACE_HOST_PREFIX) or rh[len(TRACE_HOST_PREFIX):]!=prior_host or one(rp,TRACE_PAL_PREFIX,PREFIX)!=prior_pal:raise ValueError('trace projection inverse failed')
 if gitblob(host)!='f2213867f3ad5625c37316c36e63550472cd7c79' or sha(host)!='48e9649d6ce95c98433970e1f66f052744f9632983aacd8fffa157eca31f7cb4' or gitblob(pal)!='9aff7f42e9f268ab3fbc68c7a456e9a5f0e971a8' or sha(pal)!='ed79d19b2455fe9b21b9d9ff3975a25fe3f8e1592a3da832459865eadad56bf3':raise ValueError('deep trace projected source differs from exact local freeze')
 return {HOST:host,PAL:pal,MODULE:review},original
def main():
 p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--out',required=True);p.add_argument('--apply',action='store_true');a=p.parse_args()
 root=pathlib.Path(a.root).resolve();out=pathlib.Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
 if git(root,'rev-parse','HEAD')!=HEAD or git(root,'rev-parse','HEAD^{tree}')!=TREE or git(root,'status','--porcelain','--untracked-files=no'):raise ValueError('requires exact clean detached 7f2 product checkout')
 projected,original=plan(root,(ROOT/'review.mjs').read_bytes())
 manifest={p:{'before':None if p not in original else {'bytes':len(original[p]),'sha256':sha(original[p]),'gitBlob':gitblob(original[p])},'after':{'bytes':len(d),'sha256':sha(d),'gitBlob':gitblob(d)}} for p,d in projected.items()}
 (out/'projection.json').write_text(json.dumps(manifest,indent=2))
 if a.apply:
  for p,d in projected.items():(root/p).write_bytes(d)
  for p,d in projected.items():
   if (root/p).read_bytes()!=d:raise ValueError('projection readback mismatch '+p)
  if set(git(root,'diff','--name-only').splitlines())!={HOST,PAL}:raise ValueError('unexpected tracked changes')
if __name__=='__main__':main()
