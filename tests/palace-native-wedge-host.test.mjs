import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
import layout from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import approved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import views from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};
import {cupId,cupFootprint,cupView} from '../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../src/lib/crystal-palace/palace-loose-items.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {pilotLayout} from '../src/lib/crystal-palace/pilot/layout.js';
import {foundryLayout,supported,overlaps} from '../src/lib/crystal-palace/foundry/layout.js';
import {assemblyLayout} from '../src/lib/crystal-palace/assembly/layout.js';
import {nativeWedgePhaseLayout,metricWedgeRow,installedOwnerWedgeLayout,isNativeWedgeMount,INSTALLED_WEDGE_CONTROLS} from '../src/lib/crystal-palace/assembly/wedge-native-layout.js';
import {createRoutes,routePlan,installedWedgeStop,installedBondMap,drawRouteMap,pickMapStop} from '../src/lib/crystal-palace/culture/routes.js';
import {createPalacePhysics} from '../src/lib/crystal-palace/palace-physics.js';
import {getEquipmentMass} from '../src/lib/crystal-palace/equipment-masses.js';
import {initAssembly,place,operate,tick} from '../src/lib/crystal-palace/assembly/state.js';
import {makePattern,defaultDesign} from '../src/lib/crystal-palace/foundry/pattern.js';
import {inspectPhaseWedge,inspect64DWedge} from '../src/lib/crystal-palace/assembly/wedge-native-witness.js';
import {createWorkingDetail} from '../src/lib/crystal-palace/working-detail.js';
import {createNativeWedgeDetail} from '../src/lib/crystal-palace/native-wedge-host.js';
import {createNativeWedgeRoute} from '../src/lib/crystal-palace/native-wedge-route.js';
import {createCultureRoom} from '../src/lib/crystal-palace/culture/room.js';
import {resumeNativeAfterPageShow} from '../src/lib/crystal-palace/palace-startup.js';
import {createNativeDesktopViewGuard} from '../src/lib/crystal-palace/native-wedge-input-view.js';
import {createNativeWedgeXRInput} from '../src/lib/crystal-palace/native-wedge-xr-input.js';
import {createBench,restore} from '../src/lib/crystal-palace/foundry/model.js';
import * as asset from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import * as rigApi from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import * as sessionApi from '../public/equipment-prototypes/08-02/current/session.mjs';
import * as rawRecovery from '../public/equipment-prototypes/08-02/current/raw-recovery.mjs';
import * as deviceApi from '../public/equipment-prototypes/08-02/current/device.mjs';
import * as programApi from '../public/equipment-prototypes/08-02/current/program-controls.mjs';
import {assess64D} from '../public/equipment-prototypes/08-02/current/compatibility.mjs';

const room={...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}};
const plan=createApprovedPalaceLayout(room,layout,[...views,cupView,handlingView],approved);
const nav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
const native=nativeWedgePhaseLayout(plan,nav),teaching=assemblyLayout(plan,nav);
const routes=createRoutes(pilotLayout(plan),nav,foundryLayout(plan),native);
const stop=routes.find(r=>r.id==='bond').stops[3],placement=native.wedgeMount;
const row=placement.row,cos=Math.cos(row[4]),sin=Math.sin(row[4]);
const world=(u,y,v)=>new T.Vector3(row[0]+u*cos+v*sin,y,row[1]-u*sin+v*cos);
const phaseNav=navigationFromData(layout,plan.sourceFootprints,plan,native.revisedFootprints.stations);
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);

test('actual current Palace route keeps 198 other station rows, approved layout and supported metric 08-02',()=>{
  assert.equal(plan.audit.totalStations,199);
  const original=JSON.stringify(plan.revisedFootprints.stations);
  assert.equal(placement.allowed,true);
  assert.equal(placement.operator.aisleWidthM,.9);assert.equal(placement.operator.aisleDepthM,.9);
  assert.ok(placement.operator.worstReachHorizontalM<=.6);assert.equal(placement.operator.humanErgonomicsVerified,false);
  assert.deepEqual(row,metricWedgeRow);
  close(row[0],-5.591771887626027);close(row[1],-6.320887005019801);
  close(2*row[2],.68);close(2*row[3],.70);close(row[5]-row[6],.53);
  assert.equal(stop.station,'08-02');assert.equal(stop.blocked,undefined);
  close(stop.aimRange,.916);close(stop.aimHeight,1.12);close(stop.x,-4.886506404674654);
  const padded=[row[0],row[1],row[2]+.025,row[3]+.025,...row.slice(4)];
  assert.ok(supported(plan,padded));
  for(const [id,r] of Object.entries(native.revisedFootprints.stations))if(id!=='08-02'){
    assert.deepEqual(r,teaching.revisedFootprints.stations[id],id);
    assert.ok(!overlaps(padded,r),id);
  }
  assert.equal(JSON.stringify(plan.revisedFootprints.stations),original);
  const blocked=nativeWedgePhaseLayout({...plan},{...nav,floorAt:(x,z,y,radius)=>{
    const dx=x-row[0],dz=z-row[1],u=dx*cos-dz*sin,v=dx*sin+dz*cos;
    return Math.abs(u)<.7&&v>.35&&v<1.8?null:nav.floorAt(x,z,y,radius);
  }});
  assert.equal(blocked.wedgeMount.allowed,false);
  assert.match(blocked.wedgeMount.reason,/approach/);
  assert.ok(blocked.pilotBlocked.has('08-02'));
  assert.deepEqual(blocked.revisedFootprints.stations['08-03'],native.revisedFootprints.stations['08-03']);
  const historical=structuredClone(approved);
  Object.assign(historical.tables.find(r=>r.source==='08-02'),{x:9.256,z:1.8057,yaw:-1.3713});
  const historicalPlan=createApprovedPalaceLayout(room,layout,[...views,cupView,handlingView],historical);
  assert.ok(overlaps(historicalPlan.revisedFootprints.stations['08-02'],historicalPlan.revisedFootprints.stations['08-01']),
    'Retain the original approved installed envelope conflict as a historical regression');
  assert.ok(!overlaps(plan.revisedFootprints.stations['08-02'],plan.revisedFootprints.stations['08-01']),
    'The separately reviewed explicit default correction clears the prior overlap');
  assert.deepEqual(plan.tables,historicalPlan.tables);
  assert.deepEqual(Object.keys(plan.revisedFootprints.stations).filter(id=>JSON.stringify(plan.revisedFootprints.stations[id])!==JSON.stringify(historicalPlan.revisedFootprints.stations[id])),['08-02']);
  assert.equal(teaching.revisedFootprints.stations['08-02'][3],.24);
  // Clear 0.9m × 0.9m approach in the installed and transient phase collision
  // maps. Horizontal reach at legal body centers, not a headset claim.
  for(let u=-.45;u<=.451;u+=.025)for(let v=.4234;v<=1.3235;v+=.025){
    const p=world(u,0,v);
    assert.equal(nav.floorAt(p.x,p.z,0,.005),0);
    assert.equal(phaseNav.floorAt(p.x,p.z,0,.005),0);
  }
  for(const [name,u,z] of [['Work_Origin',0,.164],['Multi_Mouse',.217,.215],['Power_Rocker',-.265,.038],
    ['Loop+',-.204,.237],['SemiAuto',.201,.19],['LCD',-.184,.038]]){
    let legal;
    for(let v=.35;v<.85;v+=.005){const p=world(u,0,v);
      if(nav.floorAt(p.x,p.z,0)===0&&phaseNav.floorAt(p.x,p.z,0)===0){legal=v;break}}
    assert.ok(legal!==undefined&&legal-z<=.6,name);
  }
  for(const h of [1.16,1.64]){
    const eye=new T.Vector3(stop.x,h,stop.z),target=world(0,1.12,.164),dir=target.clone().sub(eye);
    assert.equal(nav.blocksGrab(eye,dir.clone().normalize(),dir.length()),false);
    assert.equal(phaseNav.blocksGrab(eye,dir.clone().normalize(),dir.length()),false);
  }
});

function packageAtWedge(bias=0,seed=null){
  const s=initAssembly(seed??{locations:{},wafers:{},history:[]});
  if(!seed)s.wafers.trainer.pattern=makePattern(defaultDesign(),{dx:120,dy:-40,bias,nm:200});
  assert.ok(place(s,'trainer','04-07').ok);
  assert.ok(operate(s,'door:04-07',1,[]).ok);assert.ok(operate(s,'run:04-07',1,[]).ok);tick(s,2);
  assert.ok(operate(s,'door:04-07',1,[]).ok);
  assert.ok(place(s,'pkg','08-04').ok);assert.ok(place(s,'die','chip04').ok);
  assert.ok(operate(s,'x:08-04',1,[]).ok);assert.ok(operate(s,'y:08-04',-1,[]).ok);
  assert.ok(operate(s,'run:08-04',1,[]).ok);tick(s,2);
  assert.ok(place(s,'pkg','08-02').ok);
  assert.ok(operate(s,'pad:08-02:0',1,[]).ok);assert.ok(operate(s,'net:08-02:0',1,[]).ok);
  return s;
}
test('actual Phase III package lineage, pad solids and all bias extremes fail ribbon fit without mutation',()=>{
  for(let b=-7;b<=12;b++){
    const s=packageAtWedge(b),before=JSON.stringify(s),result=inspectPhaseWedge(s);
    assert.equal(result.parent.serial,s.assembly.serial);
    assert.equal(result.parent.revision,s.assembly.rev);
    assert.deepEqual(result.openingUm,[70+b,70+b]);
    assert.deepEqual(result.pads[0].sourceCenterUm,[-280,80]);
    assert.deepEqual(result.pads[0].packageCenterUm,[-278,78]);
    assert.equal(result.terminal,'N1');assert.equal(result.orientationIndependentFailure,true);
    assert.equal(result.bondCreated,false);assert.equal(result.conductiveEdge,null);
    assert.equal(result.operationQualified,false);assert.equal(JSON.stringify(s),before);
    assert.equal(inspectPhaseWedge(s,{held:['pkg']}).parent,null);
  }
  const s=packageAtWedge();s.assembly.attach.turn=1;
  assert.equal(inspectPhaseWedge(s).parent,null);
  const dry=inspect64DWedge({serial:'64D-1',revision:14,channel:1,face:'top'},assess64D);
  assert.equal(dry.orientationIndependentFailure,true);assert.equal(dry.bondCreated,false);
  assert.equal(dry.operationQualified,false);
});
function memory(){
  const m=new Map(),writes=new Map();let refusedRead=null,refusedWrite=null;
  return {getItem(k){if(k===refusedRead)throw Error('storage read unavailable');return m.get(k)??null;},
    setItem(k,v){if(k===refusedWrite)throw Error('quota');m.set(k,v);writes.set(k,(writes.get(k)??0)+1);},
    refuseRead:key=>{refusedRead=key;},refuseWrite:key=>{refusedWrite=key;},writes:key=>writes.get(key)??0,
    key:i=>[...m.keys()][i]??null,get length(){return m.size;}};
}
function editorLocks(){
  let active=false,nextGate=null;
  return {async request(_key,_options,callback){
    if(nextGate){
      const gate=nextGate;nextGate=null;gate.enter();
      await gate.opened;
    }
    if(active)return callback(null);
    active=true;try{return await callback({});}finally{active=false;}
  },delayNext(){
    let enter,allow;
    const entered=new Promise(resolve=>{enter=resolve;}),opened=new Promise(resolve=>{allow=resolve;});
    nextGate={enter,opened};
    return {entered,allow};
  }};
}
function rayTo(handle,kind,node,near=false){
  const model=handle.group,object=model.getObjectByName(node),bounds=new T.Box3().setFromObject(object,true);
  const center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3());
  const eye=near?world(0,1.35,.60):new T.Vector3(stop.x,1.64,stop.z);
  for(const u of [0,-.35,.35,-.49,.49])for(const v of [0,-.35,.35,-.49,.49])for(const w of [0,-.35,.35]){
    const target=center.clone().add(new T.Vector3(u*extent.x,v*extent.y,w*extent.z));
    const ray=new T.Raycaster(eye,target.sub(eye).normalize(),.001,4);
    if(handle.rig.pick(ray)?.type===kind)return ray;
  }
  assert.fail('No actual named '+kind+' surface reached from the metric route view');
}
test('single native asset in the host working-detail scene, physical rays own holds, dry carrier and lease are safe',async t=>{
  const html=await readFile(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
  const originalFetch=globalThis.fetch;let sourceLoads=0;
  globalThis.fetch=async url=>{
    if(String(url)==='/equipment-prototypes/08-02/'){sourceLoads++;return new Response(html);}
    throw Error('Unexpected additional asset request '+url);
  };
  t.after(()=>{globalThis.fetch=originalFetch;});
  const storage=memory(),locks=editorLocks(),scene=new T.Scene();
  const proxy=new T.Group();proxy.name='Owner installed overview 08-02';scene.add(proxy);
  const frame=new T.Group(),installed=plan.revisedFootprints.stations['08-02'];
  frame.matrixAutoUpdate=false;frame.matrix.makeRotationY(installed[4]).setPosition(installed[0],installed[6],installed[1]);
  frame.userData={equipmentLabel:'08-02',equipmentBasis:new T.Matrix4().toArray(),
    equipmentLocalBounds:[-.34,0,-.35,.34,.53,.35]};
  scene.add(frame);
  const targets={portFrame:id=>id==='08-02'?frame:null,coverInstrument(id,value){if(id==='08-02')proxy.visible=!value;}};
  let time=0,disposed=0;
  const detail=createWorkingDetail({scene,targets,loader:new GLTFLoader(),
    disposeModel(group){disposed++;group.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});},
    base:new URL('https://example.test/models/'),nativeWedgeFactory:args=>createNativeWedgeDetail({...args,T,storage,locks,now:()=>time,modules:{asset,rig:rigApi,session:sessionApi,raw:rawRecovery,device:deviceApi,program:programApi}})});
  t.after(()=>detail.dispose());
  const first=Symbol('bond-route'),mounted=await detail.claimNative('08-02',first,{mode:'coupon',placement});
  assert.equal(mounted.ok,true);assert.equal(mounted.readonly,false);
  const h=mounted.handle;
  assert.equal(sourceLoads,1);assert.equal(proxy.visible,false);assert.equal(h.anchor.visible,true);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
  assert.equal(h.group.getWorldScale(new T.Vector3()).distanceTo(new T.Vector3(1,1,1))<1e-8,true);
  close(h.rig.parts.origin.getWorldPosition(new T.Vector3()).distanceTo(world(0,1.055,.164)),0);
  assert.equal((await detail.claimNative('08-02',Symbol('second'),{mode:'coupon',placement})).ok,false);
  assert.throws(()=>h.setLive(),/native root/);
  function advance(ms){time+=ms;h.advance(time);}
  const power=rayTo(h,'power','Power_Rocker');
  assert.equal(h.press(first,'desktop',power),true);assert.equal(h.report().setup.power,true);
  assert.equal(h.action(first,{type:'mount'}).ok,true);
  assert.equal(h.action(first,{type:'aim',index:0}).ok,true);advance(600);
  let semi=rayTo(h,'gesture','Semi_Auto_Trigger');
  assert.equal(h.press(first,'left-controller',semi),true);assert.equal(h.holding,'left-controller');
  assert.equal(h.release(first,'right-controller'),false);
  assert.equal(h.press(first,'right-controller',semi),true);assert.equal(h.holding,'left-controller');
  advance(600);assert.equal(h.release(first,'left-controller',{lost:true}),true);
  assert.equal(h.report().revision,0);assert.equal(h.report().setup.phase,'reset');
  assert.equal(h.report().operations.length,0);advance(600);
  // e98 progressive Manual Z is tied to an actual held input. Demand=1
  // followed by tracking loss must never create a subsequent auto contact.
  const modeRay=rayTo(h,'manualMode','Key_MANUAL');
  assert.equal(h.press(first,'desktop',modeRay),true);
  assert.equal(h.report().setup.panel.mode,'manual');
  const manual=rayTo(h,'manualZ','Manual_Z_Trigger');
  assert.equal(h.press(first,'desktop',manual),true);
  assert.equal(h.holding,'desktop');
  const demandRay=value=>{
    const point=h.rig.manualDragTarget(manual,value);
    return new T.Raycaster(manual.ray.origin.clone(),point.sub(manual.ray.origin).normalize(),.001,4);
  };
  assert.equal(h.move(first,'desktop',demandRay(.5)),true);advance(600);
  assert.equal(h.move(first,'desktop',demandRay(1)),true);
  // Streaming/LOD may run before route eligibility changes. It must never
  // advance a held Manual Z demand independently of the actual controller.
  time+=600;detail.update(time,world(0,1.64,1.10),true);
  assert.equal(h.report().setup.phase,'manualApproach1');
  assert.equal(h.report().revision,0);
  assert.equal(h.release(first,'desktop',{lost:true}),true);advance(600);
  assert.equal(h.report().revision,0);assert.equal(h.report().setup.phase,'reset');
  assert.equal(h.report().operations.length,0);
  assert.equal(h.press(first,'desktop',modeRay),true);advance(600);
  assert.equal(h.report().setup.panel.mode,'semi');

  // A complete ordinary inert coupon uses the actual named Semi Auto input
  // and typed durable reducer; first release never increments revision.
  assert.equal(h.action(first,{type:'aim',index:0}).ok,true);advance(600);
  semi=rayTo(h,'gesture','Semi_Auto_Trigger');
  assert.equal(h.press(first,'desktop',semi),true);advance(600);
  assert.equal(h.release(first,'desktop'),true);
  assert.equal(h.report().revision,0);assert.equal(h.report().setup.phase,'loop');advance(600);
  assert.equal(h.action(first,{type:'aim',index:1}).ok,true);advance(600);
  semi=rayTo(h,'gesture','Semi_Auto_Trigger');
  assert.equal(h.press(first,'optical-pinch',semi),true);
  assert.equal(h.holding,null);assert.equal(h.release(first,'optical-pinch'),false);
  assert.equal(h.report().setup.phase,'loop');
  assert.equal(h.press(first,'desktop',semi),true);advance(600);
  assert.equal(h.release(first,'desktop'),true);
  assert.equal(h.report().revision,1);assert.equal(h.report().operations.length,1);
  assert.deepEqual(h.report().programWitnesses.map(w=>[w.first.channel,w.second.channel]),[[1,2]]);
  assert.ok(h.report().programWitnesses.every(w=>w.first.calibrated===false&&w.second.calibrated===false));
  assert.ok(h.report().events.filter(e=>e.action==='release'&&e.ok).every(e=>e.payload.recordProgram===true));
  const saved=storage.getItem(sessionApi.STORAGE_KEY);
  assert.equal(JSON.parse(saved).revision,1);

  // Leaving a route or selecting its legacy comparator never adds a root
  // or releases the hidden old overview away from the metric operating seat.
  detail.update(time+5000,new T.Vector3(99,0,99),true,false,false);
  assert.equal(h.anchor.visible,false);assert.equal(proxy.visible,false);
  assert.equal(detail.releaseNative('08-02',first),true);assert.equal(proxy.visible,true);
  const s=packageAtWedge(12),before=JSON.stringify(s),dryOwner=Symbol('actual-carrier');
  const dry=await detail.claimNative('08-02',dryOwner,{mode:'phase-dry',placement,bench:()=>s});
  assert.equal(dry.ok,true);assert.equal(dry.readonly,false);assert.equal(dry.handle,h);assert.equal(h.report().orientationIndependentFailure,true);
  assert.equal(h.report().parent.serial,s.assembly.serial);
  const dryMesh=h.rig.parts.origin.getObjectByName('08-02 · actual die-pad dry witness, no qualified bond');
  assert.equal(dryMesh.children.length,4);
  const dryBounds=new T.Box3().setFromObject(dryMesh,true).getSize(new T.Vector3());
  assert.ok(dryBounds.length()<.002,'actual scale, no 50× teaching insert');
  semi=rayTo(h,'gesture','Semi_Auto_Trigger');
  assert.equal(h.press(dryOwner,'desktop',semi),true);assert.equal(h.holding,null);
  assert.equal(h.report().bondCreated,false);assert.equal(JSON.stringify(s),before);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),saved);
  detail.replace('08-02',true);
  assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);assert.equal(proxy.visible,false);
  detail.replace('08-02',false);
  // Invalid retained UTF-16 units must be recoverable without replacing them
  // with a neutral 'saved' coupon. The host imports the station's exact codec.
  await new Promise(resolve=>setTimeout(resolve,0));
  const invalid='corrupt'+String.fromCharCode(0xd800)+'text';
  storage.setItem(sessionApi.STORAGE_KEY,invalid);
  const recoveryOwner=Symbol('retained recovery');
  const recovery=await detail.claimNative('08-02',recoveryOwner,{mode:'coupon',placement});
  assert.equal(recovery.ok,true);assert.equal(recovery.readonly,true);
  assert.equal(h.report().recoveryBlocked,true);assert.equal(h.report().raw,invalid);
  const file=h.encodeRecovery();
  assert.equal(file.name,'08-02-retained-raw.utf16le.bin');
  const codeUnits=[];for(let i=0;i<file.bytes.length;i+=2)codeUnits.push(file.bytes[i]|file.bytes[i+1]<<8);
  assert.equal(String.fromCharCode(...codeUnits),invalid);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),invalid);
  assert.ok(detail.releaseNative('08-02',recoveryOwner));
  assert.equal(sourceLoads,1);
  // A new model root may arrive while our retired own request is still
  // pending. It waits for request settlement, not a fixed timeout or a
  // separate tab's lease. The stale callback must release and not mutate.
  storage.setItem(sessionApi.STORAGE_KEY,saved);
  const gate=locks.delayNext(),departing=Symbol('withdrawn pending claim');
  const departed=detail.claimNative('08-02',departing,{mode:'coupon',placement});
  await gate.entered;
  assert.ok(detail.releaseNative('08-02',departing));
  assert.ok(detail.selectLegacy08(true));assert.ok(detail.selectLegacy08(false));
  const returning=Symbol('return after comparator eviction');
  const restored=detail.claimNative('08-02',returning,{mode:'coupon',placement});
  gate.allow();
  assert.equal((await departed).ok,false);
  const newClaim=await restored;
  assert.equal(newClaim.ok,true);assert.equal(newClaim.readonly,false);
  assert.notEqual(newClaim.handle,h);assert.equal(newClaim.handle.report().revision,1);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),saved);
  assert.equal(sourceLoads,2);assert.ok(detail.releaseNative('08-02',returning));
  detail.dispose();assert.equal(disposed,2);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,0);
});

