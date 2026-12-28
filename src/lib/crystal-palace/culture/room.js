import {isReliability} from '../reliability/layout.js';
import {isImaging} from '../imaging/layout.js';
import {interfaceLayout,isInterface} from '../interface/layout.js';
import {makeLogbook} from '../interface/logbook.js';
import {restore as readFilm,pilotKey} from '../pilot/bench.js';
import {restore as readDevice,pilotKey as deviceKey} from '../foundry/model.js';
import {assemblyLayout,isAssembly} from '../assembly/layout.js';
import {nativeWedgePhaseLayout,installedOwnerWedgeLayout} from '../assembly/wedge-native-layout.js';
import {foundryLayout,isFoundry} from '../foundry/layout.js';
import {createFoundry} from '../foundry/runtime.js';
import {returnProbe} from '../foundry/device.js';
import {receiveProbe,probeWear} from '../foundry/handoff.js';
import {phaseFixtures} from '../foundry/probe-fixtures.js';
import {pilotLayout} from '../pilot/layout.js';
import {workflowPanel} from '../workflow-panel.js';
import {sharedRack} from '../pilot/shared-rack.js';
import {createPilot,createWorkbench} from '../pilot/interaction.js';
import {isPilot} from '../pilot/bench.js';
import * as T from 'three';
import {createFixtures} from './fixtures.js';
import {createObject} from './objects.js';
import {createReaders} from './readers.js';
import {createDisplays,cue} from './displays.js';
import {loadProbeKit} from '../foundry/probe-loader.js';
import {createRoutes,installedWedgeStop,installedBondMap,routePlan,probeRoute} from './routes.js';
import {summarize} from './model.js';
import {at,canLift,canReach,canSeat,ids,makeBench,names,operate,restoreBench,seat,tick} from './bench.js';

const saveKey='palace.culture.bench.1';
const tubes=['vial','tube','balance'],plates=['dish','control'];
const wrap=(n,count)=>(n+count)%count;
const dimensions=id=>plates.includes(id)?[.070,.030]:tubes.includes(id)?[.026,.110]:id==='pipette'?[.023,.24]:[.045,.17];
const up=new T.Vector3(0,1,0);
const fromRay=new T.Vector3(),center=new T.Vector3(),turn=new T.Quaternion();
const lookup=new T.Raycaster();
const proxy=new T.MeshBasicMaterial({visible:false});

function collider(parent,r,h,offset){
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,12),proxy);
  mesh.position.y=offset;parent.add(mesh);
  return mesh;
}
function pointerAt(hand){
  hand.updateWorldMatrix(true,false);
  lookup.ray.origin.setFromMatrixPosition(hand.matrixWorld);
  lookup.ray.direction.set(0,0,-1).transformDirection(hand.matrixWorld);
  return lookup;
}
function stationTransform(root,source,delta){
  const [x,z,,,yaw]=source;
  root.position.set(x,source[6],z).applyMatrix4(delta);
  root.rotation.y=yaw+Math.atan2(delta.elements[8],delta.elements[0]);
}