async function routeFixture(t,actual,roomNav=nav,archiveRun,graphicsAvailable=()=>true,profile=null,observe=null){
  const html=await readFile(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async url=>{
    if(String(url)==='/equipment-prototypes/08-02/')return new Response(html);
    throw Error('unexpected extra asset '+url);
  };
  t.after(()=>globalThis.fetch=originalFetch);
  const noop=()=>{},ctx=new Proxy({},{get:(_,p)=>p==='createLinearGradient'?()=>({addColorStop:noop}):p==='measureText'?s=>({width:s.length*10}):
    p==='fillText'&&observe?.drawText?(...args)=>observe.drawText.push(args):noop});
  const element=tag=>({getContext:()=>ctx,remove:noop,querySelector:()=>({}),addEventListener:noop,setAttribute:noop,
    ...(tag==='a'&&observe?.downloads?{click(){observe.downloads.push(this.download);URL.revokeObjectURL(this.href);throw Error('Node fixture does not perform a browser download');}}:{})});
  const storage=memory(),locks=editorLocks();
  const loc=profile?{href:'https://example.test/simulations/crystal-palace/?route=bond&stop=4&wedgePlacement='+profile}:null;
  const globals={document:{createElement:element},localStorage:storage,...(loc?{location:loc,history:{state:null,replaceState(_s,_t,url){loc.href=String(url);}}}:{})};
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,name,old):delete globalThis[name]);
  }
  const raw=JSON.stringify(actual);assert.ok(restore(JSON.parse(raw)));
  storage.setItem('palace.foundry.1',raw);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1.5,.04,80),stage={classList:{add:noop,remove:noop},append:noop};
  const proxy=new T.Group();proxy.name='Installed owner proxy';scene.add(proxy);
  const frame=new T.Group();const installed=plan.revisedFootprints.stations['08-02'];
  frame.matrixAutoUpdate=false;frame.matrix.makeRotationY(installed[4]).setPosition(installed[0],installed[6],installed[1]);
  frame.userData={equipmentLabel:'08-02',equipmentBasis:new T.Matrix4().toArray(),equipmentLocalBounds:[-.34,0,-.35,.34,.53,.35]};
  if(profile==='installed'){
    const bytes=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url)),glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    const source=glb.nodes.find(n=>n.extras?.equipmentId==='08-02').extras;
    frame.userData=structuredClone(source);
    const [x,y,z,a]=plan.defaultPoses['08-02'];frame.matrix.makeRotationY(a).setPosition(x,y,z);
  }
  scene.add(frame);
  let time=0,feet=roomNav.spawn??{x:0,y:0,z:0,yaw:0},note='',xr=false,eyeHeight=1.64;
  const targets={portFrame:id=>id==='08-02'?frame:null,coverInstrument(id,value){if(id==='08-02')proxy.visible=!value;}};
  const detail=createWorkingDetail({scene,targets,loader:new GLTFLoader(),disposeModel:noop,base:new URL('https://example.test/models/'),
    ...(observe?.machine08?{sourceNominalQA:true}:{}),nativeWedgeFactory:args=>createNativeWedgeDetail({...args,T,storage,locks,now:()=>time,graphicsAvailable,...(observe?.roster?{sourceRosterScene:scene}:{}),...(observe?.machine08?{sourceNominalQA:true}:{}),modules:{asset,rig:rigApi,session:sessionApi,raw:rawRecovery,device:deviceApi,program:programApi}})});
  const covered=new Set();
  const cover=(id,on)=>{on?covered.add(id):covered.delete(id);detail.replace(id,on);};
  const manager=createNativeWedgeRoute({getDetail:()=>detail,cover,announce:s=>note=s,blocked:(...args)=>roomNav.blocksGrab(...args)});
  const room=createCultureRoom({scene,plan,nav:roomNav,layout,stage,canvas:element(),cover,nativeWedge:manager,
    announce:s=>note=s,disposeModel:noop,onRoute:noop,archiveRun,
    go(p){feet=p;camera.position.set(p.x,eyeHeight,p.z);camera.rotation.set(Math.atan2(p.aimHeight-eyeHeight,p.aimRange),p.yaw,0,'YXZ');camera.updateMatrixWorld();},
    view:()=>({xr,feet,eye:camera.position,yaw:feet.yaw,direction:camera.getWorldDirection(new T.Vector3())})});
  t.after(()=>{room.dispose();detail.dispose();});
  function step(n=1){for(let i=0;i<n;i++){time+=33;detail.update(time,camera.position,true);room.update(.033,true,[]);scene.updateMatrixWorld(true);}}
  async function ready(){for(let i=0;i<250;i++){step();if(manager.ready&&room.nativeWedgeAudit(camera)?.ready)return;await new Promise(r=>setTimeout(r,10));}assert.fail('Native stop did not mount: '+note);}
  return {room,detail,scene,manager,camera,storage,locks,proxy,step,ready,noop,frame,covered,note:()=>note,
    setXR(value){xr=value;},setEyeHeight(value){eyeHeight=value;},advanceClock(ms){time+=ms;}};
}
test('actual CultureRoom/workbench stop4 uses native seat, selected dry receipt and isolated comparator on route travel',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  const {room,detail,scene,manager,camera,storage,locks,proxy,step,ready}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  let audit=room.nativeWedgeAudit(camera);
  assert.equal(audit.custody.mode,'phase-dry');assert.equal(audit.custody.dryWitness.parent.serial,actual.assembly.serial);
  assert.equal(audit.custody.dryWitness.parent.revision,actual.assembly.rev);
  assert.equal(audit.custody.dryWitness.pads.length,4);
  assert.equal(scene.getObjectByName('08-02 · operator fixture'),undefined,'No legacy wedge built into canonical route');
  assert.equal(proxy.visible,false);
  // A BFCache-capable page must release its logical station editor, then
  // re-read the current session on restore rather than keeping a live lease.
  manager.suspendNavigation();assert.equal(manager.suspended,true);
  assert.equal(manager.ready,false);assert.equal(proxy.visible,false);
  await new Promise(resolve=>setTimeout(resolve,0));
  const another=await sessionApi.acquireEditorLease(locks);
  assert.ok(another.held(),'another editor can acquire while page is cached');
  manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02').readonly,true);
  assert.equal(manager.canLiftCarrier().ok,false);
  another.release();
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(detail.get('08-02').readonly,true,'No automatic promotion for a genuine competing editor');
  manager.suspendNavigation();manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02').readonly,false);
  const controls=manager.panel('Metric 4523D').controls;
  controls.find(c=>c.key==='wedge-pad-0').run();controls.find(c=>c.key==='wedge-terminal-0').run();step(3);
  audit=room.nativeWedgeAudit(camera);
  assert.equal(audit.custody.dryWitness.selectedPad,'P1');
  assert.equal(audit.custody.dryWitness.terminal,'N1');
  assert.ok(audit.controls.semi,'actual seated view must see the physical trigger');
  const ndc=new T.Vector2(audit.controls.semi[0]*2-1,1-audit.controls.semi[1]*2);
  const physical=new T.Raycaster();physical.setFromCamera(ndc,camera);
  const e={pointerId:1,clientX:100,clientY:100};
  assert.ok(room.pointer('down',e,physical),'Actual native trigger dispatch in routed pointer path');
  room.pointer('up',e,physical);step(4);
  assert.equal(manager.report().dryWitness.bondCreated,false);
  room.save();let saved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(saved.assembly.rev,actual.assembly.rev);assert.deepEqual(saved.assembly.bonds,actual.assembly.bonds);
  // Bidirectional routed physical transfer, not merely a seeded seat.
  const clickName=name=>{
    const object=scene.getObjectByName(name);assert.ok(object,name);
    const position=object.getWorldPosition(new T.Vector3()).project(camera);
    assert.ok(Math.max(Math.abs(position.x),Math.abs(position.y))<1,name+' in view');
    const handleRay=new T.Raycaster();handleRay.setFromCamera(position,camera);
    assert.ok(room.pointer('down',e,handleRay),name+' actual routed pick');
    room.pointer('up',e,handleRay);step(5);
  };
  clickName('Metric transfer grip · pkg');assert.equal(room.holding,true);
  assert.equal(manager.report().dryWitness.parent,null);
  room.command('next');step(5);
  assert.equal(room.nativeWedgeAudit(camera),null,'No control active while away from stop 4');
  assert.equal(room.holding,true);
  clickName('Socket · 08-03');assert.equal(room.holding,false);
  room.save();saved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(saved.locations.pkg,'08-03');assert.equal(saved.assembly.serial,actual.assembly.serial);
  assert.equal(saved.assembly.rev,actual.assembly.rev);assert.deepEqual(saved.assembly.bonds,actual.assembly.bonds);
  clickName('Grip · pkg');assert.equal(room.holding,true);
  room.command('back');step(5);await ready();assert.equal(room.holding,true);
  clickName('Socket · 08-02');assert.equal(room.holding,false);
  room.save();saved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(saved.locations.pkg,'08-02');assert.equal(saved.assembly.serial,actual.assembly.serial);
  assert.equal(saved.assembly.rev,actual.assembly.rev);assert.deepEqual(saved.assembly.bonds,actual.assembly.bonds);
  assert.equal(manager.report().dryWitness.parent.serial,actual.assembly.serial);
  assert.ok(saved.history.some(event=>event.op==='seat'&&event.id==='pkg'&&event.from==='08-02'&&event.slot==='08-03'));
  assert.ok(saved.history.some(event=>event.op==='seat'&&event.id==='pkg'&&event.from==='08-03'&&event.slot==='08-02'));
  const canonicalBefore=JSON.stringify(saved.assembly);
  room.command('wedgeComparator');step(5);room.save();
  assert.equal(manager.active,false);assert.equal(room.nativeWedgeAudit(camera),null);
  const legacy=scene.getObjectByName('08-02 · operator fixture');
  assert.ok(legacy,'Legacy fixture constructed only in the explicit separate comparator');
  assert.ok(storage.getItem('palace.foundry.wedge-legacy.1'));
  saved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(JSON.stringify(saved.assembly),canonicalBefore);
  room.command('wedgeComparator');await ready();
  assert.equal(manager.report().dryWitness.parent.serial,actual.assembly.serial);
  assert.equal(manager.report().dryWitness.parent.revision,actual.assembly.rev);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
  // Immediate comparator return must reacquire its retired own lease without
  // falsely becoming a competing read-only editor or dropping the real carrier.
  assert.equal(detail.get('08-02').readonly,false);assert.equal(manager.canLiftCarrier().ok,true);
  clickName('Metric transfer grip · pkg');assert.equal(room.holding,true);
  room.command('next');step(5);clickName('Socket · 08-03');assert.equal(room.holding,false);
  room.save();saved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(saved.locations.pkg,'08-03');assert.equal(JSON.stringify(saved.assembly),canonicalBefore);
  room.end();assert.equal(manager.active,false);assert.equal(proxy.visible,true);
});
test('settled second native Manual Z contact honors current tracking, lost wrist and backing off before rendering a contact',async t=>{
  // A separately replay-valid Phase III run starts with its carrier parked
  // away from this station so that the independent coupon may be seated.
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,proxy,ready,noop,setXR,advanceClock}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  assert.equal(manager.report().mode,'coupon');
  const h=detail.get('08-02'),owner=h.owner;
  const controller=new T.Group();controller.visible=true;
  const line=new T.Group();line.material={color:{setHex:noop}};
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  assert.ok(h.press(owner,controller,rayTo(h,'power','Power_Rocker')));
  assert.ok(h.action(owner,{type:'mount'}).ok);
  assert.ok(h.press(owner,controller,rayTo(h,'manualMode','Key_MANUAL')));
  const contactCount=()=>h.report().events.filter(e=>e.action==='manualContact').length;
  function full(){
    const ray=rayTo(h,'manualZ','Manual_Z_Trigger');assert.ok(h.press(owner,controller,ray));
    const target=h.rig.manualDragTarget(ray,1);
    const demandRay=new T.Raycaster(ray.ray.origin.clone(),target.sub(ray.ray.origin).normalize(),.001,4);
    assert.ok(h.move(owner,controller,demandRay));assert.equal(h.report().setup.manualDemand,1);
    return ray;
  }
  function secondReady(){
    controller.visible=true;advance(800);
    assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(700);
    full();advance(800);assert.equal(h.report().setup.phase,'manualContact1');
    assert.ok(h.release(owner,controller));advance(700);assert.equal(h.report().setup.phase,'loop');
    assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(700);
    const second=full();assert.equal(h.report().setup.phase,'manualApproach2');
    return second;
  }
  function noLateSecond(before,phase='reset'){
    assert.equal(h.report().revision,0);assert.equal(h.report().operations.length,0);
    assert.equal(h.report().setup.phase,phase);
    assert.equal(contactCount(),before,'the lost or backed-off frame may not attempt another contact');
  }
  function tracked(source,handSpace){
    return [{controller,line,aiming:false,source,handSpace}];
  }
  function pointAt(ray,demand){
    const target=h.rig.manualDragTarget(ray,demand),dir=target.sub(ray.ray.origin).normalize();
    controller.position.copy(ray.ray.origin);controller.lookAt(controller.position.clone().sub(dir));
    controller.updateMatrixWorld(true);
  }
  // Adversarial: the second contact would be ready on precisely this next
  // physical frame. Loss must be processed before any progressive descent.
  let second=secondReady(),before=contactCount();pointAt(second,1);
  controller.visible=false;setXR(true);advanceClock(1000);room.update(.033,true,tracked({}));
  noLateSecond(before);
  // A controller that is visible but whose optical wrist is not tracked is
  // equally invalid, even if an old ray still points at full demand.
  second=secondReady();before=contactCount();pointAt(second,1);
  const wrist={visible:false},tip={visible:true},handSpace={visible:true,joints:{wrist,'index-finger-tip':tip}};
  advanceClock(1000);room.update(.033,true,tracked({hand:new Map()},handSpace));
  noLateSecond(before);
  // A missing controller input-source record is a loss, not a stale
  // still-held request. The whole controller may disappear from this frame.
  second=secondReady();before=contactCount();pointAt(second,1);
  advanceClock(1000);room.update(.033,true,[]);
  noLateSecond(before);
  // Losing the fingertip independently of an otherwise-tracked wrist also
  // invalidates the optical input which originally requested the cycle.
  second=secondReady();before=contactCount();pointAt(second,1);
  wrist.visible=true;tip.visible=false;
  advanceClock(1000);room.update(.033,true,tracked({hand:new Map()},handSpace));
  noLateSecond(before);
  // A valid current ray backing off from full pressure must update its
  // demand before the otherwise-ready second contact can run.
  second=secondReady();before=contactCount();pointAt(second,.5);
  advanceClock(1000);room.update(.033,true,tracked({}));
  noLateSecond(before,'manualApproach2');
  assert.ok(h.report().setup.manualDemand<1&&h.report().setup.manualDemand>=0);
  h.cancel(controller);advance(800);
  // The same rig and tracked source can intentionally finish an independent
  // coupon when both contacts really are requested. This is model evidence,
  // not a physical bond or a claim of measured neural-device functionality.
  second=secondReady();before=contactCount();pointAt(second,1);
  advanceClock(1000);room.update(.033,true,tracked({}));
  assert.equal(h.report().revision,1);assert.equal(h.report().operations.length,1);
  assert.equal(contactCount(),before+1);
  assert.deepEqual(h.report().programWitnesses.map(w=>[w.first.channel,w.second.channel]),[[1,2]]);
  assert.ok(h.report().programWitnesses.every(w=>w.first.calibrated===false&&w.second.calibrated===false));
  assert.ok(h.report().events.filter(e=>e.action==='manualContact'&&e.ok).every(e=>e.payload.recordProgram===true));
  h.release(owner,controller);advance(800);setXR(false);
  room.end();assert.equal(manager.active,false);assert.equal(proxy.visible,true);
});

test('released same desktop cycle survives only visible routed setup focus, while held or unrelated blur cancels',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,ready,advanceClock,step,storage}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  assert.ok(h.press(owner,'mouse',rayTo(h,'power','Power_Rocker')));
  assert.ok(h.action(owner,{type:'mount'}).ok);
  const focusCanvas={};
  // DOM-relatedTarget fixture exercises the exact policy used by Palace
  // resetInput. Browser verification independently uses real button clicks.
  function button({inside=true,visible=true,recognized=true,disabled=false}={}){
    return {inside,disabled,closest(query){
      if(query==='[hidden]')return visible?null:this;
      return recognized?this:null;
    },getClientRects:()=>visible?[{}]:[],ownerDocument:{defaultView:{getComputedStyle:()=>({visibility:visible?'visible':'hidden'})}}};
  }
  const external=button({inside:false}),unrelated=button({recognized:false}),hidden=button({visible:false}),disabled=button({disabled:true});
  const controls=button(),panel=button();
  const stage={contains:node=>!!node.inside};
  function blur(to,event={type:'blur',target:focusCanvas}){
    const preserved=manager.preserveSetupFocus({...event,relatedTarget:to},focusCanvas,stage);
    if(!preserved)room.cancelNative();
    return preserved;
  }
  function first({release=true}={}){
    advance(800);assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(700);
    assert.ok(h.press(owner,'mouse',rayTo(h,'gesture','Semi_Auto_Trigger')));
    assert.equal(h.report().setup.phase,'search1');advance(800);
    if(release){assert.ok(h.release(owner,'mouse'));advance(700);assert.equal(h.report().setup.phase,'loop');}
    assert.equal(h.report().revision,0);assert.equal(h.report().operations.length,0);
  }
  function reset(){
    assert.equal(h.report().setup.phase,'reset');assert.equal(h.report().revision,0);assert.equal(h.report().operations.length,0);
  }
  first({release:false});assert.equal(blur(controls),false);reset();
  assert.equal(h.release(owner,'mouse'),false);
  for(const target of [external,unrelated,hidden,disabled]){
    first();assert.equal(blur(target),false);reset();
  }
  // Leaving a valid setup control for unrelated/outside/null/disabled
  // same-window DOM must cancel even though the canvas itself is not blurred.
  const chained=(from,to)=>blur(to,{type:'focusout',target:from});
  assert.equal(manager.setupFocusSource(controls,stage),true);
  assert.equal(manager.setupFocusSource(external,stage),false);
  for(const target of [external,unrelated,null,hidden,disabled]){
    first();assert.equal(blur(controls),true);
    assert.equal(chained(controls,target),false);reset();
  }
  first();assert.equal(blur(controls,{type:'blur',target:{}}),false);reset();
  first();assert.equal(blur(controls,{type:'visibilitychange',target:focusCanvas}),false);reset();
  // The actual context-loss callback invokes this same native cancellation.
  // Interrupt a physically held, partial second search; retain the first
  // accepted contact event but never create the pending conductive edge.
  first();
  assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(700);
  assert.ok(h.press(owner,'mouse',rayTo(h,'gesture','Semi_Auto_Trigger')));
  assert.equal(h.report().setup.phase,'search2');advance(100);
  assert.equal(h.poseWitness().releaseReady,false);
  const beforeContextLoss=h.report().events;
  assert.ok(beforeContextLoss.some(e=>e.action==='release'&&e.ok&&e.phaseAfter==='loop'));
  assert.ok(room.cancelNative());reset();
  assert.deepEqual(h.report().events.slice(0,beforeContextLoss.length),beforeContextLoss);
  assert.equal(h.report().events.at(-1).action,'cancel');assert.equal(h.release(owner,'mouse'),false);
  first();
  const beforeReplan=storage.getItem(sessionApi.STORAGE_KEY);
  function equivalentSettlement(id){
    const [x,y,z,a]=plan.defaultPoses[id]??[0,0,0,0];
    room.moveStation(id,new T.Matrix4().makeRotationY(a).setPosition(x,y,z),'release');
    step();
    assert.equal(h.owner,owner);assert.equal(h.anchor.visible,true);assert.equal(h.readonly,false);
  }
  equivalentSettlement('12-05');
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),beforeReplan,'Unchanged plan cannot cancel or rewrite a released loop');
  assert.equal(h.cycleOwner,'mouse');assert.equal(h.holding,null);
  assert.equal(blur(controls),true);assert.equal(chained(controls,panel),true);
  assert.equal(chained(panel,focusCanvas),true); // supported Close
  assert.equal(blur(panel),true);
  assert.equal(h.cycleOwner,'mouse');assert.equal(h.report().setup.phase,'loop');
  const align=manager.panel('Metric 4523D').controls.find(c=>c.key==='wedge-aim-b');
  assert.ok(align);align.run();advance(700);
  assert.equal(h.report().events.at(-1).action,'aim');
  assert.equal(h.report().events.at(-1).payload.index,1);
  assert.ok(h.press(owner,'other-hand',rayTo(h,'gesture','Semi_Auto_Trigger')));
  assert.equal(h.holding,null);assert.equal(h.cycleOwner,'mouse');assert.equal(h.report().setup.phase,'loop');
  assert.ok(h.press(owner,'mouse',rayTo(h,'gesture','Semi_Auto_Trigger')));
  assert.equal(h.report().setup.phase,'search2');
  // Pointerdown can reserve the second contact before the DOM refocuses
  // the same canvas. That focus gain is not lost pointer capture.
  assert.equal(chained(panel,focusCanvas),true);
  assert.equal(h.poseWitness().holding,'mouse');assert.equal(h.poseWitness().cycleOwner,'mouse');
  assert.equal(h.poseWitness().releaseReady,false);advance(800);
  assert.equal(h.poseWitness().releaseReady,true);
  assert.ok(h.release(owner,'mouse'));advance(700);
  assert.equal(h.report().setup.phase,'reset');assert.equal(h.report().revision,1);assert.equal(h.report().operations.length,1);
  const accepted=h.report(),acceptedBytes=storage.getItem(sessionApi.STORAGE_KEY);
  equivalentSettlement('15-12');
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),acceptedBytes,'Equivalent certificate cannot rewrite accepted history');
  room.cancelNative(); // an already parked accepted operation is retained
  assert.deepEqual(h.report().operations,accepted.operations);
  assert.equal(h.report().revision,accepted.revision);
  room.end();
});

test('actual native gross and rotary control rays move only the coupon holder; collision, loss and dry carrier remain honest',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,camera,storage,step,ready,advanceClock}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const screenRay=key=>{
    const p=room.nativeWedgeAudit(camera)?.controls?.[key];
    assert.ok(p,'Actual routed '+key+' surface must be selectable');
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;
  };
  const targetRay=(ray,target)=>new T.Raycaster(ray.ray.origin.clone(),target.clone().sub(ray.ray.origin).normalize(),.001,4);
  const event={pointerId:1,clientX:100,clientY:100},dragEvent={...event,clientX:130,clientY:115};
  const routePress=ray=>assert.ok(room.pointer('down',event,ray),'Physical input owns the actual routed ray');
  const routeMove=ray=>assert.ok(room.pointer('move',dragEvent,ray),'Move follows the reserved actual ray');
  const routeUp=ray=>assert.ok(room.pointer('up',dragEvent,ray),'Release routed reservation');
  assert.ok(h.press(owner,'mouse',rayTo(h,'power','Power_Rocker')));
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(700);
  const holder=h.rig.parts.holder,gross=h.rig.parts.gross,stage=h.rig.parts.stage,origin=h.rig.parts.origin;
  const base=gross.position.clone(),stage0=stage.position.clone(),holder0=holder.quaternion.clone();
  const origin0=origin.getWorldPosition(new T.Vector3());
  let ray=screenRay('gross');
  const moveTarget=h.rig.grossDragTarget(ray,h.report().setup.grossOffset,[5000,0]);assert.ok(moveTarget);
  const targetNdc=moveTarget.clone().project(camera),qaTarget=room.nativeWedgeAudit(camera).dragTargets.grossPlus5;
  assert.ok(qaTarget);close(qaTarget[0],(targetNdc.x+1)/2,1e-6);close(qaTarget[1],(1-targetNdc.y)/2,1e-6);
  const moveRay=targetRay(ray,moveTarget);
  routePress(ray);assert.equal(h.poseWitness().holding,'mouse');
  assert.ok(manager.press('other-controller',ray,[]));assert.equal(manager.move('other-controller',moveRay),false);
  routeMove(moveRay);
  assert.deepEqual(h.report().setup.grossOffset,[5000,0]);
  assert.deepEqual(h.report().setup.offset,[0,0]);assert.equal(h.report().revision,0);
  // Tracked loss parks only the physical drag; already accepted typed
  // coarse displacement is not undone or turned into a bond.
  assert.ok(room.pointer('cancel',dragEvent,moveRay));advance(1000);
  assert.equal(h.poseWitness().holding,null);
  assert.deepEqual(h.report().setup.grossOffset,[5000,0]);assert.equal(h.report().revision,0);
  close(gross.position.x-base.x,.005,1e-7);close(gross.position.z-base.z,0,1e-7);
  assert.ok(stage.position.distanceTo(stage0)<1e-7);
  const moved=origin.getWorldPosition(new T.Vector3()).sub(origin0);
  close(moved.length(),.005,1e-7);close(moved.x,.005*Math.cos(row[4]),1e-7);close(moved.z,-.005*Math.sin(row[4]),1e-7);
  assert.equal(JSON.parse(storage.getItem(sessionApi.STORAGE_KEY)).setup.grossOffset[0],5000);
  // An actual held movement toward an authored captive screw is refused by
  // the exact conservative sweep; no target or geometry changes.
  ray=screenRay('gross');
  const blocked=h.rig.grossDragTarget(ray,h.report().setup.grossOffset,[35000,21000]);assert.ok(blocked);
  routePress(ray);const blockedRay=targetRay(ray,blocked);routeMove(blockedRay);
  const refusedEvents=h.report().events.length;
  // A settled, identical blocked ray can remain held over many real
  // workbench updates; it must not burn the run journal's reserve or log cap.
  for(let i=0;i<50;i++){routeMove(blockedRay);step(1);}
  assert.equal(h.report().events.length,refusedEvents);
  assert.deepEqual(h.report().setup.grossOffset,[5000,0]);
  // A genuinely different blocked target is independently evaluated, not
  // suppressed merely because the previous demand was refused.
  const otherBlocked=h.rig.grossDragTarget(ray,h.report().setup.grossOffset,[36000,21000]);
  assert.ok(otherBlocked);const otherBlockedRay=targetRay(ray,otherBlocked);
  routeMove(otherBlockedRay);assert.equal(h.report().events.length,refusedEvents+1);
  routeUp(otherBlockedRay);advance(1000);
  assert.deepEqual(h.report().setup.grossOffset,[5000,0]);assert.equal(h.report().events.at(-1).action,'grossJog');
  assert.equal(h.report().events.at(-1).ok,false);assert.match(h.notice,/captive table screw/);
  close(gross.position.x-base.x,.005,1e-7);close(gross.position.z-base.z,0,1e-7);
  // Actual-backed rotary collar grip, not an unrelated invisible hit plate.
  ray=screenRay('collar');const rotateTarget=h.rig.rotateDragTarget(ray,h.report().setup.turnDeg,35);assert.ok(rotateTarget);
  const collarNdc=rotateTarget.clone().project(camera),qaCollar=room.nativeWedgeAudit(camera).dragTargets.collarPlus35;
  assert.ok(qaCollar);close(qaCollar[0],(collarNdc.x+1)/2,1e-6);close(qaCollar[1],(1-collarNdc.y)/2,1e-6);
  const rotateRay=targetRay(ray,rotateTarget);routePress(ray);routeMove(rotateRay);routeUp(rotateRay);advance(1000);
  assert.equal(h.report().setup.turnDeg,125);assert.deepEqual(h.report().setup.grossOffset,[5000,0]);
  assert.deepEqual(h.report().setup.offset,[0,0]);close(holder.quaternion.angleTo(holder0),35*Math.PI/180,.00006);
  assert.equal(h.report().revision,0);assert.equal(h.report().operations.length,0);
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(1000);
  assert.equal(h.report().setup.mounted,false);assert.equal(manager.canSeatCarrier().ok,false);
  assert.equal(h.poseWitness().neutralHolder,false);
  const pickNamed=name=>{
    const object=scene.getObjectByName(name);assert.ok(object,name);
    const projected=object.getWorldPosition(new T.Vector3()).project(camera);
    const ray=new T.Raycaster();ray.setFromCamera(projected,camera);
    assert.ok(room.pointer('down',event,ray),name);room.pointer('up',event,ray);step(5);
  };
  room.command('next');step(5);pickNamed('Grip · pkg');assert.equal(room.holding,true);
  room.command('back');step(5);await ready();
  // Cannot seat a real carrier by silently moving it to a displaced coupon
  // holder. Explicit dry mode restores its independent neutral registration.
  assert.equal(manager.canSeatCarrier().ok,false);
  room.command('wedgeMode');await ready();
  assert.equal(manager.mode,'phase-dry');assert.equal(room.holding,true);
  assert.equal(detail.get('08-02'),h);assert.equal(h.poseWitness().neutralHolder,true);
  close(gross.position.distanceTo(base),0);close(holder.quaternion.angleTo(holder0),0);
  pickNamed('Socket · 08-02');assert.equal(room.holding,false);
  const saved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(saved.locations.pkg,'08-02');assert.equal(saved.assembly.serial,actual.assembly.serial);
  assert.equal(saved.assembly.rev,actual.assembly.rev);assert.deepEqual(saved.assembly.bonds,actual.assembly.bonds);
  const dryBefore=JSON.stringify(h.report()),dryOrigin=origin.getWorldPosition(new T.Vector3());
  assert.deepEqual(room.nativeWedgeAudit(camera).dragTargets,{},'No dry carrier motion target is advertised');
  // The raw native-only projection can be geometrically valid yet sit
  // behind the real nearer transfer grip. The actual QA route must never
  // advertise that ray as the gross surface.
  const rawGross=manager.projected(camera,[]).controls.gross;
  const safeGross=room.nativeWedgeAudit(camera).controls.gross;
  assert.ok(rawGross&&safeGross);assert.notDeepEqual(safeGross,rawGross);
  const rawRay=new T.Raycaster();rawRay.setFromCamera(new T.Vector2(rawGross[0]*2-1,1-rawGross[1]*2),camera);
  const grip=scene.getObjectByName('Metric transfer grip · pkg'),gripHit=rawRay.intersectObject(grip,false)[0],nativeHit=manager.pick(rawRay);
  assert.ok(gripHit&&nativeHit&&gripHit.distance<nativeHit.distance,'Real transfer grip wins over raw native-only ray');
  for(const [i,key] of ['gross','collar'].entries()){
    ray=screenRay(key);routePress(ray);room.pointer('up',event,ray);advance(1000);
    assert.deepEqual(h.poseWitness().dryMotionRefusal,{count:i+1,action:key==='gross'?'grossDrag':'rotateDrag'});
    assert.equal(h.poseWitness().holding,null);assert.equal(room.holding,false);
    assert.match(h.notice,/Gross and rotary motion are not qualified/);
    close(origin.getWorldPosition(new T.Vector3()).distanceTo(dryOrigin),0);
  }
  assert.equal(JSON.stringify(h.report()),dryBefore);assert.equal(h.report().bondCreated,false);
  room.end();
});

test('native gross acquisition restores exact historically settled pose across same-root competing editor without an unrecorded sweep',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,ready,storage,locks}=await routeFixture(t,actual);
  const fixture=JSON.parse(await readFile(new URL('./fixtures/equipment-08-02-gross-restore-v2.json',import.meta.url),'utf8'));
  const a=sessionApi.restoreSession(fixture.A),b=sessionApi.restoreSession(fixture.B);
  storage.setItem(sessionApi.STORAGE_KEY,JSON.stringify(sessionApi.snapshotSession(a)));
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),gross=h.rig.parts.gross,stage=h.rig.parts.stage,holder=h.rig.parts.holder;
  assert.equal(h.report().sampleId,'gross-restore-A');assert.deepEqual(h.report().setup.grossOffset,[50000,-30000]);
  const neutralGross=gross.position.clone().sub(new T.Vector3(.05,0,.03));
  const neutralStage=stage.position.clone(),neutralHolder=holder.quaternion.clone();
  manager.suspendNavigation();
  await new Promise(resolve=>setTimeout(resolve,0));
  const external=await sessionApi.acquireEditorLease(locks);assert.ok(external.held());
  const journal=sessionApi.createSessionStore(storage,sessionApi.STORAGE_KEY,external.held);
  assert.equal(sessionApi.snapshotSession(journal.initial).sampleId,fixture.A.sampleId);
  assert.ok(journal.replace(journal.initial,b).ok);
  // Observe the *atomic* parked rebind itself, before any later scene tick
  // can conceal interpolation from A or neutral through an invalid sweep.
  const original=h.rig.restoreParkedPose,observed=[];
  h.rig.restoreParkedPose=(state,time)=>{
    original(state,time);
    observed.push({sampleId:state.assembly.input.sampleId,gross:gross.position.clone(),stage:stage.position.clone(),holder:holder.quaternion.clone(),ready:h.rig.stagePoseReady(state)});
  };
  manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02'),h);assert.equal(h.readonly,true);
  assert.equal(h.report().sampleId,'gross-restore-B');assert.equal(observed.length,1);
  const actualB=observed[0];
  assert.equal(actualB.sampleId,fixture.B.sampleId);assert.equal(actualB.ready,true);
  close(actualB.gross.distanceTo(neutralGross.clone().add(new T.Vector3(.01,0,-.044))),0,1e-8);
  close(actualB.stage.distanceTo(neutralStage.clone().add(new T.Vector3(.0012,0,.003))),0,1e-8);
  close(actualB.holder.angleTo(neutralHolder),Math.PI/4,1e-8);
  assert.equal(manager.canSeatCarrier().ok,false);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
  external.release();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(h.readonly,true);
  manager.suspendNavigation();manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02'),h);assert.equal(h.readonly,false);
  assert.equal(h.report().sampleId,'gross-restore-B');assert.equal(observed.at(-1).ready,true);
  assert.deepEqual(h.report().setup.grossOffset,[10000,44000]);assert.equal(h.report().setup.turnDeg,135);
  room.end();
});

test('graphics interruption withdraws a pending native remount and releases its editor without mutating accepted history',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,ready,storage,locks,advanceClock,camera}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  assert.ok(h.press(owner,'mouse',rayTo(h,'power','Power_Rocker')));
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(700);
  for(const index of [0,1]){
    assert.ok(h.action(owner,{type:'aim',index}).ok);advance(700);
    assert.ok(h.press(owner,'mouse',rayTo(h,'gesture','Semi_Auto_Trigger')));advance(800);
    assert.ok(h.release(owner,'mouse'));advance(700);
  }
  assert.equal(h.report().revision,1);
  const accepted=storage.getItem(sessionApi.STORAGE_KEY);assert.equal(JSON.parse(accepted).revision,1);
  manager.suspendNavigation();await new Promise(resolve=>setTimeout(resolve,0));
  const gate=locks.delayNext();
  manager.resumeNavigation();await gate.entered;
  // Same APIs and order as the real webglcontextlost handler. The context
  // fails before the delayed local lease callback arrives. Its document is
  // interrupted; no update may reactivate it merely because the lock settles.
  room.cancelNative();manager.suspendNavigation();
  detail.update(0,camera.position,false);
  assert.equal(manager.suspended,true);assert.equal(manager.ready,false);
  gate.allow();await new Promise(resolve=>setTimeout(resolve,0));
  const competing=await sessionApi.acquireEditorLease(locks);
  assert.ok(competing.held(),'Another editor can acquire after graphics interruption');
  t.after(()=>competing.release());
  assert.equal(resumeNativeAfterPageShow({persisted:true},true,()=>manager.resumeNavigation()),false);
  assert.equal(manager.suspended,true);assert.equal(manager.ready,false);
  assert.equal(detail.get('08-02'),h);assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);
  room.update(.033,false,[]);detail.update(500,camera.position,false);
  assert.equal(manager.ready,false);assert.equal(manager.report(),null);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),accepted,'The late callback cannot mutate the prior accepted bond');
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').filter(node=>node.visible).length,0);
  room.end();
});

test('actual startup equipment-physics settlements keep a certified equivalent dry station continuously mounted; real obstruction withdraws it',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  const roomNav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
  const {room,detail,scene,manager,camera,storage,proxy,step,ready}=await routeFixture(t,actual,roomNav);
  // Production machines-grab extras and scene traversal order, actual masses,
  // source/revised footprints, and the fixed physics engine. Registration
  // itself can wake a few previously registered supporting bodies; the
  // animation emits genuine settlements after readiness, without a hand.
  const b=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
  const glb=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  const bounds=new Map(),moved=new Map(),settled=[];
  const physics=createPalacePhysics({layout,defaultPoses:plan.defaultPoses,
    footprints:{...plan.sourceFootprints,benches:[...plan.sourceFootprints.benches,...plan.extensions]},
    onPose:(id,delta,done)=>{
      roomNav.setStationPose(id,bounds.get(id),delta,done?'release':'physics');
      room.moveStation(id,delta,done?'release':'physics');
      if(done){moved.set(id,delta.clone());settled.push(id);}
    }});
  t.after(()=>physics.dispose());
  function register(i){
    const n=glb.nodes[i],data=n.extras,id=data?.equipmentId,box=data?.equipmentBounds;
    if(id&&box&&!bounds.has(id)){
      bounds.set(id,box);
      const mass=getEquipmentMass(id);
      if(mass){
        const [x,y,z,a]=plan.defaultPoses[id]??[0,0,0,0];
        physics.register(id,box,mass.kg,mass.anchored);
        const delta=new T.Matrix4().makeRotationY(a).setPosition(x,y,z);
        if(!delta.equals(new T.Matrix4()))physics.setPose(id,delta);
      }
    }
    for(const child of n.children??[])register(child);
  }
  for(const i of glb.scenes[glb.scene??0].nodes)register(i);
  assert.equal(bounds.size,199);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner,initial=manager.report();
  assert.equal(initial.mode,'phase-dry');
  const initialRaw=JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly);
  for(let i=0;i<120;i++){
    const before=settled.length;physics.update(1/60);
    if(settled.length===before)continue;
    const next=nativeWedgePhaseLayout(routePlan(plan,moved),roomNav).wedgeMount;
    assert.deepEqual(next,placement,'A remote real settlement left the complete local certificate unchanged');
    assert.notEqual(next,placement);
    step();
    assert.equal(manager.ready,true,'The holder must not disappear for a redundant recertification');
    assert.equal(h.owner,owner);assert.equal(h.anchor.visible,true);assert.equal(h.readonly,false);
    assert.equal(proxy.visible,false);assert.equal(room.nativeWedgeAudit(camera)?.ready,true);
    assert.equal(manager.report().dryWitness.parent.serial,initial.dryWitness.parent.serial);
    assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
  }
  assert.deepEqual(settled,['12-05','15-12','15-13','07-12','15-14']);
  // Move a real neighboring footprint into the working seat: unlike the
  // prior settlements, this must withdraw the certified metric ownership.
  const id='12-05',src=plan.sourceFootprints.stations[id];
  const obstruction=new T.Matrix4().makeTranslation(row[0]-src[0],row[6]-src[6],row[1]-src[1]);
  roomNav.setStationPose(id,bounds.get(id),obstruction,'release');room.moveStation(id,obstruction,'release');
  step();
  assert.equal(manager.ready,false);assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);
  assert.equal(proxy.visible,false);assert.equal(room.nativeWedgeAudit(camera),null);
  room.save();assert.equal(JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly),initialRaw);
  const back=moved.get(id);
  roomNav.setStationPose(id,bounds.get(id),back,'release');room.moveStation(id,back,'release');
  step();await ready();
  assert.notEqual(h.owner,owner);assert.equal(h.readonly,false);
  assert.equal(manager.report().dryWitness.parent.serial,initial.dryWitness.parent.serial);
  room.end();
});

test('equivalent authenticated pending claim keeps its owner; changed valid and forged certificates cannot reuse it',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  const {room,detail,manager,storage,proxy,locks,step,ready}=await routeFixture(t,actual);
  const gate=locks.delayNext();
  room.start('bond',3);await gate.entered;
  const h=detail.get('08-02'),pending=h.owner;
  assert.ok(pending);assert.equal(manager.ready,false);
  const [x,y,z,a]=plan.defaultPoses['12-05']??[0,0,0,0];
  room.moveStation('12-05',new T.Matrix4().makeRotationY(a).setPosition(x,y,z),'release');
  step();
  assert.equal(h.owner,pending,'Same certified placement must not retire the in-flight editor');
  gate.allow();await ready();
  assert.equal(h.owner,pending);assert.equal(h.readonly,false);
  const before=JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly);
  // A currently authenticated identical certificate updates the live source,
  // not the meter geometry or editor. Then a still-safe but genuinely changed
  // 15mm reach certificate must revalidate with a new owner rather than
  // silently considering it identical.
  let held=[];
  const source={bench:()=>actual,held:()=>held};
  const equivalent=nativeWedgePhaseLayout({...plan},nav).wedgeMount;
  manager.configure(equivalent,source);step();
  assert.equal(h.owner,pending);
  held=['pkg'];step();assert.equal(manager.report().dryWitness.parent,null,'New live custody context is consulted');
  held=[];step();assert.equal(manager.report().dryWitness.parent.serial,actual.assembly.serial);
  const changed=nativeWedgePhaseLayout({...plan},{...nav,floorAt:(x,z,y,radius)=>{
    const dx=x-row[0],dz=z-row[1],u=dx*cos-dz*sin,v=dx*sin+dz*cos;
    return Math.abs(u-.217)<.009&&radius===.23&&v<.64?null:nav.floorAt(x,z,y,radius);
  }}).wedgeMount;
  assert.equal(changed.allowed,true);assert.deepEqual(changed.row,placement.row);
  assert.ok(changed.operator.reachHorizontalM[1]>placement.operator.reachHorizontalM[1]);
  manager.configure(changed,source);
  assert.notEqual(h.owner,pending);assert.equal(manager.ready,false);
  await ready();const revalidated=h.owner;
  assert.ok(revalidated);assert.notEqual(revalidated,pending);assert.equal(h.readonly,false);
  // Even byte-identical-looking data without the certified constructor's
  // identity is not permission to retain or reacquire a physical station.
  const forged=JSON.parse(JSON.stringify(changed));
  assert.deepEqual(forged,changed);
  manager.configure(forged,source);step(2);
  assert.equal(manager.ready,false);assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);assert.equal(proxy.visible,false);
  manager.configure(changed,source);await ready();
  assert.notEqual(h.owner,revalidated);assert.equal(h.readonly,false);
  room.save();assert.equal(JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly),before);
  assert.equal(manager.report().dryWitness.bondCreated,false);
  room.end();
});