export function createCultureRoom({scene,ambience,plan,nav,layout,cover,go,announce,disposeModel,stage,canvas,view,onRoute,pointerRay,probeModule,native,onProbeTransfer,returnToStation,presentHousing,archiveRun,nativeWedge=null}){
  let bench;
  try{bench=restoreBench(JSON.parse(localStorage.getItem(saveKey)));}catch{}
  bench??=makeBench();
  let persistTime=0,writeFailed=false;
  function save(){
    if(pilot?.referenceOpen)return false;
    if(pilot?.active)return pilot.save();
    try{localStorage.setItem(saveKey,JSON.stringify(bench));}
    catch{if(!writeFailed)announce('Browser storage unavailable. This run is temporary.');writeFailed=true;}
    persistTime=0;
  }
  const moved=new Map();
  const deviceRoute=r=>isFoundry(r)||isAssembly(r)||isInterface(r);
  const deviceState=()=>{
    if(foundryRoom)return foundryRoom.experiment();
    try{return readDevice(JSON.parse(localStorage.getItem(deviceKey)));}catch{return null;}
  };
  const film=()=>{
    if(filmRoom)return filmRoom.experiment().film;
    try{return readFilm(JSON.parse(localStorage.getItem(pilotKey)))?.film;}catch{return undefined;}
  };
  const rack=sharedRack((key,revision)=>{
    const other=key===deviceKey?pilotKey:deviceKey;
    try{
      const raw=JSON.parse(localStorage.getItem(other));
      if(!Number.isSafeInteger(raw?.rackRevision)||raw.rackRevision<=revision)return;
      const state=(other===pilotKey?readFilm:readDevice)(raw);
      if(state)return {signal:state.signal,revision:raw.rackRevision};
    }catch{}
  });
  const logbook=makeLogbook();
  const mounts=new Map();
  const getPlan=id=>{
    const name=id==='flow'?'print':id;
    if(!mounts.has(name))mounts.set(name,interfaceLayout(mapped,nav,name));
    return mounts.get(name);
  };
  let probeRoom,request=0,closed=false;
  const isProbe=r=>r?.id==='probes';
  let probePlan;
  const installedSelected=(r=route,i=index)=>!legacyWedge&&installedOwner&&r?.id==='bond'&&r.stops[i]?.station==='08-02';
  const workPlan=()=>isProbe(route)?probePlan:isInterface(route)?getPlan(route.id):isAssembly(route)?(installedSelected()?installedPlan:assemblyPlan):isFoundry(route)?foundryPlan:pilotPlan;
  let legacyWedge=!!nativeWedge&&typeof location!=='undefined'&&new URL(location.href).searchParams.get('wedge')==='legacy';
  let installedOwner=!!nativeWedge&&typeof location!=='undefined'&&new URL(location.href).searchParams.get('wedgePlacement')==='installed';
  const movingOwners=new Set();
  let installedPlan;
  let pilot,filmRoom,foundryRoom,legacyFoundryRoom,pilotPlan,foundryPlan,assemblyPlan,routes=[],mapped=plan,stale=true;
  function refreshPlan(){
    if(!stale)return;
    mapped=routePlan(plan,moved);
    pilotPlan=pilotLayout(mapped,nav);
    foundryPlan=foundryLayout(mapped,nav);
    assemblyPlan=nativeWedge&&!legacyWedge?nativeWedgePhaseLayout(mapped,nav):assemblyLayout(mapped,nav);
    mounts.clear();
    routes=createRoutes(pilotPlan,nav,foundryPlan,assemblyPlan,getPlan,getPlan,getPlan);
    if(nativeWedge&&installedOwner&&!legacyWedge){
      installedPlan=installedOwnerWedgeLayout(mapped,nav,{settling:[...movingOwners]});
      routes=routes.map(r=>r.id==='bond'?{...r,stops:r.stops.map(stop=>{
        if(stop.station!=='08-02')return stop;
        const installed=installedWedgeStop(installedPlan,nav,stop);
        if(installed.blocked&&installedPlan.wedgeMount.allowed){
          // No certified operable root is permitted without a safe camera
          // approach; return a fresh authenticated blocked certificate.
          installedPlan=installedOwnerWedgeLayout(mapped,nav,{settling:[...movingOwners],viewBlocked:true});
        }
        return installed;
      })}:r);
      routes=routes.map(r=>r.id==='bond'?installedBondMap(r,assemblyPlan,installedPlan):r);
    }else installedPlan=null;
    probePlan=native?{...mapped,pilotBlocked:new Set()}:foundryPlan;
    if(probeRoom)routes.push(probeRoute(probePlan,nav,probeRoom.line,!!native));
    if(route)route=routes.find(r=>r.id===route.id);
    stale=false;
  }
  const root=new T.Group();
  root.name='Zone 07 · Culture';root.visible=false;scene.add(root);
  const fixtures=createFixtures();
  const {stations,slots,targets}=fixtures;
  const replaced=Object.keys(stations);
  const readers=createReaders({stations,slots});
  for(const screen of readers.screens){
    targets.push({mesh:screen.mesh,label:'Enlarge readout',id:'screen-'+screen.id,action:()=>screen.mesh.material.map});
  }
  const taps=new Map(slots.map(s=>[s.id,s]));
  for(const [id,station] of Object.entries(stations)){
    const [x,z,,,a,,y]=plan.revisedFootprints.stations[id];
    station.position.set(x,y,z);station.rotation.y=a;
    root.add(station);
  }
  const displays=createDisplays({root,stations,targets,plan,layout});
  const marks=new T.RingGeometry(.87,1,32);
  const lamp=new T.MeshBasicMaterial({color:0x72e8cc,side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.88});
  for(const s of slots){
    const tiny=['left','right','warm','tool','weight','rack','tubeStand'].includes(s.id);
    const radius=tiny?.047:.076;
    s.ring=new T.Mesh(marks,lamp);
    s.ring.scale.setScalar(radius);s.ring.rotation.x=-Math.PI/2;
    s.ring.position.y=['left','right'].includes(s.id)?.065:.006;
    s.ring.visible=false;s.anchor.add(s.ring);
    // Include the bottom of deep sockets as well as the visible rim.
    const depth=s.ring.position.y+.074;
    s.mesh=collider(s.anchor,radius*1.13,depth,depth/2-.008);
    s.kind='slot';
  }
  const objects={};
  for(const id of ids){
    const item=objects[id]=createObject(id);
    const [r,h]=dimensions(id);
    item.mesh=collider(item.group,r+.009,h+.016,h/2);
    item.kind='item';item.label=names[id];item.id=id;
    item.group.name='Culture · '+id;
    item.height=h;
    taps.get(bench.locations[id]).anchor.add(item.group);
  }
  const highlight=new T.Mesh(new T.SphereGeometry(.009,12,8),new T.MeshBasicMaterial({color:0xffc876,toneMapped:false}));
  highlight.visible=false;root.add(highlight);
  const holds=new Map();
  const held=()=>[...holds.values()].map(h=>h.id);
  const triggers=new Set(),fingers=new Map();
  const pulls={door:['07-02',.53],cryo:['07-13',.26],sash:['07-01',.439],lid:['07-06',.43]};
  // Measure wrist displacement in machine coordinates. Hinges project a lift
  // or outward pull into travel. A tap takes the same joint to its end stop.
  function startPull(key,t,ray){
    if(key!=='mouse'&&holds.has(key))return false;
    if(!pulls[t.id]||t.label.startsWith('Close '))return false;
    if(t.id==='lid'&&bench.model.rotor.running)return false;
    if([...fingers.values()].some(f=>f.id===t.id))return true;
    const [id,range]=pulls[t.id],parent=stations[id];
    const start=parent.worldToLocal((key==='mouse'?t.point:ray.ray.origin).clone());
    fingers.set(key,{id:t.id,parent,range,start,distance:t.distance,initial:+bench.flags[t.id],travel:0});
    return true;
  }
  function pull(key,ray){
    const f=fingers.get(key);if(!f)return;
    const at=key==='mouse'?ray.ray.at(f.distance,center):center.copy(ray.ray.origin);
    const d=f.parent.worldToLocal(at).sub(f.start);
    const amount=f.id==='door'?d.x+d.z:f.id==='sash'?d.y:d.y-d.z;
    f.travel=amount/f.range;
  }
  function finishPull(key,ray,cancel){
    const f=fingers.get(key);if(!f)return false;
    if(ray)pull(key,ray);
    fingers.delete(key);
    const travelTowardOtherEnd=f.initial?-f.travel:f.travel;
    if(!cancel&&Number(bench.flags[f.id])===f.initial&&
       (Math.abs(f.travel)<.07||travelTowardOtherEnd>=.5)){
      const result=operate(bench,f.id,held());
      tell(result.message,1.3);if(result.ok)save();
    }
    return true;
  }
  let route=null,index=0,notice='',noticeTime=0,resetTime=0,aim=null,focus=null,plunger=0,lastPointer=null;
  let pending=null,refresh=0,near=false;
  const bar=document.createElement('div');
  bar.className='culture-strip';bar.hidden=true;
  bar.innerHTML='<button data-route="back" aria-label="Previous stop">‹</button><div><b></b><span></span></div><button data-route="next" aria-label="Next stop">›</button><button data-route="map">Plan</button><button data-route="log">Log</button><button data-route="cycle">Route ↻</button><button data-route="handoff" hidden title="Move the finished carrier to the laboratory">Link</button><button data-route="probeData" title="Save simulated probe data as JSON" hidden>Data</button><button data-route="runExport" title="Download the active experiment’s recovery JSON" hidden>Save run</button><button data-route="package" data-device-link hidden>Package</button><button data-route="controls" hidden title="Operate this instrument">Controls</button><button data-route="wedgeComparator" hidden>Legacy teaching comparator</button><button data-route="wedgePlacement" hidden>Installed owner visit</button><button data-route="wedgeMode" hidden>Actual carrier dry witness</button><button data-route="wedgeExport" hidden>Export 08-02 custody</button><button data-route="wedgeProgramExport" hidden>Export 08-02 program bank</button><button data-route="exit" aria-label="Leave route">×</button><aside class="probe-drive" hidden aria-label="Probe playback"><button data-route="automatic" title="Run to the end or pause playback">Auto</button><button data-route="autoOnce" title="File one more stop and park">One stop</button><button data-route="autoRate" title="Change playback speed">1×</button><button data-route="manual" title="Return control of the tray and fixture to your hands">Manual</button><output aria-live="off">Manual</output></aside>';
  stage.append(bar);
  const panel=presentHousing&&workflowPanel(stage,command);
  const title=bar.querySelector('b'),subtitle=bar.querySelector('span');
  bar.addEventListener('click',e=>{
    if(!e.target.dataset.route)return;
    if(pilot?.referenceInputAllowed?.()===false){e.preventDefault?.();return;}
    canvas.focus({preventScroll:true});
    command(e.target.dataset.route);
  });
  const drive=bar.querySelector('.probe-drive'),play=bar.querySelector('[data-route="automatic"]');
  const rate=bar.querySelector('[data-route="autoRate"]'),readout=bar.querySelector('output');
  function syncDrive(){
    const a=probeRoom.playback();
    const link=bar.querySelector('[data-route="handoff"]');
    link.hidden=false;
    link.disabled=a.mode!=='manual'||probeRoom.experiment().history.length!==probeRoom.line.total;
    const label=a.mode==='running'?'Pause':a.mode==='paused'?'Resume':'Auto';
    if(play.textContent!==label)play.textContent=label;
    if(rate.textContent!==a.rate+'×')rate.textContent=a.rate+'×';
    const message=a.caption==='Manual'?'Run the route or work by hand':a.caption;
    if(readout.textContent!==message){
      readout.textContent=message;
      // Keep the independent lab status in step with the instrument, even
      // when the last interaction was the initial press of ONE or AUTO.
      if(a.caption!=='Manual')announce(message);
    }
  }
  const inZone=()=>route?.id==='culture'||route?.id==='biology';
  function tell(text,time=2.4){
    if(text)announce(text);
    notice=text;noticeTime=time;refresh=0;
  }
  const assemblies=Object.entries(stations);
  const hitTargets=[...targets,...Object.values(objects),...slots];
  for(const [,g] of assemblies)g.visible=false;
  function setAccess(value,eye){
    // Distance hysteresis keeps remote displays and mechanisms out of the
    // XR render queue while the original instrument housings remain visible.
    near=value;
    for(const [id,g] of assemblies){
      const show=value&&(!eye||g.position.distanceToSquared(eye)<(g.visible?25:20));
      if(g.visible===show)continue;
      g.visible=show;
      if(replaced.includes(id))cover(id,show);
    }
  }
  function resetObject(id){
    const o=objects[id].group;
    taps.get(bench.locations[id]).anchor.add(o);
    o.position.set(0,0,0);o.quaternion.identity();
  }
  function release(key,ray,cancel=false,epoch){
    if(!cancel&&pilot?.referenceInputAllowed?.(epoch)===false)return true;
    if(pilot?.active&&pilot.occupied(key))return pilot.release(key,ray,cancel||displays.open,epoch);
    triggers.delete(key);
    if(finishPull(key,ray,cancel))return true;
    const hand=holds.get(key);
    if(!hand)return false;
    let target=!cancel&&ray?pick(key,ray,true):null;
    holds.delete(key);
    const result=target?.kind==='slot'?seat(bench,hand.id,target.id):null;
    resetObject(hand.id);
    if(result?.ok)save();
    tell(result?.message??(names[hand.id]+' returned'),1.35);
    return true;
  }
  function cancel(){
    if(pilot?.active)pilot.cancel();
    for(const key of holds.keys())release(key,null,true);
    triggers.clear();fingers.clear();pending=null;
  }
  function cancelReset(){
    if(pilot?.referenceOpen)return false;
    if(!pilot?.resetting)return false;
    pilot.cancelReset();
    tell('Run replacement canceled · current run retained',5);
    return true;
  }
  function end(){
    if(!route)return;
    panel?.hide();cancelReset();cancel();save();pilot?.end();setAccess(false);displays.hide();route=null;root.visible=false;
    bar.hidden=true;stage.classList.remove('route-active');onRoute(null);
  }
  let hydration;
  const sharedLab=()=>foundryRoom??=createFoundry({root,nav,ambience,cover,view,command,tell,pointerRay,film,rack,archiveRun,nativeWedge,
    probeSolid:(key,packet)=>probeModule?.makeSolid?.(T,key,packet)});
  const legacyLab=()=>legacyFoundryRoom??=createFoundry({root,nav,ambience,cover,view,command,tell,pointerRay,film,
    archiveRun,legacyComparator:true});
  function destination(station){
    const target=routes.find(r=>r.id==='record'&&r.stops.some(x=>x.station===station))
      ||routes.find(r=>deviceRoute(r)&&r.stops.some(x=>x.station===station))
      ||routes.find(r=>r.id==='record');
    return {target,i:Math.max(0,target.stops.findIndex(x=>x.station===station))};
  }
  function transferProbe(){
    const packet=probeRoom.handoff();
    if(!packet)return tell('Finish the route and park this probe on the left before linking');
    const lab=sharedLab();
    const result=receiveProbe(lab.experiment(),packet);
    if(result.ok){
      const {target,i}=destination(result.station);
      lab.experiment().route=target.id;
      const saved=lab.save();
      if(onProbeTransfer){
        if(!saved)return tell('Storage unavailable · use the full Palace to link this carrier');
        return onProbeTransfer(target.id,i,packet.key);
      }
      visit(i,target);
    }
    tell(result.message,4);
  }
  function openProbe(kit,key){
    if(pilot?.referenceInputAllowed?.()===false)return false;
    if(closed)return;
    if(pilot?.resetting)return tell('Archiving previous run · please wait');
    if(pilot?.holding)return tell('Park the carrier before changing workbenches');
    probeModule=kit;
    const line=kit.resolve(key);
    if(probeRoom?.line!==line){
      const previous=probeRoom;
      if(previous===pilot)pilot=null;
      previous?.dispose();
      probeRoom=kit.makeBench(T,createWorkbench,{root,nav,ambience,cover,view,command,tell,pointerRay,native,phaseFixtures,archiveRun},line);
      stale=true;
    }
    refreshPlan();
    const r=routes.find(r=>isProbe(r));
    if(typeof location!=='undefined'&&typeof history!=='undefined'){
      try{
        const u=new URL(location.href);u.searchParams.set('probe',line.key);
        history.replaceState(history.state,'',u);
      }catch{}
    }
    const work=probeRoom.experiment();
    if(work.history.length===line.total){
      const state=deviceState();
      if(state?.lab?.probe?.serial===work.serial){
        const lab=sharedLab(),out=returnProbe(lab.experiment(),work.serial);
        if(!out.ok){
          const {target,i}=destination(out.station);
          if(onProbeTransfer)return onProbeTransfer(target.id,i,line.key);
          visit(i,target);
          return tell(out.message,5);
        }
        work.physics.channel=out.channel;
        lab.save();probeRoom.save();
      }
      if(state)probeRoom.applyWear(probeWear(state,work.serial));
    }
    visit(work.index,r);
  }
  function loadProbe(key){
    if(pilot?.resetting)return tell('Archiving previous run · please wait');
    if(probeModule)return openProbe(probeModule,key);
    const seq=++request;
    tell('Loading Foundry probe models');
    return loadProbeKit(stage).then(kit=>{
      if(!closed&&seq===request)openProbe(kit,key);
    }).catch(e=>{console.warn('Probe module',e);tell('Could not load the probe models. Reload this page to retry.');});
  }
  function visit(next,desired=route,epoch){
    if(pilot?.referenceInputAllowed?.(epoch)===false)return false;
    if(pilot?.resetting)return tell('Archiving previous run · please wait');
    refreshPlan();
    desired=routes.find(r=>r.id===desired?.id);
    if(!desired?.stops.length)return;
    const probing=isProbe(desired);
    const i=probing?probeRoom.experiment().index:wrap(next,desired.stops.length),stop=desired.stops[i];
    const installed=installedSelected(desired,i),blockedInstalled=installed&&
      (stop.blocked||nav.floorAt(stop.x,stop.z,stop.y)===null);
    if((stop.blocked||nav.floorAt(stop.x,stop.z,stop.y)===null)&&!blockedInstalled){
      tell('This aisle is blocked by moved equipment. Try another stop.');return;
    }
    if(route!==desired&&!(deviceRoute(route)&&deviceRoute(desired))&&(!inZone()||!['culture','biology'].includes(desired.id)))cancel();
    const target=probing?probeRoom:deviceRoute(desired)?(legacyWedge&&isAssembly(desired)?legacyLab():sharedLab()):
      isPilot(desired)?(filmRoom??=createPilot({root,nav,ambience,cover,view,command,tell,pointerRay,film,rack,archiveRun})):null;
    panel?.hide();
    if(pilot!==target)pilot?.end();
    pilot=target;
    // Reloading a linked route starts without the optional probe bundle.
    // Keep the current carrier mounted as its detailed solid becomes available.
    if(target&&target===foundryRoom&&target.experiment().lab?.probe&&!probeModule&&!hydration){
      hydration=loadProbeKit(stage).then(kit=>{if(!closed)probeModule??=kit;})
        .catch(()=>{hydration=null;tell('Detailed probe unavailable · revisit this station to retry');});
    }
    fingers.clear();
    route=desired;index=i;
    displays.hide();root.visible=true;bar.hidden=false;stage.classList.add('route-active');
    onRoute(route.id,index);
    setAccess(inZone(),stop);
    bar.querySelector('[data-route="probeData"]').hidden=!probing;
    bar.querySelector('[data-route="runExport"]').hidden=!pilot;
    bar.querySelector('[data-route="controls"]').hidden=!panel||!pilot||probing||blockedInstalled;
    const wedgeStop=!!nativeWedge&&isAssembly(route)&&stop.station==='08-02';
    bar.querySelector('[data-route="wedgeComparator"]').hidden=!wedgeStop;
    bar.querySelector('[data-route="wedgeComparator"]').textContent=legacyWedge?'Metric 4523D':'Legacy teaching comparator';
    bar.querySelector('[data-route="wedgePlacement"]').hidden=!wedgeStop||legacyWedge;
    bar.querySelector('[data-route="wedgePlacement"]').textContent=installed?'Explicit temporary metric visit':'Installed owner visit';
    bar.querySelector('[data-route="wedgeMode"]').hidden=!wedgeStop||legacyWedge||blockedInstalled;
    bar.querySelector('[data-route="wedgeExport"]').hidden=!wedgeStop||legacyWedge||blockedInstalled;
    // Explicit separate instrument bank export; never part of the Phase
    // III run or comparator and never possible on an unavailable bank.
    bar.querySelector('[data-route="wedgeProgramExport"]').hidden=true;
    drive.hidden=!probing;
    bar.querySelector('[data-route="handoff"]').hidden=!probing;
    if(probing)syncDrive();
    const jump=bar.querySelector('[data-device-link]');
    if(jump?.dataset){
      jump.hidden=false;
      const [action,text]=({
        probes:['nextProbe','Kit ›'],lift:['package','Package'],etch:['package','Package'],package:['bench','Test'],bond:['bench','Test'],
        record:['stage','Stage'],stage:['print','Pattern'],print:['flow','Flow'],flow:['service','Utilities'],
        service:['gallery','Replay'],gallery:['micro','Microscopy'],
        micro:['optics','Optics'],optics:['volume','Volume'],volume:['archive','Archive'],archive:['durability','Durability'],
        durability:['materials','Materials'],materials:['register','Registration'],
        register:['sensory','Sensory'],sensory:['micro','Microscopy']
      })[route.id]??['record','Record'];
      jump.dataset.route=action;jump.textContent=text;
    }
    pilot?.visit(blockedInstalled?{...stop,yaw:view().yaw??0}:stop,workPlan(),route,epoch);
    title.textContent=route.label+(legacyWedge&&isAssembly(route)?' · LEGACY TEACHING / isolated run':'')+'   /   '+(i+1)+' · '+stop.label+
      (wedgeStop&&!legacyWedge?(installed?' · INSTALLED owner 4523D / '+(blockedInstalled?'blocked':'custom:25'):' · metric 4523D / temporary visit'):
      installedOwner&&!legacyWedge&&route.id==='bond'?' · standard temporary route (installed visit at stop 4)':'');
    focus=aim=null;notice='';noticeTime=resetTime=0;refresh=0;
    if(blockedInstalled){tell(stop.reason||'Installed owner view is blocked. Choose an explicit temporary metric visit or another stop.',8);return;}
    go(stop);
  }
  function downloadRun(){
    if(!pilot?.active)return;
    try{
      const raw=pilot.recoverySnapshot();
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const a=document.createElement('a');
      a.href=url;a.download=(pilot===legacyFoundryRoom?'palace-legacy-wedge-comparator-':'palace-run-')+route.id+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      tell('Run JSON download requested',3);
    }catch{tell('Could not download this run · leave it open and retry',5);}
  }
  function command(action,epoch){
    if(!route||pilot?.referenceInputAllowed?.(epoch)===false)return;
    if(action==='runExport')return downloadRun();
    if(pilot?.resetting){
      // Exiting or Escape must never be trapped behind a slow archive.
      // Leaving explicitly invalidates the old ticket before any live save.
      if(action==='exit'){end();return false;}
      if(action==='cancel'){cancelReset();cancel();displays.hide();save();return false;}
      return tell('Archiving previous run · please wait');
    }
    refreshPlan();
    const {eye,direction}=view();
    if(nativeWedge&&isAssembly(route)&&route.stops[index].station==='08-02'){
      if(!legacyWedge&&action==='wedgePlacement'){
        if(pilot?.holding)return tell('Release any held part or control before switching the installed visit.');
        // End the old native claim before changing physical workplan. The
        // same shared lab ledger remains authoritative across both visits.
        pilot?.cancelNative?.();panel?.hide();
        installedOwner=!installedOwner;stale=true;
        if(typeof location!=='undefined'){const u=new URL(location.href);
          if(installedOwner)u.searchParams.set('wedgePlacement','installed');else u.searchParams.delete('wedgePlacement');
          history.replaceState(history.state,'',u);}
        visit(index,route,epoch);return;
      }
      if(action==='wedgeComparator'){
        if(pilot.holding)return tell('Release any held part or control before switching the comparator.');
        pilot.cancel();pilot.end();panel?.hide();
        legacyWedge=!legacyWedge;stale=true;
        if(typeof location!=='undefined'){const u=new URL(location.href);
          if(legacyWedge)u.searchParams.set('wedge','legacy');else u.searchParams.delete('wedge');
          history.replaceState(history.state,'',u);}
        visit(index,route,epoch);return;
      }
      if(installedSelected()&&route.stops[index].blocked&&['wedgeMode','wedgeExport','wedgeProgramExport','controls'].includes(action))return tell(route.stops[index].reason||'Installed 08-02 is blocked.',8);
      if(!legacyWedge&&action==='wedgeMode'){
        const report=pilot.nativeWedgeReport();const next=report?.mode==='coupon'?'phase-dry':'coupon';
        const result=pilot.nativeWedgeMode(next,epoch);tell(result.message,4);return;
      }
      if(!legacyWedge&&['wedgeExport','wedgeProgramExport'].includes(action)){
        const bank=action==='wedgeProgramExport';
        const file=pilot.nativeWedgeExportFile(bank?'program-bank':'custody',epoch);
        if(!file)return tell(bank?'The instrument programme bank is unavailable in this visit.':'Wait for the metric holder to load.');
        const url=URL.createObjectURL(new Blob([file.bytes],{type:file.type}));
        const a=document.createElement('a');a.href=url;a.download=file.name;a.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);tell(file.recovery?'Original retained raw save export requested · '+file.encoding:
          file.programBank?'Separate instrument-owned programme bank export requested':'Versioned 08-02 custody export requested',3);return;
      }
    }
    if(panel&&action==='controls'&&pilot&&!isProbe(route)){
      if(panel.open)return panel.hide();
      if(pilot.holding)return tell('Release the controls and park the workpiece first');
      displays.hide();
      const stop=route.stops[index];
      return panel.show(pilot.stationPanel(stop.label,(id,on)=>{
        if(!presentHousing(id,on)){
          tell('The installed station is blocked. Check its position in the room.');return false;
        }
        if(!on)go(stop);
        return true;
      },epoch));
    }
    if(panel?.open){
      panel.hide();
      if(action==='cancel'||action==='close')return;
    }
    if(action==='probes')return loadProbe(probeRoom?.line.key??'03');
    if(isProbe(route)){
      if(['automatic','autoOnce','autoRate','manual'].includes(action)){
        if(displays.open)displays.hide();
        probeRoom.control(action);syncDrive();return;
      }
      if(action==='handoff')return transferProbe();
      if(action==='probeData'){
        const record=probeRoom.report(true);
        const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
        const a=document.createElement('a');
        a.href=url;a.download=record.serial+'.json';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);return;
      }
      if(action==='log'||action==='back'||action==='map'||action?.isTexture)probeRoom.pause();
      if(probeRoom.playback().mode!=='manual'&&(['next','nextProbe','prevProbe'].includes(action)||typeof action==='number')){
        return tell('Choose Manual before changing stops or kits');
      }
      if(action==='nextProbe'||action==='prevProbe'){
        if(pilot.holding||pilot.experiment().running)return tell('Park the carrier and stop the fixture first');
        const all=probeModule.lines;
        return openProbe(probeModule,all[wrap(all.indexOf(probeRoom.line)+(action==='nextProbe'?1:-1),all.length)].key);
      }
      if(action==='log'||action==='back'){
        if(displays.open)displays.hide();
        else displays.show(eye,direction,probeRoom.panel());
        return;
      }
      if(action==='next'||typeof action==='number'){
        if(action===index){visit(index,route,epoch);return;}
        if(typeof action==='number'&&action!==index+1)return tell('Follow the serial order · no skipped steps');
        const issue=probeRoom.issue();
        if(issue)return tell(issue);
        const dest=route.stops[index+1];
        if(dest.blocked||nav.floorAt(dest.x,dest.z,dest.y)===null)return tell('Next fixture blocked');
        if(probeRoom.advance()){probeRoom.save();visit(index+1,route,epoch);}
        return;
      }
    }
    if(typeof action==='number')visit(action,route,epoch);
    else if(action==='back'||action==='next')visit(index+(action==='next'?1:-1),route,epoch);
    else if(action==='pilot'||deviceRoute({id:action}))visit(0,routes.find(r=>r.id===action),epoch);
    else if(action==='cycle'){
      const r=routes[wrap(routes.indexOf(route)+1,routes.length)];
      if(isProbe(r))openProbe(probeModule,probeRoom.line.key);else visit(0,r,epoch);
    }
    else if(action==='instrument'&&pilot&&returnToStation&&!isProbe(route)){
      if(pilot.holding)return tell('Release the controls and park the workpiece first');
      returnToStation(route.stops[index].station);
    }
    else if(action==='exit')end();
    else if(action?.station&&displays.open){
      const visits=r=>deviceRoute(r)&&r.stops.some(stop=>stop.station===action.station);
      const r=routes.find(r=>r.id===action.preferred&&visits(r))??routes.find(visits);
      if(r)visit(r.stops.findIndex(stop=>stop.station===action.station),r,epoch);
    }else if(action?.scope&&displays.open&&route.id==='micro'){
      pilot?.scopeAction(action);
    }else if(action==='log'){
      if(displays.open)displays.hide();
      else displays.openBook(eye,direction,logbook.open(pilot===legacyFoundryRoom?legacyFoundryRoom.experiment():deviceState(),film(),bench,route.id));
    }else if(action==='bookMap')displays.show(eye,direction);
    else if(action==='previousPage'||action==='nextPage')logbook.turn(action==='previousPage'?-1:1);
    else if(action==='map'||action?.isTexture){
      if(displays.open)displays.hide();
      else displays.show(eye,direction,action?.isTexture?action:null);
    }else if(action==='close')displays.hide();
    else if(action==='reset'){
      if(resetTime>0){
        resetTime=0;
        if(pilot?.active){
          const target=pilot,key=route.id;
          if(isProbe(route)&&(probeRoom.playback().mode!=='manual'||target.experiment().running))
            return tell('Stop the fixture and choose Manual before replacing the carrier');
          if(isProbe(route))probeRoom.suspend?.(true);
          const message=isProbe(route)?'New probe carrier':isReliability(route)?'New Phase VI run · existing device wear retained':isImaging(route)?'New imaging run · earlier device retained':isInterface(route)?'New instrument run · wafer and package retained':isAssembly(route)?'New package · earlier results archived':isFoundry(route)?'New Phase II pair':'New Phase I run';
          // The UI follows the successful durable reset, never the request.
          return target.reset(epoch).then(ok=>{
            if(!ok||closed||pilot!==target||route?.id!==key||!target.active)return false;
            visit(0,route,epoch);tell(message);return true;
          });
        }
        else {cancel();bench=makeBench();ids.forEach(resetObject);save();visit(0,routes[0]);tell('New culture run');}
      }else{resetTime=4;tell(isProbe(route)?'Press again to clear this probe only':isReliability(route)?'Press again to clear Phase VI fixtures and references · board wear remains':isImaging(route)?'Press again to clear all images, cartridge and Phase V fixtures':isInterface(route)?'Press again to reset all Phase IV fixtures and recordings':isAssembly(route)?'Press again to archive this package and replace the parts':isFoundry(route)?'Press again to clear Phases II through VI':pilot?.active?'Press again to replace this Phase I run':'Press again to replace this culture run');}
    }else if(action==='cancel'){
      if(displays.open)displays.hide();
      else if(holds.size||pilot?.holding)cancel();
      else end();
    }
    refresh=0;
  }

  // Test small physical proxies, never triangle-scan a full machine each frame.
  // Near grips also work when the ray begins inside the selected object.
  const hits=[];
  function pick(key,ray,dropping=false){
    if(!route||!ray)return null;
    const grip=holds.get(key),isHand=key!=='mouse',pos=ray.ray.origin;
    const list=displays.open?displays.overlay:near?hitTargets:[];
    const busy=held();
    let best=null,rank=Infinity;
    for(const t of list){
      const {id,kind,mesh}=t;
      if(!mesh.parent?.visible)continue;
      if(dropping&&kind!=='slot')continue;
      if(kind==='slot'&&(!grip||!canSeat(bench,grip.id,id).ok))continue;
      if(kind==='item'&&(busy.includes(id)||!canReach(bench,bench.locations[id]).ok))continue;
      mesh.updateWorldMatrix(true,false);
      center.setFromMatrixPosition(mesh.matrixWorld);
      if(center.distanceToSquared(pos)>6.25)continue;
      let p=null,score;
      if(isHand&&kind){
        const dist=center.distanceTo(pos);
        const radius=kind==='slot'?.135:plates.includes(id)?.098:.073;
        if(dist<radius){p={distance:dist,point:center.clone()};score=dist-.24;}
      }
      if(!p){
        hits.length=0;mesh.raycast(ray,hits);
        if(!hits.length)continue;
        p=hits.reduce((a,b)=>a.distance<b.distance?a:b);
        score=p.distance;
      }
      if(score>=rank||p.distance>2.2||nav.blocksGrab(pos,ray.ray.direction,p.distance))continue;
      best={...t,distance:p.distance,point:p.point,uv:p.uv};rank=score;
    }
    return best;
  }
  function lift(key,target,ray){
    const id=target.id,allowed=canLift(bench,id,held());
    if(!allowed.ok){tell(allowed.message);return;}
    const item=objects[id],q=new T.Quaternion();
    if(key!=='mouse')key.getWorldQuaternion(q);
    const grip={id,depth:T.MathUtils.clamp(target.distance,.22,.66),start:q.invert(),
      initial:item.group.getWorldQuaternion(new T.Quaternion()),yaw:0};
    holds.set(key,grip);root.attach(item.group);
    tell(names[id]+' in hand',.8);
    follow(key,ray,null);
  }
  function press(key,ray,gripping=false,epoch){
    if(pilot?.referenceInputAllowed?.(epoch)===false)return true;
    if(pilot?.active&&!displays.open)return pilot.press(key,ray,gripping,1,epoch);
    const target=pick(key,ray);
    const grip=holds.get(key);
    if(!target)return displays.open||!!grip;
    if(gripping&&key!=='mouse')triggers.add(key);
    if((gripping||key==='mouse')&&startPull(key,target,ray))return true;
    if(target.action){command(target.action(target.uv));return true;}
    if(target.kind==='slot'&&grip)return release(key,ray);
    if(target.kind==='item'&&!grip){lift(key,target,ray);return true;}
    if(target.kind==='item'&&grip?.id!=='pipette'){
      tell('Set the held item on an illuminated seat');return true;
    }
    if(target.kind==='item')plunger=1;
    const r=operate(bench,target.id,held());
    tell(r.message,1.55);
    if(r.ok)save();
    return true;
  }
  function follow(key,ray,t){
    if(fingers.has(key))return pull(key,ray);
    const hand=holds.get(key);if(!hand)return;
    const {id,depth}=hand,item=objects[id],o=item.group;
    if(key==='mouse'){
      ray.ray.at(depth,fromRay);
      o.position.copy(fromRay);o.position.y-=item.height*.4;
      o.quaternion.setFromAxisAngle(up,view().yaw+hand.yaw);
      // Keep the target visible below the pipette, or beside a carried dish.
      if(id==='pipette'){
        if(t?.kind==='item'){
          t.group.getWorldPosition(o.position);o.position.y+=t.height*.84;
        }else o.position.y+=.10;
        o.rotateZ(-.27);
      }else{
        const d=ray.ray.direction;
        o.position.x-=d.z*.058;o.position.z+=d.x*.058;
      }
    }else{
      key.getWorldQuaternion(turn);
      o.quaternion.copy(turn).multiply(hand.start).multiply(hand.initial);
      ray.ray.at(.065,o.position);
      o.position.addScaledVector(center.copy(up).applyQuaternion(o.quaternion),-item.height*.55);
    }
  }
  function pointer(type,e,ray,epoch){
    if(pilot?.referenceInputAllowed?.(epoch)===false)return true;
    // The installed view may use a close camera. Never dispatch a click
    // through it to a different object under the walking camera's ray.
    if(panel?.installed)return true;
    if(!route)return false;
    if(pilot?.active&&!displays.open)return pilot.pointer(type,e,ray,epoch);
    lastPointer??=new T.Raycaster();lastPointer.ray.copy(ray.ray);
    if(type==='move'){
      if(pending&&Math.hypot(pending.x-e.clientX,pending.y-e.clientY)>6)pending.drag=true;
      return !!pending;
    }
    if(type==='cancel'){release('mouse',null,true);pending=null;return false;}
    if(type==='up'){
      if(!pending||pending.id!==e.pointerId)return false;
      if(finishPull('mouse',ray,false)){pending=null;return true;}
      if(pending.drag&&holds.has('mouse')){
        const t=pick('mouse',ray);
        if(t?.kind==='item'&&holds.get('mouse').id==='pipette')press('mouse',ray);
        else release('mouse',ray);
      }
      pending=null;return true;
    }
    const before=holds.has('mouse');
    if(!press('mouse',ray))return false;
    if(fingers.has('mouse')||(!before&&holds.has('mouse')))pending={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
    return true;
  }
  function update(dt,active,controllers){
    if(!route)return;
    // A parked reference is visibly active, NOT an operational overlay.
    // No ordinary pilot update, tick/save or geometry routing in this branch.
    if(pilot?.referenceOpen&&active&&!stale&&!displays.open&&!panel?.open&&!panel?.installed&&route.id==='bond'&&route.stops[index]?.station==='08-02'){
      pilot.referenceFrameSafety();return;
    }
    const {eye,feet,xr}=view();
    if(pilot?.active){
      if(stale)refreshPlan();
      root.visible=active;bar.hidden=xr||!active;
      noticeTime-=dt;resetTime-=dt;
      const msg=noticeTime>0?notice:'';
      const probing=isProbe(route);
      if(pilot.resetting){
        // Freeze routed automation, hand/controller operations and native
        // instrument input while the prior workpiece is being retained.
        if(probing)probeRoom.suspend?.(true);
        const line=pilot.update(0,active,controllers,true,title.textContent,msg,workPlan());
        subtitle.textContent=line;
        highlight.visible=false;
        return;
      }
      if(probing){
        const suspended=!active||displays.open||!!route.stops[index].blocked;
        if(suspended)probeRoom.pause();
        probeRoom.suspend?.(suspended);
      }
      if(xr&&panel?.open)panel.hide();
      const line=pilot.update(dt,active,controllers,displays.open||!!panel?.installed,title.textContent,msg,workPlan());
      panel?.update(dt,line,active&&!xr);
      if(probing){
        syncDrive();
        if(probeRoom.ready()){
          const dest=route.stops[index+1];
          const blocked=!dest||dest.blocked||nav.floorAt(dest.x,dest.z,dest.y)===null;
          if(probeRoom.travel(blocked?'Next fixture blocked · clear the aisle and retry':'')){
            probeRoom.save();visit(index+1);return;
          }
          tell(probeRoom.playback().caption);
        }
      }
      if(!legacyWedge&&isAssembly(route)&&route.stops[index].station==='08-02'&&nativeWedge){
        const report=pilot.nativeWedgeReport?.(),blocked=installedSelected()&&route.stops[index].blocked;
        if(installedSelected()){
          bar.querySelector('[data-route="controls"]').hidden=blocked;
          bar.querySelector('[data-route="wedgeMode"]').hidden=blocked;
          bar.querySelector('[data-route="wedgeExport"]').hidden=blocked;
          title.textContent=route.label+'   /   '+(index+1)+' · '+route.stops[index].label+' · INSTALLED owner 4523D / '+(blocked?'blocked':'custom:25');
          if(blocked)panel?.hide();
        }
        bar.querySelector('[data-route="wedgeMode"]').textContent=report?.mode==='phase-dry'?'Independent inert coupon':'Actual carrier dry witness';
        bar.querySelector('[data-route="wedgeExport"]').textContent=report?.recovery?.recoveryBlocked?'Export retained raw save':'Export 08-02 custody';
        bar.querySelector('[data-route="wedgeProgramExport"]').hidden=report?.mode!=='coupon'||report?.program?.available!==true;
      }
      const routeLine=installedSelected()&&route.stops[index].blocked?route.stops[index].reason:line;
      if(routeLine!==subtitle.textContent)subtitle.textContent=routeLine;
      highlight.visible=false;
      if(displays.open){
        displays.update(bench,route,index,feet,[],null,msg,resetTime>0,workPlan(),pilot.inventory(),xr);
        for(const {controller,line,aiming} of controllers){
          if(!controller.visible||aiming)continue;
          const t=pick(controller,pointerAt(controller));
          if(t){line.visible=true;line.scale.z=t.distance;line.material.color.setHex(0xf2c77c);}
        }
      }
      return;
    }
    const carrying=held();
    tick(bench,dt,carrying);
    if((persistTime+=dt)>3)save();
    root.visible=active;
    setAccess(active&&inZone()&&(carrying.length>0||
      assemblies.some(([,g])=>g.position.distanceToSquared(eye)<25)),eye);
    if(!active){bar.hidden=true;return;}
    refresh-=dt;noticeTime-=dt;resetTime-=dt;plunger=Math.max(0,plunger-dt*3.4);
    const current=route.stops[index].station;
    bar.hidden=xr;
    let hover=null;
    if(xr){
      for(const {controller,line,aiming} of controllers){
        if(!controller.visible||aiming)continue;
        const ray=pointerAt(controller),t=pick(controller,ray);
        follow(controller,ray,t);
        if(!t)continue;
        line.visible=true;line.scale.z=t.distance;line.material.color.setHex(0xf2c77c);
        hover=t;
      }
    }else if(lastPointer){
      if(pointerRay)lastPointer.ray.copy(pointerRay().ray);
      hover=pick('mouse',lastPointer);
      follow('mouse',lastPointer,hover);
    }
    focus=hover?.kind==='item'?hover.id:null;
    highlight.visible=!!hover&&!displays.open;
    if(highlight.visible)highlight.position.copy(hover.point);
    if(near){
      const r=bench.model.rotor;
      const pose={...bench.flags};
      for(const f of fingers.values())pose[f.id]=T.MathUtils.clamp(f.initial+f.travel,0,1);
      fixtures.update({...pose,speed:r.speed,angle:r.angle,running:r.running,thaw:bench.model.vessels.vial.thaw,
        warming:at(bench,'warm',carrying)==='vial'},dt);
      for(const slot of slots)slot.ring.visible=carrying.some(id=>canSeat(bench,id,slot.id).ok);
      for(const item of Object.values(objects)){
        const id=item.id,slot=bench.locations[id];
        const open=carrying.includes('pipette')&&canReach(bench,slot).ok&&
          /^(work|spare|b[1-3]|tubeStand)/.test(slot)&&!carrying.includes(id);
        item.update(summarize(bench.model,id),{open,held:carrying.includes(id),plunger},dt);
      }
      readers.update(slot=>summarize(bench.model,at(bench,slot,carrying)),dt,eye);
    }
    const caption=hover?.label;
    if(refresh<=0||aim!==caption){
      aim=caption;refresh=.125;
      const msg=noticeTime>0?notice:'';
      const hint=cue(bench,current,carrying);
      subtitle.textContent=msg||[carrying.length?carrying.map(id=>names[id]).join(' + '):'',caption,hint].filter(Boolean).join('  ·  ');
      displays.update(bench,route,index,feet,carrying,focus,msg,resetTime>0,mapped);
    }
  }
  function referenceParkedContext(outerOverlay){
    return outerOverlay===false&&route?.id==='bond'&&route.stops[index]?.station==='08-02'&&
      !legacyWedge&&!displays.open&&!panel?.open&&!panel?.installed&&!holds.size&&!fingers.size&&!triggers.size&&
      !!pilot?.active&&!pilot.resetting&&!pilot.holding;
  }
  function observeReferenceParked(expectedToken,outerOverlay){
      if(!referenceParkedContext(outerOverlay))
        return Object.freeze({kind:'08-02-parked-reference-observation',valid:false,reason:'reference-overlay-or-route-unavailable',inputAuthority:false,operationQualified:false});
      return pilot.observeReferenceParked(expectedToken);
    }
  return {
    openProbe,cancelReset,
    useNativeWedge(){if(pilot?.referenceInputAllowed?.()===false||!legacyWedge)return;legacyWedge=false;stale=true;
      if(typeof location!=='undefined'){const u=new URL(location.href);u.searchParams.delete('wedge');history.replaceState(history.state,'',u);}},
    nativeRelease:(key,lost=false,epoch)=>!!pilot?.nativeRelease?.(key,lost,epoch),
    // Observation fixture only; the eventual Palace owner must itself
    // supply the actual outer overlay state, never a caller authorization.
    observeReferenceParked,
    beginReferenceModal(expectedToken,benchRoot,outerOverlay,epoch){
      if(!observeReferenceParked(expectedToken,outerOverlay).valid||!installedSelected()||stale||
         pilot?.referenceInputAllowed?.(epoch)===false)return null;
      return pilot.beginReferenceModal(expectedToken,scene,benchRoot,epoch);
    },
    // Private installed route source is taken from the actual pilot owner;
    // no caller-provided equivalent plan or live reader/input wiring.
    beginVirtualReferenceModal(expectedToken,benchRoot,outerOverlay,epoch){
      if(!observeReferenceParked(expectedToken,outerOverlay).valid||!installedSelected()||stale||pilot?.referenceInputAllowed?.(epoch)===false)return null;
      return pilot.beginVirtualReferenceModal(expectedToken,scene,benchRoot,epoch);
    },
    cancelVirtualReferenceDesktopPair(){pilot?.cancelVirtualReferenceDesktopPair?.();},
    virtualReferenceDesktopEdge(expectedToken,benchRoot,camera,event,phase,panel,outerOverlay,epoch,lightingOwner){
      if(!observeReferenceParked(expectedToken,outerOverlay).valid||!installedSelected()||stale||pilot?.referenceInputAllowed?.(epoch)===false){pilot?.cancelVirtualReferenceDesktopPair?.();return null;}
      return pilot.virtualReferenceDesktopEdge(expectedToken,scene,benchRoot,canvas,camera,event,phase,panel,epoch,lightingOwner);
    },
    cancelVirtualReferenceXRPair(scope){pilot?.cancelVirtualReferenceXRPair?.(scope);},
    armVirtualReferenceXRNameplateDraw(expectedToken,benchRoot,camera,scope,renderer,frame,frameId,outerOverlay,epoch){
      if(!observeReferenceParked(expectedToken,outerOverlay).valid||!installedSelected()||stale||pilot?.referenceInputAllowed?.(epoch)===false)return null;
      return pilot.armVirtualReferenceXRNameplateDraw(expectedToken,scene,benchRoot,canvas,camera,scope,renderer,frame,frameId,epoch);
    },
    virtualReferenceXREdge(expectedToken,benchRoot,camera,scope,sample,panel,outerOverlay,epoch,lightingOwner){
      if(!observeReferenceParked(expectedToken,outerOverlay).valid||!installedSelected()||stale||pilot?.referenceInputAllowed?.(epoch)===false){pilot?.cancelVirtualReferenceXRPair?.(scope);return null;}
      return pilot.virtualReferenceXREdge(expectedToken,scene,benchRoot,canvas,camera,scope,sample,panel,epoch,lightingOwner);
    },
    virtualReferenceXRFreshPower(expectedToken,scope,sample,epoch){
      return referenceParkedContext(false)&&installedSelected()&&!stale&&pilot?.virtualReferenceXRFreshPower?.(expectedToken,scene,canvas,scope,sample,epoch)===true;
    },
    observeVirtualReferenceModal:(expectedToken,modalToken)=>pilot?.observeVirtualReferenceModal?.(expectedToken,modalToken)??null,
    endVirtualReferenceModal:(expectedToken,modalToken)=>pilot?.endVirtualReferenceModal?.(expectedToken,modalToken)??null,
    beginReferencePresentationFixture(benchRoot,outerOverlay,presenter){
      if(!referenceParkedContext(outerOverlay)||!installedSelected()||stale||
         pilot?.referenceInputAllowed?.(undefined)===false)return null;
      return pilot.beginReferencePresentationFixture(scene,benchRoot,presenter);
    },
    observeReferenceModal:(expectedToken,modalToken)=>pilot?.observeReferenceModal?.(expectedToken,modalToken)??null,
    endReferenceModal:(expectedToken,modalToken)=>pilot?.endReferenceModal?.(expectedToken,modalToken)??null,
    get referenceOpen(){return !!pilot?.referenceOpen;},
    nativeXREligible:()=>!displays.open&&!!pilot?.nativeXREligible?.(),
    nativeXRClaim:()=>pilot?.nativeXRClaim?.()??null,
    virtualReferenceFreshPower(expectedOwner,ray,epoch){
      return referenceParkedContext(false)&&installedSelected()&&!stale&&pilot?.virtualReferenceFreshPower?.(expectedOwner,ray,epoch)===true;
    },
    nativeXRPlacementClaim:()=>!displays.open?(pilot?.nativeXRPlacementClaim?.()??null):null,
    nativeXRTarget:(controller,ray)=>!displays.open?pilot?.nativeXRTarget?.(controller,ray):null,
    nativeXRPress:(owner,controller,ray,admitted,allowPlacement)=>!displays.open&&!!pilot?.nativeXRPress?.(owner,controller,ray,admitted,allowPlacement),
    nativeXRMove:(owner,ray)=>!!pilot?.nativeXRMove?.(owner,ray),
    nativeXRRelease:(owner,lost=false)=>!!pilot?.nativeXRRelease?.(owner,lost),
    nativeXRCancel:(owner=null)=>!!pilot?.nativeXRCancel?.(owner),
    nativeXROccupied:owner=>!!pilot?.nativeXROccupied?.(owner),
    nativeXRPrompt:()=>!!pilot?.nativeXRPrompt?.(),
    nativeInputHeld:key=>!!pilot?.nativeInputHeld?.(key),
    cancelNative:(key=null)=>!!pilot?.cancelNative?.(key),
    nativeWedgeAudit:camera=>pilot?.nativeWedgeAudit?.(camera)??null,
    pauseProbe(){if(isProbe(route)&&!pilot?.resetting)probeRoom.pause();},
    probeReport:()=>isProbe(route)?probeRoom.report():null,
    start(id='culture',step=0){
      if(pilot?.referenceInputAllowed?.()===false)return false;
      if(pilot?.resetting)return tell('Archiving previous run · please wait');
      request++;
      if(id==='probes')return loadProbe(typeof location==='undefined'?'03':new URL(location.href).searchParams.get('probe'));
      refreshPlan();visit(step,routes.find(r=>r.id===id)??routes[0]);},
    get active(){return !!route;},get mapOpen(){return displays.open;},
    get holding(){return holds.size>0||fingers.size>0||!!pilot?.holding||!!pilot?.resetting;},
    get nativeControls(){return isProbe(route)&&!!pilot?.active&&!pilot.resetting&&!displays.open&&!pilot.holding&&!!probeRoom?.nativeControls;},
    get pilotActive(){return !!pilot?.active;},
    get nativeWedgeActive(){return !!pilot?.nativeWedgeReport?.();},
    blocks:key=>holds.has(key)||triggers.has(key)||!!(pilot?.active&&pilot.occupied(key)),
    grip:(key,ray,epoch)=>press(key,ray,true,epoch),select:(key,ray,epoch)=>press(key,ray,false,epoch),
    drop:(key,lost,epoch)=>pilot?.referenceInputAllowed?.(epoch)===false?true:release(key,pointerAt(key),lost,epoch),pointer,command,update,end,cancel,save,
    rotate(angle,epoch){if(pilot?.referenceInputAllowed?.(epoch)===false)return true;if(pilot?.active)return pilot.rotate(angle,epoch);const hand=holds.get('mouse');if(hand)hand.yaw+=angle;return !!hand;},
    moveStation(id,delta,phase){
      if(phase==='physics'||phase==='update'||phase==='begin'){
        if(!movingOwners.has(id)){movingOwners.add(id);if(installedOwner){stale=true;if(installedSelected())pilot?.invalidateNativeWedgePlacement?.();}}
      }else{
        movingOwners.delete(id);moved.set(id,delta.clone());stale=true;
      }
      if(stations[id])stationTransform(stations[id],plan.sourceFootprints.stations[id],delta);
    },
    dispose(){closed=true;end();probeRoom?.dispose();logbook.dispose();filmRoom?.dispose();foundryRoom?.dispose();legacyFoundryRoom?.dispose();fixtures.dispose();readers.dispose();bar.remove();root.removeFromParent();disposeModel(root);}
  };
}