test('native optical knob rays, source obstruction, mechanical lifter and exact parked replay share the existing scene owner',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,camera,storage,locks,step,ready}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner;
  const at=p=>{const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;};
  const e={pointerId:1,clientX:100,clientY:100},m={...e,clientY:180};
  const snapshot=()=>h.report();
  const optical=()=>manager.report().accessories;
  const q=()=>room.nativeWedgeAudit(camera);
  const click=key=>{
    const p=q().controls[key];assert.ok(p,key+' actual route surface');
    assert.ok(room.pointer('down',e,at(p)),key);
    room.pointer('up',e,at(p));step(3);
  };
  const panel=(key,dir=1)=>{
    const item=manager.panel('Metric 4523D').controls.find(c=>c.key===key);assert.ok(item,key);item.run(dir);step(3);
  };
  click('power');panel('wedge-seat');step(25);
  const tilt0=h.rig.optics.pivot.quaternion.clone();
  const lever0=h.rig.parts.lifter.quaternion.clone();
  // The real route projection is constrained by its nearest physical hit;
  // the exact down/drag/up path never calls the reducer from the test.
  let audit=q(),start=at(audit.controls.focusLeft),target=at(audit.opticalDragTargets.focusLeftPlus4);
  assert.equal(h.rig.pick(start).control,'focusLeft');
  assert.ok(room.pointer('down',e,start));assert.equal(h.holding,'mouse');
  const raw0=storage.getItem(sessionApi.STORAGE_KEY);
  assert.ok(h.press(owner,'other-tracked-source',start));assert.equal(h.holding,'mouse');
  assert.equal(h.move(owner,'other-tracked-source',target),false);
  assert.equal(h.release(owner,'other-tracked-source'),false);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw0);
  assert.ok(room.pointer('move',m,target));step(2);
  assert.equal(snapshot().setup.optics.focusTick,4);
  close(h.rig.optics.carrier.position.y,.002,1e-8);
  const acceptedFocus=storage.getItem(sessionApi.STORAGE_KEY);
  assert.ok(room.cancelNative('mouse'));assert.equal(h.holding,null);
  assert.equal(room.pointer('move',m,start),true);step(3);room.pointer('up',e,start);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),acceptedFocus,'Loss retains the last durable optical adjustment, never reprojects it');
  audit=q();start=at(audit.controls.zoomLeft);target=at(audit.opticalDragTargets.zoomLeftPlus4);
  assert.equal(h.rig.pick(start).control,'zoomLeft');
  assert.ok(room.pointer('down',e,start));assert.ok(room.pointer('move',m,target));step(2);
  assert.equal(snapshot().setup.optics.zoomTick,4);
  room.pointer('up',m,target);step(3);assert.equal(h.holding,null);
  // Actual typed pivot lock and clearance: unchanged state on locked or
  // authored-geometry rejection, actual source rotation when accepted.
  assert.equal(h.action(owner,{type:'scopeSet',field:'pitchDeg',value:1}).ok,false);
  assert.equal(snapshot().setup.optics.pitchDeg,0);
  panel('wedge-scope-lock');panel('wedge-scope-pitch');panel('wedge-scope-yaw',-1);panel('wedge-scope-lock');
  assert.deepEqual(snapshot().setup.optics,{focusTick:4,zoomTick:4,pitchDeg:1,yawDeg:-1,pivotLocked:true});
  assert.ok(h.rig.optics.pivot.quaternion.angleTo(tilt0)>.01);
  const rendered=q().pose.renderedAccessories;
  close(rendered.focusCarriageMm,2);close(rendered.pitchDeg,1);close(rendered.yawDeg,-1);
  for(const key of ['focusLeft','focusRight'])close(rendered.knobTurnDeg[key],60);
  for(const key of ['zoomLeft','zoomRight'])close(rendered.knobTurnDeg[key],54);
  assert.equal(h.poseWitness().renderedAccessories,undefined,'Additional geometry measurement is opt-in QA only');
  // The physically visible ocular is a read-only objective-axis observation.
  // At neutral/direct authored geometry obstruction is truthful; no image
  // or calibration is inferred from GUI magnification.
  click('ocularLeft');const observed=optical().observation;
  assert.equal(observed.schema,'bts.ks4523d-objective-geometry.v1');
  assert.equal(observed.toolProtected,false);
  assert.ok(Number.isFinite(observed.focusErrorMm)&&observed.fieldDiameterMm>0);
  assert.match(observed.model,/no calibrated optical image/);
  assert.equal(snapshot().operations.length,0);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
  // Restore the neutral direct-axis alignment with source typed settings.
  panel('wedge-scope-lock');panel('wedge-scope-pitch',-1);panel('wedge-scope-yaw');panel('wedge-scope-lock');
  assert.equal(optical().observation,null);
  panel('wedge-scope-inspect');
  assert.equal(optical().observation.viewObstructed,true);
  assert.ok(optical().observation.firstOpaqueSurface);
  assert.match(manager.notice,/central ray obstructed by/);
  click('toolLifter');assert.equal(snapshot().setup.toolLifted,true);assert.equal(optical().observation,null);
  assert.equal(h.poseWitness().headReady,false);
  assert.equal(h.action(owner,{type:'scopeSet',field:'focusTick',value:5}).ok,false,'In-flight tool lift cannot change optics');
  step(30);assert.ok(h.poseWitness().headReady);assert.ok(h.poseWitness().toolProtected);
  close(h.rig.mechanism.actualH,.015,12e-6);
  assert.ok(h.rig.parts.lifter.quaternion.angleTo(lever0)>.2);
  close(q().pose.renderedAccessories.headHeightMm,15,.012);
  close(q().pose.renderedAccessories.lifterLeverTurnDeg,12,.03);
  click('semi');assert.equal(h.holding,null);assert.match(h.notice,/Lower the manual Tool Lifter/);
  click('mode');click('manual');assert.equal(h.holding,null);assert.match(h.notice,/Lower the manual Tool Lifter/);
  click('mode');assert.equal(snapshot().revision,0);assert.equal(snapshot().operations.length,0);
  // The station owns accepted settings and actual articulated parked pose;
  // re-acquisition updates the same root with no invented transit.
  const accepted=snapshot(),acceptedBytes=storage.getItem(sessionApi.STORAGE_KEY);
  manager.suspendNavigation();manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02'),h);
  assert.notEqual(h.owner,owner);assert.deepEqual(h.report(),accepted);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),acceptedBytes);assert.equal(optical().observation,null);
  assert.equal(h.poseWitness().toolProtected,true);close(h.rig.mechanism.actualH,.015,12e-6);
  close(h.rig.optics.carrier.position.y,.002,1e-8);
  const savedOptics={...h.report().setup.optics};
  // Read-only geometry inspection is allowed on the exact visible parked
  // save, not a mutation or a way to take a different tab's editor.
  manager.suspendNavigation();await new Promise(resolve=>setTimeout(resolve,0));
  const competitor=await sessionApi.acquireEditorLease(locks);assert.ok(competitor.held());
  manager.resumeNavigation();await ready();assert.equal(h.readonly,true);
  click('ocularLeft');assert.ok(optical().observation);assert.equal(optical().observation.toolProtected,true);
  click('toolLifter');assert.equal(h.report().setup.toolLifted,true);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),acceptedBytes);
  competitor.release();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(h.readonly,true);
  manager.suspendNavigation();manager.resumeNavigation();await ready();assert.equal(h.readonly,false);
  assert.equal(optical().observation,null);
  click('toolLifter');step(30);
  assert.equal(h.poseWitness().toolProtected,false);close(h.rig.mechanism.actualH,.0066,12e-6);
  assert.deepEqual(h.report().setup.optics,savedOptics);
  assert.equal(h.report().revision,0);
  // A pending first contact owns its released loop. Optical controls and
  // the manual lifter must not be combined with that unfinished cycle.
  panel('wedge-aim-a');step(25);
  const currentOwner=h.owner,semiRay=rayTo(h,'gesture','Semi_Auto_Trigger');
  assert.ok(h.press(currentOwner,'mouse',semiRay));step(25);
  assert.ok(h.release(currentOwner,'mouse'));step(25);
  assert.equal(h.report().setup.phase,'loop');assert.equal(h.cycleOwner,'mouse');
  assert.equal(h.action(currentOwner,{type:'scopeSet',field:'focusTick',value:5}).ok,false);
  assert.equal(h.action(currentOwner,{type:'toolLifter'}).ok,false);
  assert.equal(h.report().setup.phase,'loop');assert.deepEqual(h.report().setup.optics,savedOptics);
  assert.equal(h.report().revision,0);
  room.cancelNative();room.end();
});

test('actual dry carrier accessory settings and geometric witness stay local, never change its identity or coupon journal',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  const {room,detail,scene,manager,camera,storage,step,ready}=await routeFixture(t,actual);
  const historical=sessionApi.createSession();const oldBytes=JSON.stringify(sessionApi.snapshotSession(historical));
  storage.setItem(sessionApi.STORAGE_KEY,oldBytes);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),e={pointerId:1,clientX:100,clientY:100},m={...e,clientY:170};
  const canonical=JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly);
  const initial=manager.report().dryWitness;
  const at=p=>{const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;};
  const q=()=>room.nativeWedgeAudit(camera);
  const click=key=>{const p=q().controls[key];assert.ok(p,key);assert.ok(room.pointer('down',e,at(p)));room.pointer('up',e,at(p));step(4);};
  const panel=(key,dir=1)=>{const item=manager.panel('Metric 4523D').controls.find(c=>c.key===key);assert.ok(item,key);item.run(dir);step(3);};
  assert.deepEqual(q().dragTargets,{},'No phase-dry coarse or rotary command target');
  let audit=q(),start=at(audit.controls.focusRight),target=at(audit.opticalDragTargets.focusRightPlus4);
  assert.ok(room.pointer('down',e,start));assert.equal(h.holding,'mouse');
  assert.ok(room.pointer('move',m,target));room.pointer('up',m,target);step(3);
  assert.equal(manager.report().accessories.settings.focusTick,4);
  panel('wedge-zoom');panel('wedge-scope-lock');panel('wedge-scope-yaw');panel('wedge-scope-lock');
  click('toolLifter');step(30);assert.equal(h.poseWitness().toolProtected,true);
  assert.equal(h.poseWitness().neutralHolder,true);
  assert.equal(manager.canLiftCarrier().ok,true);
  click('ocularRight');
  const witness=manager.report();
  assert.match(witness.accessories.custody,/Local dry inspection settings only/);
  assert.equal(witness.accessories.observation.toolProtected,true);
  assert.ok(Number.isFinite(witness.accessories.observation.axialDistanceMm));
  assert.deepEqual(witness.dryWitness,initial);
  const saved=JSON.parse(new TextDecoder().decode(manager.exportFile().bytes));
  assert.deepEqual(saved.accessories,witness.accessories);
  const owner=h.owner;
  for(const key of ['semi','gross','collar','manual','mouse']){
    click(key);assert.equal(h.holding,null);
  }
  assert.equal(h.action(owner,{type:'grossJog',step:[1000,0]}).ok,false);
  assert.equal(h.action(owner,{type:'rotate',value:125}).ok,false);
  assert.equal(h.action(owner,{type:'aim',index:0}).ok,false);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),oldBytes);
  room.save();assert.equal(JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly),canonical);
  assert.equal(manager.report().dryWitness.bondCreated,false);
  assert.equal(manager.report().dryWitness.conductiveEdge,null);
  // Lifting this actual carrier clears the now stale inspection receipt,
  // without reparenting or inventing an independent coupon specimen.
  const grip=scene.getObjectByName('Metric transfer grip · pkg');assert.ok(grip);
  const point=grip.getWorldPosition(new T.Vector3()).project(camera),ray=new T.Raycaster();ray.setFromCamera(point,camera);
  assert.ok(room.pointer('down',e,ray));room.pointer('up',e,ray);step(4);
  assert.equal(room.holding,true);assert.equal(manager.report().dryWitness.parent,null);
  assert.equal(manager.report().accessories.observation,null);
  assert.equal(h.action(owner,{type:'toolLifter'}).ok,false,'Actual held carrier must be parked before moving accessories');
  room.command('next');step(4);
  const slot=scene.getObjectByName('Socket · 08-03');assert.ok(slot);
  const destination=slot.getWorldPosition(new T.Vector3()).project(camera),drop=new T.Raycaster();drop.setFromCamera(destination,camera);
  assert.ok(room.pointer('down',e,drop));room.pointer('up',e,drop);step(4);assert.equal(room.holding,false);
  room.save();const moved=restore(JSON.parse(storage.getItem('palace.foundry.1')));
  assert.equal(moved.locations.pkg,'08-03');assert.equal(JSON.stringify(moved.assembly),canonical);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),oldBytes);
  room.end();
});

test('actual native desktop view guard cancels an otherwise settled second Manual Z contact before any reprojected demand or edge',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,camera,ready,advanceClock}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  assert.ok(h.press(owner,'mouse',rayTo(h,'power','Power_Rocker')));
  assert.ok(h.action(owner,{type:'mount'}).ok);
  assert.ok(h.press(owner,'mouse',rayTo(h,'manualMode','Key_MANUAL')));
  function full(){
    const ray=rayTo(h,'manualZ','Manual_Z_Trigger');
    assert.ok(h.press(owner,'mouse',ray));
    const point=h.rig.manualDragTarget(ray,1),demand=new T.Raycaster(ray.ray.origin.clone(),point.sub(ray.ray.origin).normalize(),.001,4);
    assert.ok(h.move(owner,'mouse',demand));assert.equal(h.report().setup.manualDemand,1);
    return demand;
  }
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(700);full();advance(800);
  assert.equal(h.report().setup.phase,'manualContact1');
  assert.ok(h.release(owner,'mouse'));advance(700);
  assert.equal(h.report().setup.phase,'loop');
  assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(700);
  const demand=full();assert.equal(h.report().setup.phase,'manualApproach2');
  const contacts=h.report().events.filter(e=>e.action==='manualContact').length;
  let rect={left:30,top:70,width:1033,height:566};
  const canvas={width:1033,height:566,getBoundingClientRect:()=>rect};
  let lock=false;
  const guard=createNativeDesktopViewGuard({canvas,camera,locked:()=>lock,
    held:()=>room.nativeInputHeld('mouse'),cancel:()=>room.cancelNative('mouse')});
  assert.equal(guard.begin(),true);assert.equal(guard.validate(),true);
  // The captured world plane must not be reinterpreted by a new view.
  // The held second contact would settle on this frame if not withdrawn.
  camera.zoom=1.2;camera.updateProjectionMatrix();advanceClock(1000);
  // Even a repeated acquisition attempt while the same demand is held
  // must validate the prior view rather than replace it.
  assert.equal(guard.begin(),false);assert.equal(h.holding,null);
  assert.equal(h.move(owner,'mouse',demand),false);
  room.update(.033,true,[]);manager.refresh();
  assert.equal(h.report().revision,0);assert.equal(h.report().operations.length,0);
  assert.equal(h.report().setup.phase,'reset');
  assert.equal(h.report().events.filter(e=>e.action==='manualContact').length,contacts);
  assert.equal(h.report().events.at(-1).action,'cancel');
  // A genuinely new physical hold after parking/no-hold receives its
  // own current view, without restoring or completing the canceled edge.
  const history=h.report().events;
  assert.equal(guard.validate(),true);advance(800);
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(700);
  assert.ok(h.press(owner,'mouse',rayTo(h,'manualZ','Manual_Z_Trigger')));
  assert.equal(guard.begin(),true);assert.equal(guard.validate(),true);
  assert.ok(h.release(owner,'mouse'));assert.equal(guard.validate(),true);
  assert.equal(h.report().revision,0);assert.deepEqual(h.report().events.slice(0,history.length),history);
  room.end();
});

test('native capture basis rejects changed camera, CSS rect, buffer, pointer lock or invalid dimensions but ignores no active hold',()=>{
  const camera=new T.PerspectiveCamera(66,1.5,.04,80);
  let rect={left:30,top:70,width:1033,height:566},locked=false,held=false,canceled=0;
  const canvas={width:1033,height:566,getBoundingClientRect:()=>rect};
  const guard=createNativeDesktopViewGuard({canvas,camera,locked:()=>locked,held:()=>held,cancel:()=>{held=false;canceled++;}});
  assert.equal(guard.validate(),true);assert.equal(canceled,0);
  const reset=()=>{held=false;assert.equal(guard.validate(),true);
    camera.position.set(0,0,0);camera.rotation.set(0,0,0);camera.zoom=1;camera.updateProjectionMatrix();
    rect={left:30,top:70,width:1033,height:566};canvas.width=1033;canvas.height=566;locked=false;held=true;assert.ok(guard.begin());};
  for(const mutate of [()=>{camera.position.x=.01;},()=>{camera.rotation.y=.1;},()=>{camera.zoom=1.1;camera.updateProjectionMatrix();},
    ()=>{rect={...rect,left:31};},()=>{rect={...rect,top:71};},()=>{rect={...rect,width:1034};},()=>{rect={...rect,height:567};},
    ()=>{canvas.width=1034;},()=>{canvas.height=567;},()=>{locked=true;},()=>{rect={...rect,width:0};}]){
    reset();assert.equal(guard.validate(),true);const before=canceled;mutate();
    assert.equal(guard.validate(),false);assert.equal(canceled,before+1);assert.equal(held,false);
    assert.equal(guard.validate(),true);assert.equal(canceled,before+1);
  }
  reset();assert.equal(guard.begin(),true,'Repeat down with the same basis does not change ownership');
  camera.zoom=1.2;camera.updateProjectionMatrix();assert.equal(guard.begin(),false,'Repeated down may not recapture a changed basis');
  assert.equal(held,false);assert.equal(guard.validate(),true);
  held=true;assert.equal(guard.begin(),true);assert.equal(guard.validate(),true);
  reset();guard.clear();assert.equal(guard.validate(),false,'No acquired basis must not permit a held ray');
  reset();guard.interrupt();assert.equal(held,false);
  held=true;rect={...rect,width:0};assert.equal(guard.begin(),false);assert.equal(held,false);
});

test('actual native tracked optical ray loses ownership before another demand, and source accessory extremes stay within the metric support footprint',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,camera,storage,step,ready,noop,setXR}=await routeFixture(t,actual);
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner,q=room.nativeWedgeAudit(camera);
  const at=p=>{const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;};
  const start=at(q.controls.focusLeft),target=at(q.opticalDragTargets.focusLeftPlus4);
  const drag=h.rig.optics.beginTurn('focusLeft',start,{optics:h.report().setup.optics});
  assert.ok(drag);
  const controller=new T.Group(),line=new T.Group();controller.visible=true;line.material={color:{setHex:noop}};
  function orient(ray){controller.position.copy(ray.ray.origin);controller.lookAt(controller.position.clone().sub(ray.ray.direction));controller.updateMatrixWorld(true);}
  orient(start);
  assert.ok(room.select(controller,start));assert.equal(h.holding,controller);
  setXR(true);orient(target);
  room.update(.033,true,[{controller,line,source:{},aiming:false}]);
  assert.equal(h.report().setup.optics.focusTick,4);
  const accepted=storage.getItem(sessionApi.STORAGE_KEY);
  const next=h.rig.optics.turnTarget(drag,6);
  const newRay=new T.Raycaster(start.ray.origin.clone(),next.sub(start.ray.origin).normalize(),.001,4);
  orient(newRay);
  const handSpace={visible:true,joints:{wrist:{visible:false},'index-finger-tip':{visible:true}}};
  // Actual current tracked source loses its wrist before another angular
  // target is submitted; the accepted earlier optical movement survives.
  room.update(.033,true,[{controller,line,source:{hand:new Map()},handSpace,aiming:false}]);
  assert.equal(h.holding,null);assert.equal(h.report().setup.optics.focusTick,4);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),accepted);
  assert.equal(h.move(owner,controller,newRay),false);
  setXR(false);
  // Conservative source extreme: focus +6mm, pitch/yaw ±3°, mechanical
  // head raised. Check actual visible vertex envelope in the rigid anchor
  // frame (no world-AABB enlargement from route yaw; no mesh rescaling).
  assert.ok(h.action(owner,{type:'scopeSet',field:'focusTick',value:12}).ok);
  assert.ok(h.action(owner,{type:'scopeLock'}).ok);
  assert.ok(h.action(owner,{type:'scopeSet',field:'pitchDeg',value:3}).ok);
  assert.ok(h.action(owner,{type:'scopeSet',field:'yawDeg',value:3}).ok);
  assert.ok(h.action(owner,{type:'toolLifter'}).ok);step(32);
  const footprint=()=>{
    scene.updateMatrixWorld(true);
    const box=new T.Box3(),inverse=h.anchor.matrixWorld.clone().invert(),p=new T.Vector3();
    h.group.traverseVisible(o=>{
      if(!o.isMesh||![].concat(o.material).some(m=>m?.visible!==false))return;
      const a=o.geometry?.attributes?.position;if(!a)return;
      const matrix=inverse.clone().multiply(o.matrixWorld);
      for(let i=0;i<a.count;i++)box.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(matrix));
    });
    assert.ok(Number.isFinite(box.max.y)&&box.min.x>=-.34001&&box.max.x<=.34001&&box.min.z>=-.35001&&box.max.z<=.35001,
      JSON.stringify({min:box.min.toArray(),max:box.max.toArray()}));
    return box;
  };
  footprint();
  assert.ok(h.action(owner,{type:'scopeSet',field:'yawDeg',value:-3}).ok);footprint();
  assert.ok(h.action(owner,{type:'scopeSet',field:'pitchDeg',value:-3}).ok);
  assert.ok(h.action(owner,{type:'scopeSet',field:'focusTick',value:-6}).ok);footprint();
  assert.equal(h.report().revision,0);assert.equal(h.report().operations.length,0);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
  room.end();
});

test('actual native programme keypad, LCD, bank SAVE/LOAD and shared station custody survive navigation without raw memory shortcuts',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,camera,storage,locks,step,ready}=await routeFixture(t,actual);
  const key=sessionApi.STORAGE_KEY,whole=()=>JSON.parse(storage.getItem(key));
  const at=p=>{const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;};
  const mouse={pointerId:1,clientX:100,clientY:100};
  const q=()=>room.nativeWedgeAudit(camera);
  const click=(name,action=null,delta=undefined)=>{
    const h=detail.get('08-02'),p=q().controls[name];assert.ok(p,name+' is a real visible nearest route control');
    const ray=at(p),hit=h.rig.pick(ray);assert.ok(hit);
    if(action){assert.equal(hit.type,'programKey');assert.equal(hit.key,action);assert.equal(hit.delta,delta);}
    assert.ok(room.pointer('down',mouse,ray),name);room.pointer('up',mouse,ray);step(3);
  };
  const status=()=>manager.report().program;
  const bank=()=>JSON.parse(new TextDecoder().decode(manager.exportFile('program-bank').bytes));
  const program=()=>status().screen;
  const rawPower=i=>program().config.wires[0].channels[i].powerHundredth;
  const goPanel=(key,dir=1)=>{const entry=manager.panel('Metric').controls.find(c=>c.key===key);assert.ok(entry,key);entry.run(dir);step(3);};
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),tag=h.rig.identity;
  const initialVisual=q().pose.visualSource,print=initialVisual.identityPrint;
  assert.equal(print.sourceName,'Enclosure • Muted porcelain enamel');
  assert.equal(print.attachedToOriginal,true);assert.equal(print.indexedTriangles,2448);
  assert.equal(print.printedTriangles,2);assert.deepEqual(print.textureSize,[1024,324]);
  assert.deepEqual(print.groups,[{start:0,count:624,materialIndex:0},{start:624,count:6,materialIndex:1},
    {start:630,count:6714,materialIndex:0}]);
  assert.deepEqual(tag.mesh.geometry.index.array,tag.oldGeometry.index.array);
  assert.deepEqual(tag.mesh.geometry.attributes.position.array,tag.oldGeometry.attributes.position.array);
  assert.deepEqual(tag.mesh.geometry.attributes.normal.array,tag.oldGeometry.attributes.normal.array);
  const tagView=q().sourceTagView;
  assert.equal(tagView.sampled,9);assert.equal(tagView.visible,9);
  // The dense direct grid checks actual nearest detailed scene geometry
  // at the real Palace standing seat, not a fitted standalone camera.
  const eye=camera.getWorldPosition(new T.Vector3()),[x0,y0,x1,y1]=tag.rect.print;
  let seen=0;for(let j=0;j<7;j++)for(let i=0;i<13;i++){
    const point=tag.enclosure.localToWorld(new T.Vector3(x0+(x1-x0)*i/12,y0+(y1-y0)*j/6,tag.rect.face[4]));
    const ray=new T.Raycaster(eye,point.clone().sub(eye).normalize(),.035,2.3);
    const hit=detail.pick(ray);if(hit?.stationId==='08-02'&&hit.object===tag.mesh&&hit.face?.materialIndex===1)seen++;
  }
  assert.equal(seen,91,'All original front-lip print rays reach the actual nearest source triangle from the Palace route seat');
  assert.equal(h.poseWitness().visualSource,undefined);
  const PLUS=['00000','00100','00100','11111','00100','00100','00000'],SLASH=['00001','00001','00010','00100','01000','10000','10000'];
  const checkGlyphs=want=>{
    const lcd=q().pose.visualSource.lcd;assert.equal(lcd.physicalDisplay,true);
    assert.equal(lcd.rows.length,4);assert.ok(lcd.rows.every(row=>row.length===20));
    for(const char of want)assert.ok(lcd.glyphs.some(g=>g.char===char));
    for(const g of lcd.glyphs)assert.deepEqual(g.bitmap,g.char==='+'?PLUS:SLASH);
  };
  assert.equal(status().status,'editor');assert.equal(status().memory.count,0);assert.deepEqual(bank().slots,[]);
  assert.equal(storage.getItem(key),null,'Opening the station does not fabricate a saved run or write a bank');
  click('power');
  click('keyPlus','plus');click('keyPlus','plus');assert.equal(rawPower(0),2);
  for(let i=0;i<3;i++)click('keyDown','down');
  assert.equal(program().cursor.channel,1);
  for(let i=0;i<3;i++)click('keyPlus','plus');
  assert.equal(rawPower(1),3);checkGlyphs('/');
  click('searchPlus','search',1);
  assert.equal(program().config.wires[0].channels[1].searchUm,95);
  assert.equal(h.report().events.at(-1).payload.poseReady,true);
  click('searchMinus','search',-1);
  click('loopPlus','loop',1);assert.equal(h.report().setup.apex,170);
  click('loopMinus','loop',-1);assert.equal(h.report().setup.apex,160);
  click('keySave','save');
  assert.equal(program().dialog,'save');assert.match(status().lcdRows[0],/VIRTUAL SAVE/);
  assert.match(status().lcdRows[2],/EMPTY SLOT/);checkGlyphs('+/');
  click('keyPlus','plus');assert.equal(program().slot,2);
  assert.match(status().lcdRows[1],/SLOT 002/);
  assert.equal(whole().schema,sessionApi.SESSION_SCHEMA,'No bank envelope before explicit physical confirmation');
  const beforeConfirm=storage.writes(key);
  click('enter','enter');const first=whole();
  assert.equal(storage.writes(key),beforeConfirm+1,'One atomic active+bank write for confirmed SAVE');
  assert.equal(first.schema,sessionApi.STATION_SAVE_SCHEMA);assert.equal(first.programBank.revision,1);
  assert.deepEqual(first.activeRun,h.report());assert.deepEqual(status().memory,{revision:1,count:1,slot:2,slotRevision:1});
  assert.equal(first.programBank.slots[0].program.wires[0].channels[0].powerHundredth,2);
  assert.equal(first.programBank.slots[0].program.wires[0].channels[1].powerHundredth,3);
  const portable=JSON.parse(new TextDecoder().decode(manager.exportFile().bytes));
  assert.equal(portable.couponSession.schema,sessionApi.SESSION_SCHEMA);
  assert.equal(Object.hasOwn(portable.couponSession,'programBank'),false);
  assert.deepEqual(bank(),first.programBank);
  assert.equal(h.action(h.owner,{type:'programSave',slot:3,config:program().config}).ok,false);
  assert.deepEqual(whole(),first);
  click('keyPlus','plus');assert.equal(rawPower(1),4);assert.equal(program().sourceSlot,null);
  click('keyLoad','load');assert.equal(program().dialog,'load');assert.match(status().lcdRows[2],/OCCUPIED R1/);checkGlyphs('+/');
  click('enter','enter');assert.deepEqual(program().sourceSlot,{slot:2,revision:1});
  assert.equal(rawPower(1),3);assert.deepEqual(whole().programBank,first.programBank);
  // Actual visible same-window setup focus may continue a parked prompt;
  // unrelated/window loss and route exit cancel without committing a slot.
  const canvas={},button={inside:true,disabled:false,closest:q=>q==='[hidden]'?null:button,getClientRects:()=>[{}],
    ownerDocument:{defaultView:{getComputedStyle:()=>({visibility:'visible'})}}};
  const stage={contains:o=>o?.inside===true};
  click('keySave','save');assert.ok(manager.preserveSetupFocus({type:'blur',target:canvas,relatedTarget:button},canvas,stage));
  assert.ok(manager.preserveSetupFocus({type:'focusout',target:button,relatedTarget:canvas},canvas,stage));
  assert.equal(manager.preserveSetupFocus({type:'blur',target:{},relatedTarget:button},canvas,stage),false);
  assert.ok(room.cancelNative());assert.equal(program().dialog,null);assert.deepEqual(whole().programBank,first.programBank);
  click('keyLoad','load');room.command('next');step(4);
  assert.equal(whole().activeRun.setup.program.dialog,null);assert.deepEqual(whole().programBank,first.programBank);
  room.command('back');await ready();assert.equal(program().dialog,null);
  click('keySave','save');manager.suspendNavigation();
  assert.equal(whole().activeRun.setup.program.dialog,null);assert.deepEqual(whole().programBank,first.programBank);
  manager.resumeNavigation();await ready();assert.equal(program().dialog,null);
  // A genuine competing same-origin editor (the identical standalone
  // station store) receives the exact durable bank, cannot be stolen,
  // and the parked native inspector cannot originate a memory operation.
  manager.suspendNavigation();await new Promise(r=>setTimeout(r,0));
  const peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());
  const standalone=sessionApi.createSessionStore(storage,key,peer.held);
  assert.deepEqual(standalone.programBank(),first.programBank);
  manager.resumeNavigation();await ready();assert.equal(detail.get('08-02').readonly,true);
  const heldBytes=storage.getItem(key);click('keySave','save');assert.equal(storage.getItem(key),heldBytes);
  assert.deepEqual(bank(),first.programBank);
  const edit=sessionApi.applyDurably(standalone.initial,{type:'programKey',key:'plus',now:100000},standalone);
  assert.ok(edit.ok,edit.notice);assert.deepEqual(standalone.programBank(),first.programBank);
  // An old read-only view cannot export a bank as if current after a peer change.
  step(2);assert.equal(status().status,'stale-reload');assert.equal(manager.exportFile('program-bank'),null);
  peer.release();await new Promise(r=>setTimeout(r,0));assert.equal(detail.get('08-02').readonly,true);
  manager.suspendNavigation();manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02').readonly,false);assert.deepEqual(detail.get('08-02').report(),sessionApi.snapshotSession(edit.session));
  assert.deepEqual(bank(),first.programBank);
  // A quota failure after the real SAVE prompt is accepted must not mutate
  // either the active run or slot. It freezes the native editor until reload.
  click('keySave','save');const beforeFailure=storage.getItem(key);
  storage.refuseWrite(key);click('enter','enter');storage.refuseWrite(null);
  assert.equal(storage.getItem(key),beforeFailure);assert.equal(detail.get('08-02').readonly,true);
  assert.deepEqual(whole().programBank,first.programBank);
  manager.suspendNavigation();manager.resumeNavigation();await ready();
  assert.equal(detail.get('08-02').readonly,false);assert.equal(program().dialog,'save');
  // A fresh explicit cancel after quota recovery never confirms a memory slot.
  assert.ok(room.cancelNative());assert.equal(program().dialog,null);assert.deepEqual(whole().programBank,first.programBank);
  // Report the persisted loaded raw values on a physical two-contact
  // independent coupon. Each live contact records its own channel witness.
  click('keyLoad','load');click('enter','enter');
  goPanel('wedge-seat');step(25);goPanel('wedge-aim-a');step(25);
  const current=detail.get('08-02'),owner=current.owner,semi=rayTo(current,'gesture','Semi_Auto_Trigger');
  assert.ok(current.press(owner,'mouse',semi));step(25);assert.ok(current.release(owner,'mouse'));step(25);
  assert.equal(current.report().setup.phase,'loop');assert.equal(current.report().setup.pendingProgram.powerHundredth,2);
  // In released loop the actual Search key remains the existing geometric
  // operation and must possess the real settled stage witness.
  click('searchPlus','search',1);assert.equal(current.report().events.at(-1).payload.poseReady,true);step(25);
  goPanel('wedge-aim-b');step(25);assert.ok(current.press(owner,'mouse',semi));step(25);
  assert.ok(current.release(owner,'mouse'));step(25);
  assert.equal(current.report().revision,1);
  const witness=current.report().programWitnesses[0];
  assert.equal(witness.first.powerHundredth,2);assert.equal(witness.second.powerHundredth,3);
  assert.deepEqual(witness.first.sourceSlot,{slot:2,revision:1});
  assert.equal(witness.first.calibrated,false);assert.equal(witness.second.calibrated,false);
  assert.equal(witness.first.searchUm,90);assert.equal(witness.second.searchUm,95);
  assert.equal(witness.second.sourceSlot,null);
  assert.ok(current.report().events.filter(e=>e.action==='release'&&e.ok).every(e=>e.payload.recordProgram===true));
  assert.deepEqual(whole().programBank,first.programBank);
  const final=whole().activeRun;room.end();assert.equal(manager.active,false);
  assert.deepEqual(whole().activeRun,final);assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').length,1);
});

test('native dry, legacy comparator and archived Phase III reset never read a live bank into the carrier or write its bytes',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  const archived=[];
  const {room,detail,manager,camera,storage,locks,step,ready}=await routeFixture(t,actual,nav,async(raw,route,ids)=>{archived.push({raw,route,ids});});
  const key=sessionApi.STORAGE_KEY,lease=await sessionApi.acquireEditorLease(locks),store=sessionApi.createSessionStore(storage,key,lease.held);
  let state=store.initial,clock=0;
  for(const action of [{type:'power'},{type:'programKey',key:'plus'},{type:'programKey',key:'save'},{type:'programKey',key:'enter'}]){
    const r=sessionApi.applyDurably(state,{...action,now:clock+=1000},store);assert.ok(r.ok,r.notice);state=r.session;
  }
  const raw=storage.getItem(key),writes=storage.writes(key),bank=store.programBank();lease.release();await new Promise(r=>setTimeout(r,0));
  room.start('bond',3);await ready();const h=detail.get('08-02'),e={pointerId:1,clientX:100,clientY:100};
  const click=(name,keyName)=>{
    const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);
    if(keyName)assert.equal(h.rig.pick(ray).key,keyName);
    assert.ok(room.pointer('down',e,ray));room.pointer('up',e,ray);step(3);
  };
  assert.equal(manager.report().program.status,'dry-no-memory');assert.equal(manager.report().program.screen,null);
  assert.equal(manager.report().program.memory,null);assert.equal(manager.exportFile('program-bank'),null);
  assert.ok(!manager.panel('Metric').controls.some(c=>c.key.startsWith('wedge-program-')));
  assert.equal(h.action(h.owner,{type:'programKey',key:'save'}).ok,false);
  assert.equal(h.poseWitness(true).dryProgramRefusal,null,'Accessible refusal cannot fabricate a physical-hit witness');
  click('power');click('loopPlus','loop');
  assert.match(manager.report().program.lcdRows[2],/170/);
  click('loopMinus','loop');assert.match(manager.report().program.lcdRows[2],/160/);
  assert.equal(h.poseWitness(true).dryProgramRefusal,null);
  for(const [i,[name,keyName,delta]] of [['keySave','save',null],['keyLoad','load',null],['enter','enter',null],['searchPlus','search',1]].entries()){
    click(name,keyName);assert.match(h.notice,/dry geometric witness/);
    assert.deepEqual(h.poseWitness(true).dryProgramRefusal,{count:i+1,key:keyName,delta});
    assert.equal(h.poseWitness().dryProgramRefusal,undefined);
    assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
  }
  assert.equal(manager.report().dryWitness.parent.serial,actual.assembly.serial);
  assert.equal(manager.report().dryWitness.bondCreated,false);
  assert.equal(manager.report().program.screen,null);assert.deepEqual(JSON.parse(raw).programBank,bank);
  room.command('wedgeComparator');step(4);room.save();
  assert.ok(storage.getItem('palace.foundry.wedge-legacy.1'));assert.equal(storage.getItem(key),raw);
  room.command('wedgeComparator');await ready();
  assert.equal(manager.report().program.status,'dry-no-memory');assert.equal(storage.writes(key),writes);
  // Real Phase III route reset reaches the existing archive-before-replace
  // transaction with an injected durable archive seam, not the bank store.
  room.command('reset');assert.equal(await room.command('reset'),true);
  assert.equal(archived.length,1);assert.ok(restore(JSON.parse(archived[0].raw)));
  assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
  room.end();
});

test('native coupon storage-unavailable inspection releases lease and never fabricates a bank; unknown raw envelope remains exact',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,manager,storage,locks,ready,step,camera}=await routeFixture(t,actual);
  const key=sessionApi.STORAGE_KEY;storage.refuseRead(key);
  room.start('bond',3);await ready();
  let info=manager.report();assert.equal(info.program.status,'storage-unavailable');assert.equal(info.program.memory,null);
  assert.equal(info.program.available,false);assert.equal(detail.get('08-02').readonly,true);
  assert.match(info.evidence,/unsaved neutral example/i);assert.match(manager.notice,/Unsaved neutral inert coupon inspection only/);
  assert.equal(info.couponSession.revision,0);
  assert.equal(manager.exportFile('program-bank'),null);
  await new Promise(r=>setTimeout(r,0));const other=await sessionApi.acquireEditorLease(locks);assert.ok(other.held());other.release();
  storage.refuseRead(null);const unknown='{"schema":"bts.ks4523d.station.future","opaque":"'+String.fromCharCode(0xd800)+'"}';
  storage.setItem(key,unknown);const before=storage.writes(key);
  manager.suspendNavigation();manager.resumeNavigation();await ready();
  info=manager.report();assert.equal(info.recovery.recoveryBlocked,true);assert.equal(info.program.status,'retained-raw');
  assert.equal(info.program.screen,null);assert.equal(info.program.available,false);assert.equal(manager.exportFile('program-bank'),null);
  const file=manager.exportFile();assert.equal(file.encoding,'UTF-16LE code units (no BOM)');
  assert.deepEqual([...file.bytes],Array.from({length:unknown.length},(_,i)=>unknown.charCodeAt(i)).flatMap(c=>[c&255,c>>>8]));
  assert.equal(storage.getItem(key),unknown);assert.equal(storage.writes(key),before);
  room.end();
});

test('native source lifetime aborts fetch and late parsed donor before rig/light binding; fresh tagged source prepares once and disposes in order',async t=>{
  const html=await readFile(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
  const originalFetch=globalThis.fetch;t.after(()=>{globalThis.fetch=originalFetch;});
  const modules={asset,rig:rigApi,session:sessionApi,raw:rawRecovery,device:deviceApi,program:programApi};
  const storage=memory(),locks=editorLocks(),disposedRoots=[],preparedRoots=[];
  const disposeGraph=root=>{
    disposedRoots.push(root);
    const geometries=new Set(),materials=new Set(),textures=new Set();
    root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);
      for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
    for(const m of materials)for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
    for(const group of [geometries,materials,textures])for(const value of group)value.dispose();
  };
  const prepareLighting=root=>{
    const source=asset.requiredSourceNode(root,'Enclosure • Muted porcelain enamel');
    assert.ok(Array.isArray(source.material)&&source.material.length===2,'The actual source print material exists before lamp preparation');
    assert.equal(source.geometry.groups.filter(g=>g.materialIndex===1)[0].count,6);
    preparedRoots.push({root,ordinary:source.material[0],print:source.material[1]});
  };
  const deps={T,modules,storage,locks,disposeModel:disposeGraph,prepareLighting};
  let calls=0;
  const already=new AbortController();already.abort();
  globalThis.fetch=async()=>{calls++;return new Response(html);};
  await assert.rejects(createNativeWedgeDetail({...deps,loader:new GLTFLoader(),signal:already.signal}),/source load canceled/);
  assert.equal(calls,0);assert.equal(preparedRoots.length,0);assert.equal(disposedRoots.length,0);
  // Abort a real host source fetch before an asset is supplied to the loader.
  const fetching=new AbortController();let enter;const entered=new Promise(r=>{enter=r;});
  globalThis.fetch=(_url,options)=>{
    calls++;assert.equal(options.signal,fetching.signal);enter();
    return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('observed fetch abort')),{once:true}));
  };
  const request=createNativeWedgeDetail({...deps,loader:new GLTFLoader(),signal:fetching.signal});
  await entered;fetching.abort();await assert.rejects(request,/observed fetch abort/);
  assert.equal(preparedRoots.length,0);assert.equal(disposedRoots.length,0);
  // The actual checked GLTF parses after cancellation. This donor must be
  // disposed exactly once before any source print/rig/light is attached.
  const late=new AbortController(),loader=new GLTFLoader();let donor,originalGeometry,originalMaterial,originalDisposed=0;
  globalThis.fetch=async(_url,options)=>{assert.equal(options.signal,late.signal);return new Response(html);};
  const delayedLoader={async parseAsync(...args){
    const g=await loader.parseAsync(...args);donor=g.scene;
    const source=asset.requiredSourceNode(donor,'Enclosure • Muted porcelain enamel');
    originalGeometry=source.geometry;originalMaterial=source.material;
    originalGeometry.addEventListener('dispose',()=>originalDisposed++);
    originalMaterial.addEventListener('dispose',()=>originalDisposed++);
    late.abort();return g;
  }};
  await assert.rejects(createNativeWedgeDetail({...deps,loader:delayedLoader,signal:late.signal}),/source load canceled/);
  assert.equal(preparedRoots.length,0);assert.deepEqual(disposedRoots,[donor]);assert.equal(originalDisposed,2);
  const lateMesh=asset.requiredSourceNode(donor,'Enclosure • Muted porcelain enamel');
  assert.equal(lateMesh.geometry,originalGeometry);assert.equal(lateMesh.material,originalMaterial);
  assert.equal(lateMesh.geometry.groups.length,0);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),null);
  // A fresh, genuine source lease can be acquired with the exact original
  // tag/glyph rig, no stale owner, and lamp preparation sees each material
  // once. The tag returns original source topology before host disposal.
  const live=new AbortController();globalThis.fetch=async(_url,options)=>{assert.equal(options.signal,live.signal);return new Response(html);};
  const handle=await createNativeWedgeDetail({...deps,loader:new GLTFLoader(),signal:live.signal});
  const tag=handle.rig.identity,root=handle.group;
  assert.equal(preparedRoots.length,1);assert.deepEqual(preparedRoots[0],{root,ordinary:tag.oldMaterial,print:tag.material});
  let geometryDisposals=0,materialDisposals=0,textureDisposals=0,donorDisposals=0;
  tag.geometry.addEventListener('dispose',()=>geometryDisposals++);tag.material.addEventListener('dispose',()=>materialDisposals++);
  tag.texture.addEventListener('dispose',()=>textureDisposals++);tag.oldGeometry.addEventListener('dispose',()=>donorDisposals++);
  const owner=Symbol('fresh');assert.ok((await handle.acquire(owner,{mode:'coupon',placement})).ok);
  handle.anchor.visible=true;assert.ok(handle.poseWitness(true).visualSource.identityPrint.attachedToOriginal);
  handle.dispose();handle.dispose();
  assert.equal(tag.mesh.geometry,tag.oldGeometry);assert.equal(tag.mesh.material,tag.oldMaterial);
  assert.equal(geometryDisposals,1);assert.equal(materialDisposals,1);assert.equal(textureDisposals,1);assert.equal(donorDisposals,1);
  assert.deepEqual(disposedRoots,[donor,root]);assert.equal(handle.owner,null);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),null);
  assert.equal(handle.poseWitness(true),null);
  await new Promise(r=>setTimeout(r,0));const successor=await sessionApi.acquireEditorLease(locks);
  assert.ok(successor.held());successor.release();
});

function interruptedFixture(actual,t){
  // Mirror the existing one-shot Palace host loss callback, with an injected
  // actual-context availability witness in this renderer-free scene test.
  let alive=true,interrupts=0,fixture;
  const graphicsAvailable=()=>{
    if(alive)return true;
    if(interrupts===0){
      interrupts++;
      fixture.room.cancelNative();
      fixture.manager.suspendNavigation();
      fixture.detail.update(0,fixture.camera.position,false);
    }
    return false;
  };
  return routeFixture(t,actual,nav,undefined,graphicsAvailable).then(f=>{
    fixture=f;return {...f,lose(){alive=false;},interruptions:()=>interrupts};
  });
}

test('native actual-context preflight retires a pending programme before an accessible ENTER can save a slot',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const f=await interruptedFixture(actual,t),{room,detail,manager,camera,storage,locks,step,ready}=f,key=sessionApi.STORAGE_KEY;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const e={pointerId:1,clientX:100,clientY:100};
  const click=name=>{
    const at=room.nativeWedgeAudit(camera).controls[name];assert.ok(at,name);
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(at[0]*2-1,1-at[1]*2),camera);
    assert.ok(room.pointer('down',e,ray));room.pointer('up',e,ray);step(3);
  };
  click('power');click('keyPlus');click('keySave');click('enter');click('keySave');
  const before=JSON.parse(storage.getItem(key)),writes=storage.writes(key);
  assert.equal(before.programBank.revision,1);assert.equal(before.activeRun.setup.program.dialog,'save');
  const button=manager.panel('Metric').controls.find(c=>c.key==='wedge-program-enter');assert.ok(button);
  assert.ok(h.poseWitness(true).visualSource.identityPrint.attachedToOriginal);
  // No queued loss event has run. The actual native action preflight itself
  // calls the one-shot withdrawal before any new memory confirmation.
  f.lose();button.run();assert.equal(manager.suspended,true);assert.equal(h.owner,null);
  const after=JSON.parse(storage.getItem(key));
  assert.deepEqual(after.programBank,before.programBank);assert.equal(after.activeRun.revision,before.activeRun.revision);
  assert.deepEqual(after.activeRun.operations,before.activeRun.operations);
  assert.deepEqual(after.activeRun.events.slice(0,before.activeRun.events.length),before.activeRun.events);
  assert.equal(after.activeRun.events.length,before.activeRun.events.length+1);
  assert.equal(after.activeRun.events.at(-1).action,'programKey');assert.equal(after.activeRun.events.at(-1).payload.key,'escape');
  assert.equal(after.activeRun.setup.program.dialog,null);assert.equal(storage.writes(key),writes+1);
  assert.equal(h.poseWitness(true),null);assert.equal(room.nativeWedgeAudit(camera),null);assert.equal(manager.report(),null);
  const retained=storage.getItem(key);
  assert.equal(h.action(owner,{type:'programKey',key:'enter'}).ok,false);
  assert.equal(storage.getItem(key),retained);assert.equal(f.interruptions(),1);
  assert.equal(resumeNativeAfterPageShow({persisted:true},true,()=>manager.resumeNavigation()),false);
  await new Promise(r=>setTimeout(r,0));const peer=await sessionApi.acquireEditorLease(locks);
  assert.ok(peer.held());const next=sessionApi.createSessionStore(storage,key,peer.held);
  assert.deepEqual(next.programBank(),before.programBank);assert.deepEqual(sessionApi.snapshotSession(next.initial),after.activeRun);
  peer.release();room.end();
});

test('native actual-context preflight before a settled second release retains first contact history but no new revision',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const f=await interruptedFixture(actual,t),{room,detail,manager,scene,storage,locks,ready,advanceClock}=f;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner,key=sessionApi.STORAGE_KEY;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  assert.ok(h.press(owner,'mouse',rayTo(h,'power','Power_Rocker')));
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  const semi=rayTo(h,'gesture','Semi_Auto_Trigger');
  assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
  assert.equal(h.report().setup.phase,'loop');assert.ok(h.report().setup.pendingProgram);
  assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);
  assert.ok(h.press(owner,'mouse',semi));advance(800);assert.equal(h.poseWitness().releaseReady,true);
  const before=JSON.parse(storage.getItem(key)),writes=storage.writes(key);
  f.lose();assert.equal(h.release(owner,'mouse'),false);assert.equal(h.owner,null);
  const after=JSON.parse(storage.getItem(key));
  assert.equal(after.revision,before.revision);assert.equal(after.operations.length,0);assert.equal(after.setup.phase,'reset');
  assert.deepEqual(after.events.slice(0,before.events.length),before.events);
  assert.equal(after.events.length,before.events.length+1);assert.equal(after.events.at(-1).action,'cancel');
  assert.equal(storage.writes(key),writes+1);assert.equal(manager.report(),null);assert.equal(h.poseWitness(true),null);
  await new Promise(r=>setTimeout(r,0));const peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
  room.end();
});

test('installed owner certificate uses custom:25 actual rows and preserves every existing route bookmark',()=>{
  const installed=installedOwnerWedgeLayout(plan,nav),c=installed.wedgeMount;
  assert.ok(isNativeWedgeMount(c));assert.equal(c.placementMode,'installed-owner');assert.equal(c.operator.tableId,'custom:25');
  assert.equal(c.operator.reachHorizontalM.length,INSTALLED_WEDGE_CONTROLS.length);
  assert.ok(c.operator.worstReachHorizontalM<.60);
  assert.deepEqual(installed.revisedFootprints.stations,plan.revisedFootprints.stations);
  const prior=routes.find(r=>r.id==='bond').stops[3],proposed=installedWedgeStop(installed,nav,prior);
  assert.equal(proposed.blocked,false);assert.equal(proposed.station,'08-02');assert.notEqual(proposed.x,prior.x);
  close(proposed.x,9.131557920712657);close(proposed.z,3.094035130576418);
  assert.deepEqual(nativeWedgePhaseLayout(plan,nav).wedgeMount,placement);
  assert.equal(isNativeWedgeMount(JSON.parse(JSON.stringify(c))),false);
  const old=structuredClone(approved);Object.assign(old.tables.find(r=>r.source==='08-02'),{x:9.256,z:1.8057,yaw:-1.3713});
  const oldPlan=createApprovedPalaceLayout(room,layout,[...views,cupView,handlingView],old),oldNav=navigationFromData(layout,oldPlan.sourceFootprints,oldPlan,oldPlan.revisedFootprints.stations);
  const changed=Object.keys(oldPlan.revisedFootprints.stations).filter(id=>JSON.stringify(oldPlan.revisedFootprints.stations[id])!==JSON.stringify(plan.revisedFootprints.stations[id]));
  assert.deepEqual(changed,['08-02']);assert.deepEqual(oldPlan.tables,plan.tables);
  for(const build of [assemblyLayout,nativeWedgePhaseLayout]){
    const before=build(oldPlan,oldNav),after=build(plan,nav);
    assert.deepEqual(after.revisedFootprints.stations,before.revisedFootprints.stations);
    const oldRoutes=createRoutes(pilotLayout(oldPlan),oldNav,foundryLayout(oldPlan),before);
    const newRoutes=createRoutes(pilotLayout(plan),nav,foundryLayout(plan),after);
    assert.deepEqual(newRoutes.filter(r=>['package','bond','bench'].includes(r.id)),oldRoutes.filter(r=>['package','bond','bench'].includes(r.id)));
    const v=newRoutes.find(r=>r.id==='bench').stops.at(-1);
    close(v.x,9.269668000660378);close(v.z,3.1217621904678485);assert.ok(!v.blocked);
  }
  const blocked=installedOwnerWedgeLayout(oldPlan,oldNav);assert.equal(blocked.wedgeMount.allowed,false);assert.match(blocked.wedgeMount.reason,/08-01/);
  assert.equal(installedWedgeStop(blocked,oldNav,prior).blocked,true);
  const bond=routes.find(r=>r.id==='bond'),temp=nativeWedgePhaseLayout(plan,nav);
  const mapRoute=(cert,stop)=>installedBondMap({...bond,stops:bond.stops.map(p=>p.station==='08-02'?stop:p)},temp,cert);
  const annotated=mapRoute(installed,proposed);
  assert.deepEqual(annotated.stops[3].mapCenter,c.row.slice(0,2));
  for(const p of annotated.stops.filter(p=>p.station!=='08-02'))assert.deepEqual(p.mapCenter,temp.revisedFootprints.stations[p.station].slice(0,2));
  const unknown=installedOwnerWedgeLayout({...plan,revisedFootprints:{...plan.revisedFootprints,stations:{...plan.revisedFootprints.stations,'08-02':undefined}}},nav);

  assert.equal(unknown.wedgeMount.allowed,false);assert.equal(unknown.wedgeMount.row,null);
  const mapLabels=[],painting=new Proxy({fillText:(s,x,y)=>mapLabels.push({s,x,y})},{get:(o,k)=>o[k]??(()=>{})}),canvas={getContext:()=>painting};
  const noOwner=mapRoute(unknown,installedWedgeStop(unknown,nav,prior));
  assert.equal(noOwner.stops[3].mapCenter,null);assert.ok(noOwner.stops[3].blocked);
  assert.ok(drawRouteMap(canvas,{plan,route:annotated,index:3,feet:proposed,layout}));
  assert.ok(mapLabels.some(l=>l.s==='Stop 4 installed; other stops temporary'));
  assert.ok(mapLabels.some(l=>l.s==='4'&&l.x<580));mapLabels.length=0;
  assert.ok(drawRouteMap(canvas,{plan:unknown,route:noOwner,index:3,feet:proposed,layout}));
  assert.ok(!mapLabels.some(l=>l.s==='4'&&l.x<580),'Unknown installed owner has no fake map location');
  const blockedLegend=mapLabels.find(l=>l.s===noOwner.stops[3].label);
  assert.equal(pickMapStop(canvas,{x:blockedLegend.x/canvas.width,y:1-blockedLegend.y/canvas.height}),3);

  const obstructedApproach=installedOwnerWedgeLayout(plan,nav,{viewBlocked:true});
  assert.equal(isNativeWedgeMount(obstructedApproach.wedgeMount),false);
  assert.match(obstructedApproach.wedgeMount.reason,/viewpoint is blocked/);
  const moving=installedOwnerWedgeLayout(plan,nav,{settling:['08-01']});
  assert.equal(moving.wedgeMount.allowed,false);assert.match(moving.wedgeMount.reason,/awaits settled/);
});
test('explicit installed Bond4 uses real GLB owner frame only, physical dry custody, and safe travel/obstruction',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';
  const f=await routeFixture(t,actual,nav,undefined,()=>true,'installed'),{room,detail,scene,manager,camera,storage,locks,step,ready,frame,covered}=f;
  room.start('bond',3);await ready();
  const h=detail.get('08-02'),owner=h.owner,a=room.nativeWedgeAudit(camera);
  assert.equal(a.custody.placement.mode,'installed-owner');assert.equal(a.custody.placement.tableId,'custom:25');
  assert.deepEqual(a.custody.placement.row,plan.revisedFootprints.stations['08-02']);assert.equal(a.custody.mode,'phase-dry');
  assert.deepEqual([...covered].filter(id=>id!=='08-02'),[],'Nonmember owner instruments remain uncovered');
  const expected=new T.Vector3(...[plan.revisedFootprints.stations['08-02'][0],.9,plan.revisedFootprints.stations['08-02'][1]]);
  const b=h.anchor.getWorldPosition(new T.Vector3());close(b.x,expected.x,.0001);close(b.y,expected.y,.0001);close(b.z,expected.z,.0001);
  const original=JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly);
  const ptr={pointerId:1,clientX:100,clientY:100};
  const p=a.controls.power,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);
  assert.ok(room.pointer('down',ptr,ray));room.pointer('up',ptr,ray);step(2);
  // Actual frame moves asynchronously before a certified new owner row.
  const [x,y,z,yaw]=plan.defaultPoses['08-02'],delta=new T.Matrix4().makeRotationY(yaw).setPosition(x+.02,y,z);
  frame.matrix.copy(delta);frame.updateMatrixWorld(true);room.moveStation('08-02',delta,'begin');
  assert.equal(h.owner,null);assert.equal(room.nativeWedgeAudit(camera),null);
  step(3);assert.equal(manager.ready,false);assert.match(manager.notice,/settled/);
  const home=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z);
  frame.matrix.copy(home);frame.updateMatrixWorld(true);room.moveStation('08-02',home,'release');
  await ready();assert.notEqual(h.owner,owner);assert.equal(manager.report().placement.mode,'installed-owner');
  // Block with the actual original neighboring station placed into owner bay.
  const neighbor=plan.sourceFootprints.stations['08-01'],row=plan.revisedFootprints.stations['08-02'];
  const obstruction=new T.Matrix4().makeTranslation(row[0]-neighbor[0],row[6]-neighbor[6],row[1]-neighbor[1]);
  room.moveStation('08-01',obstruction,'release');step(5);
  assert.equal(manager.ready,false);assert.equal(room.nativeWedgeAudit(camera),null);assert.match(manager.notice,/08-01/);
  assert.equal(scene.getObjectsByProperty('name','08-02 · K&S 4523D · native metric geometry').filter(x=>x.visible).length,0);
  assert.equal(JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly),original);
  // Explicit alternate choice only, then restore original installed request.
  room.command('wedgePlacement');await ready();assert.equal(manager.report().placement.mode,undefined);
  assert.deepEqual(manager.report().placement.row,metricWedgeRow);
  room.command('wedgePlacement');step(3);assert.equal(manager.ready,false);assert.equal(room.nativeWedgeAudit(camera),null);
  const [nx,ny,nz,na]=plan.defaultPoses['08-01'];room.moveStation('08-01',new T.Matrix4().makeRotationY(na).setPosition(nx,ny,nz),'release');
  room.start('bond',3);await ready();assert.equal(manager.report().placement.mode,'installed-owner');
  room.command('next');step(3);
  assert.equal(room.nativeWedgeAudit(camera),null,'Other route stop does not present installed wedge as operating');
  room.command('back');await ready();assert.equal(manager.report().placement.mode,'installed-owner');
  room.save();assert.equal(JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly),original);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),null);
  room.end();
});

test('installed coupon accepts its actual two-contact geometry once and an unannounced frame mismatch withdraws editor before another write',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const f=await routeFixture(t,actual,nav,undefined,()=>true,'installed'),{room,detail,manager,scene,storage,locks,ready,advanceClock,frame,step}=f;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner,key=sessionApi.STORAGE_KEY;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const actualRay=key=>{
    const p=room.nativeWedgeAudit(f.camera).controls[key];assert.ok(p,key+' actual installed control ray');
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),f.camera);return ray;
  };
  assert.ok(h.press(owner,'mouse',actualRay('power')));
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  const semi=actualRay('semi');
  assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
  assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);
  assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
  const accepted=storage.getItem(key),result=JSON.parse(accepted);
  assert.equal(result.revision,1);assert.equal(result.operations.length,1);
  assert.equal(manager.report().placement.mode,'installed-owner');
  room.command('wedgePlacement');await ready();assert.equal(manager.report().placement.mode,undefined);
  assert.equal(storage.getItem(key),accepted);
  room.command('wedgePlacement');await ready();assert.equal(manager.report().placement.mode,'installed-owner');
  const current=detail.get('08-02'),token=current.owner;
  // Alter the actual source transform without first running a room callback.
  // A control on that stale certificate must fail, release and disappear.
  frame.matrix.elements[12]+=.015;frame.updateMatrixWorld(true);
  assert.equal(current.action(token,{type:'aim',index:0}).ok,false);
  assert.equal(current.owner,null);assert.equal(current.anchor.visible,false);
  manager.refresh();assert.equal(manager.ready,false);assert.equal(room.nativeWedgeAudit(f.camera),null);
  assert.equal(storage.getItem(key),accepted);
  await new Promise(r=>setTimeout(r,0));const peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
  frame.matrix.elements[12]-=.015;frame.updateMatrixWorld(true);step(2);
  assert.equal(manager.ready,false,'No silent automatic remount after stale frame');
  room.start('bond',3);step(2);assert.equal(manager.ready,false,'Plain revisit does not retry a retired claim');
  room.command('wedgePlacement');await ready();assert.equal(manager.report().placement.mode,undefined);
  room.command('wedgePlacement');await ready();assert.equal(manager.report().placement.mode,'installed-owner');
  assert.equal(storage.getItem(key),accepted);room.end();
});


test('native XR raw source generation, successful select and end-only cancellation on actual metric rig (synthetic XR frames)',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,storage,ready,setXR,advanceClock}=await routeFixture(t,actual);
  room.start('bond',3);await ready();assert.equal(manager.report().mode,'coupon');
  const h=detail.get('08-02'),stationOwner=h.owner,rig=new T.Group();
  const a={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'left'},b={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'left'},c={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'right'};
  const slot=new T.Group(),other=new T.Group();slot.visible=other.visible=true;slot.userData.nativeWedgeManaged=other.userData.nativeWedgeManaged=true;
  const item={source:a,controller:slot},right={source:c,controller:other};
  const session={visibilityState:'visible',inputSources:[a,c]},ref={},poses=new Map();
  const frame={session,getPose(space,reference){assert.equal(reference,ref);const matrix=poses.get(space);return matrix?{transform:{matrix}}:null;}};
  let graphic=true,routeActive=true,current=session;
  const adapter=createNativeWedgeXRInput({T,session,currentSession:()=>current,referenceSpace:()=>ref,rig,
    resolveSource:source=>[item,right].find(x=>x.source===source),eligible:()=>routeActive,graphics:()=>graphic,claim:()=>room.nativeXRClaim(),
    probe:(controller,ray)=>room.nativeXRTarget(controller,ray),press:(key,controller,ray)=>room.nativeXRPress(key,controller,ray),
    move:(key,ray)=>room.nativeXRMove(key,ray),release:(key,lost)=>room.nativeXRRelease(key,lost),
    cancel:key=>room.nativeXRCancel(key),occupied:key=>room.nativeXROccupied(key),prompt:()=>room.nativeXRPrompt()});
  t.after(()=>adapter.close());
  const aim=(source,type,node)=>{
    const ray=rayTo(h,type,node),target=ray.ray.origin.clone().add(ray.ray.direction);
    const matrix=new T.Matrix4().lookAt(ray.ray.origin,target,new T.Vector3(0,1,0)).setPosition(ray.ray.origin);
    poses.set(source.targetRaySpace,matrix.toArray());return ray;
  };
  const edge=(type,source=a,f=frame)=>adapter.event(type,{inputSource:source,frame:f});
  const complete=(source=a)=>{assert.equal(edge('selectstart',source),true);assert.equal(edge('select',source),true);assert.equal(edge('selectend',source),true);};
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const report=()=>h.report(),raw=()=>storage.getItem(sessionApi.STORAGE_KEY);
  // Reproduce the old host event path: direct press immediately mutates a
  // discrete key, and unqualified aligned release creates a tentative bond.
  const oldPower=rayTo(h,'power','Power_Rocker');assert.ok(h.press(stationOwner,slot,oldPower));assert.equal(report().setup.power,true);
  assert.ok(h.action(stationOwner,{type:'mount'}).ok);assert.ok(h.action(stationOwner,{type:'aim',index:0}).ok);advance(800);
  const oldSemi=rayTo(h,'gesture','Semi_Auto_Trigger');assert.ok(h.press(stationOwner,slot,oldSemi));advance(800);
  assert.ok(h.release(stationOwner,slot));assert.equal(report().setup.phase,'loop');assert.equal(report().revision,0);h.cancel();advance(800);
  assert.ok(h.press(stationOwner,slot,oldPower));assert.equal(report().setup.power,false);advance(800);
  setXR(true);
  // A raw end-only sequence cannot actuate a discrete surface or consume
  // memory. A mismatched event frame/source cannot even acquire it.
  aim(a,'power','Power_Rocker');const prior=raw();
  assert.equal(edge('selectstart',a,{...frame,session:{}}),false);assert.equal(raw(),prior);
  assert.equal(edge('selectstart'),true);assert.equal(report().setup.power,false);assert.equal(raw(),prior);
  assert.equal(edge('selectend'),true);assert.equal(raw(),prior);
  complete();assert.equal(report().setup.power,true);advance(800);
  assert.ok(h.action(stationOwner,{type:'aim',index:0}).ok);advance(800);
  aim(a,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart'));advance(800);
  assert.equal(report().setup.phase,'search1');assert.ok(edge('selectend'));advance(800);
  assert.equal(report().setup.phase,'reset');assert.equal(report().revision,0);assert.equal(report().operations.length,0);
  // Good first contact owns the released loop by the exact source token.
  assert.ok(h.action(stationOwner,{type:'aim',index:0}).ok);advance(800);aim(a,'gesture','Semi_Auto_Trigger');
  assert.ok(edge('selectstart'));const firstToken=slot.userData.nativeWedgeOwner;advance(800);assert.ok(edge('select'));assert.ok(edge('selectend'));advance(800);
  assert.equal(report().setup.phase,'loop');assert.equal(h.cycleOwner,firstToken);
  // Reuse the same Three slot with a new XRInputSource. The stale source
  // cannot release or activate. New acquisition must first park old owner.
  item.source=b;session.inputSources=[b,c];aim(b,'power','Power_Rocker');
  assert.equal(edge('selectend',a),false);assert.equal(edge('selectstart',a),false);
  assert.ok(edge('selectstart',b));assert.equal(report().setup.phase,'reset');assert.equal(report().setup.power,true);
  assert.notEqual(slot.userData.nativeWedgeOwner,firstToken);
  assert.equal(edge('select',a),false);assert.equal(report().setup.power,true);
  assert.ok(edge('select',b));assert.ok(edge('selectend',b));assert.equal(report().setup.power,false);advance(800);
  assert.equal(report().revision,0);assert.equal(report().operations.length,0);
  // SAVE is a real surface but discrete confirmation is deferred. A
  // second controller must not confirm the first source's pending prompt.
  aim(b,'power','Power_Rocker');complete(b);advance(800);
  aim(b,'programKey','Key_SAVE');const bank0=h.programStatus().memory.revision;
  assert.ok(edge('selectstart',b));assert.equal(h.programStatus().screen.dialog,null);assert.ok(edge('selectend',b));
  complete(b);assert.equal(h.programStatus().screen.dialog,'save');
  aim(c,'programKey','Key_ENTER');assert.ok(edge('selectstart',c));assert.equal(edge('select',c),false);assert.equal(edge('selectend',c),false);
  assert.equal(h.programStatus().memory.revision,bank0);assert.equal(h.programStatus().screen.dialog,'save');
  adapter.remove(b);assert.equal(h.programStatus().screen.dialog,null);assert.equal(h.programStatus().memory.revision,bank0);
  // Both real source rays acquire before *either* trigger succeeds. The
  // old adapter only checked at selectstart, letting queued right ENTER
  // commit left SAVE. Opening a prompt now revokes pre-acquired competitors.
  aim(b,'programKey','Key_SAVE');aim(c,'programKey','Key_ENTER');
  assert.ok(edge('selectstart',c));assert.ok(edge('selectstart',b));
  assert.equal(h.programStatus().screen.dialog,null);assert.ok(edge('select',b));assert.ok(edge('selectend',b));
  assert.equal(h.programStatus().screen.dialog,'save');const savedPrompt=raw();
  assert.equal(edge('select',c),false);assert.equal(edge('selectend',c),false);
  assert.equal(raw(),savedPrompt);assert.equal(h.programStatus().memory.revision,bank0);
  // Foreign end-only, queued discrete power, and attempted held Semi never
  // cancel the first owner's prompt or mutate the bank, even during update.
  aim(c,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart',c));adapter.update(frame);
  assert.equal(edge('select',c),false);assert.equal(edge('selectend',c),false);assert.equal(raw(),savedPrompt);
  aim(c,'power','Power_Rocker');assert.ok(edge('selectstart',c));assert.equal(edge('selectend',c),false);
  assert.equal(raw(),savedPrompt);assert.equal(h.programStatus().screen.dialog,'save');
  // Only the source that opened this dialog can confirm via a fresh actual
  // ENTER surface. Exactly one durable programme revision is allowed.
  aim(b,'programKey','Key_ENTER');complete(b);
  const bank1=h.programStatus().memory.revision;assert.equal(bank1,bank0+1);assert.equal(h.programStatus().screen.dialog,null);
  assert.equal(report().revision,0);assert.equal(report().operations.length,0);
  // A queued foreign input stays revoked even if the owning source loses
  // visibility/disconnects before the foreign success reaches the runtime.
  aim(b,'programKey','Key_SAVE');aim(c,'programKey','Key_ENTER');
  assert.ok(edge('selectstart',c));assert.ok(edge('selectstart',b));assert.ok(edge('select',b));assert.ok(edge('selectend',b));
  assert.equal(h.programStatus().screen.dialog,'save');adapter.remove(b);
  const afterPromptLoss=raw();assert.equal(h.programStatus().screen.dialog,null);
  assert.equal(edge('select',c),false);assert.equal(edge('selectend',c),false);
  assert.equal(raw(),afterPromptLoss);assert.equal(h.programStatus().memory.revision,bank1);
  aim(b,'programKey','Key_SAVE');aim(c,'programKey','Key_ENTER');
  assert.ok(edge('selectstart',c));assert.ok(edge('selectstart',b));assert.ok(edge('select',b));assert.ok(edge('selectend',b));
  assert.equal(h.programStatus().screen.dialog,'save');poses.delete(b.targetRaySpace);adapter.update(frame);
  const afterPoseLoss=raw();assert.equal(h.programStatus().screen.dialog,null);
  assert.equal(edge('select',c),false);assert.equal(edge('selectend',c),false);assert.equal(raw(),afterPoseLoss);
  assert.equal(h.programStatus().memory.revision,bank1);
  // A real already-held search is the converse interleaving. A competing
  // SAVE cannot open a dialog while the actual physical hold exists, and
  // must not remove its owner's ability to complete/cancel that search.
  assert.ok(h.action(stationOwner,{type:'aim',index:0}).ok);advance(800);
  aim(c,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart',c));advance(800);
  assert.equal(report().setup.phase,'search1');const beforeCompetingSave=raw(),heldOwner=other.userData.nativeWedgeOwner;
  aim(b,'programKey','Key_SAVE');complete(b);
  assert.equal(raw(),beforeCompetingSave);assert.equal(h.programStatus().screen.dialog,null);assert.equal(h.cycleOwner,heldOwner);
  assert.ok(edge('select',c));assert.ok(edge('selectend',c));advance(800);assert.equal(report().setup.phase,'loop');
  adapter.remove(c);advance(800);assert.equal(report().setup.phase,'reset');assert.equal(report().revision,0);assert.equal(h.programStatus().memory.revision,bank1);

  // A single actual source can complete both contacts, but a lost pose at
  // the settled second search cannot convert end-only to a second bond.
  assert.ok(h.action(stationOwner,{type:'aim',index:0}).ok);advance(800);aim(c,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart',c));advance(800);assert.ok(edge('select',c));assert.ok(edge('selectend',c));advance(800);
  assert.equal(report().setup.phase,'loop');assert.ok(h.action(stationOwner,{type:'aim',index:1}).ok);advance(800);
  aim(c,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart',c));advance(800);poses.delete(c.targetRaySpace);adapter.update(frame);advance(800);
  assert.equal(report().setup.phase,'reset');assert.equal(report().revision,0);assert.equal(report().operations.length,0);
  // Repeat with valid current source/pose and genuine success for both.
  assert.ok(h.action(stationOwner,{type:'aim',index:0}).ok);advance(800);aim(c,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart',c));advance(800);assert.ok(edge('select',c));assert.ok(edge('selectend',c));advance(800);
  assert.ok(h.action(stationOwner,{type:'aim',index:1}).ok);advance(800);aim(c,'gesture','Semi_Auto_Trigger');assert.ok(edge('selectstart',c));advance(800);assert.ok(edge('select',c));assert.ok(edge('selectend',c));advance(800);
  assert.equal(report().revision,1);assert.equal(report().operations.length,1);assert.equal(report().setup.phase,'reset');
  const accepted=raw();aim(c,'power','Power_Rocker');
  assert.equal(edge('selectend',c),false);assert.equal(raw(),accepted);
  current={};assert.equal(edge('selectstart',c),false);current=session;
  session.visibilityState='hidden';assert.equal(edge('selectstart',c),false);session.visibilityState='visible';
  assert.ok(edge('selectstart',c));aim(c,'programKey','Key_SAVE');assert.ok(edge('select',c));assert.equal(raw(),accepted);assert.equal(h.programStatus().screen.dialog,null);
  // Reconnect is a distinct XRInputSource, even in the same right slot.
  adapter.remove(c);const d={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'right'};
  right.source=d;session.inputSources=[b,d];aim(d,'power','Power_Rocker');
  assert.equal(edge('selectstart',c),false);assert.equal(edge('selectend',c),false);
  assert.ok(edge('selectstart',d));const reconnect=other.userData.nativeWedgeOwner;assert.ok(reconnect);
  session.visibilityState='hidden';adapter.update(frame);session.visibilityState='visible';
  assert.equal(edge('select',d),false);assert.equal(raw(),accepted);
  assert.ok(edge('selectstart',d));assert.notEqual(other.userData.nativeWedgeOwner,reconnect);adapter.remove(d);
  const hand={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'right',hand:new Map(['wrist','index-finger-tip','thumb-tip'].map(x=>[x,{}]))};
  right.source=hand;session.inputSources=[b,hand];aim(hand,'power','Power_Rocker');
  assert.equal(edge('selectstart',hand),false);
  const handFrame={...frame,getJointPose:joint=>joint===hand.hand.get('thumb-tip')?null:{transform:{matrix:new T.Matrix4().toArray()}}};
  assert.equal(edge('selectstart',hand,handFrame),false);assert.equal(raw(),accepted);
  right.source=c;session.inputSources=[b,c];aim(c,'power','Power_Rocker');assert.ok(edge('selectstart',c));graphic=false;assert.ok(edge('select',c));assert.equal(raw(),accepted);graphic=true;
  adapter.close();setXR(false);room.end();
});

test('deferred XR select must not cross installed/temporary native station claims (synthetic XR frames, actual geometry)',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,manager,camera,storage,ready,step,setXR,frame:ownerFrame}=await routeFixture(t,actual,nav,undefined,()=>true,'installed');
  room.start('bond',3);await ready();
  const original=detail.get('08-02'),firstClaim=original.owner,key=sessionApi.STORAGE_KEY;
  const source={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'right'},controller=new T.Group(),rig=new T.Group();
  const peer={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'left'},peerController=new T.Group();
  controller.visible=peerController.visible=true;controller.userData.nativeWedgeManaged=peerController.userData.nativeWedgeManaged=true;
  const item={source,controller},other={source:peer,controller:peerController},session={visibilityState:'visible',inputSources:[source,peer]},reference={};
  const poses=new Map();let retireDuringProbe=false,probeCalls=0;
  const frame={session,getPose(space,ref){assert.equal(ref,reference);const pose=poses.get(space);return pose?{transform:{matrix:pose}}:null;}};
  const adapter=createNativeWedgeXRInput({T,session,currentSession:()=>session,referenceSpace:()=>reference,rig,
    resolveSource:s=>[item,other].find(x=>x.source===s),eligible:()=>room.nativeXREligible(),graphics:()=>true,claim:()=>room.nativeXRClaim(),
    probe:(k,ray)=>{
      probeCalls++;const target=room.nativeXRTarget(k,ray);
      if(retireDuringProbe){
        assert.ok(target,'The actual native control was found before the owner-frame change');
        retireDuringProbe=false;ownerFrame.matrix.elements[12]+=.015;ownerFrame.updateMatrixWorld(true);
      }
      return target;
    },press:(owner,k,ray)=>room.nativeXRPress(owner,k,ray),
    move:(owner,ray)=>room.nativeXRMove(owner,ray),release:(owner,lost)=>room.nativeXRRelease(owner,lost),
    cancel:owner=>room.nativeXRCancel(owner),occupied:owner=>room.nativeXROccupied(owner),prompt:()=>room.nativeXRPrompt()});
  t.after(()=>adapter.close());
  function aim(name,which=source){
    const w=room.nativeWedgeAudit(camera).worldRays[name];assert.ok(w,'Actual eligible '+name+' at current physical placement');
    const o=new T.Vector3(...w.origin),d=new T.Vector3(...w.direction);
    rayPose(o,d,which);
  }
  function rayPose(o,d,which=source){
    poses.set(which.targetRaySpace,new T.Matrix4().lookAt(o,o.clone().add(d),new T.Vector3(0,1,0)).setPosition(o).toArray());
  }
  const event=(type,which=source,eventFrame=frame)=>adapter.event(type,{inputSource:which,frame:eventFrame});
  const act=(name,which=source)=>{aim(name,which);assert.ok(event('selectstart',which));assert.ok(adapter.consume(which,'selectstart'));assert.ok(event('select',which));assert.ok(event('selectend',which));assert.ok(adapter.consume(which,'selectend'));};
  setXR(true);aim('power');
  const before=storage.getItem(key);assert.ok(event('selectstart'));assert.ok(adapter.consume(source,'selectstart'));assert.equal(storage.getItem(key),before);
  assert.equal(manager.report().placement.mode,'installed-owner');
  room.command('wedgePlacement');await ready();assert.equal(manager.report().placement.mode,undefined);
  const next=detail.get('08-02');assert.notEqual(next.owner,firstClaim);assert.equal(storage.getItem(key),before);
  aim('power');
  adapter.update(frame); // explicitly retire old claim before the invalid start
  const wrongSession={...frame,session:{}};
  assert.ok(event('selectstart',source,wrongSession),'Invalid start cannot reset a retired native gesture');
  assert.ok(adapter.consume(source,'selectstart'),'Invalid stale start is not a generic slot action');
  assert.ok(event('select'));assert.ok(event('selectend'));
  assert.ok(adapter.consume(source,'selectend'),'Stale selectend cannot become a generic Three slot action');
  assert.equal(storage.getItem(key),before,'A pre-switch delayed select may not actuate the successor station');
  assert.equal(next.report().setup.power,false);
  // Fresh acquisition on the same valid claim still actuates the actual key.
  act('power');assert.equal(next.report().setup.power,true);assert.notEqual(storage.getItem(key),before);
  // The opposite transition must also revoke a queued ENTER. That old
  // source is not allowed to cancel or confirm a new claim's real SAVE.
  aim('enter');assert.ok(event('selectstart'));assert.ok(adapter.consume(source,'selectstart'));
  room.command('wedgePlacement');await ready();
  const installed=detail.get('08-02'),installedClaim=installed.owner;
  assert.equal(manager.report().placement.mode,'installed-owner');assert.notEqual(installedClaim,firstClaim);
  act('keySave',peer);assert.equal(installed.programStatus().screen.dialog,'save');
  const promptBytes=storage.getItem(key),bankBefore=installed.programStatus().memory.revision;
  aim('enter');assert.ok(event('select'));assert.ok(event('selectend'));
  assert.ok(adapter.consume(source,'selectend'));assert.equal(storage.getItem(key),promptBytes);
  assert.equal(installed.programStatus().screen.dialog,'save');assert.equal(installed.programStatus().memory.revision,bankBefore);
  act('enter',peer);assert.equal(installed.programStatus().screen.dialog,null);
  assert.equal(installed.programStatus().memory.revision,bankBefore+1);
  // A genuine current-frame start at the actual nonnative route card
  // after retiring a prior native claim must not be falsely consumed.
  aim('power');assert.ok(event('selectstart'));assert.ok(adapter.consume(source,'selectstart'));
  room.command('wedgePlacement');await ready();adapter.update(frame);
  const card=scene.getObjectByName('Pilot route card');assert.ok(card?.visible);
  scene.updateMatrixWorld(true);
  // Original NEXT target at (u=.83, canvas y=138) is unchanged.
  const end=card.localToWorld(new T.Vector3((.83-.5)*.53,(.5-138/368)*.19,0));
  const o=camera.getWorldPosition(new T.Vector3()),d=end.clone().sub(o).normalize(),cardRay=new T.Raycaster(o,d,.001,4);
  assert.equal(room.nativeXRTarget(controller,cardRay),null);rayPose(o,d);
  const beforeTravel=storage.getItem(key);
  assert.equal(event('selectstart'),false);assert.equal(adapter.consume(source,'selectstart'),false);
  assert.ok(room.select(controller,cardRay),'Actual routed nonnative card still handles its original Next hit');
  step(3);assert.equal(room.nativeWedgeAudit(camera),null);
  assert.equal(event('selectend'),false);assert.equal(adapter.consume(source,'selectend'),false);
  assert.equal(storage.getItem(key),beforeTravel);
  room.command('back');await ready();room.command('wedgePlacement');await ready();
  const rebound=detail.get('08-02');assert.equal(manager.report().placement.mode,'installed-owner');
  // Unannounced real owner-frame change before the next room update must
  // retire the exact active station claim before delayed discrete success.
  aim('power');assert.ok(event('selectstart'));assert.ok(adapter.consume(source,'selectstart'));const accepted=storage.getItem(key);
  ownerFrame.matrix.elements[12]+=.015;ownerFrame.updateMatrixWorld(true);
  assert.ok(event('select'));assert.ok(event('selectend'));assert.equal(storage.getItem(key),accepted);
  assert.equal(rebound.owner,null);assert.equal(room.nativeWedgeAudit(camera),null);
  assert.equal(room.nativeXRClaim(),null);assert.equal(room.nativeXREligible(),false);
  // Re-certify only by explicit placement choices. A genuine native ray
  // which loses the claim inside physical hit resolution must still be
  // consumed, not handed to the generic Three slot dispatcher.
  ownerFrame.matrix.elements[12]-=.015;ownerFrame.updateMatrixWorld(true);
  room.command('wedgePlacement');await ready();room.command('wedgePlacement');await ready();
  assert.equal(manager.report().placement.mode,'installed-owner');
  aim('power');retireDuringProbe=true;
  assert.ok(event('selectstart'));assert.ok(adapter.consume(source,'selectstart'));assert.equal(retireDuringProbe,false);
  assert.ok(event('select'));assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(storage.getItem(key),accepted);assert.equal(room.nativeXRClaim(),null);assert.equal(room.nativeWedgeAudit(camera),null);
  // A retired source with NO native claim must still be able to start an
  // independently valid real route-card gesture. No native probe/press.
  ownerFrame.matrix.elements[12]-=.015;ownerFrame.updateMatrixWorld(true);
  room.command('wedgePlacement');await ready();room.command('wedgePlacement');await ready();
  aim('power');assert.ok(event('selectstart'));assert.ok(adapter.consume(source,'selectstart'));
  ownerFrame.matrix.elements[12]+=.015;ownerFrame.updateMatrixWorld(true);adapter.update(frame);step(3);
  assert.equal(room.nativeXRClaim(),null);assert.equal(room.nativeXREligible(),false);
  const blockedCard=scene.getObjectByName('Pilot route card');assert.ok(blockedCard?.visible);
  scene.updateMatrixWorld(true);
  const blockedNext=blockedCard.localToWorld(new T.Vector3((.83-.5)*.53,(.5-138/368)*.19,0));
  const blockedEye=camera.getWorldPosition(new T.Vector3()),blockedDir=blockedNext.clone().sub(blockedEye).normalize();
  const blockedRay=new T.Raycaster(blockedEye,blockedDir,.001,4);rayPose(blockedEye,blockedDir);
  const beforeProbe=probeCalls;
  assert.ok(event('selectstart',source,{...frame,session:{}}));assert.ok(adapter.consume(source,'selectstart'));
  assert.equal(probeCalls,beforeProbe);
  assert.equal(event('selectstart'),false);assert.equal(adapter.consume(source,'selectstart'),false);
  assert.equal(probeCalls,beforeProbe,'No native probe without a claim');
  assert.ok(room.select(controller,blockedRay),'No-claim actual route card still handles its original Next hit');
  step(3);assert.equal(room.nativeWedgeAudit(camera),null);
  assert.equal(event('selectend'),false);assert.equal(adapter.consume(source,'selectend'),false);
  assert.equal(storage.getItem(key),accepted);
  adapter.close();setXR(false);room.end();
});

test('actual in-world Bond4 placement card is a discrete source-owned XR choice, including a blocked owner seat (synthetic XR frames, actual card/rig rays)',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const observed={drawText:[],downloads:[]};let graphicsHealthy=true,latePermit=null,lateProbe=null,permits=0;
  const {room,detail,scene,manager,camera,storage,ready,step,setXR,setEyeHeight,advanceClock,note}=await routeFixture(t,actual,nav,undefined,()=>graphicsHealthy,'installed',observed);
  room.start('bond',3);await ready();setXR(true);step(2);
  const source={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'right'},
    peer={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'left'};
  const controller=new T.Group(),peerController=new T.Group(),rig=new T.Group();
  controller.visible=peerController.visible=true;
  controller.userData.nativeWedgeManaged=peerController.userData.nativeWedgeManaged=true;
  const items=[{source,controller},{source:peer,controller:peerController}],session={visibilityState:'visible',inputSources:[source,peer]};let reference={};
  const poses=new Map();
  const frame={session,getPose(space,ref){assert.equal(ref,reference);const pose=poses.get(space);return pose?{transform:{matrix:pose}}:null;}};
  const adapter=createNativeWedgeXRInput({T,session,currentSession:()=>session,referenceSpace:()=>reference,rig,
    resolveSource:s=>items.find(x=>x.source===s),eligible:()=>!!(room.nativeXREligible()||room.nativeXRPlacementClaim()),graphics:()=>graphicsHealthy,
    claim:()=>room.nativeXRClaim()??room.nativeXRPlacementClaim(),probe:(k,ray)=>{
      const target=room.nativeXRTarget(k,ray);
      if(lateProbe&&target?.type==='wedgePlacement'){const change=lateProbe;lateProbe=null;change();}
      return target;
    },
    press:(owner,k,ray,admitted)=>room.nativeXRPress(owner,k,ray,admitted,original=>{
      permits++;const change=latePermit;latePermit=null;change?.();
      assert.equal(original,admitted);assert.ok(Object.isFrozen(original)&&Object.isFrozen(original.target));
      return graphicsHealthy&&session.visibilityState==='visible'&&room.active&&original.session===session&&
        original.startFrame?.session===session&&original.selectFrame?.session===session&&original.reference===reference&&
        session.inputSources.includes(original.source)&&items.find(item=>item.controller===k)?.source===original.source&&
        k.visible&&original.current();
    }),move:(owner,ray)=>room.nativeXRMove(owner,ray),
    release:(owner,lost)=>room.nativeXRRelease(owner,lost),cancel:owner=>room.nativeXRCancel(owner),
    occupied:owner=>room.nativeXROccupied(owner),prompt:()=>room.nativeXRPrompt()});
  t.after(()=>adapter.close());
  const event=(type,which=source,eventFrame=frame)=>adapter.event(type,{inputSource:which,frame:eventFrame});
  const rayPose=(ray,which=source)=>{
    const {origin,direction}=ray.ray;
    poses.set(which.targetRaySpace,new T.Matrix4().lookAt(origin,origin.clone().add(direction),new T.Vector3(0,1,0)).setPosition(origin).toArray());
  };
  const aimNative=(name,which=source)=>{
    const w=room.nativeWedgeAudit(camera).worldRays[name];assert.ok(w,'actual current '+name);
    const ray=new T.Raycaster(new T.Vector3(...w.origin),new T.Vector3(...w.direction),.001,4);
    rayPose(ray,which);return ray;
  };
  const aimCard=(u=.85,y=87,which=source)=>{
    const cards=scene.getObjectsByProperty('name','Pilot route card').filter(card=>{
      for(let node=card;node;node=node.parent)if(!node.visible)return false;
      return true;
    });
    assert.equal(cards.length,1,'Exactly one existing active route card');const card=cards[0];
    scene.updateMatrixWorld(true);
    const target=card.localToWorld(new T.Vector3((u-.5)*.53,(.5-y/368)*.19,0));
    const eye=camera.getWorldPosition(new T.Vector3()),ray=new T.Raycaster(eye,target.sub(eye).normalize(),.001,4);
    const hit=ray.intersectObject(card,false)[0];assert.ok(hit);
    close(hit.uv.x,u);close((1-hit.uv.y)*368,y,.0001);
    rayPose(ray,which);return ray;
  };
  const start=which=>{assert.ok(event('selectstart',which));assert.ok(adapter.consume(which,'selectstart'));};
  const finish=which=>{assert.ok(event('select',which));assert.ok(event('selectend',which));assert.ok(adapter.consume(which,'selectend'));};
  const activate=(name,which=source)=>{aimNative(name,which);start(which);finish(which);};
  const choose=(which=source)=>{aimCard(.85,87,which);start(which);finish(which);};
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const key=sessionApi.STORAGE_KEY,raw=()=>storage.getItem(key),pkg=()=>JSON.stringify(restore(JSON.parse(storage.getItem('palace.foundry.1'))).assembly);
  const canonicalCarrier=pkg(),installed=()=>manager.report()?.placement?.mode==='installed-owner';
  const physical=()=>detail.get('08-02'),initial=physical().owner;
  assert.equal(camera.position.y,1.64);assert.equal(installed(),true);
  assert.ok(observed.drawText.some(a=>a[0]==='Use temporary visit'&&a[1]===700&&a[2]===94&&a[3]===310));
  assert.ok(observed.drawText.some(a=>a[0]==='SAVE ↓'&&a[1]===698&&a[2]===42));
  assert.ok(observed.drawText.some(a=>a[0]==='LOG  >'&&a[1]===875&&a[2]===42));
  assert.ok(aimCard()&&room.nativeXRPlacementClaim());
  const picked=room.nativeXRTarget(controller,aimCard());assert.equal(picked.type,'wedgePlacement');
  assert.equal(picked.control,'installed-owner');assert.equal(picked.surface,room.nativeXRPlacementClaim());
  for(const [u,y] of [[.669,87],[.85,65.9],[.85,108.1],[.40,87]])
    assert.equal(room.nativeXRTarget(controller,aimCard(u,y)),null,'Outside the exact new caption hotspot retains old routing');
  for(const [u,y] of [[.671,66.1],[.999,107.9]])
    assert.equal(room.nativeXRTarget(controller,aimCard(u,y))?.type,'wedgePlacement');
  // The new target cannot fall through to the ordinary generic card
  // dispatcher, grip, unowned native press, invalid source or end-only.
  assert.ok(room.select(controller,aimCard()));assert.ok(room.grip(controller,aimCard()));room.drop(controller,true);
  assert.equal(room.nativeXRPress(Symbol('foreign source'),controller,aimCard()),false);
  assert.equal(installed(),true);assert.equal(raw(),null);assert.equal(pkg(),canonicalCarrier);
  assert.equal(event('selectstart',source,{...frame,session:{}}),false);
  assert.ok(room.select(controller,aimCard()));assert.equal(installed(),true);
  start(source);
  assert.equal(typeof controller.userData.nativeWedgeOwner,'symbol');
  assert.equal(room.nativeXRPress(controller.userData.nativeWedgeOwner,controller,aimCard()),false,'An actual token without the caller live permit may not dispatch the card');
  assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(installed(),true);assert.equal(raw(),null);
  // Original card hits still go to generic routing, not the new action.
  const generic=(u,y)=>{const ray=aimCard(u,y);assert.equal(room.nativeXRTarget(controller,ray),null);assert.equal(event('selectstart'),false);assert.ok(room.select(controller,ray));return ray;};
  generic(.75,42);assert.match(observed.downloads.at(-1),/^palace-run-bond-/);
  const face=scene.getObjectByName('Enlarged instrument display'),chart=face.material.map;
  generic(.9,42);assert.equal(room.mapOpen,true);assert.notEqual(face.material.map,chart);room.command('close');step(2);
  generic(.3,87);assert.equal(room.mapOpen,true);assert.equal(face.material.map,chart);room.command('close');step(2);
  generic(.5,138);assert.equal(room.mapOpen,true);room.command('close');step(2);
  generic(.84,138);step(2);assert.equal(room.nativeXRPlacementClaim(),null);assert.equal(room.nativeWedgeAudit(camera),null);
  // The same former caption region is still the map on other stops.
  generic(.85,87);assert.equal(room.mapOpen,true);room.command('close');step(2);
  const staleVisible=aimCard(.85,87); // ray in the previous stop/card frame
  generic(.16,138);
  assert.equal(room.nativeXRPlacementClaim(),null,'A previous stop card is not a current drawn placement control before the next frame');
  assert.equal(room.nativeXRTarget(controller,staleVisible),null);
  assert.ok(room.select(controller,staleVisible),'Generic hit may not reinterpret a not-yet-drawn placement region');
  assert.equal(room.mapOpen,false);assert.equal(new URL(location.href).searchParams.get('wedgePlacement'),'installed');
  await ready();assert.equal(installed(),true);assert.equal(pkg(),canonicalCarrier);
  assert.equal(typeof room.nativeXRPlacementClaim(),'symbol');
  // An actual raw bank SAVE and a real held search on the source machine.
  activate('power');advance(800);activate('keySave');activate('enter');
  assert.equal(physical().programStatus().memory.revision,1);
  // A placement ray from another tracked source cannot cancel or inherit
  // the first source's real instrument programme confirmation.
  activate('keySave');assert.equal(physical().programStatus().screen.dialog,'save');const openPrompt=raw();
  aimCard(.85,87,peer);start(peer);
  assert.equal(event('select',peer),false);assert.equal(event('selectend',peer),false);
  assert.equal(raw(),openPrompt);assert.equal(installed(),true);
  assert.equal(physical().programStatus().screen.dialog,'save');
  activate('escape');assert.equal(physical().programStatus().screen.dialog,null);
  assert.equal(physical().programStatus().memory.revision,1);
  let h=physical(),owner=h.owner;assert.ok(h.action(owner,{type:'mount'}).ok);
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  aimNative('semi');start(source);advance(800);assert.equal(h.report().setup.phase,'search1');
  const duringHold=raw(),heldOwner=h.holding;
  aimCard(.85,87,peer);start(peer);finish(peer);
  assert.equal(installed(),true);assert.equal(raw(),duringHold);assert.equal(h.holding,heldOwner);
  assert.match(note(),/Release any held part or control/);
  assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));advance(800);
  assert.equal(h.report().setup.phase,'reset');assert.equal(h.report().revision,0);
  // Complete the actual virtual two-contact coupon first so placement
  // custody tests carry real accepted geometry and instrument memory.
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  aimNative('semi');start(source);advance(800);finish(source);advance(800);
  assert.equal(h.report().setup.phase,'loop');
  assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);
  aimNative('semi');start(source);advance(800);finish(source);advance(800);
  assert.equal(h.report().revision,1);assert.equal(h.report().operations.length,1);
  const accepted=raw(),bank=JSON.parse(accepted).programBank;assert.equal(bank.revision,1);
  // An equivalent live plan refresh reentrantly occurring JUST AFTER
  // successful first pick may not allow the final second pick to inherit
  // a different painted card epoch while the physical claim is unchanged.
  aimCard();start(source);
  const samePhysical=room.nativeXRClaim(),firstCard=room.nativeXRPlacementClaim(),beforeProbePermit=permits;
  const [rx,ry,rz,ra]=plan.defaultPoses['08-03'];
  lateProbe=()=>{
    room.moveStation('08-03',new T.Matrix4().makeRotationY(ra).setPosition(rx,ry,rz),'release');step(2);
    assert.equal(room.nativeXRClaim(),samePhysical);assert.notEqual(room.nativeXRPlacementClaim(),firstCard);
  };
  assert.ok(event('select'));assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(lateProbe,null);assert.equal(permits,beforeProbePermit,'Second pick rejected the originally admitted stale epoch before invoking its permit');
  assert.equal(installed(),true);assert.equal(raw(),accepted);
  // Same-slot source substitution in that exact reentrant interval must
  // not be reinterpreted as successful input from the successor source.
  const replacement={targetRayMode:'tracked-pointer',targetRaySpace:{},handedness:'right'};
  aimCard();start(source);const exactEpoch=room.nativeXRPlacementClaim(),exactClaim=room.nativeXRClaim();
  lateProbe=()=>{
    items[0].source=replacement;session.inputSources=[replacement,peer];
    assert.equal(room.nativeXRPlacementClaim(),exactEpoch);assert.equal(room.nativeXRClaim(),exactClaim);
  };
  assert.ok(event('select'));assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(lateProbe,null);assert.equal(installed(),true);assert.equal(raw(),accepted);
  // Fresh real raw start/success from that replacement source is allowed.
  choose(replacement);await ready();assert.equal(installed(),false);assert.equal(raw(),accepted);
  choose(replacement);await ready();assert.equal(installed(),true);assert.equal(raw(),accepted);
  items[0].source=source;session.inputSources=[source,peer];
  // A raw reference-space replacement also cannot reinterpret a prior start.
  aimCard();start(source);const priorReference=reference;reference={};
  assert.ok(event('select'));assert.equal(event('selectend'),false);adapter.consume(source,'selectend');
  reference=priorReference;assert.equal(installed(),true);assert.equal(raw(),accepted);
  // A stale card epoch is rejected even if an identical native mount
  // remains the actual physical station claim after a plan refresh.
  aimCard();start(source);const stablePhysical=room.nativeXRClaim(),oldCard=room.nativeXRPlacementClaim();
  const [px,py,pz,pa]=plan.defaultPoses['08-03'];
  room.moveStation('08-03',new T.Matrix4().makeRotationY(pa).setPosition(px,py,pz),'release');step(2);
  assert.equal(room.nativeXRClaim(),stablePhysical);assert.notEqual(room.nativeXRPlacementClaim(),oldCard);
  aimCard();assert.ok(event('select'));assert.equal(event('selectend'),false);adapter.consume(source,'selectend');
  assert.equal(installed(),true);assert.equal(raw(),accepted);
  // A queued placement cannot inherit a different route visit or owner.
  aimCard();start(source);room.command('next');step(2);room.command('back');await ready();
  aimCard();assert.ok(event('select'));assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(installed(),true);assert.equal(raw(),accepted);
  // Genuine loss/visibility does not operate a discrete placement.
  aimCard();start(source);session.visibilityState='hidden';adapter.update(frame);session.visibilityState='visible';
  assert.equal(event('select'),false);assert.equal(event('selectend'),false);
  assert.equal(installed(),true);assert.equal(raw(),accepted);
  aimCard();start(source);poses.delete(source.targetRaySpace);adapter.update(frame);aimCard();
  assert.equal(event('select'),false);assert.equal(event('selectend'),false);
  assert.equal(installed(),true);assert.equal(raw(),accepted);
  // Deliberate interleavings at the final mutation boundary, AFTER the
  // actual card was picked again. These inject test-scene liveness changes,
  // not successful XR events or actual GPU hardware failures.
  const permitBefore=permits;
  aimCard();start(source);latePermit=()=>{session.inputSources=[peer];};
  assert.ok(event('select'));assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(latePermit,null);assert.equal(permits,permitBefore+1);
  assert.equal(installed(),true);assert.equal(raw(),accepted);session.inputSources=[source,peer];
  aimCard();start(source);latePermit=()=>{room.command('next');};
  assert.ok(event('select'));assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  step(2);assert.equal(room.nativeXRPlacementClaim(),null);assert.equal(room.nativeWedgeAudit(camera),null);
  assert.equal(permits,permitBefore+2);assert.equal(raw(),accepted);
  // Route travel is deliberate, but the stale card action must not have
  // switched placement or recertified the successor after that travel.
  room.command('back');await ready();assert.equal(installed(),true);
  aimCard();start(source);latePermit=()=>{graphicsHealthy=false;};
  assert.ok(event('select'));assert.equal(graphicsHealthy,false);assert.equal(permits,permitBefore+3);
  assert.ok(event('selectend'));assert.ok(adapter.consume(source,'selectend'));
  assert.equal(raw(),accepted);assert.equal(new URL(location.href).searchParams.get('wedgePlacement'),'installed');
  graphicsHealthy=true;room.start('bond',3);await ready();assert.equal(installed(),true);
  // Successful new actual standing ray switches the shared placement.
  choose();
  assert.equal(room.nativeXRPlacementClaim(),null,'No new placement claim before the selected card is actually redrawn');
  await ready();assert.equal(installed(),false);assert.equal(raw(),accepted);
  assert.notEqual(physical().owner,initial);
  assert.ok(observed.drawText.some(a=>a[0]==='Use installed owner'&&a[1]===700&&a[2]===94&&a[3]===310));
  // Same real physical card target remains usable with a seated eye;
  // changing posture and revisiting lays out the existing card again.
  setEyeHeight(1.16);room.start('bond',3);await ready();assert.equal(camera.position.y,1.16);
  choose();await ready();assert.equal(installed(),true);assert.equal(raw(),accepted);assert.equal(pkg(),canonicalCarrier);
  // A real transformed neighboring owner row blocks installed, withdraws
  // physical lease/audit and leaves only a distinct route-card choice.
  const neighbor=plan.sourceFootprints.stations['08-01'],row=plan.revisedFootprints.stations['08-02'];
  const obstruction=new T.Matrix4().makeTranslation(row[0]-neighbor[0],row[6]-neighbor[6],row[1]-neighbor[1]);
  room.moveStation('08-01',obstruction,'release');step(5);
  assert.equal(room.nativeXRClaim(),null);assert.equal(room.nativeXREligible(),false);
  assert.equal(room.nativeWedgeAudit(camera),null);assert.match(manager.notice,/08-01/);
  const blockedChoice=room.nativeXRPlacementClaim();assert.equal(typeof blockedChoice,'symbol');
  // No actual metric rig can be operated through the card-only claim.
  assert.ok(room.nativeXRTarget(controller,aimCard())?.type==='wedgePlacement');
  assert.equal(room.nativeXRPress(Symbol('unvalidated'),controller,aimCard()),false);
  assert.ok(room.select(controller,aimCard()));assert.equal(room.nativeXRClaim(),null);
  assert.equal(event('selectstart',source,{...frame,session:{}}),false);
  assert.ok(room.select(controller,aimCard()));assert.equal(room.nativeXRClaim(),null);
  // The card-only claim does not take over the original navigation hits.
  generic(.84,138);step(2);assert.equal(room.nativeXRPlacementClaim(),null);
  generic(.16,138);step(4);assert.equal(room.nativeXRClaim(),null);assert.equal(typeof room.nativeXRPlacementClaim(),'symbol');
  assert.equal(raw(),accepted);
  // Explicit blocked-owner->temporary is allowed, and explicit return
  // refuses the still obstructed installed location without a fallback.
  choose();await ready();assert.equal(installed(),false);assert.equal(raw(),accepted);
  choose();step(5);
  assert.equal(room.nativeXRClaim(),null);assert.equal(room.nativeWedgeAudit(camera),null);
  assert.notEqual(room.nativeXRPlacementClaim(),blockedChoice);assert.equal(raw(),accepted);
  // Legacy comparator is not a native placement mode. The old caption
  // area maps exactly as before, without the new admission.
  room.command('wedgeComparator');step(4);assert.equal(room.nativeXRPlacementClaim(),null);
  generic(.85,87);assert.equal(room.mapOpen,true);room.command('close');step(2);
  room.command('wedgeComparator');step(4);assert.equal(room.nativeXRClaim(),null);
  // Deliberate move/re-certification: restore the known source owner row,
  // explicitly choose the temporary visit and then the installed seat.
  const [nx,ny,nz,na]=plan.defaultPoses['08-01'];
  room.moveStation('08-01',new T.Matrix4().makeRotationY(na).setPosition(nx,ny,nz),'release');
  room.start('bond',3);await ready();assert.equal(installed(),true);
  choose();await ready();assert.equal(installed(),false);
  choose();await ready();assert.equal(installed(),true);
  assert.equal(raw(),accepted);assert.deepEqual(JSON.parse(raw()).programBank,bank);
  assert.equal(pkg(),canonicalCarrier);
  adapter.close();setXR(false);room.end();assert.equal(room.nativeXRPlacementClaim(),null);
});

test('actual recovered route source private anchor, CultureRoom card and items, and table/lamp roots account only known subset',async t=>{
 const {observeKnownSceneSourceRootRoster}=await import('../src/lib/crystal-palace/scene-source-root-roster.js'),{observeWorkingDetailRootRoster}=await import('../src/lib/crystal-palace/working-detail.js');
 const {observeCultureRootRoster}=await import('../src/lib/crystal-palace/culture/room.js'),{createTableModel}=await import('../src/lib/crystal-palace/table-model.js'),{createPalaceLamps}=await import('../src/lib/crystal-palace/palace-lamps.js');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 const f=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{roster:true,locks:navigator.locks});
 const {room,detail,manager,scene,storage,ready,proxy,frame,setXR,step}=f;
 room.start('bond',3);await ready();setXR(true);step(3);
 const h=detail.get('08-02'),owner=h.owner,table=createTableModel(plan,{sourceScene:scene}),lighting=createPalaceLamps(scene);scene.add(table.group);t.after(()=>{table.dispose();lighting.dispose();});
 const args={scene,detail,culture:room,table,lighting},read=()=>observeKnownSceneSourceRootRoster(args),initial=read();
 assert.equal(initial.ok,false,initial.reason);assert.equal(initial.reason,'unknown-or-missing-direct-source-root');assert.deepEqual(initial.unknownRoots,[proxy,frame]);assert.equal(initial.knownRoots.length,4);
 assert.equal(initial.knownRoots.find(x=>x.object===h.anchor).source,'native-working-detail-08-02');
 const c=observeCultureRootRoster(room,scene),w=c.workbench;assert.ok(w&&w.items.length>0);assert.equal(w.card,scene.getObjectByName('Pilot route card'));assert.equal(w.strip.parent,w.card);assert.equal(w.subtreeCoverage,false);
 const pkg=w.items.find(x=>x.id==='pkg');assert.ok(pkg&&pkg.parent===pkg.object.parent&&pkg.mesh.parent===pkg.object);
 const cache=()=>{const a=[];scene.traverse(n=>a.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate]));return a;};
 const before=cache(),raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);assert.equal(read().reason,'unknown-or-missing-direct-source-root');assert.deepEqual(cache(),before);assert.equal(h.owner,owner);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
 assert.equal(observeWorkingDetailRootRoster({...detail},scene),null);assert.equal(observeCultureRootRoster({...room},scene),null);
 const {createRootRosterFrameDiagnostic}=await import('../src/lib/crystal-palace/palace-root-roster-frame-diagnostic.js');
 const ids=new WeakMap();let serial=0;const identify=o=>{if(!ids.has(o))ids.set(o,++serial);return ids.get(o);};
 const diagnostic=createRootRosterFrameDiagnostic(scene,identify);
 for(const [kind,source] of [['detail',detail],['culture',room],['table',table],['lighting',lighting]])assert.ok(diagnostic.bind(kind,source));
 const sample=(between=()=>{},complete=true)=>{const token={};assert.ok(diagnostic.begin(token));assert.ok(diagnostic.sample(token,'before'));between();assert.ok(diagnostic.sample(token,'after'));assert.ok(diagnostic.sample(token,'return'));return diagnostic.finish(token,complete,1,6);};
 const diagnosticBefore=cache(),stable=sample();assert.equal(stable.stablePartialInventory,true);assert.equal(stable.allActualDirectRootsKnown,false);
 assert.ok(stable.stages.every(s=>s.observation.knownCount===4&&s.observation.unknownCount===2&&s.observation.roots.filter(r=>!r.known).map(r=>r.identity).join()=== [identify(proxy),identify(frame)].join()));
 assert.equal(stable.completeScene,false);assert.equal(stable.renderedVisibilityVerified,false);assert.equal(stable.inputAuthority,false);assert.deepEqual(cache(),diagnosticBefore);
 const originalProxyVisible=proxy.visible;const hidden=sample(()=>{proxy.visible=!originalProxyVisible;});assert.equal(hidden.stablePartialInventory,false);proxy.visible=originalProxyVisible;
 const unavailable=sample(()=>{scene.remove(h.anchor);});assert.equal(unavailable.stablePartialInventory,false);scene.add(h.anchor);
 assert.equal(sample(()=>{},false).stablePartialInventory,false);
 const parent=h.anchor.parent,ord=parent.children.indexOf(h.anchor);parent.remove(h.anchor);assert.equal(read().reason,'working-detail-source-unavailable');parent.add(h.anchor);parent.children.splice(parent.children.indexOf(h.anchor),1);parent.children.splice(ord,0,h.anchor);assert.equal(read().knownRoots.length,4);
 const foreign=new T.Group();h.anchor.add(foreign);assert.equal(read().reason,'working-detail-source-unavailable');h.anchor.remove(foreign);
 const savedVisible=h.anchor.visible;h.anchor.visible=false;assert.equal(read().knownRoots.find(x=>x.object===h.anchor).visible,false);h.anchor.visible=savedVisible;
 const card=w.card,layer=w.layer,cardOrder=layer.children.indexOf(card),clone=card.clone();layer.add(clone);foreign.add(card);assert.equal(read().reason,'culture-source-unavailable');foreign.remove(card);layer.add(card);layer.children.splice(layer.children.indexOf(card),1);layer.children.splice(cardOrder,0,card);layer.remove(clone);assert.equal(read().knownRoots.length,4);
 const originalParent=pkg.parent,itemOrder=originalParent.children.indexOf(pkg.object);layer.add(pkg.object);assert.equal(read().reason,'culture-source-unavailable');originalParent.add(pkg.object);originalParent.children.splice(originalParent.children.indexOf(pkg.object),1);originalParent.children.splice(itemOrder,0,pkg.object);assert.equal(read().knownRoots.length,4);
 const fake=new T.Group();fake.name=h.anchor.name;scene.add(fake);assert.deepEqual(read().unknownRoots,[proxy,frame,fake]);scene.remove(fake);
 assert.equal(h.owner,owner);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
});

test('actual original 08-01 nominal callback diagnostic keeps pre-anchor plan, actual recovered native anchor, covered and changed source distinct',async t=>{
 const {createMachine08FrameDiagnostic}=await import('../src/lib/crystal-palace/palace-machine08-frame-diagnostic.js');
 const {createObservedPalaceSourceLoader,describePalaceGltfOriginal08_01}=await import('../src/lib/crystal-palace/gltf-source-root-provenance.js');
 const {createEquipmentTargets}=await import('../src/lib/crystal-palace/equipment-targets.js');
 const {createPalaceSubmittedFrameQA}=await import('../src/lib/crystal-palace/palace-submitted-frame-qa.js');
 const {createPalaceLamps}=await import('../src/lib/crystal-palace/palace-lamps.js');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 const {room,detail,scene,camera,storage,ready,frame}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{roster:true,machine08:true});
 // Recovered real native donor/route plus exact source registration and
 // original machines decoder. Only wrapper protocol/camera frame contract
 // is synthetic. The route fixture installed station uses original raw
 // source extras and actual approved layout transform.
 const rig=new T.Group();scene.add(rig);rig.add(camera);
 let renders=0;const gl={isContextLost:()=>false},canvas=new EventTarget(),qa=createPalaceSubmittedFrameQA({T,root:{dataset:{}},renderer:{getContext:()=>gl,render(){renders++;throw Error('no render');}},scene,rig,camera,canvas});
 const lamps=createPalaceLamps(scene);t.after(()=>{qa.dispose();lamps.dispose();});
 const loader=createObservedPalaceSourceLoader(scene,{machine08QAOwner:qa,lightingOwner:lamps});
 const data=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
 const gltf=await loader.parseModel('machines','https://buildthesimulation.com/models/crystal-palace-vr/machines-grab.glb?v=atrium1',data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
 lamps.prepare(gltf.scene);scene.add(gltf.scene);assert.ok(loader.observeAttached('machines'));
 const targets=createEquipmentTargets({sourceNominalQA:true});targets.setDefaultPoses(plan.defaultPoses);targets.register(gltf.scene);
 const ids=new WeakMap();let id=0;const identify=o=>{if(!ids.has(o))ids.set(o,++id);return ids.get(o);};
 const diagnostic=createMachine08FrameDiagnostic(T,scene,identify),replacementDiagnostic=createMachine08FrameDiagnostic(T,scene,identify,{replacementQA:true});
 for(const [kind,owner] of [['frame',qa],['targets',targets],['gltf',loader],['detail',detail],['plan',plan.revisedFootprints.stations['08-02']]]){assert.ok(diagnostic.bind(kind,owner),kind);assert.ok(replacementDiagnostic.bind(kind,owner),kind);}
 function sample(cam=camera,{between=()=>{},complete=true,layers=[cam.layers.mask],observer=diagnostic}={}){
  const token={};assert.ok(observer.begin(token));assert.ok(observer.sample(token,'before',cam));between();
  assert.ok(observer.sample(token,'after',cam));assert.ok(observer.sample(token,'return',cam));
  return observer.finish(token,complete,{ok:true,epoch:1,renderFrame:7,views:layers.map(layers=>({layers}))});
 }
 const before=sample();assert.equal(before.diagnosticCaptured,true);assert.equal(before.nominalOverviewBoundVerified,false);assert.equal(before.far,null);
 assert.equal(before.stages[0].observation.corridor.kind,'nominal-plan-pre-anchor');assert.equal(before.stages[0].observation.bound.nominalPlanSeparated,true);
 room.start('bond',3);await ready();const h=detail.get('08-02'),raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);
 const allCache=()=>{const a=[];scene.traverse(n=>a.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate]));return a;};
 const cache=allCache(),current=sample();
 console.log('Actual recovered native anchor nominal diagnostic fixture',JSON.stringify(current.stages[0].observation.corridor),current.reason);
 assert.equal(current.diagnosticCaptured,true);assert.equal(current.nominalOverviewBoundVerified,true);assert.equal(current.far,true);
 const observed=current.stages[0].observation;assert.equal(observed.corridor.kind,'current-anchor-nominal-segment');
 assert.equal(observed.corridor.anchor,identify(h.anchor));assert.equal(observed.corridor.sourceSurfaceContact,false);assert.equal(observed.bound.indexReferences,2622);
 assert.deepEqual(allCache(),cache);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
 const source=describePalaceGltfOriginal08_01(loader,scene,targets);assert.equal(source.covered,false);
 targets.coverInstrument('08-01',true);const covered=sample();assert.equal(covered.diagnosticCaptured,true);assert.equal(covered.nominalOverviewBoundVerified,false);assert.equal(covered.far,null);assert.equal(covered.reason,'original-overview-covered');
 const replacementUnknown=sample(camera,{observer:replacementDiagnostic});assert.equal(replacementUnknown.replacementDiagnosticCaptured,true);
 assert.equal(replacementUnknown.nominalRestingReplacementBoundVerified,false);assert.equal(replacementUnknown.replacementFar,null);
 assert.deepEqual(replacementUnknown.stages[0].observation.replacement,{bound:null,reason:'current-authenticated-resting-replacement-unavailable'});
 assert.equal(sample(camera,{observer:replacementDiagnostic,complete:false}).replacementDiagnosticCaptured,false);
 targets.coverInstrument('08-01',false);assert.equal(sample().far,true);
 const offset=frame.matrix.elements[12];frame.matrix.elements[12]+=.05;
 const drift=sample();assert.equal(drift.diagnosticCaptured,true);assert.equal(drift.nominalOverviewBoundVerified,false);assert.equal(drift.stages[0].observation.corridor.kind,'unknown');frame.matrix.elements[12]=offset;
 const pos=h.group.position.x;h.group.position.x+=.01;assert.equal(sample().stages[0].observation.corridor.kind,'unknown');h.group.position.x=pos;
 assert.equal(sample(camera,{complete:false}).diagnosticCaptured,false);
 assert.equal(sample(camera,{layers:[2]}).diagnosticCaptured,false);
 const changed=sample(camera,{between:()=>targets.coverInstrument('08-01',true)});assert.equal(changed.diagnosticCaptured,false);targets.coverInstrument('08-01',false);
 const eyes=[new T.PerspectiveCamera(),new T.PerspectiveCamera()];eyes[0].layers.mask=3;eyes[1].layers.mask=5;
 const stereo=sample(new T.ArrayCamera(eyes),{layers:[3,5]});assert.equal(stereo.diagnosticCaptured,true);assert.equal(stereo.far,true);
 assert.equal(renders,0);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
 room.end();const retired=sample();assert.equal(retired.stages[0].observation.corridor.kind,'unknown');assert.equal(retired.far,null);
 detail.dispose();assert.equal(sample().stages[0].observation.corridor.kind,'unknown');
});
