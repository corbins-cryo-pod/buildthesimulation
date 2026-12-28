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
import {nativeWedgePhaseLayout,metricWedgeRow,installedOwnerWedgeLayout,isNativeWedgeMount,observedNativeWedgeRegisteredRows,INSTALLED_WEDGE_CONTROLS} from '../src/lib/crystal-palace/assembly/wedge-native-layout.js';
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
  const element=tag=>({getContext:()=>ctx,remove:noop,querySelector:()=>({}),addEventListener:observe?.listeners?function(type,callback){observe.listeners.push({element:this,type,callback});}:noop,...(observe?.focus?{focus(){observe.focus.count++;}}:{}),setAttribute:noop,
    ...(tag==='a'&&observe?.downloads?{click(){observe.downloads.push(this.download);URL.revokeObjectURL(this.href);throw Error('Node fixture does not perform a browser download');}}:{})});
  const storage=memory(),locks=observe?.locks??editorLocks();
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
  const fixtureLamps=observe?.lampPrepared?(await import('../src/lib/crystal-palace/palace-lamps.js')).createPalaceLamps(scene):null;
  if(fixtureLamps)t.after(()=>fixtureLamps.dispose());
  const detail=createWorkingDetail({scene,targets,loader:new GLTFLoader(),disposeModel:noop,prepareLighting:fixtureLamps?.prepare,base:new URL('https://example.test/models/'),
    nativeWedgeFactory:args=>createNativeWedgeDetail({...args,T,storage,locks,now:()=>time,graphicsAvailable,observeGraphics:observe?.graphics,observationScene:scene,modules:{asset,rig:rigApi,session:sessionApi,raw:rawRecovery,device:deviceApi,program:programApi}})});
  const covered=new Set();
  const cover=(id,on)=>{on?covered.add(id):covered.delete(id);detail.replace(id,on);};
  const manager=createNativeWedgeRoute({getDetail:()=>detail,cover,announce:s=>note=s,blocked:(...args)=>roomNav.blocksGrab(...args)});
  const room=createCultureRoom({scene,plan,nav:roomNav,layout,stage,canvas:observe?.canvas??element(),cover,nativeWedge:manager,
    announce:s=>note=s,disposeModel:noop,onRoute:noop,archiveRun,
    go(p){feet=p;camera.position.set(p.x,eyeHeight,p.z);camera.rotation.set(Math.atan2(p.aimHeight-eyeHeight,p.aimRange),p.yaw,0,'YXZ');camera.updateMatrixWorld();},
    view:()=>({xr,feet,eye:camera.position,yaw:feet.yaw,direction:camera.getWorldDirection(new T.Vector3())})});
  t.after(()=>{room.dispose();detail.dispose();});
  function step(n=1){for(let i=0;i<n;i++){time+=33;detail.update(time,camera.position,true);room.update(.033,true,[]);scene.updateMatrixWorld(true);}}
  async function ready(){for(let i=0;i<250;i++){step();if(manager.ready&&room.nativeWedgeAudit(camera)?.ready)return;await new Promise(r=>setTimeout(r,10));}assert.fail('Native stop did not mount: '+note);}
  return {room,detail,scene,manager,camera,storage,locks,proxy,step,ready,noop,frame,covered,fixtureLamps,note:()=>note,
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


// The two observation validity tests use the real recovered donor,
// WorkingDetail, actual route, source frame and native editor/reducer. The
// renderer-free raw-context callback below is an explicit fixture: no
// physical WebGL loss or headset result is claimed by this Node suite.
test('pure native validity observes an actual moved installed owner without retiring or touching raw; old operation gate cancels once',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  let observations=0,lateObservation=null;
  const graphics=()=>{observations++;if(lateObservation)lateObservation(observations);return true;};
  const f=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics,locks:navigator.locks}),
    {room,detail,manager,scene,storage,locks,ready,advanceClock,frame,camera}=f,key=sessionApi.STORAGE_KEY;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const actualRay=name=>{
    const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;
  };
  const healthy=manager.observeValidity(owner);assert.equal(healthy.valid,true,healthy.reason);
  assert.ok(Object.isFrozen(healthy));assert.equal(healthy.inputAuthority,false);assert.equal(healthy.editorVerified,false);
  assert.equal(manager.observeValidity(Symbol()).valid,false);
  // A valid claim alone cannot admit a moved current donor or ancestor.
  const gWorld=h.group.matrixWorld.toArray(),gPos=h.group.position.clone(),sceneWorld=scene.matrixWorld.toArray();
  h.group.position.x+=.001;assert.equal(manager.observeValidity(owner).reason,'source-root-transform-mismatch');
  assert.deepEqual(h.group.matrixWorld.toArray(),gWorld);h.group.position.copy(gPos);
  scene.position.z+=.001;assert.equal(manager.observeValidity(owner).valid,false);
  assert.deepEqual(scene.matrixWorld.toArray(),sceneWorld);scene.position.z-=.001;
  h.anchor.visible=false;assert.equal(manager.observeValidity(owner).reason,'source-root-unavailable');h.anchor.visible=true;
  h.group.matrixWorldAutoUpdate=false;assert.equal(manager.observeValidity(owner).valid,false);h.group.matrixWorldAutoUpdate=true;
  assert.equal(manager.observeValidity(owner).valid,true);
  // Same actual transforms are not scene ownership. Real Three.add removes
  // the old parent edge; a detached identity Group preserves world geometry.
  const detached=new T.Group(),foreignScene=new T.Scene(),rawBefore=storage.getItem(key),writesBefore=storage.writes(key);
  detached.add(h.anchor);assert.equal(scene.getObjectById(h.anchor.id),undefined);
  assert.equal(manager.observeValidity(owner).reason,'source-root-unavailable');scene.add(h.anchor);
  detached.add(frame);assert.equal(scene.getObjectById(frame.id),undefined);
  assert.equal(manager.observeValidity(owner).reason,'installed-frame-unavailable');scene.add(frame);
  foreignScene.add(h.anchor);assert.equal(manager.observeValidity(owner).valid,false);scene.add(h.anchor);
  foreignScene.add(frame);assert.equal(manager.observeValidity(owner).valid,false);scene.add(frame);
  // Even if the first private geometry sample was valid, the second raw
  // graphics observation cannot leave either changed actual chain admitted.
  for(const node of [h.anchor,frame]){
    const n=observations;lateObservation=count=>{if(count===n+2)detached.add(node);};
    assert.equal(manager.observeValidity(owner).valid,false);
    lateObservation=null;assert.equal(scene.getObjectById(node.id),undefined);scene.add(node);
    assert.equal(manager.observeValidity(owner).valid,true);
  }
  assert.equal(storage.getItem(key),rawBefore);assert.equal(storage.writes(key),writesBefore);assert.equal(h.owner,owner);
  assert.ok(h.press(owner,'mouse',actualRay('power')));
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  assert.ok(h.press(owner,'mouse',actualRay('semi')));advance(800);
  const raw=storage.getItem(key),writes=storage.writes(key),vis=h.anchor.visible,
    before=JSON.parse(raw),matrix=h.anchor.matrix.toArray(),world=h.anchor.matrixWorld.toArray(),groupMatrix=h.group.matrixWorld.toArray();
  assert.equal(h.holding,'mouse');assert.equal(h.cycleOwner,'mouse');
  // Real source is moved WITHOUT updating its matrixWorld; pure observation
  // must see pending actual local change without writing any scene cache.
  const existingFrame=frame.matrixWorld.toArray();frame.matrix.elements[12]+=.015;
  const moved=manager.observeValidity(owner);
  assert.equal(moved.valid,false);assert.equal(moved.reason,'installed-frame-mismatch');
  assert.equal(manager.observeValidity(owner).valid,false);
  assert.equal(h.owner,owner);assert.equal(h.holding,'mouse');assert.equal(h.cycleOwner,'mouse');
  assert.equal(h.anchor.visible,vis);assert.deepEqual(h.anchor.matrix.toArray(),matrix);
  assert.deepEqual(h.anchor.matrixWorld.toArray(),world);assert.deepEqual(h.group.matrixWorld.toArray(),groupMatrix);
  assert.deepEqual(frame.matrixWorld.toArray(),existingFrame);
  assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
  const competitor=await sessionApi.acquireEditorLease(locks);assert.equal(competitor.held(),false);competitor.release();
  // Existing mutation-capable operation still does all genuine protective
  // retirement; observation wasn't its cancellation or lease authority.
  assert.equal(h.action(owner,{type:'aim',index:1}).ok,false);assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);
  const after=JSON.parse(storage.getItem(key));assert.equal(after.revision,before.revision);assert.equal(after.operations.length,0);
  assert.deepEqual(after.events.slice(0,before.events.length),before.events);
  assert.equal(after.events.length,before.events.length+1);assert.equal(after.events.at(-1).action,'cancel');
  assert.equal(storage.writes(key),writes+1);assert.equal(manager.observeValidity(owner).valid,false);
  assert.equal(h.action(owner,{type:'aim',index:1}).ok,false);assert.equal(storage.writes(key),writes+1);
  await new Promise(r=>setTimeout(r,0));const peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
  room.end();
});

test('distinct raw graphics observation fixture refuses before any original loss interrupt, then old explicit gate interrupts exactly once',async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  let alive=true,interruptions=0,rawReads=0,f;
  const graphicsAvailable=()=>{
    if(alive)return true;
    if(!interruptions++){f.room.cancelNative();f.manager.suspendNavigation();f.detail.update(0,f.camera.position,false);}
    return false;
  };
  f=await routeFixture(t,actual,nav,undefined,graphicsAvailable,null,{locks:navigator.locks,graphics:()=>{rawReads++;return alive;}});
  const {room,detail,manager,storage,locks,camera,scene,ready,advanceClock}=f,key=sessionApi.STORAGE_KEY;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  assert.equal(manager.observeValidity(owner).valid,true);
  const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const actualRay=name=>{
    const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return ray;
  };
  assert.ok(h.press(owner,'mouse',actualRay('power')));
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);
  assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  assert.ok(h.press(owner,'mouse',actualRay('semi')));advance(800);
  const raw=storage.getItem(key),before=JSON.parse(raw),writes=storage.writes(key),read0=rawReads;
  alive=false;const invalid=manager.observeValidity(owner);
  assert.equal(invalid.valid,false);assert.equal(invalid.reason,'graphics-observation-unavailable');
  assert.equal(rawReads,read0+1);assert.equal(interruptions,0);
  assert.equal(h.owner,owner);assert.equal(h.holding,'mouse');assert.equal(h.cycleOwner,'mouse');assert.equal(h.anchor.visible,true);
  assert.equal(manager.suspended,false);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
  const competitor=await sessionApi.acquireEditorLease(locks);assert.equal(competitor.held(),false);competitor.release();
  assert.equal(h.action(owner,{type:'aim',index:1}).ok,false);
  assert.equal(interruptions,1);assert.equal(h.owner,null);assert.equal(manager.suspended,true);assert.equal(h.anchor.visible,false);
  const after=JSON.parse(storage.getItem(key));assert.equal(after.revision,before.revision);assert.equal(after.operations.length,0);
  assert.deepEqual(after.events.slice(0,before.events.length),before.events);
  assert.equal(after.events.length,before.events.length+1);assert.equal(after.events.at(-1).action,'cancel');
  assert.equal(storage.writes(key),writes+1);assert.equal(manager.observeValidity(owner).valid,false);
  await new Promise(r=>setTimeout(r,0));const peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
  room.end();
});

test('scoped nearest opaque triangle helper is read-only actual recovered donor + real scene blocker, never full visibility',async t=>{
  const {scopedOpaqueHit}=await import('../src/lib/crystal-palace/native-scoped-opaque-hit.js');
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,manager,scene,storage,ready,camera}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics:()=>true,locks:navigator.locks});
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const p=room.nativeWedgeAudit(camera).controls.power;
  const far=new T.Raycaster();far.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);
  const ref=manager.pick(far);assert.equal(ref.action.surface,'Power_Rocker');
  const dir=far.ray.direction.clone(),origin=ref.point.clone().addScaledVector(dir,-.02);
  const args={T,scene,donor:h.group,roots:[h.group],origin:origin.toArray(),direction:dir.toArray(),length:.024,layerMask:camera.layers.mask};
  const raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);
  const caches=()=>{const rows=[];h.group.traverse(n=>rows.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate,n.geometry?.boundingSphere?.radius??null]));return rows;};
  const initial=caches(),now=performance.now(),q=scopedOpaqueHit(args);
  console.log('scoped helper elapsed Node ms',performance.now()-now,q);
  assert.equal(q.ok,true,q.reason);assert.equal(q.meshName,ref.object.name);assert.equal(q.faceIndex,ref.faceIndex);
  assert.equal(q.completeScene,false);assert.equal(q.renderedVisibilityVerified,false);assert.equal(q.inputAuthority,false);
  assert.ok(new T.Vector3().fromArray(q.pointWorldM).distanceTo(ref.point)<1e-7);
  assert.deepEqual(caches(),initial);
  const blocker=new T.Mesh(new T.BoxGeometry(.01,.01,.0002),new T.MeshBasicMaterial({side:T.DoubleSide}));
  blocker.name='Actual stock scoped opaque blocker';blocker.position.copy(ref.point).addScaledVector(dir,-.001);
  blocker.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir);scene.add(blocker); // DO NOT update world matrices
  const oldMatrix=blocker.matrixWorld.toArray(),withBlock={...args,roots:[h.group,blocker]};
  const blocked=scopedOpaqueHit(withBlock);assert.equal(blocked.reason,'nearer-scoped-blocker',blocked.reason);
  assert.ok(Math.abs(blocked.distanceM-.0189)<1e-7);assert.deepEqual(blocker.matrixWorld.toArray(),oldMatrix);
  blocker.visible=false;assert.equal(scopedOpaqueHit(withBlock).ok,true);blocker.visible=true;
  blocker.material.visible=false;assert.equal(scopedOpaqueHit(withBlock).ok,true);blocker.material.visible=true;
  // Actual nearer stock blocker must not be omitted through an ordinary
  // visibility accessor that changes its result between legacy skips.
  let reads=0;Object.defineProperty(blocker.material,'visible',{configurable:true,get(){reads++;return reads>2;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(blocker.material,'visible',{value:true,writable:true,configurable:true,enumerable:true});
  Object.defineProperty(blocker,'visible',{configurable:true,get(){reads++;return reads>1;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(blocker,'visible',{value:true,writable:true,configurable:true,enumerable:true});
  assert.equal(scopedOpaqueHit(withBlock).reason,'nearer-scoped-blocker');
  blocker.layers.set(7);assert.equal(scopedOpaqueHit(withBlock).ok,true);blocker.layers.set(0);
  // Actual stock Three nearer blocker cannot disappear through ordinary
  // layer or drawn-range accessors returning different later values.
  const layerObject=blocker.layers;
  Object.defineProperty(layerObject,'mask',{configurable:true,get(){reads++;return reads===1?0:1;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(layerObject,'mask',{value:1,writable:true,configurable:true,enumerable:true});
  Object.defineProperty(blocker,'layers',{configurable:true,get(){reads++;return layerObject;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(blocker,'layers',{value:layerObject,writable:true,configurable:true,enumerable:true});
  blocker.geometry.setDrawRange(0,0);assert.equal(scopedOpaqueHit(withBlock).ok,true);
  Object.defineProperty(blocker.geometry.drawRange,'count',{configurable:true,get(){reads++;return reads<=4?0:Infinity;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(blocker.geometry.drawRange,'count',{value:Infinity,writable:true,configurable:true,enumerable:true});
  Object.defineProperty(blocker.geometry.drawRange,'start',{configurable:true,get(){reads++;return 0;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(blocker.geometry.drawRange,'start',{value:0,writable:true,configurable:true,enumerable:true});
  assert.equal(scopedOpaqueHit(withBlock).reason,'nearer-scoped-blocker');
  const actualGroups=blocker.geometry.groups.slice(),actualMat=blocker.material;
  blocker.material=[actualMat];blocker.geometry.clearGroups();blocker.geometry.addGroup(0,blocker.geometry.index.count,0);
  const group=blocker.geometry.groups[0],groupCount=group.count;
  Object.defineProperty(group,'count',{configurable:true,get(){reads++;return 0;}});
  assert.equal(scopedOpaqueHit(withBlock).ok,false);assert.equal(reads,0);
  Object.defineProperty(group,'count',{value:groupCount,writable:true,configurable:true,enumerable:true});
  assert.equal(scopedOpaqueHit(withBlock).reason,'nearer-scoped-blocker');
  blocker.geometry.groups=actualGroups;blocker.material=actualMat;
  blocker.material.transparent=true;assert.equal(scopedOpaqueHit(withBlock).reason,'unsupported-nearest-material');blocker.material.transparent=false;
  blocker.position.addScaledVector(dir,.03);assert.equal(scopedOpaqueHit(withBlock).ok,true);
  assert.equal(scopedOpaqueHit({...args,roots:Array(1)}).ok,false);
  assert.equal(scopedOpaqueHit({...args,roots:[h.group,h.group]}).ok,false);
  assert.equal(scopedOpaqueHit({...args,length:.055}).ok,false);
  const ambiguous=new T.Mesh(new T.BoxGeometry(.01,.01,.0002),new T.MeshBasicMaterial({side:T.DoubleSide}));
  ambiguous.position.copy(ref.point).addScaledVector(dir,.0001);ambiguous.quaternion.copy(blocker.quaternion);scene.add(ambiguous);
  assert.equal(scopedOpaqueHit({...args,roots:[h.group,ambiguous]}).reason,'ambiguous-nearest-surface');
  scene.remove(ambiguous);ambiguous.geometry.dispose();ambiguous.material.dispose();
  const unknown=new T.InstancedMesh(new T.BoxGeometry(.001,.001,.001),new T.MeshBasicMaterial(),1);scene.add(unknown);
  assert.match(scopedOpaqueHit({...args,roots:[h.group,unknown]}).reason,/unsupported-visible-geometry/);
  scene.remove(unknown);unknown.geometry.dispose();unknown.material.dispose();unknown.dispose();
  // Current pending transform (without any scene cache updates) changes
  // actual target; an old source ray cannot still be reported as that point.
  const initialPosition=h.group.position.clone();h.group.position.addScaledVector(dir,.05);
  const moved=scopedOpaqueHit(args);assert.equal(moved.ok,false,moved.reason);h.group.position.copy(initialPosition);
  const foreign=new T.Scene();foreign.add(blocker);assert.equal(scopedOpaqueHit(withBlock).reason,'foreign-or-overlapping-scope');
  scene.add(blocker);scene.remove(blocker);assert.equal(scopedOpaqueHit(withBlock).ok,false);
  assert.equal(manager.observeValidity(owner).valid,true);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
  assert.deepEqual(caches(),initial);blocker.geometry.dispose();blocker.material.dispose();room.end();
});

test('scoped opaque geometry refuses wireframe/displacement, inside/near-origin exits and conflicting overlapping groups',async()=>{
  const {scopedOpaqueHit}=await import('../src/lib/crystal-palace/native-scoped-opaque-hit.js');
  const scene=new T.Scene(),donor=new T.Mesh(new T.PlaneGeometry(.01,.01),new T.MeshBasicMaterial());
  donor.position.z=-.02;scene.add(donor);
  const q={T,scene,donor,roots:[donor],origin:[.001,.002,0],direction:[0,0,-1],length:.024,layerMask:1};
  assert.equal(scopedOpaqueHit(q).ok,true);
  donor.material.wireframe=true;assert.equal(scopedOpaqueHit(q).reason,'unsupported-nearest-material');donor.material.wireframe=false;
  const original=donor.material,displacement=new T.Texture(),standard=new T.MeshStandardMaterial({displacementMap:displacement});
  donor.material=standard;assert.match(scopedOpaqueHit(q).reason,/unsupported-vertex-displacement/);
  donor.position.x=.1;assert.match(scopedOpaqueHit(q).reason,/unsupported-vertex-displacement/);
  donor.position.x=0;donor.material=original;standard.dispose();displacement.dispose();
  original.onBeforeCompile=()=>{throw Error('must not be invoked');};
  assert.match(scopedOpaqueHit(q).reason,/unsupported-vertex-displacement-or-material-hook/);
  delete original.onBeforeCompile;assert.equal(scopedOpaqueHit(q).ok,true);
  const inside=new T.Mesh(new T.BoxGeometry(.01,.01,.01),new T.MeshBasicMaterial({side:T.FrontSide}));scene.add(inside);
  assert.equal(scopedOpaqueHit({...q,roots:[donor,inside]}).reason,'backface-or-inside-ambiguous');
  scene.remove(inside);inside.geometry.dispose();inside.material.dispose();
  const close=new T.Mesh(new T.PlaneGeometry(.01,.01),new T.MeshBasicMaterial({side:T.DoubleSide}));close.position.z=-.0000005;scene.add(close);
  assert.equal(scopedOpaqueHit({...q,roots:[donor,close]}).reason,'origin-contact-ambiguous');
  close.position.z=0;assert.equal(scopedOpaqueHit({...q,roots:[donor,close]}).reason,'origin-contact-ambiguous');
  scene.remove(close);close.geometry.dispose();close.material.dispose();
  const transparent=new T.MeshBasicMaterial({transparent:true,opacity:.5});
  donor.material=[original,transparent];donor.geometry.clearGroups();donor.geometry.addGroup(0,6,0);donor.geometry.addGroup(0,6,1);
  assert.equal(scopedOpaqueHit(q).reason,'unsupported-nearest-material');
  donor.geometry.clearGroups();donor.geometry.addGroup(0,6,0);donor.geometry.addGroup(0,6,0);
  assert.equal(scopedOpaqueHit(q).ok,true); // same stock material and exact duplicated face remain geometry-equivalent
  donor.material=original;donor.geometry.clearGroups();
  assert.equal(scopedOpaqueHit({...q,origin:[0,0,0]}).ok,true); // same known adjacent shared-edge triangles
  donor.geometry.dispose();original.dispose();transparent.dispose();
});

test('scoped actual registered rocker, keypad and lifter source attribution is fresh/read-only, no authority or name fallback',async t=>{
  const {scopedOpaqueHit,attributeScopedHit}=await import('../src/lib/crystal-palace/native-scoped-opaque-hit.js');
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,manager,scene,storage,ready,camera}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics:()=>true,locks:navigator.locks});
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const audits=room.nativeWedgeAudit(camera),make=name=>{
    const p=audits.controls[name];assert.ok(p,name);const far=new T.Raycaster();
    far.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);
    const ref=manager.pick(far);assert.ok(ref,name);
    const dir=far.ray.direction.clone(),origin=ref.point.clone().addScaledVector(dir,-.02);
    return {ref,args:{T,scene,donor:h.group,roots:[h.group],origin:origin.toArray(),direction:dir.toArray(),length:.024,layerMask:camera.layers.mask}};
  };
  const fixtures=['power','loopPlus','toolLifter'].map(make);
  const caches=()=>{const rows=[];h.group.traverse(n=>rows.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate,n.geometry?.boundingSphere?.radius??null]));return rows;};
  const initial=caches(),raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);
  const positive=[];
  for(const {ref,args} of fixtures){
    const triangle=scopedOpaqueHit(args);assert.equal(triangle.ok,true,triangle.reason);
    const q=attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution);console.log('actual attribution',ref.action.surface,q);
    assert.equal(q.ok,true,q.reason);assert.deepEqual(q.action,ref.action);assert.equal(q.faceIndex,triangle.faceIndex);
    assert.deepEqual(q.pointMachineM,triangle.pointMachineM);assert.equal(q.inputAuthority,false);assert.equal(q.renderedVisibilityVerified,false);
    assert.ok(Object.isFrozen(q)&&Object.isFrozen(q.action));assert.equal(q.kind,'scoped-source-attribution');assert.equal(q.scopeReobserved,true);
    assert.equal(q.registryAttribution.kind,'registry-triangle-attribution');
    assert.equal(rigApi.isNativeSourceAttribution(q.registryAttribution,h.rig),true);
    assert.equal(rigApi.isNativeSourceAttribution(q,h.rig),false);positive.push({triangle,ref,args,attribution:q});
  }
  const {triangle,ref,args}=positive[0];
  assert.equal(attributeScopedHit({...triangle},h.rig,rigApi.isNativeSourceAttribution).ok,false);
  const impostor={root:h.rig.root,observeRegisteredTriangle:()=>({ok:true,action:{type:'power'}})};
  assert.equal(attributeScopedHit(triangle,impostor,rigApi.isNativeSourceAttribution).reason,'unrecognized-native-registry-observation');
  const wrapper={root:h.rig.root,observeRegisteredTriangle:h.rig.observeRegisteredTriangle};
  assert.equal(attributeScopedHit(triangle,wrapper,rigApi.isNativeSourceAttribution).reason,'unrecognized-native-registry-observation');
  // A genuine older branded result cannot replace the actual new
  // method or be presented through a fake wrapper of the same root.
  const nativeMethod=h.rig.observeRegisteredTriangle,cached=positive[0].attribution.registryAttribution;
  assert.equal(Reflect.set(h.rig,'observeRegisteredTriangle',()=>cached),false);
  assert.equal(Reflect.defineProperty(h.rig,'observeRegisteredTriangle',{value:()=>cached}),false);
  assert.equal(h.rig.observeRegisteredTriangle,nativeMethod);
  const staleWrapper={root:h.rig.root,observeRegisteredTriangle:()=>cached};
  assert.equal(attributeScopedHit(positive[1].triangle,staleWrapper,rigApi.isNativeSourceAttribution).reason,'unrecognized-native-registry-observation');
  assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  const pos=ref.object.position.clone();
  // Genuine authored source identity permits current mechanism-node motion.
  // Move the actual existing mesh by 0.5 mm along the real short ray
  // without updating source caches; the stale hit must fail, fresh succeeds.
  const parentInv=ref.object.parent.matrixWorld.clone().invert(),rayDirection=new T.Vector3().fromArray(args.direction);
  const deltaLocal=ref.point.clone().addScaledVector(rayDirection,.0005).applyMatrix4(parentInv).sub(ref.point.clone().applyMatrix4(parentInv));
  ref.object.position.add(deltaLocal);
  assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).reason,'current-scoped-triangle-changed');
  const moved=scopedOpaqueHit(args);assert.equal(moved.ok,true,moved.reason);assert.ok(Math.abs(moved.distanceM-triangle.distanceM-.0005)<1e-8);
  assert.equal(attributeScopedHit(moved,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  ref.object.position.copy(pos);
  ref.object.position.z+=.015;assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).reason,'current-scoped-triangle-changed');ref.object.position.copy(pos);
  const parent=ref.object.parent;parent.remove(ref.object);assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).ok,false);parent.add(ref.object);
  assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  const bridge=new T.Group();parent.add(bridge);bridge.add(ref.object); // world transform unchanged, ancestry differs
  assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).reason,'current-scoped-triangle-changed');
  parent.add(ref.object);parent.remove(bridge);
  assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  // Foreign same-name actual geometry cannot acquire private registry action.
  const clone=ref.object.clone();clone.name=ref.object.name;h.group.add(clone);
  const direct={scene,object:clone,geometry:clone.geometry,material:clone.material,faceIndex:ref.faceIndex,
    pointMachineM:triangle.pointMachineM.slice(),layerMask:1};
  assert.equal(h.rig.observeRegisteredTriangle(direct).reason,'unsupported-or-unregistered-source');h.group.remove(clone);
  assert.equal(h.rig.observeRegisteredTriangle({...direct,object:ref.object,pointMachineM:[99,99,99]}).reason,'machine-point-not-on-current-source-face');
  const semi=h.rig.hitArea,collar=h.group.getObjectByName('Rotary_Collar_Grip').children[0];
  for(const o of [semi,collar])assert.equal(h.rig.observeRegisteredTriangle({...direct,object:o,geometry:o.geometry,material:o.material,faceIndex:0}).ok,false);
  const other=new T.Scene();other.add(h.anchor);assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).ok,false);scene.add(h.anchor);
  assert.equal(attributeScopedHit(triangle,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  assert.equal(manager.observeValidity(owner).valid,true);assert.equal(h.owner,owner);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
  // Removing/reattaching changes child order but no cached transforms.
  const sorted=rows=>rows.sort((a,b)=>a[0]-b[0]);assert.deepEqual(sorted(caches()),sorted(initial));
  // Existing host registerAction still drives the legacy compatibility
  // picker, but externally authored/replaced records cannot be a native
  // physical-source attribution. Use a genuine new opaque accessibility
  // plate in this disposable fixture, not a fabricated action result.
  const dir=new T.Vector3().fromArray(args.direction),start=new T.Vector3().fromArray(args.origin);
  const inverse=h.group.matrixWorld.clone().invert();
  const plate=new T.Mesh(new T.PlaneGeometry(.01,.01),new T.MeshBasicMaterial({side:T.DoubleSide}));
  plate.name='External accessibility source fixture';
  plate.position.copy(ref.point.clone().addScaledVector(dir,-.005).applyMatrix4(inverse));
  plate.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().transformDirection(inverse));h.group.add(plate);
  h.rig.registerAction(plate,{type:'power',surface:plate.name});scene.updateMatrixWorld(true);
  const plateCaches=caches(),plateHit=scopedOpaqueHit(args);
  assert.equal(plateHit.ok,true,plateHit.reason);assert.equal(plateHit.meshName,plate.name);
  assert.equal(attributeScopedHit(plateHit,h.rig,rigApi.isNativeSourceAttribution).reason,'unsupported-or-unregistered-source');
  assert.deepEqual(caches(),plateCaches);
  const short=new T.Raycaster(start,dir,1e-5,args.length);
  assert.equal(h.rig.pick(short).surface,plate.name,'Existing compatibility picker still honors externally registered accessibility surface.');
  h.group.remove(plate);plate.geometry.dispose();plate.material.dispose();
  const authoredPower=h.rig.physicalControl('power');
  // Ordinary stock opaque child attached under the original authored
  // rocker is not itself a constructor-authored source mesh.
  const foreignChild=new T.Mesh(new T.PlaneGeometry(.01,.01),new T.MeshBasicMaterial({side:T.DoubleSide}));
  foreignChild.name='Unregistered foreign opaque child';
  const parentInverse=authoredPower.matrixWorld.clone().invert();
  foreignChild.position.copy(ref.point.clone().addScaledVector(dir,-.005).applyMatrix4(parentInverse));
  foreignChild.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().transformDirection(parentInverse));authoredPower.add(foreignChild);
  scene.updateMatrixWorld(true);const childCaches=caches(),childHit=scopedOpaqueHit(args);
  assert.equal(childHit.ok,true,childHit.reason);assert.equal(childHit.meshName,foreignChild.name);
  assert.equal(attributeScopedHit(childHit,h.rig,rigApi.isNativeSourceAttribution).reason,'unrecognized-authored-source-mesh');
  assert.deepEqual(caches(),childCaches);assert.equal(h.rig.pick(short).surface,'Power_Rocker');
  authoredPower.remove(foreignChild);foreignChild.geometry.dispose();foreignChild.material.dispose();
  // Same-content replacement geometry/material remain foreign identities,
  // while real in-place material state keeps the authored material identity.
  const actualGeometry=ref.object.geometry,actualMaterial=ref.object.material;
  const replacementGeometry=actualGeometry.clone();ref.object.geometry=replacementGeometry;
  let substituted=scopedOpaqueHit(args);assert.equal(substituted.ok,true,substituted.reason);
  assert.equal(attributeScopedHit(substituted,h.rig,rigApi.isNativeSourceAttribution).reason,'unrecognized-authored-source-mesh');
  ref.object.geometry=actualGeometry;replacementGeometry.dispose();
  const replacementMaterial=actualMaterial.clone();ref.object.material=replacementMaterial;
  substituted=scopedOpaqueHit(args);assert.equal(substituted.ok,true,substituted.reason);
  assert.equal(attributeScopedHit(substituted,h.rig,rigApi.isNativeSourceAttribution).reason,'unrecognized-authored-source-mesh');
  ref.object.material=actualMaterial;replacementMaterial.dispose();
  const color=actualMaterial.color.clone();actualMaterial.color.set(0x555555);
  assert.equal(attributeScopedHit(scopedOpaqueHit(args),h.rig,rigApi.isNativeSourceAttribution).ok,true);
  actualMaterial.color.copy(color);
  h.rig.registerAction(authoredPower,{type:'power',surface:'Power_Rocker'});
  const replacementCaches=caches(),freshPower=scopedOpaqueHit(args);
  assert.equal(freshPower.ok,true,freshPower.reason);
  assert.equal(attributeScopedHit(freshPower,h.rig,rigApi.isNativeSourceAttribution).reason,'unsupported-or-unregistered-source');
  assert.deepEqual(caches(),replacementCaches);
  assert.equal(h.rig.pick(short).surface,'Power_Rocker','Legacy exact same source action remains available.');
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);assert.equal(h.owner,owner);
  room.end();h.rig.dispose();
  assert.equal(rigApi.isNativeSourceAttribution(positive[0].attribution.registryAttribution,h.rig),false);
});

test('actual recovered donor Palace lamp/probe hook identities attest stock nominal vertex semantics only; no live visibility or input',async t=>{
  const {createPalaceLamps}=await import('../src/lib/crystal-palace/palace-lamps.js');
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,manager,scene,storage,ready}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics:()=>true,locks:navigator.locks});
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);
  const started=performance.now(),lamps=createPalaceLamps(scene);let lampsDisposed=false;t.after(()=>{if(!lampsDisposed)lamps.dispose();});
  lamps.prepare(h.group);
  const actualDonor=[];
  h.group.traverse(n=>{if(n.isMesh)for(const material of [].concat(n.material)){
    const q=lamps.observeNominalVertexHook(material);if(q.ok)actualDonor.push({n,material,q});
  }});
  console.log('actual known donor lamp materials',actualDonor.length,'probe count',actualDonor.filter(q=>q.q.fragmentProbe).length,'Node setup ms',performance.now()-started);
  assert.ok(actualDonor.length>0);assert.ok(actualDonor.some(q=>q.q.fragmentProbe));
  for(const name of ['Line_power_rocker','LOOP_PLUS_keycap','Tool_Lifter_•_Anodized_charcoal']){
    const n=h.group.getObjectByName(name);assert.ok(n?.isMesh,name);
    const q=lamps.observeNominalVertexHook(n.material);assert.equal(q.ok,true,name+' '+q.reason);
  }
  const real=actualDonor.find(q=>q.q.fragmentProbe),stock=actualDonor.find(q=>!q.q.fragmentProbe);
  assert.ok(stock);
  for(const {material,q} of [real,stock]){
    assert.equal(q.stockBase,true);assert.equal(q.lampWorldPositionVaryingOnly,true);assert.equal(q.inputAuthority,false);
    assert.equal(q.renderedVisibilityVerified,false);assert.ok(Object.isFrozen(q));
    const vertex='void main(){\n#include <project_vertex>\n}';
    const fragment='#include <common>\nvoid main(){\n#include <lights_fragment_maps>\n#include <lights_fragment_end>\n}';
    const shader={uniforms:{},vertexShader:vertex,fragmentShader:fragment};
    // Actual already-verified hook invoked only in a separate fixture
    // with known stock synthetic shader text, never by the observer.
    material.onBeforeCompile(shader,null);
    assert.ok(shader.vertexShader.startsWith('varying vec3 vPalaceLampPosition;\n'));
    assert.ok(shader.vertexShader.includes('#include <project_vertex>\n            vec4 lampPosition=vec4(transformed,1.0);'));
    assert.ok(shader.vertexShader.includes('vPalaceLampPosition=(modelMatrix*lampPosition).xyz;'));
    assert.equal(/\b(?:transformed|gl_Position)\s*[+*-/]?=/.test(shader.vertexShader),false);
    assert.ok(shader.fragmentShader.includes('palaceFieldContribution'));
    assert.equal(shader.fragmentShader.includes('palaceLocalReflection'),q.fragmentProbe);
  }
  const m=real.material,compile=m.onBeforeCompile,key=m.customProgramCacheKey,prior=lamps.observeNominalVertexHook(m);
  const originalColor=m.color.clone();m.color.offsetHSL(0,0,.01);assert.equal(lamps.observeNominalVertexHook(m).ok,true);m.color.copy(originalColor); // actual in-place material state
  m.onBeforeCompile=()=>{throw Error('must not be invoked');};assert.equal(lamps.observeNominalVertexHook(m).reason,'current-hook-chain-changed');m.onBeforeCompile=compile;
  m.customProgramCacheKey=()=>{throw Error('must not be invoked');};assert.equal(lamps.observeNominalVertexHook(m).reason,'current-hook-chain-changed');m.customProgramCacheKey=key;
  let reads=0;Object.defineProperty(m,'onBeforeCompile',{configurable:true,get(){reads++;return compile;}});
  assert.equal(lamps.observeNominalVertexHook(m).ok,false);assert.equal(reads,0);Object.defineProperty(m,'onBeforeCompile',{value:compile,writable:true,configurable:true,enumerable:true});
  m.onBeforeRender=()=>{throw Error('must not be invoked');};assert.equal(lamps.observeNominalVertexHook(m).reason,'current-hook-chain-changed');delete m.onBeforeRender;
  let opacityReads=0;Object.defineProperty(m,'opacity',{configurable:true,get(){opacityReads++;return 1;}});
  assert.equal(lamps.observeNominalVertexHook(m).ok,false);assert.equal(opacityReads,0);
  Object.defineProperty(m,'opacity',{value:1,writable:true,configurable:true,enumerable:true});
  const displacement=new T.Texture();m.displacementMap=displacement;assert.equal(lamps.observeNominalVertexHook(m).reason,'unsupported-nominal-material');m.displacementMap=null;displacement.dispose();
  const clone=m.clone();assert.equal(lamps.observeNominalVertexHook(clone).ok,false);clone.dispose();
  const other=createPalaceLamps(new T.Scene());assert.equal(other.observeNominalVertexHook(m).ok,false);
  const independent=new T.Group(),normalMaterial=new T.MeshStandardMaterial(),normalMesh=new T.Mesh(new T.BoxGeometry(.01,.01,.01),normalMaterial);
  independent.add(normalMesh);lamps.prepare(independent);assert.equal(lamps.observeNominalVertexHook(normalMaterial).ok,true);
  other.prepare(independent);assert.equal(lamps.observeNominalVertexHook(normalMaterial).ok,false);assert.equal(other.observeNominalVertexHook(normalMaterial).ok,false);
  other.dispose();normalMaterial.dispose();normalMesh.geometry.dispose();
  assert.equal(lamps.observeNominalVertexHook(m).ok,true);assert.ok(prior.ok);
  const synthetic=new T.Group(),unknown=new T.MeshStandardMaterial();let calls=0;
  unknown.onBeforeCompile=()=>{calls++;};synthetic.add(new T.Mesh(new T.BoxGeometry(.01,.01,.01),unknown));
  lamps.prepare(synthetic);assert.equal(calls,0);assert.equal(lamps.observeNominalVertexHook(unknown).ok,false);
  unknown.dispose();synthetic.children[0].geometry.dispose();
  assert.equal(manager.observeValidity(owner).valid,true);assert.equal(h.owner,owner);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
  lamps.dispose();lampsDisposed=true;assert.equal(lamps.observeNominalVertexHook(m).ok,false);room.end();
});

test('actual lamp-prepared donor scope and private native identity-only attribution use genuine source owner, strictly nonauthoritative',async t=>{
  const {createPalaceLamps,observeOwnedNominalVertexHook}=await import('../src/lib/crystal-palace/palace-lamps.js');
  const {scopedOpaqueHit,attributeScopedHit}=await import('../src/lib/crystal-palace/native-scoped-opaque-hit.js');
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,manager,scene,storage,ready,camera}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics:()=>true,locks:navigator.locks});
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const audit=room.nativeWedgeAudit(camera),fixtures=['power','loopPlus','toolLifter'].map(name=>{
    const xy=audit.controls[name];assert.ok(xy);const far=new T.Raycaster();far.setFromCamera(new T.Vector2(xy[0]*2-1,1-xy[1]*2),camera);
    const ref=manager.pick(far);assert.ok(ref);const direction=far.ray.direction.clone();
    return {ref,args:{T,scene,donor:h.group,roots:[h.group],origin:ref.point.clone().addScaledVector(direction,-.02).toArray(),direction:direction.toArray(),length:.024,layerMask:camera.layers.mask}};
  });
  const lamps=createPalaceLamps(scene);t.after(()=>lamps.dispose());lamps.prepare(h.group);
  const raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);
  const caches=()=>{const rows=[];h.group.traverse(n=>rows.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate,n.geometry?.boundingSphere?.radius??null]));return rows;};
  const initial=caches(),positives=[];
  for(const {ref,args} of fixtures){
    assert.equal(scopedOpaqueHit(args).ok,false,'Lit non-stock shader cannot be accepted without actual source owner');
    const q=scopedOpaqueHit({...args,lightingOwner:lamps});console.log('lamp scoped actual',ref.action.surface,q);
    assert.equal(q.ok,true,q.reason);
    const a=attributeScopedHit(q,h.rig,rigApi.isNativeSourceAttribution);
    assert.equal(a.ok,true,a.reason);assert.equal(a.materialHook,'source-owned-lamp');assert.equal(a.registryAttribution.kind,'registry-triangle-identity-only');
    assert.equal(a.registryAttribution.materialHookVerified,false);assert.deepEqual(a.action,ref.action);assert.deepEqual(a.pointMachineM,q.pointMachineM);
    assert.equal(a.inputAuthority,false);assert.equal(a.operationQualified,false);assert.equal(a.renderedVisibilityVerified,false);
    assert.equal(rigApi.isNativeSourceAttribution(a.registryAttribution,h.rig),true);
    positives.push({q,ref,args,a});
  }
  const {q,ref,args}=positives[0];
  const identityRequest={scene,object:ref.object,geometry:ref.object.geometry,material:ref.object.material,faceIndex:q.faceIndex,pointMachineM:q.pointMachineM.slice(),layerMask:1};
  assert.equal(h.rig.observeRegisteredTriangle(identityRequest).ok,false,'Stock registration cannot silently accept non-stock hook');
  const identity=h.rig.observeRegisteredTriangleIdentity(identityRequest);
  assert.equal(identity.ok,true);assert.equal(identity.kind,'registry-triangle-identity-only');assert.equal(identity.materialHookVerified,false);
  assert.equal(identity.inputAuthority,false);assert.equal(identity.renderedVisibilityVerified,false);
  const fake={observeNominalVertexHook:()=>({ok:true})};
  assert.equal(observeOwnedNominalVertexHook(fake,ref.object.material).ok,false);
  assert.equal(scopedOpaqueHit({...args,lightingOwner:fake}).ok,false);
  const realMaterial=ref.object.material,compile=realMaterial.onBeforeCompile,original=lamps.observeNominalVertexHook;
  // An actual owner's replaced public method cannot manufacture proof.
  lamps.observeNominalVertexHook=()=>({ok:true});realMaterial.onBeforeCompile=()=>{};
  assert.equal(observeOwnedNominalVertexHook(lamps,realMaterial).ok,false);
  assert.equal(attributeScopedHit(q,h.rig,rigApi.isNativeSourceAttribution).ok,false);
  assert.equal(scopedOpaqueHit({...args,lightingOwner:lamps}).ok,false);
  realMaterial.onBeforeCompile=compile;lamps.observeNominalVertexHook=original;
  assert.equal(attributeScopedHit(q,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  for(const [key,bad] of [['defines',{STANDARD:'',UNKNOWN:'1'}],['blending',T.AdditiveBlending],['colorWrite',false],
    ['stencilWrite',true],['clipIntersection',true],['depthFunc',T.AlwaysDepth],['polygonOffset',true]]){
    const old=realMaterial[key];realMaterial[key]=bad;
    assert.equal(scopedOpaqueHit({...args,lightingOwner:lamps}).ok,false,key);
    assert.equal(attributeScopedHit(q,h.rig,rigApi.isNativeSourceAttribution).ok,false,key);
    assert.equal(h.rig.observeRegisteredTriangleIdentity(identityRequest).ok,false,key);
    realMaterial[key]=old;
  }
  assert.equal(attributeScopedHit(q,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  let hookReads=0;Object.defineProperty(realMaterial,'onBeforeCompile',{configurable:true,get(){hookReads++;return T.Material.prototype.onBeforeCompile;}});
  assert.equal(scopedOpaqueHit({...args,lightingOwner:lamps}).ok,false);
  assert.equal(h.rig.observeRegisteredTriangle(identityRequest).ok,false);assert.equal(hookReads,0);
  Object.defineProperty(realMaterial,'onBeforeCompile',{value:compile,writable:true,configurable:true,enumerable:true});
  Object.defineProperty(ref.object,'visible',{configurable:true,get(){hookReads++;return true;}});
  assert.equal(scopedOpaqueHit({...args,lightingOwner:lamps}).ok,false);
  assert.equal(h.rig.observeRegisteredTriangleIdentity(identityRequest).ok,false);assert.equal(hookReads,0);
  Object.defineProperty(ref.object,'visible',{value:true,writable:true,configurable:true,enumerable:true});
  const mask=ref.object.layers.mask,range=ref.object.geometry.drawRange,rangeCount=range.count;
  Object.defineProperty(ref.object.layers,'mask',{configurable:true,get(){hookReads++;return mask;}});
  assert.equal(scopedOpaqueHit({...args,lightingOwner:lamps}).ok,false);
  assert.equal(h.rig.observeRegisteredTriangleIdentity(identityRequest).ok,false);assert.equal(hookReads,0);
  Object.defineProperty(ref.object.layers,'mask',{value:mask,writable:true,configurable:true,enumerable:true});
  Object.defineProperty(range,'count',{configurable:true,get(){hookReads++;return rangeCount;}});
  assert.equal(scopedOpaqueHit({...args,lightingOwner:lamps}).ok,false);
  assert.equal(h.rig.observeRegisteredTriangleIdentity(identityRequest).ok,false);assert.equal(hookReads,0);
  Object.defineProperty(range,'count',{value:rangeCount,writable:true,configurable:true,enumerable:true});
  assert.equal(attributeScopedHit(q,h.rig,rigApi.isNativeSourceAttribution).ok,true);
  assert.deepEqual(caches(),initial);assert.equal(manager.observeValidity(owner).valid,true);assert.equal(h.owner,owner);
  assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);room.end();
});


test('active reference fixed plane actual installed and temporary source/bench/route-card geometry, detached only',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const {measureNativeReferenceAnchor,createDetachedNativeReferenceSurface,observeNativeReferenceBenchSegment}=await import('../src/lib/crystal-palace/native-reference-geometry.js');
 const {scopedInventoryReferenceHit,scopedOpaqueHit}=await import('../src/lib/crystal-palace/native-scoped-opaque-hit.js');
 for(const profile of ['installed','temporary'])await t.test(profile,async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,manager,scene,storage,ready,camera,setXR,step}=await routeFixture(t,actual,nav,undefined,()=>true,profile,{graphics:()=>true,locks:navigator.locks});
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const nativePlan=profile==='installed'?installedOwnerWedgeLayout(plan,nav):native,mount=nativePlan.wedgeMount;
  const table=plan.tables.find(x=>x.id===mount.operator.tableId),model=createTableModel({tables:[table]});
  scene.add(model.group);model.updateLights();t.after(()=>model.dispose());setXR(true);step(3);
  const card=scene.getObjectByName('Pilot route card');assert.ok(card?.visible);
  const args={T,scene,placement:mount,donor:h.group,bench:model.group,routeCard:card,registeredPlan:nativePlan};
  const raw=storage.getItem(sessionApi.STORAGE_KEY),writes=storage.writes(sessionApi.STORAGE_KEY);
  const caches=()=>{const rows=[];scene.traverse(n=>rows.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate,n.geometry?.boundingSphere?.radius??null]));return rows;};
  const before=caches(),q=measureNativeReferenceAnchor(args);console.log('actual nominal fixed reference',profile,q);
  assert.equal(measureNativeReferenceAnchor({...args,registeredPlan:{...nativePlan}}).reason,'registered-source-plan-unavailable');
  const registered=nativePlan.revisedFootprints.stations,original08=registered['08-01'];
  assert.ok(observedNativeWedgeRegisteredRows(nativePlan,mount));
  try{
   registered['08-01']=[500,500,.34,.35,0,1.43,.9];
   assert.equal(observedNativeWedgeRegisteredRows(nativePlan,mount),null);
   assert.equal(measureNativeReferenceAnchor(args).reason,'registered-source-plan-unavailable');
   delete registered['08-01'];registered['99-99']=original08;
   assert.equal(Object.keys(registered).length,199);
   assert.equal(observedNativeWedgeRegisteredRows(nativePlan,mount),null);
   assert.equal(measureNativeReferenceAnchor(args).reason,'registered-source-plan-unavailable');
   delete registered['99-99'];registered['08-01']=original08;
   let reads=0;Object.defineProperty(registered,'08-01',{configurable:true,enumerable:true,get(){reads++;return original08;}});
   assert.equal(observedNativeWedgeRegisteredRows(nativePlan,mount),null);assert.equal(reads,0);
  }finally{delete registered['99-99'];Object.defineProperty(registered,'08-01',{value:original08,enumerable:true,writable:true,configurable:true});}
  assert.ok(observedNativeWedgeRegisteredRows(nativePlan,mount));
  const mountDescriptor=Object.getOwnPropertyDescriptor(nativePlan,'wedgeMount');let mountReads=0;
  try{Object.defineProperty(nativePlan,'wedgeMount',{configurable:true,get(){mountReads++;return mount;}});
   assert.equal(observedNativeWedgeRegisteredRows(nativePlan,mount),null);assert.equal(mountReads,0);
  }finally{Object.defineProperty(nativePlan,'wedgeMount',mountDescriptor);}
  const fresh=profile==='installed'?installedOwnerWedgeLayout({...plan},nav):nativeWedgePhaseLayout({...plan},nav);
  assert.notEqual(fresh,nativePlan);assert.ok(observedNativeWedgeRegisteredRows(fresh,fresh.wedgeMount));

  assert.deepEqual(caches(),before);assert.equal(q.completeScene,false);assert.equal(q.renderedVisibilityVerified,false);
  if(profile==='installed'){
   assert.equal(q.ok,true,q.reason);assert.equal(q.tableId,mount.operator.tableId);
   assert.ok(q.aisleGapM>=.025&&q.minimumM.source>.13&&q.minimumM.bench>.19&&q.minimumM['route-card']>.25);
   assert.equal(q.eyes.every(e=>e.clear&&e.sampled===5),true);
   const texture=new T.CanvasTexture({width:1800,height:1240});let texDisposed=0;texture.addEventListener('dispose',()=>texDisposed++);
   const d=createDetachedNativeReferenceSurface(T,q,texture);assert.equal(d.node.parent,null);assert.equal(d.node.visible,false);
   assert.equal(d.node.material.depthTest,true);assert.equal(d.node.material.depthWrite,true);assert.equal(d.node.material.map,texture);
   assert.deepEqual(d.node.matrix.toArray(),q.worldMatrix);assert.throws(()=>createDetachedNativeReferenceSurface(T,q,texture));
   let gd=0,md=0;d.node.geometry.addEventListener('dispose',()=>gd++);d.node.material.addEventListener('dispose',()=>md++);
   d.dispose();d.dispose();assert.deepEqual([gd,md,texDisposed],[1,1,0]);
   const m=h.group.position.clone();h.group.position.x+=.015;
   assert.equal(measureNativeReferenceAnchor(args).ok,false);
   assert.throws(()=>createDetachedNativeReferenceSurface(T,q,texture),/geometry changed/);
   h.group.position.copy(m);texture.dispose();
  }else{
   assert.equal(q.ok,false);assert.equal(q.reason,'nominal-panel-clearance-registered');assert.equal(q.stationId,'08-01');
   const texture=new T.CanvasTexture({width:1800,height:1240});assert.throws(()=>createDetachedNativeReferenceSurface(T,q,texture));texture.dispose();
  }
  // Actual nameplate surface, not an arbitrary control/body. The ordinary
  // long ray is distinct from the preserved direct-contact short cap.
  const tag=h.rig.identity,point=tag.enclosure.localToWorld(new T.Vector3(.205,.046,.35));
  const eye=camera.position.clone(),dir=point.clone().sub(eye).normalize(),len=eye.distanceTo(point)+.0005;
  const ray={T,scene,donor:h.group,roots:[h.group,card],origin:eye.toArray(),direction:dir.toArray(),length:len,layerMask:1};
  const tagResult=scopedInventoryReferenceHit(ray,h.rig,rigApi.isNativeInventorySource);console.log('actual inventory reference ray',profile,tagResult);
  assert.equal(tagResult.ok,true,tagResult.reason);assert.ok([208,209].includes(tagResult.faceIndex));assert.equal(tagResult.inputAuthority,false);
  assert.equal(scopedOpaqueHit(ray).ok,false,'direct-hand short segment still bounded');
  assert.equal(observeNativeReferenceBenchSegment({T,scene,bench:model.group,origin:eye.toArray(),point:point.toArray()}).ok,true);
  const off=tag.enclosure.localToWorld(new T.Vector3(.145,.029,.35)),offDirection=off.clone().sub(eye).normalize();
  assert.equal(scopedInventoryReferenceHit({...ray,direction:offDirection.toArray(),length:eye.distanceTo(off)+.0005},h.rig,rigApi.isNativeInventorySource).ok,false);
  assert.equal(scopedInventoryReferenceHit({...ray,direction:offDirection.toArray(),length:eye.distanceTo(off)+.0005},h.rig,()=>true).ok,false);
  assert.throws(()=>{h.rig.observeInventoryTriangle=()=>true;},TypeError);
  const power=room.nativeWedgeAudit(camera).controls.power;
  // Changing the viewed target to a real different control is no reference.
  const pr=new T.Raycaster();pr.setFromCamera(new T.Vector2(power[0]*2-1,1-power[1]*2),camera);
  assert.equal(scopedInventoryReferenceHit({...ray,origin:pr.ray.origin.toArray(),direction:pr.ray.direction.toArray(),length:2.3},h.rig,rigApi.isNativeInventorySource).ok,false);
  // Actual route card mesh moved in the isolated fixture, no proxy or trim.
  const pos=card.position.clone(),quat=card.quaternion.clone();
  card.position.copy(point).addScaledVector(dir,-.12);card.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().negate());
  const blocked=scopedInventoryReferenceHit(ray,h.rig,rigApi.isNativeInventorySource);assert.equal(blocked.ok,false);assert.match(blocked.reason,/nearer-scoped-blocker|unsupported/);
  if(profile==='installed'){card.position.setFromMatrixPosition(new T.Matrix4().fromArray(q.worldMatrix));card.quaternion.setFromRotationMatrix(new T.Matrix4().fromArray(q.worldMatrix));
  assert.match(measureNativeReferenceAnchor(args).reason,/nominal-panel-clearance-route-card/);}
  card.position.copy(pos);card.quaternion.copy(quat);
  // Move the actual bench source geometry into the candidate envelope,
  // not an invented fixture rectangle; conservative instance bounds refuse.
  const original=model.group.position.clone();model.group.position.y+=.50;
  assert.equal(measureNativeReferenceAnchor(args).ok,false);
  model.group.position.copy(original);model.group.position.y+=.08;
  assert.equal(observeNativeReferenceBenchSegment({T,scene,bench:model.group,origin:eye.toArray(),point:point.toArray()}).reason,'nominal-bench-blocker');
  model.group.position.copy(original);
  assert.equal(measureNativeReferenceAnchor(args).ok,profile==='installed');
  assert.equal(h.owner,owner);assert.equal(storage.getItem(sessionApi.STORAGE_KEY),raw);assert.equal(storage.writes(sessionApi.STORAGE_KEY),writes);
  room.end();
 });
});

test('active reference observes actual current parked route without canceling, writing or releasing',async t=>{
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 let alive=true,interruptions=0;
 const {room,detail,manager,storage,ready,camera,step,advanceClock}=await routeFixture(t,actual,nav,undefined,()=>{if(!alive)interruptions++;return alive;},'installed',{graphics:()=>alive,locks:navigator.locks});
 room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner,key=sessionApi.STORAGE_KEY;
 const check=(want,token=owner,overlay=false)=>{
  const raw=storage.getItem(key),writes=storage.writes(key),state=JSON.stringify(h.report()),before=h.owner;
  const q=room.observeReferenceParked(token,overlay);console.log('reference parked',q);
  assert.equal(q.valid,want,q.reason);assert.equal(q.inputAuthority,false);assert.equal(q.operationQualified,false);
  assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);assert.equal(JSON.stringify(h.report()),state);assert.equal(h.owner,before);
 };
 check(true);const genuineReady=h.rig.cyclePoseReady;let readinessCalls=0;h.rig.cyclePoseReady=()=>{readinessCalls++;return true;};check(false);assert.equal(readinessCalls,0);h.rig.cyclePoseReady=genuineReady;check(true);check(false,Symbol('other'));check(false,owner,true);check(false,owner,null);
 assert.equal(room.observeReferenceParked(owner).valid,false);
 const peer=await sessionApi.acquireEditorLease(navigator.locks);assert.equal(peer.held(),false);peer.release();
 alive=false;check(false);assert.equal(interruptions,0);alive=true;check(true);
 const ray=name=>{const a=room.nativeWedgeAudit(camera).controls[name];assert.ok(a,name);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(a[0]*2-1,1-a[1]*2),camera);return ray;};
 assert.ok(h.press(owner,'mouse',ray('power')));step(10);check(true);
 assert.ok(h.action(owner,{type:'mount'}).ok);advanceClock(1000);step(20);
 assert.ok(h.action(owner,{type:'aim',index:0}).ok);advanceClock(1000);step(20);check(true);
 assert.ok(h.press(owner,'mouse',ray('semi')));advanceClock(1000);step(20);check(false);assert.equal(h.holding,'mouse');
 h.release(owner,'mouse');advanceClock(1000);step(20);assert.equal(h.poseWitness()?.phase,'loop');check(false);
 h.cancel(null);advanceClock(1000);step(20);check(true);
 assert.ok(h.press(owner,'mouse',ray('keySave')));check(false);assert.ok(h.programStatus().screen.dialog);
 h.cancel(null);advanceClock(1000);step(20);check(true);
 room.command('map');check(false);room.command('map');step(5);check(true);
 room.end();assert.equal(h.owner,null);
});

test('host-only active reference modality parks actual accepted coupon and programme bank without touching ownership or controls',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const {measureNativeReferenceAnchor,observeNativeReferenceAnchorCurrent}=await import('../src/lib/crystal-palace/native-reference-geometry.js');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 let alive=true,interruptions=0,lossOwner=null,f,rawReads=0,lateObservation=null;
 f=await routeFixture(t,actual,nav,undefined,()=>{if(!alive){if(!interruptions++&&lossOwner)f.detail.releaseNative('08-02',lossOwner);return false;}return true;},'installed',{graphics:()=>{rawReads++;lateObservation?.(rawReads);return alive;}});
 const {room,detail,scene,storage,locks,ready,advanceClock,manager,frame,setXR,step}=f;
 room.start('bond',3);await ready();let h=detail.get('08-02'),owner=h.owner;const key=sessionApi.STORAGE_KEY;
 let hostOnly=false;const advance=ms=>{advanceClock(ms);if(hostOnly)h.advance();else manager.refresh();scene.updateMatrixWorld(true);};
 const ray=name=>{const p=room.nativeWedgeAudit(f.camera).controls[name];assert.ok(p,name);const r=new T.Raycaster();r.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),f.camera);return r;};
 assert.ok(h.press(owner,'mouse',ray('power')));advance(800);
 assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);
 assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
 const semi=ray('semi');
 assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
 assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);
 assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
 assert.equal(h.report().revision,1);assert.equal(h.report().operations.length,1);
 assert.ok(h.press(owner,'mouse',ray('keySave')));assert.equal(h.programStatus().screen.dialog,'save');
 assert.ok(h.press(owner,'mouse',ray('enter')));advance(800);
 assert.equal(h.programStatus().memory.revision,1);
 const nativePlan=installedOwnerWedgeLayout(plan,nav),mount=nativePlan.wedgeMount;
 const table=plan.tables.find(x=>x.id===mount.operator.tableId),model=createTableModel({tables:[table]});
 scene.add(model.group);model.updateLights();t.after(()=>model.dispose());setXR(true);step(3);
 const card=scene.getObjectByName('Pilot route card');assert.ok(card?.visible);
 const args={T,scene,placement:mount,donor:h.group,bench:model.group,routeCard:card,registeredPlan:nativePlan};
 let p=measureNativeReferenceAnchor(args);assert.equal(p.ok,true,p.reason);
 assert.equal(observeNativeReferenceAnchorCurrent(p,args),true);
 assert.equal(observeNativeReferenceAnchorCurrent({...p},args),false);
 assert.equal(observeNativeReferenceAnchorCurrent(p,{...args,donor:new T.Group()}),false);
 const physical=Object.fromEntries(['power','semi','manual','mode','toolLifter','focusLeft','gross','collar','mouse','keySave','keyLoad','enter','escape','keyPlus'].map(name=>[name,ray(name)]));
 const snapshot=()=>({raw:storage.getItem(key),writes:storage.writes(key),owner:h.owner,state:JSON.stringify(h.report()),pose:JSON.stringify(h.poseWitness()),notice:h.notice,
   matrices:h.group.getObjectsByProperty('isObject3D',true).map(n=>[n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate])});
 const raw=storage.getItem(key),beforeBank=JSON.parse(raw);assert.equal(beforeBank.activeRun.revision,1);assert.equal(beforeBank.programBank.revision,1);
 // This is a host-only fixture, not live route integration. The routed
 // plan was created privately by CultureRoom from a distinct mapped plan.
 // Explicitly end that setup owner BEFORE the modal test and bind this
 // exact authenticated placement object to the same actual host.
 const setupOwner=owner;assert.equal(detail.releaseNative('08-02',setupOwner),true);
 owner=Symbol('host-only exact installed reference test');
 const mounted=await detail.claimNative('08-02',owner,{mode:'coupon',placement:mount});
 assert.ok(mounted.ok,mounted.notice);h=mounted.handle;hostOnly=true;
 assert.equal(storage.getItem(key),raw);assert.equal(h.observeReferenceParked(owner,mount).valid,true);
 p=measureNativeReferenceAnchor(args);assert.ok(p.ok,p.reason);
 
 assert.equal(h.beginReferenceModal(Symbol('foreign'),p),null);assert.equal(h.beginReferenceModal(owner,{...p}),null);
 const cardPos=card.position.clone();card.position.setFromMatrixPosition(new T.Matrix4().fromArray(p.worldMatrix));
 assert.equal(h.beginReferenceModal(owner,p),null);card.position.copy(cardPos);
 const original=physical.semi;
 assert.ok(h.press(owner,'mouse',original));assert.equal(h.beginReferenceModal(owner,p),null);
 h.cancel(null);advance(800);
 assert.ok(h.press(owner,'mouse',physical.keySave));assert.equal(h.beginReferenceModal(owner,p),null);
 h.cancel(null);advance(800);
 const baseline=snapshot(),precise=measureNativeReferenceAnchor(args);assert.ok(precise.ok,precise.reason);
 const during=rawReads;
 lateObservation=count=>{if(count===during+4)card.position.setFromMatrixPosition(new T.Matrix4().fromArray(precise.worldMatrix));};
 assert.equal(h.beginReferenceModal(owner,precise),null,'actual geometry changed during final raw observation');
 lateObservation=null;assert.notDeepEqual(card.position.toArray(),cardPos.toArray());card.position.copy(cardPos);
 assert.deepEqual(snapshot(),baseline);
 const modal=h.beginReferenceModal(owner,precise);assert.ok(modal,'exact parked existing source modal');assert.equal(modal.inputAuthority,false);
 assert.equal(h.observeReferenceModal(owner,modal.token).valid,true);assert.equal(h.observeReferenceModal(Symbol('foreign'),modal.token).valid,false);
 assert.equal(h.beginReferenceModal(owner,precise),null);assert.equal(h.endReferenceModal(owner,Symbol('other')),null);
 let peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
 for(const ray of Object.values(physical)){
  assert.equal(h.pick(owner,ray),null);assert.equal(h.press(owner,'mouse',ray),false);assert.equal(h.move(owner,'mouse',ray),false);
 }
 for(const command of [{type:'mount'},{type:'aim',index:0},{type:'rotate',value:0},{type:'grossJog',step:[1,0]},{type:'ids'},{type:'height',value:100},{type:'trial'},{type:'cancel'},{type:'toolLifter'},{type:'scopeLock'},{type:'scopeSet',field:'focusTick',value:1},{type:'areaLight'},{type:'scopeView'},...['save','load','enter','escape','plus','add','stitch'].map(key=>({type:'programKey',key}))])
   assert.equal(h.action(owner,command).ok,false,command.type);
 assert.equal(h.release(owner,'mouse'),false);assert.equal(h.release(owner,'mouse',{lost:true}),false);assert.equal(h.opticalDragTarget(physical.focusLeft,'focusLeft',1),null);
 advanceClock(800);h.advance(); // actual host update must not mutate parked pose or persistence.
 assert.deepEqual(snapshot(),baseline);
 alive=false;assert.equal(h.observeReferenceModal(owner,modal.token).valid,false);assert.equal(h.endReferenceModal(owner,modal.token),null);assert.equal(interruptions,0);
 alive=true;assert.equal(h.observeReferenceModal(owner,modal.token).reason,'reference-modal-retired');
 const closed=h.endReferenceModal(owner,modal.token);assert.ok(closed);assert.equal(closed.inputAuthority,false);
 assert.equal(h.endReferenceModal(owner,modal.token),null);assert.equal(h.observeReferenceModal(owner,modal.token).valid,false);
 assert.equal(h.press(owner,'mouse',physical.power),false);assert.equal(h.action(owner,{type:'mount'},Symbol('old')).ok,false);
 assert.deepEqual(snapshot(),baseline);
 peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
 assert.ok(h.press(owner,'mouse',physical.power,[],closed.epoch));advance(800);assert.equal(h.report().revision,1);
 const p2=measureNativeReferenceAnchor(args);assert.ok(p2.ok,p2.reason);
 const m2=h.beginReferenceModal(owner,p2);assert.ok(m2);assert.equal(h.endReferenceModal(owner,modal.token),null);
 card.position.setFromMatrixPosition(new T.Matrix4().fromArray(p2.worldMatrix));
 assert.equal(h.observeReferenceModal(owner,m2.token).valid,false);card.position.copy(cardPos);
 assert.equal(h.observeReferenceModal(owner,m2.token).reason,'reference-modal-retired');
 const close2=h.endReferenceModal(owner,m2.token);assert.ok(close2);assert.notEqual(close2.epoch,closed.epoch);
 assert.equal(h.press(owner,'mouse',physical.power,[],closed.epoch),false);
 assert.equal(h.action(owner,{type:'mount'},closed.epoch).ok,false);
 const m3=h.beginReferenceModal(owner,measureNativeReferenceAnchor(args));assert.ok(m3);
 const accepted=storage.getItem(key),acceptedWrites=storage.writes(key);
 frame.matrix.elements[12]+=.015; // actual owner moved, not a synthetic signal.
 assert.equal(h.observeReferenceModal(owner,m3.token).valid,false);
 assert.equal(h.endReferenceModal(owner,m3.token),null);
 assert.equal(storage.getItem(key),accepted);assert.equal(h.owner,owner);assert.equal(storage.writes(key),acceptedWrites);
 // Original real host frame-advance is the external safety boundary; it
 // retires moved installed owner without granting any new input.
 h.advance();assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);
 assert.equal(storage.getItem(key),accepted);assert.equal(storage.writes(key),acceptedWrites);
 await new Promise(r=>setTimeout(r,0));peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),true);peer.release();
 // Separate real recovered host claim, same accepted bytes, actual external
 // graphics-liveness callback wired to the original detail release path.
 assert.equal(detail.releaseNative('08-02',owner),true);
 frame.matrix.elements[12]-=.015;frame.updateMatrixWorld(true);
 owner=Symbol('fresh exact installed graphics-loss fixture');
 const restored=await detail.claimNative('08-02',owner,{mode:'coupon',placement:mount});assert.ok(restored.ok);h=restored.handle;
 assert.equal(storage.getItem(key),accepted);assert.equal(h.report().revision,1);assert.equal(h.programStatus().memory.revision,1);
 const current=measureNativeReferenceAnchor({...args,donor:h.group});assert.ok(current.ok,current.reason);
 const fourth=h.beginReferenceModal(owner,current);assert.ok(fourth);
 lossOwner=owner;alive=false;assert.equal(h.observeReferenceModal(owner,fourth.token).valid,false);
 assert.equal(h.owner,owner);assert.equal(interruptions,0);assert.equal(storage.writes(key),acceptedWrites);
 h.advance();assert.equal(interruptions,1);assert.equal(h.owner,null);assert.equal(storage.getItem(key),accepted);
 assert.equal(storage.writes(key),acceptedWrites);alive=true;
 assert.equal(h.observeReferenceModal(owner,fourth.token).valid,false);
 await new Promise(r=>setTimeout(r,0));peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),true);peer.release();
 // Actual external literal bytes, not a newer fake program or inferred
 // revision. Each case starts with a fresh actual installed editor and
 // identical accepted r1/bank1. The holder's own code must never write.
 for(const order of ['observe-advance-close','advance-close','close-first','observe-restore-close']){
  // Await the prior peer's actual asynchronous lease callback settlement.
  await new Promise(r=>setTimeout(r,0));
  owner=Symbol('actual literal storage drift '+order);
  const rebound=await detail.claimNative('08-02',owner,{mode:'coupon',placement:mount});assert.ok(rebound.ok);h=rebound.handle;
  assert.equal(h.readonly,false);assert.equal(h.report().revision,1);assert.equal(h.programStatus().memory.revision,1);
  const currentGeometry=measureNativeReferenceAnchor({...args,donor:h.group});assert.ok(currentGeometry.ok,currentGeometry.reason);
  const receipt=h.beginReferenceModal(owner,currentGeometry);assert.ok(receipt);
  const originalRaw=storage.getItem(key),originalWrites=storage.writes(key),state=JSON.stringify(h.report());
  assert.equal(h.observeReferenceModal(owner,receipt.token).valid,true);
  const changedRaw=originalRaw+' ';storage.setItem(key,changedRaw);
  const changedWrites=storage.writes(key);assert.equal(changedWrites,originalWrites+1);
  if(order.startsWith('observe')){
   assert.equal(h.observeReferenceModal(owner,receipt.token).reason,'reference-storage-retired');
   assert.equal(h.readonly,false,'observation only retires local authority, not editor state');
   assert.equal(h.owner,owner);assert.equal(JSON.stringify(h.report()),state);
  }
  if(order.includes('advance')){
   h.advance();assert.equal(h.readonly,true);assert.equal(h.observeReferenceModal(owner,receipt.token).reason,'reference-storage-retired');
  }
  if(order==='observe-restore-close'){
   storage.setItem(key,originalRaw);assert.equal(h.observeReferenceModal(owner,receipt.token).reason,'reference-storage-retired');
  }
  const expectedRaw=storage.getItem(key),expectedWrites=storage.writes(key);
  assert.equal(expectedRaw,order==='observe-restore-close'?originalRaw:changedRaw);
  const safeClose=h.endReferenceModal(owner,receipt.token);assert.deepEqual(safeClose,{epoch:null,readonly:true,inputAuthority:false,operationQualified:false});
  assert.equal(h.readonly,true);assert.equal(h.owner,owner);assert.equal(h.report().revision,1);assert.equal(JSON.stringify(h.report()),state);
  assert.equal(h.press(owner,'mouse',physical.power),false);
  assert.equal(h.action(owner,{type:'mount'},closed.epoch).ok,false);
  assert.equal(h.beginReferenceModal(owner,currentGeometry),null);assert.equal(h.endReferenceModal(owner,receipt.token),null);
  assert.equal(storage.getItem(key),expectedRaw);assert.equal(storage.writes(key),expectedWrites);
  peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
  assert.ok(detail.releaseNative('08-02',owner));
  assert.equal(storage.getItem(key),expectedRaw);assert.equal(storage.writes(key),expectedWrites);
  await new Promise(r=>setTimeout(r,0));peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
 }
 room.end();
});

test('local route reference modality preserves real installed workbench and exact custody, without ordinary update or route fallback',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 let alive=true,interruptions=0,f;
 const listeners=[],focus={count:0};
 f=await routeFixture(t,actual,nav,undefined,()=>{if(!alive){if(!interruptions++){f.room.cancelNative();f.manager.suspendNavigation();f.detail.update(0,f.camera.position,false);}return false;}return true;},'installed',{graphics:()=>alive,listeners,focus});
 const {room,detail,manager,scene,storage,locks,ready,advanceClock,camera,setXR,step,frame}=f;
 room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner,key=sessionApi.STORAGE_KEY;
 const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
 const ray=name=>{const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);const r=new T.Raycaster();r.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return r;};
 assert.ok(h.press(owner,'mouse',ray('power')));advance(800);
 assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
 const semi=ray('semi');assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
 assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);assert.ok(h.press(owner,'mouse',semi));advance(800);
 assert.ok(h.release(owner,'mouse'));advance(800);assert.equal(h.report().revision,1);assert.equal(h.report().operations.length,1);
 assert.ok(h.press(owner,'mouse',ray('keySave')));assert.ok(h.press(owner,'mouse',ray('enter')));advance(800);
 assert.equal(h.programStatus().memory.revision,1);
 const nativePlan=installedOwnerWedgeLayout(plan,nav),table=plan.tables.find(x=>x.id===nativePlan.wedgeMount.operator.tableId);
 const tableModel=createTableModel({tables:[table]});scene.add(tableModel.group);tableModel.updateLights();t.after(()=>tableModel.dispose());
 setXR(true);step(3);const card=scene.getObjectByName('Pilot route card'),layer=card?.parent,roomRoot=layer?.parent;
 assert.ok(card?.visible&&layer?.visible&&roomRoot?.visible);
 const panel=manager.panel('prior source panel'),rays=Object.fromEntries(['power','semi','keySave','enter','gross','mouse'].map(name=>[name,ray(name)]));
 const routeBar=listeners.find(x=>x.type==='click'&&x.element.className==='culture-strip');assert.ok(routeBar);
 const allStorage=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).sort().map(k=>[k,storage.getItem(k),storage.writes(k)]);
 assert.ok(room.observeReferenceParked(owner,false).valid);
 assert.equal(room.beginReferenceModal(Symbol('foreign'),tableModel.group,false),null);
 assert.equal(room.beginReferenceModal(owner,tableModel.group,true),null);
 assert.equal(room.beginReferenceModal(owner,new T.Group(),false),null);
 assert.ok(h.press(owner,'mouse',rays.keySave));assert.equal(room.beginReferenceModal(owner,tableModel.group,false),null);h.cancel(null);advance(800);
 assert.ok(h.press(owner,'mouse',semi));assert.equal(room.beginReferenceModal(owner,tableModel.group,false),null);h.cancel(null);advance(800);
 room.command('map');assert.equal(room.beginReferenceModal(owner,tableModel.group,false),null);room.command('map');step(4);
 const raw0=storage.getItem(key),r0=JSON.parse(raw0);assert.equal(r0.activeRun.revision,1);assert.equal(r0.programBank.revision,1);
 const before=allStorage(),state0=JSON.stringify(h.report()),notice=h.notice,location0=location.href;
 const visibility=[card,layer,roomRoot,h.anchor,h.group].map(x=>[x.id,x.visible,x.matrix.toArray(),x.matrixWorld.toArray()]);
 const focus0=focus.count;
 let hostAdv=0,rigAdv=0,cancels=0;
 const origAdvance=h.advance,origRigAdvance=h.rig.advance,origCancel=h.cancel;
 h.advance=(...a)=>{hostAdv++;return origAdvance(...a);};h.rig.advance=(...a)=>{rigAdv++;return origRigAdvance(...a);};h.cancel=(...a)=>{cancels++;return origCancel(...a);};
 t.after(()=>{h.advance=origAdvance;h.rig.advance=origRigAdvance;h.cancel=origCancel;});
 const modal=room.beginReferenceModal(owner,tableModel.group,false);assert.ok(modal,'actual private current CultureRoom placement and card identity');
 assert.equal(modal.inputAuthority,false);assert.equal(room.referenceOpen,true);assert.equal(room.observeReferenceModal(owner,modal.token).valid,true);
 assert.equal(room.endReferenceModal(owner,Symbol('foreign')),null);assert.equal(room.beginReferenceModal(owner,tableModel.group,false),null);
 for(const a of ['next','back','cycle','wedgeMode','wedgePlacement','wedgeComparator','controls','map','log','reset','exit','cancel','runExport','wedgeExport','wedgeProgramExport','instrument','probes','handoff',3]){
   room.command(a);routeBar.callback({target:{dataset:{route:a}},preventDefault(){}});
 }
 for(const c of panel.controls)c.run(1);
 const ev={pointerId:1,clientX:0,clientY:0,shiftKey:false};
 const controller=new T.Group();scene.add(controller);
 for(const r of Object.values(rays)){
   assert.equal(room.pointer('down',ev,r),true);assert.equal(room.pointer('move',ev,r),true);assert.equal(room.pointer('up',ev,r),true);
   assert.equal(room.select(controller,r),true);assert.equal(room.grip(controller,r),true);assert.equal(room.drop(controller,false),true);
   assert.equal(manager.pick(r),null);assert.equal(manager.press('mouse',r,[]),false);
   assert.equal(room.nativeXRTarget(controller,r),null);assert.equal(room.nativeXRPress(Symbol(),controller,r),false);
 }
 assert.equal(manager.canSeatCarrier().ok,false);assert.equal(manager.canLiftCarrier().ok,false);assert.equal(manager.switchMode('phase-dry').ok,false);
 assert.equal(manager.exportFile('program-bank'),null);assert.equal(manager.panel('during').controls.length,0);
 assert.equal(manager.cancel(),false);assert.equal(room.nativeXRCancel(Symbol('old source')),false);assert.equal(room.nativeXRCancel(null),false);
 assert.equal(room.nativeXREligible(),false);assert.equal(room.nativeXRClaim(),null);assert.equal(room.nativeXRPlacementClaim(),null);
 assert.equal(room.save(),false);assert.equal(room.start('bond',4),false);assert.equal(room.openProbe(null,'03'),false);
 for(let i=0;i<3;i++){advanceClock(1200);room.update(1.2,true,[]);}
 assert.equal(room.referenceOpen,true);assert.equal(room.active,true);assert.equal(h.owner,owner);assert.equal(manager.ready,true);
 assert.deepEqual(allStorage(),before);assert.equal(JSON.stringify(h.report()),state0);assert.equal(h.notice,notice);assert.equal(location.href,location0);
 assert.deepEqual([card,layer,roomRoot,h.anchor,h.group].map(x=>[x.id,x.visible,x.matrix.toArray(),x.matrixWorld.toArray()]),visibility);
 assert.equal(hostAdv,0);assert.equal(rigAdv,0);assert.equal(cancels,0);assert.equal(focus.count,focus0);
 let peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
 const closed=room.endReferenceModal(owner,modal.token);assert.ok(closed?.epoch);assert.equal(room.referenceOpen,false);assert.equal(h.owner,owner);
 assert.deepEqual(allStorage(),before);assert.equal(hostAdv,0);assert.equal(rigAdv,0);assert.equal(cancels,0);
 assert.equal(room.endReferenceModal(owner,modal.token),null);
 room.command('next');room.pointer('down',ev,rays.power);for(const c of panel.controls)c.run(1);
 assert.deepEqual(allStorage(),before);assert.equal(location.href,location0);
 // First fresh physical action passes the existing source gate, no old
 // unqualified dispatch; instrument software proof only.
 assert.equal(room.pointer('down',ev,rays.power,closed.epoch),true);assert.equal(room.pointer('up',ev,rays.power,closed.epoch),false,'discrete power rocker has no captured release');
 advance(800);assert.equal(h.report().revision,1);assert.equal(h.programStatus().memory.revision,1);assert.notEqual(storage.getItem(key),raw0);
 const second=room.beginReferenceModal(owner,tableModel.group,false,closed.epoch);assert.ok(second);
 // Actual raw literal drift: current safety-only route update freezes and
 // permits a safe read-only close; no tick, pose update, receipt or write.
 const raw=storage.getItem(key),ownWrites=storage.writes(key);storage.setItem(key,raw+' ');
 const afterExternal=allStorage(),hBefore=hostAdv,rBefore=rigAdv,cBefore=cancels;
 assert.equal(room.observeReferenceModal(owner,second.token).valid,false);
 room.update(4,true,[]);assert.equal(h.readonly,true);
 const readonlyClose=room.endReferenceModal(owner,second.token);assert.equal(readonlyClose?.epoch,null);assert.equal(readonlyClose?.readonly,true);
 assert.equal(h.owner,owner);assert.equal(storage.writes(key),ownWrites+1);assert.deepEqual(allStorage(),afterExternal);
 assert.equal(hostAdv,hBefore);assert.equal(rigAdv,rBefore);assert.equal(cancels,cBefore);
 room.command('wedgePlacement',closed.epoch);assert.equal(h.owner,owner);assert.deepEqual(allStorage(),afterExternal);
 // Actual external exit (not the gated command) preserves old release.
 room.end();assert.equal(h.owner,null);assert.equal(room.active,false);
 await new Promise(r=>setTimeout(r,0));peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
});


test('local route reference actual external deactivation, owner frame move and graphics safety retain the original route interlocks',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 for(const kind of ['deactivate','moved','graphics','released','successor','successor-end','successor-refresh','successor-inactive','successor-cancel','successor-suspend','successor-leave'])await t.test(kind,async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  let alive=true,interruptions=0,f;
  const listeners=[];
  f=await routeFixture(t,actual,nav,undefined,()=>{if(!alive){if(!interruptions++){f.room.cancelNative();f.manager.suspendNavigation();f.detail.update(0,f.camera.position,false);}return false;}return true;},'installed',{graphics:()=>alive,listeners});
  const {room,detail,manager,scene,storage,locks,ready,frame,setXR,step}=f;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner,key=sessionApi.STORAGE_KEY;
  const nativePlan=installedOwnerWedgeLayout(plan,nav),table=plan.tables.find(x=>x.id===nativePlan.wedgeMount.operator.tableId);
  const tableModel=createTableModel({tables:[table]});scene.add(tableModel.group);tableModel.updateLights();t.after(()=>tableModel.dispose());
  setXR(kind!=='deactivate');step(3);
  const card=scene.getObjectByName('Pilot route card'),layer=card?.parent,bar=listeners.find(x=>x.type==='click'&&x.element.className==='culture-strip').element;
  assert.ok(layer.visible);assert.equal(card.visible,kind!=='deactivate');assert.equal(bar.hidden,kind!=='deactivate');
  const modal=room.beginReferenceModal(owner,tableModel.group,false);assert.ok(modal);
  room.update(3,true,[]);assert.equal(layer.visible,true);assert.equal(card.visible,kind!=='deactivate');assert.equal(bar.hidden,kind!=='deactivate');
  const raw=storage.getItem(key),writes=storage.writes(key),rawRun=storage.getItem('palace.foundry.1');
  let successor=null,successorOwner=null;
  if(kind==='deactivate'){
   room.update(0,false,[]);assert.equal(room.referenceOpen,false);assert.equal(h.owner,owner,'original route deactivation retains owner');
   assert.equal(layer.visible,false);assert.equal(bar.hidden,true);assert.equal(room.endReferenceModal(owner,modal.token),null);assert.equal(storage.getItem(key),raw);
   room.end();assert.equal(h.owner,null);
  }else if(kind==='moved'){
   frame.matrix.elements[12]+=.015;assert.equal(room.observeReferenceModal(owner,modal.token).valid,false);assert.equal(h.owner,owner);
   room.update(0,true,[]);assert.equal(room.referenceOpen,false);assert.equal(h.owner,null);assert.equal(manager.ready,false);assert.equal(h.anchor.visible,false);
   assert.equal(room.endReferenceModal(owner,modal.token),null);assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem('palace.foundry.1'),rawRun);
   room.end();
  }else if(kind==='released'||kind.startsWith('successor')){
   assert.equal(detail.releaseNative('08-02',owner),true);assert.equal(h.owner,null);
   if(kind.startsWith('successor')){
    successorOwner=Symbol('different actual independently acquired owner');const fresh=await detail.claimNative('08-02',successorOwner,{mode:'coupon',placement:nativePlan.wedgeMount});
    assert.ok(fresh.ok,fresh.notice);successor=fresh.handle;assert.equal(successor.owner,successorOwner);assert.equal(successor.readonly,false);assert.equal(successor.anchor.visible,true);
   }
   assert.equal(room.referenceOpen,true,'old route record has not yet seen independent release');
   assert.equal(room.observeReferenceModal(owner,modal.token).valid,false);
   let calls=null,restore=null;
   if(successor){
    calls={cancel:0,advance:0,cover:0,release:0};
    const oc=successor.cancel,oa=successor.advance,orp=detail.replace,orl=detail.releaseNative;
    successor.cancel=(...v)=>{calls.cancel++;return oc(...v);};successor.advance=(...v)=>{calls.advance++;return oa(...v);};
    detail.replace=(id,...v)=>{if(id==='08-02')calls.cover++;return orp(id,...v);};
    detail.releaseNative=(id,...v)=>{if(id==='08-02')calls.release++;return orl(id,...v);};
    restore=()=>{successor.cancel=oc;successor.advance=oa;detail.replace=orp;detail.releaseNative=orl;};t.after(restore);
   }
   if(kind==='successor-end')room.end();
   else if(kind==='successor-refresh')manager.refresh();
   else if(kind==='successor-inactive')room.update(0,false,[]);
   else if(kind==='successor-cancel')room.cancelNative();
   else if(kind==='successor-suspend')manager.suspendNavigation();
   else if(kind==='successor-leave')manager.leave();
   else room.update(0,true,[]);
   assert.equal(room.referenceOpen,false);assert.equal(manager.ready,false);
   assert.equal(room.endReferenceModal(owner,modal.token),null);assert.equal(storage.getItem(key),raw);
   if(successor){
    assert.equal(successor.owner,successorOwner);assert.equal(successor.anchor.visible,true);assert.equal(successor.readonly,false);
    const contender=await sessionApi.acquireEditorLease(locks);assert.equal(contender.held(),false);contender.release();
   }else assert.equal(h.anchor.visible,false);
   room.end();
   if(successor){
    assert.deepEqual(calls,{cancel:0,advance:0,cover:0,release:0},kind);assert.equal(successor.owner,successorOwner);assert.equal(successor.anchor.visible,true);
    restore();assert.equal(detail.releaseNative('08-02',successorOwner),true);
   }
  }else{
   alive=false;assert.equal(room.observeReferenceModal(owner,modal.token).valid,false);assert.equal(interruptions,0);assert.equal(h.owner,owner);
   room.update(0,true,[]);assert.equal(interruptions,1);assert.equal(h.owner,null);assert.equal(manager.suspended,true);assert.equal(room.referenceOpen,false);
   assert.equal(room.endReferenceModal(owner,modal.token),null);assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem('palace.foundry.1'),rawRun);
   alive=true;room.end();
  }
  assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
  await new Promise(r=>setTimeout(r,0));const peer=await sessionApi.acquireEditorLease(locks);assert.ok(peer.held());peer.release();
 });
});

test('local fixed reference presentation reuses one actual plane and rights-safe source; no route or input authority',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const {measureNativeReferenceAnchor}=await import('../src/lib/crystal-palace/native-reference-geometry.js');
 const {createPalaceInroomReference}=await import('../src/lib/crystal-palace/palace-inroom-reference.js');
 const {projectPalaceEquipment}=await import('../src/lib/crystal-palace/palace-equipment-projection.js');
 const {RECOVERED_LINK_ONLY_REFERENCES:references}=await import('../src/data/recovered-desktop-reference-links.js');
 const {OEM,KTH}=await import('../src/lib/crystal-palace/palace-08-02-rights.js');
 // Use exact existing source register + approved link-only rows and real
 // reviewed projection. Sparse local fixture omits unrelated model metadata.
 const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
 const projection=projectPalaceEquipment({equipment:await json('src/data/equipment/zones/08.json'),
   zones:await json('src/data/equipment/zones.json'),referenceRows:references});
 const record=projection.records.get('08-02'),other=projection.records.get('08-03'),rawRecord=JSON.stringify(record);
 assert.deepEqual(record.handbooks.map(x=>x.url),[OEM]);assert.deepEqual(record.photos.map(x=>x.url),[KTH]);
 assert.deepEqual(record.media,[]);
 for(const profile of ['installed','temporary'])await t.test(profile,async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  const {room,detail,scene,storage,ready,camera,setXR,step}=await routeFixture(t,actual,nav,undefined,()=>true,profile,{graphics:()=>true,locks:navigator.locks});
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const nativePlan=profile==='installed'?installedOwnerWedgeLayout(plan,nav):native,mount=nativePlan.wedgeMount;
  const model=createTableModel({tables:[plan.tables.find(x=>x.id===mount.operator.tableId)]});
  scene.add(model.group);model.updateLights();t.after(()=>model.dispose());setXR(true);step(3);
  const card=scene.getObjectByName('Pilot route card');
  const args={T,scene,placement:mount,donor:h.group,bench:model.group,routeCard:card,registeredPlan:nativePlan};
  const p=measureNativeReferenceAnchor(args),scope={T,placement:mount,donor:h.group};
  const texts=[],painted=[],measured=[],notices=[],calls=[],requests=[],canvases=[];
  let closeCount=0,delayed=null,custom=null;
  const ctx={measureText(s){const size=parseInt(this.font?.split(' ')[1])||35;const m={width:String(s).length*14,actualBoundingBoxLeft:-2,actualBoundingBoxRight:String(s).length*14,actualBoundingBoxAscent:size*.74,actualBoundingBoxDescent:2};measured.push({text:String(s),font:this.font,...m});return m;},fillText(s,x,y,max){texts.push(String(s));painted.push({text:String(s),x,y,max,font:this.font,colour:this.fillStyle});},fillRect(){},strokeRect(){},drawImage(){assert.fail('no hosted media for source fixture');}};
  class PointerFixture{constructor(x){Object.assign(this,x);}}
  class KeyFixture{constructor(x){Object.assign(this,x);}}
  const doc={createElement(type){assert.equal(type,'canvas');const c={getContext:()=>ctx,width:0,height:0};canvases.push(c);return c;},
   defaultView:{PointerEvent:PointerFixture,KeyboardEvent:KeyFixture,navigator:{userActivation:{isActive:true}},open(...a){calls.push(a);}}};
  const sourceCanvas={ownerDocument:doc,matches:s=>s==='.palace-stage > canvas'};
  const event=new PointerFixture({isTrusted:true,type:'pointerdown',button:0,isPrimary:true,currentTarget:sourceCanvas,target:sourceCanvas});
  const key=new KeyFixture({isTrusted:true,type:'keydown',code:'Enter',repeat:false,currentTarget:sourceCanvas,target:sourceCanvas});
  const localFetch=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
   if(!url.startsWith('/simulations/crystal-palace/equipment/'))return localFetch(url,options);
   requests.push({url,credentials:options.credentials,signal:options.signal});
   const payload=custom??(url.endsWith('/08-02.json')?record:other);
   if(delayed)await delayed.promise;
   return {ok:true,json:async()=>structuredClone(payload)};
  };
  t.after(()=>{globalThis.fetch=localFetch;});
  const panel=createPalaceInroomReference({scene,doc,announce:s=>notices.push(s),onClose:()=>closeCount++});
  t.after(()=>panel.dispose());
  const flush=()=>new Promise(r=>setTimeout(r,0));
  const keyStorage=sessionApi.STORAGE_KEY,raw=storage.getItem(keyStorage),writes=storage.writes(keyStorage),
   sceneNodes=scene.children.length;
  if(profile==='temporary'){
   assert.equal(p.ok,false);assert.equal(panel.openFixedFixture(p,scope),false);
   assert.equal(canvases.length,0);assert.equal(requests.length,0);assert.equal(scene.children.length,sceneNodes);
   room.end();return;
  }
  assert.equal(p.ok,true,p.reason);
  assert.equal(panel.openFixedFixture({...p},scope),false);assert.equal(panel.openFixedFixture(p,{...scope,donor:new T.Group()}),false);
  const moved=h.group.position.clone();h.group.position.x+=.015;
  assert.equal(panel.openFixedFixture(p,scope),false);h.group.position.copy(moved);
  assert.equal(canvases.length,0);assert.equal(requests.length,0);
  // The generic static plane retains its original camera-relative mode.
  assert.ok(panel.open({stationId:'08-03',label:other.name},camera));await flush();
  const n=scene.getObjectByName('Equipment reference · in-room'),g=n.geometry,m=n.material,tex=m.map;
  assert.equal(scene.children.length,sceneNodes+1);assert.equal(canvases.length,1);
  assert.equal(tex.image,canvases[0]);assert.deepEqual([tex.image.width,tex.image.height],[1800,1240]);
  assert.equal(n.matrixAutoUpdate,true);assert.equal(m.depthTest,false);assert.equal(m.depthWrite,false);assert.equal(n.renderOrder,80);
  assert.equal(panel.openFixedFixture(p,scope),false,'cannot displace the existing generic static reader');
  const staticSnapshot={matrix:n.matrix.toArray(),world:n.matrixWorld.toArray(),auto:n.matrixAutoUpdate,
   needs:n.matrixWorldNeedsUpdate,order:n.renderOrder,depthTest:m.depthTest,depthWrite:m.depthWrite,
   position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray()};
  panel.close();assert.equal(closeCount,1);
  const gotSnapshot=()=>({matrix:n.matrix.toArray(),world:n.matrixWorld.toArray(),auto:n.matrixAutoUpdate,
   needs:n.matrixWorldNeedsUpdate,order:n.renderOrder,depthTest:m.depthTest,depthWrite:m.depthWrite,
   position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray()});
  const counts=[0,0,0];g.addEventListener('dispose',()=>counts[0]++);m.addEventListener('dispose',()=>counts[1]++);tex.addEventListener('dispose',()=>counts[2]++);
  // A real source model and exact certified world matrix, one reused mesh.
  assert.ok(panel.openFixedFixture(p,scope));
  const pending={valid:false,geometryValid:true,contentReady:false,reason:'fixed-content-pending',inputAuthority:false,operationQualified:false,renderedVisibilityVerified:false},
   readyContent={...pending,valid:true,contentReady:true,reason:'fixed-content-ready'},
   unavailable={...pending,geometryValid:false,reason:'fixed-presentation-unavailable'};
  assert.deepEqual(panel.observeFixedFixture(),pending);await flush();
  assert.deepEqual(panel.observeFixedFixture(),readyContent);
  assert.equal(n.geometry,g);assert.equal(n.material,m);assert.equal(n.material.map,tex);assert.equal(canvases.length,1);
  assert.equal(scene.children.length,sceneNodes+1);assert.equal(n.matrixAutoUpdate,false);
  assert.equal(m.depthTest,true);assert.equal(m.depthWrite,true);assert.equal(n.renderOrder,0);
  const expected=new T.Matrix4().fromArray(p.worldMatrix).multiply(new T.Matrix4().makeScale(.50/2.05,.50/2.05,.50/2.05));
  assert.deepEqual(n.matrix.toArray(),expected.toArray());
  assert.deepEqual(n.matrixWorld.toArray(),expected.toArray());
  const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,y])=>new T.Vector3(x*2.05/2,y*2.05*1240/1800/2,0).applyMatrix4(n.matrixWorld));
  close(corners[0].distanceTo(corners[2]),.50,1e-10);close(corners[0].distanceTo(corners[1]),.50*1240/1800,1e-10);
  const beforeMatrix=n.matrix.toArray(),beforeWorld=n.matrixWorld.toArray(),textCount=texts.length;
  // Actual draw calls on the one reused source canvas. Exact prior CI
  // 8371 world/projection matrices permit a conservative projected nominal
  // cap-height check, not a claim about this fixture's unrendered glyphs.
  const reading=painted.slice(-6);
  // Actual invocation of the same source-owned mock Canvas2D measureText
  // and fillText method; fake metrics are only a local protocol fixture.
  assert.deepEqual(measured.slice(-6).map(a=>[a.text,a.font]),reading.map(a=>[a.text,a.font]));
  assert.ok(measured.slice(-6).every(a=>Number.isFinite(a.actualBoundingBoxAscent)&&Number.isFinite(a.actualBoundingBoxDescent)));
  assert.deepEqual(reading.map(a=>a.text),['08-02 · K&S 4523D','MANUAL WEDGE BONDER','READ-ONLY · NO MEDIA','NO LICENSED COPY','K&S MANUAL PORTAL','KTH PHOTO GALLERY']);
  assert.deepEqual(reading.map(a=>a.y),[240,420,600,780,960,1140]);
  assert.deepEqual(reading.map(a=>parseInt(a.font.split(' ')[1])),[150,128,140,150,150,150]);
  assert.ok(reading.every(a=>a.x===55&&a.max===1690&&['#f7ebd5','#dbc395'].includes(a.colour)));
  assert.ok(reading.every(a=>!a.text.includes('http')&&!a.text.includes('Close')));
  const actualWorld=new T.Matrix4().fromArray([0.9486708235174331,0,-0.31626518715589796,0,-0.15152918519986144,0.8777490490893227,-0.45452779107053043,0,0.2776014672861461,0.4791206599832548,0.8326949132412116,0,9.131557920712657,1.62,3.094035130576418,1]);
  const actualProjection=new T.Matrix4().fromArray([0.843720783658329,0,0,0,0,1.5398649638145827,0,0,0,0,-1.0002143086759296,-1,0,0,-0.09000964389041682,0]);
  const cssY=(u,v)=>{const q=new T.Vector3((u/1800-.5)*2.05,(.5-v/1240)*2.05*1240/1800,0).applyMatrix4(expected).applyMatrix4(actualWorld.clone().invert()).applyMatrix4(actualProjection);return 117.484375+(1-q.y)*566/2;};
  for(const a of reading){const size=parseInt(a.font.split(' ')[1]);for(const u of [55,900,1745]){
    assert.ok(cssY(u,a.y)-cssY(u,a.y-.72*size)>=12,'nominal uppercase cap target on original actual operator view');
    assert.ok(cssY(u,a.y-size)>198,'essential line below actual previous toolbar lower edge');
  }}
  assert.equal(texts.some(s=>/apachepersonal\.miun\.se|device\.report/.test(s)),false);
  const hit=(x,y)=>{const point=new T.Vector3((x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0).applyMatrix4(n.matrixWorld);
    const origin=point.clone().add(new T.Vector3(0,0,1).transformDirection(n.matrixWorld));return new T.Raycaster(origin,point.clone().sub(origin).normalize(),.01,2);};
  assert.equal(hit(400,1050).intersectObject(n,false).length>0,true);
  assert.equal(panel.select(hit(400,1050),event),true);assert.equal(panel.select({intersectObject(){assert.fail('fixed input must not repick');}},event),true);
  for(const code of ['ArrowRight','Enter','Space','Escape','KeyW'])assert.equal(panel.key(code,key),true);
  assert.equal(calls.length,0);assert.equal(texts.length,textCount);
  assert.equal(panel.open({stationId:'08-03',label:other.name},camera),false);
  camera.position.x+=.21;camera.rotateY(.3);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  assert.deepEqual(n.matrix.toArray(),beforeMatrix);assert.deepEqual(n.matrixWorld.toArray(),beforeWorld);
  panel.close();assert.equal(closeCount,1,'no generic route-reset callback from fixed mode');
  assert.deepEqual(gotSnapshot(),staticSnapshot);assert.equal(n.visible,false);assert.deepEqual(counts,[0,0,0]);
  // Actual own-data scene membership, not a surviving parent pointer or a
  // caller-supplied includes. Every injected callback must stay uncalled.
  const corrupt=async(owner,alter,restore)=>{
   assert.ok(panel.openFixedFixture(p,scope));await flush();assert.deepEqual(panel.observeFixedFixture(),readyContent);
   let callbacks=0;const children=owner.children,call=()=>{callbacks++;return true;};
   try{
    alter(children,call);
    assert.deepEqual(panel.observeFixedFixture(),unavailable);
    assert.equal(panel.isOpen,false);assert.equal(callbacks,0);
   }finally{restore(children);}
   assert.deepEqual(gotSnapshot(),staticSnapshot);
  };
  const childIndex=scene.children.indexOf(n);
  await corrupt(scene,(a,call)=>{a.splice(childIndex,1);Object.defineProperty(a,'includes',{configurable:true,value:call});},
   a=>{delete a.includes;a.splice(childIndex,0,n);});
  // A hidden/accessor index and accessor children field are refused without
  // reading them; a sparse, duplicate or foreign child cannot qualify.
  await corrupt(scene,(a,call)=>Object.defineProperty(a,String(childIndex),{configurable:true,get:call}),
   a=>Object.defineProperty(a,String(childIndex),{configurable:true,enumerable:true,writable:true,value:n}));
  const parentField=Object.getOwnPropertyDescriptor(n,'parent');
  await corrupt(scene,(_a,call)=>Object.defineProperty(n,'parent',{configurable:true,get:call}),
   ()=>Object.defineProperty(n,'parent',parentField));
  const childField=Object.getOwnPropertyDescriptor(scene,'children');
  await corrupt(scene,(_a,call)=>Object.defineProperty(scene,'children',{configurable:true,get:call}),
   ()=>Object.defineProperty(scene,'children',childField));
  await corrupt(scene,a=>{delete a[childIndex];},a=>{a[childIndex]=n;});
  await corrupt(scene,a=>{a.push(n);},a=>{a.pop();});
  await corrupt(scene,a=>{a.push(new T.Group());},a=>{a.pop();});
  await corrupt(scene,(a,call)=>Object.defineProperty(a,Symbol.iterator,{configurable:true,value:call}),
   a=>{delete a[Symbol.iterator];});
  // Actual source and intermediate anchored ownership have the same check.
  const sourceParent=h.group.parent,sourceIndex=sourceParent.children.indexOf(h.group);
  assert.ok(sourceIndex>=0);
  await corrupt(sourceParent,(a,call)=>{a.splice(sourceIndex,1);Object.defineProperty(a,'includes',{configurable:true,value:call});},
   a=>{delete a.includes;a.splice(sourceIndex,0,h.group);});
  const sourceField=Object.getOwnPropertyDescriptor(h.group,'parent');
  await corrupt(sourceParent,(_a,call)=>Object.defineProperty(h.group,'parent',{configurable:true,get:call}),
   ()=>Object.defineProperty(h.group,'parent',sourceField));
  const anchorParent=sourceParent.parent,anchorIndex=anchorParent?.children.indexOf(sourceParent);
  assert.ok(anchorParent&&anchorIndex>=0);
  await corrupt(anchorParent,(a,call)=>{a.splice(anchorIndex,1);Object.defineProperty(a,'includes',{configurable:true,get:call});},
   a=>{delete a.includes;a.splice(anchorIndex,0,sourceParent);});
  // A fresh fixed open with a malformed owner list is refused before any
  // data fetch or canvas allocation. The original actual source restores.
  const beforeBadOpen=requests.length;let badOpenReads=0;
  Object.defineProperty(scene.children,'includes',{configurable:true,get(){badOpenReads++;return ()=>true;}});
  try{assert.equal(panel.openFixedFixture(p,scope),false);assert.equal(badOpenReads,0);assert.equal(requests.length,beforeBadOpen);}
  finally{delete scene.children.includes;}
  assert.ok(panel.openFixedFixture(p,scope));await flush();assert.deepEqual(panel.observeFixedFixture(),readyContent);
  panel.close();assert.deepEqual(gotSnapshot(),staticSnapshot);assert.equal(canvases.length,1);assert.deepEqual(counts,[0,0,0]);
  // Delayed local data with a genuinely moved source is retired before
  // painting. Closing/reopening must never paint the old promise into new mode.
  let resolve;delayed={promise:new Promise(r=>{resolve=r;})};
  assert.ok(panel.openFixedFixture(p,scope));assert.deepEqual(panel.observeFixedFixture(),pending);h.group.position.x+=.015;const beforeStale=texts.length;
  delayed=null;resolve();await flush();assert.equal(panel.isOpen,false);assert.equal(texts.length,beforeStale);
  assert.deepEqual(gotSnapshot(),staticSnapshot);h.group.position.copy(moved);
  assert.deepEqual(panel.observeFixedFixture(),unavailable);
  // A genuine current fixed plane also retires if its own cached transform
  // no longer matches the certified world matrix; old static state returns.
  assert.ok(panel.openFixedFixture(p,scope));assert.deepEqual(panel.observeFixedFixture(),pending);await flush();
  assert.deepEqual(panel.observeFixedFixture(),readyContent);
  n.matrixWorld.elements[12]+=.02;
  assert.deepEqual(panel.observeFixedFixture(),unavailable);assert.equal(panel.isOpen,false);
  assert.deepEqual(gotSnapshot(),staticSnapshot);
  let resolve2;delayed={promise:new Promise(r=>{resolve2=r;})};
  assert.ok(panel.openFixedFixture(p,scope));assert.deepEqual(panel.observeFixedFixture(),pending);const oldSignal=requests.at(-1).signal;
  panel.close();assert.equal(oldSignal.aborted,true);delayed=null;
  assert.ok(panel.open({stationId:'08-03',label:other.name},camera));await flush();
  const newTextCount=texts.length;resolve2();await flush();assert.equal(texts.length,newTextCount);assert.deepEqual(panel.observeFixedFixture(),unavailable);
  assert.equal(panel.isOpen,true);assert.equal(n.matrixAutoUpdate,true);assert.equal(m.depthTest,false);assert.equal(n.renderOrder,80);
  panel.close();assert.equal(closeCount,2);
  custom={...record,handbooks:[{...record.handbooks[0],url:'https://example.test/unreviewed.pdf'}]};
  assert.ok(panel.openFixedFixture(p,scope));assert.deepEqual(panel.observeFixedFixture(),pending);await flush();assert.equal(panel.isOpen,false);assert.deepEqual(panel.observeFixedFixture(),unavailable);custom=null;
  let resolve3;delayed={promise:new Promise(r=>{resolve3=r;})};
  assert.ok(panel.openFixedFixture(p,scope));assert.deepEqual(panel.observeFixedFixture(),pending);await flush();
  assert.deepEqual(panel.observeFixedFixture(),pending);delayed=null;resolve3();await flush();
  assert.deepEqual(panel.observeFixedFixture(),readyContent);panel.close();assert.deepEqual(panel.observeFixedFixture(),unavailable);
  assert.equal(calls.length,0);
  // The exact previous static source viewer still uses its original
  // camera-relative ray and explicit source actions. The window is a fake
  // local sink, not an external request or actual browser activation claim.
  assert.ok(panel.open({stationId:'08-02',label:record.name},camera));await flush();
  const oldClick=(x,y,e)=>{const point=n.localToWorld(new T.Vector3((x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0));
   return panel.select(new T.Raycaster(camera.getWorldPosition(new T.Vector3()),point.sub(camera.getWorldPosition(new T.Vector3())).normalize(),.035,5),e);};
  assert.ok(oldClick(500,200,event));assert.ok(oldClick(300,395,event));assert.equal(calls.length,0);
  assert.ok(oldClick(400,1050,event));assert.deepEqual(calls,[[KTH,'_blank','noopener,noreferrer']]);
  assert.ok(oldClick(100,195,event));assert.ok(oldClick(900,200,event));assert.ok(oldClick(300,515,event));
  panel.key('ArrowRight');panel.key('ArrowRight');panel.key('ArrowRight');panel.key('Enter',key);
  assert.deepEqual(calls,[[KTH,'_blank','noopener,noreferrer'],[OEM,'_blank','noopener,noreferrer']]);
  panel.close();assert.equal(closeCount,3);
  assert.equal(canvases.length,1);assert.ok(requests.every(x=>x.credentials==='omit'&&x.url.startsWith('/simulations/crystal-palace/equipment/')));
  assert.equal(JSON.stringify(record),rawRecord);assert.equal(h.owner,owner);assert.equal(storage.getItem(keyStorage),raw);assert.equal(storage.writes(keyStorage),writes);
  panel.dispose();panel.dispose();assert.deepEqual(counts,[1,1,1]);assert.equal(scene.children.length,sceneNodes);
  assert.equal(panel.openFixedFixture(p,scope),false);assert.equal(panel.open({stationId:'08-03',label:other.name},camera),false);
  room.end();
 });
});

test('actual full furniture private reference presentation QA lifecycle retains r1/bank/owner and never exposes input',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const {createPalaceInroomReference}=await import('../src/lib/crystal-palace/palace-inroom-reference.js');
 const {projectPalaceEquipment}=await import('../src/lib/crystal-palace/palace-equipment-projection.js');
 const {RECOVERED_LINK_ONLY_REFERENCES:references}=await import('../src/data/recovered-desktop-reference-links.js');
 const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
 const record=projectPalaceEquipment({equipment:await json('src/data/equipment/zones/08.json'),zones:await json('src/data/equipment/zones.json'),referenceRows:references}).records.get('08-02');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 const {room,detail,manager,scene,storage,locks,ready,camera,advanceClock,step}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics:()=>true,locks:navigator.locks});
 room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner,key=sessionApi.STORAGE_KEY;
 const advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
 const ray=name=>{const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);const r=new T.Raycaster();r.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return r;};
 assert.ok(h.press(owner,'mouse',ray('power')));advance(800);
 assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
 const semi=ray('semi');assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
 assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);assert.ok(h.press(owner,'mouse',semi));advance(800);
 assert.ok(h.release(owner,'mouse'));advance(800);assert.ok(h.press(owner,'mouse',ray('keySave')));assert.ok(h.press(owner,'mouse',ray('enter')));advance(800);
 const furniture=createTableModel(plan);scene.add(furniture.group);furniture.updateLights();t.after(()=>furniture.dispose());step(3);
 const card=scene.getObjectByName('Pilot route card'),layer=card.parent,roomRoot=layer.parent;
 assert.ok(layer.visible&&roomRoot.visible&&h.anchor.visible);
 const raw=storage.getItem(key),bank=JSON.parse(raw);assert.equal(bank.activeRun.revision,1);assert.equal(bank.programBank.revision,1);
 const allStorage=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).sort().map(k=>[k,storage.getItem(k),storage.writes(k)]);
 const text=[],canvases=[],ctx={measureText(s){return {width:String(s).length*14};},fillText(s){text.push(s);},fillRect(){},strokeRect(){}};
 const doc={createElement(type){assert.equal(type,'canvas');const c={getContext:()=>ctx,width:0,height:0};canvases.push(c);return c;}};
 const localFetch=globalThis.fetch,requests=[];let settle;
 globalThis.fetch=async(url,options)=>{
  if(url!=='/simulations/crystal-palace/equipment/08-02.json')return localFetch(url,options);
  requests.push(url);await new Promise(r=>{settle=r;});return {ok:true,json:async()=>structuredClone(record)};
 };
 t.after(()=>{globalThis.fetch=localFetch;});
 const panel=createPalaceInroomReference({scene,doc});t.after(()=>panel.dispose());
 const foreignPanel=createPalaceInroomReference({scene:new T.Scene(),doc});t.after(()=>foreignPanel.dispose());
 let fakeCalls=0;const fake={get openFixedFixture(){fakeCalls++;return ()=>true;}};
 assert.equal(room.beginReferencePresentationFixture(furniture.group,false,fake),null);assert.equal(fakeCalls,0);
 assert.equal(room.beginReferencePresentationFixture(furniture.group,false,foreignPanel),null);
 assert.equal(room.beginReferencePresentationFixture(furniture.group,true,panel),null);
 assert.equal(room.beginReferencePresentationFixture(new T.Group(),false,panel),null);
 assert.equal(canvases.length,0);assert.equal(requests.length,0);
 const before=allStorage(),report=JSON.stringify(h.report()),locationBefore=location.href,
  sourceRays=Object.fromEntries(['power','semi','keySave'].map(name=>[name,ray(name)]));
 let hostAdv=0,rigAdv=0,cancels=0;
 const origAdvance=h.advance,origRigAdvance=h.rig.advance,origCancel=h.cancel;
 h.advance=(...a)=>{hostAdv++;return origAdvance(...a);};h.rig.advance=(...a)=>{rigAdv++;return origRigAdvance(...a);};h.cancel=(...a)=>{cancels++;return origCancel(...a);};
 t.after(()=>{h.advance=origAdvance;h.rig.advance=origRigAdvance;h.cancel=origCancel;});
 const started=performance.now(),fixture=room.beginReferencePresentationFixture(furniture.group,false,panel),openMs=performance.now()-started;
 assert.ok(fixture);assert.deepEqual(Object.keys(fixture).sort(),['armDraw','close','inputAuthority','observe','operationQualified','panelState','sourceState']);
 assert.equal(fixture.inputAuthority,false);assert.equal(fixture.operationQualified,false);
 assert.equal(room.referenceOpen,true);assert.equal(room.nativeWedgeAudit(camera),null);
 let q=fixture.observe();assert.equal(q.valid,false);assert.equal(q.modalCurrent,true);assert.equal(q.geometryValid,true);assert.equal(q.contentReady,false);
 const node=scene.getObjectByName('Equipment reference · in-room'),geometry=node.geometry,material=node.material,tex=material.map,matrix=node.matrix.toArray();
 assert.equal(node.parent,scene);assert.equal(canvases.length,1);assert.equal(requests.length,1);assert.equal(material.depthTest,true);
 settle();await new Promise(r=>setTimeout(r,0));
 q=fixture.observe();assert.equal(q.valid,true);assert.equal(q.contentReady,true);assert.equal(q.operationQualified,false);
 assert.equal(q.source.revision,1);assert.equal(q.source.accepted,1);assert.equal(q.source.bankRevision,1);assert.equal(q.source.visible,true);assert.equal(q.source.readonly,false);
 assert.ok(text.includes('NO LICENSED COPY'));assert.ok(text.includes('READ-ONLY · NO MEDIA'));
 const ev={pointerId:1,clientX:0,clientY:0,shiftKey:false};
 for(const r of Object.values(sourceRays)){
  assert.equal(room.pointer('down',ev,r),true);assert.equal(room.pointer('up',ev,r),true);
  assert.equal(manager.pick(r),null);assert.equal(panel.select(r),true);
 }
 for(const action of ['next','controls','wedgeMode','wedgePlacement','wedgeExport','wedgeProgramExport','reset','exit'])room.command(action);
 assert.equal(panel.key('Enter'),true);assert.equal(room.save(),false);
 const frames=[];
 for(let i=0;i<4;i++){
  advanceClock(1000);const t=performance.now();room.update(1,true,[]);const safetyMs=performance.now()-t;
  const start=performance.now();assert.equal(fixture.observe().valid,true);frames.push({safetyMs,observeMs:performance.now()-start});
 }
 assert.equal(node.visible,true);assert.equal(layer.visible,true);assert.equal(roomRoot.visible,true);assert.equal(h.anchor.visible,true);
 assert.equal(node.geometry,geometry);assert.equal(node.material,material);assert.equal(material.map,tex);assert.deepEqual(node.matrix.toArray(),matrix);
 assert.equal(h.owner,owner);assert.equal(h.readonly,false);assert.equal(JSON.stringify(h.report()),report);
 assert.deepEqual(allStorage(),before);assert.equal(location.href,locationBefore);assert.deepEqual([hostAdv,rigAdv,cancels],[0,0,0]);
 let peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
 assert.equal(fixture.armDraw(null,camera,1),null);
 const beforePanel=fixture.panelState();assert.equal(beforePanel.mode,'fixed');
 assert.equal(fixture.close(),true);assert.equal(fixture.close(),false);assert.equal(fixture.observe().valid,false);
 const afterPanel=fixture.panelState();assert.equal(afterPanel.mode,'static-closed');assert.deepEqual(fixture.sourceState(),q.source);
 for(const k of ['nodeId','geometryId','materialId','textureId'])assert.equal(afterPanel[k],beforePanel[k]);
 assert.equal(room.referenceOpen,false);assert.equal(node.visible,false);assert.equal(node.matrixAutoUpdate,true);assert.equal(material.depthTest,false);assert.equal(material.depthWrite,false);assert.equal(node.renderOrder,80);
 assert.equal(node.geometry,geometry);assert.equal(node.material,material);assert.equal(material.map,tex);assert.equal(canvases.length,1);
 assert.equal(h.owner,owner);assert.deepEqual(allStorage(),before);assert.deepEqual([hostAdv,rigAdv,cancels],[0,0,0]);
 // No fresh operation epoch reaches the QA caller; old unqualified input denied.
 room.command('next');room.pointer('down',ev,sourceRays.power);assert.deepEqual(allStorage(),before);assert.equal(location.href,locationBefore);
 assert.equal(room.beginReferencePresentationFixture(furniture.group,false,panel),null);
 peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
 console.log('Actual full furniture private panel QA fixture CPU timings',JSON.stringify({openMs,frames,sourceBounds:'full 17 tables'}));
 room.end();assert.equal(h.owner,null);
});

test('actual full furniture QA presentation old closure cannot close or cancel a distinct successor or stale raw after synthetic draw callback',async t=>{
 for(const kind of ['successor','raw'])await t.test(kind,async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const {createPalaceInroomReference}=await import('../src/lib/crystal-palace/palace-inroom-reference.js');
 const {projectPalaceEquipment}=await import('../src/lib/crystal-palace/palace-equipment-projection.js');
 const {RECOVERED_LINK_ONLY_REFERENCES:references}=await import('../src/data/recovered-desktop-reference-links.js');
 const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
 const record=projectPalaceEquipment({equipment:await json('src/data/equipment/zones/08.json'),zones:await json('src/data/equipment/zones.json'),referenceRows:references}).records.get('08-02');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 const {room,detail,manager,scene,storage,locks,ready,step,camera}=await routeFixture(t,actual,nav,undefined,()=>true,'installed',{graphics:()=>true,locks:navigator.locks});
 room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
 const furniture=createTableModel(plan);scene.add(furniture.group);furniture.updateLights();t.after(()=>furniture.dispose());step(3);
 const registeredPlan=installedOwnerWedgeLayout(plan,nav),placement=registeredPlan.wedgeMount;
 const ctx={measureText(s){const size=parseInt(this.font?.split(' ')[1])||35;return {width:String(s).length*14,actualBoundingBoxLeft:-2,actualBoundingBoxRight:String(s).length*14,actualBoundingBoxAscent:size*.74,actualBoundingBoxDescent:2};},fillText(){},fillRect(){},strokeRect(){}};
 const doc={createElement(type){assert.equal(type,'canvas');return {getContext:()=>ctx,width:0,height:0};}};
 const localFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>url==='/simulations/crystal-palace/equipment/08-02.json'?{ok:true,json:async()=>structuredClone(record)}:localFetch(url,options);
 t.after(()=>{globalThis.fetch=localFetch;});
 const panel=createPalaceInroomReference({scene,doc});t.after(()=>panel.dispose());
 const old=room.beginReferencePresentationFixture(furniture.group,false,panel);assert.ok(old);
 await new Promise(r=>setTimeout(r,0));assert.equal(old.observe().valid,true);
 const key=sessionApi.STORAGE_KEY,raw=storage.getItem(key),writes=storage.writes(key);
 // Synthetic renderer callback protocol ONLY (no actual WebGL/browser
 // witness). The donor, panel, route, lease and storage below are genuine.
 const node=scene.getObjectByName('Equipment reference · in-room');
 const stockHook=node.onAfterRender,gl={drawingBufferWidth:1100,drawingBufferHeight:800,isContextLost:()=>false};
 const mock=Object.create(T.WebGLRenderer.prototype);
 Object.assign(mock,{domElement:{width:1100,height:800,getBoundingClientRect:()=>({left:0,top:0,width:1100,height:800})},
   xr:{isPresenting:false},getContext:()=>gl,getCurrentViewport:v=>v.set(0,0,1100,800)});
 const invoke=()=>node.onAfterRender.call(node,mock,scene,camera,node.geometry,node.material,null);
 const live=old.armDraw(mock,camera,1);assert.ok(live);invoke();
 const liveReceipt=live.finish();assert.ok(liveReceipt,'synthetic callback protocol positive while actual modal owner/raw is current');assert.equal(live.finish(),null);assert.equal(node.onAfterRender,stockHook);
 // Only controlled Canvas2D metrics and synthetic callback here, never a real browser claim.
 assert.equal(liveReceipt.typography.textureVersion,liveReceipt.textureVersion);assert.equal(liveReceipt.typography.lines.length,6);
 assert.deepEqual(liveReceipt.typography.lines.map(a=>a.text),['08-02 · K&S 4523D','MANUAL WEDGE BONDER','READ-ONLY · NO MEDIA','NO LICENSED COPY','K&S MANUAL PORTAL','KTH PHOTO GALLERY']);
 assert.ok(Object.isFrozen(liveReceipt.typography)&&Object.isFrozen(liveReceipt.typography.lines)&&liveReceipt.typography.lines.every(a=>Object.isFrozen(a)&&Object.isFrozen(a.baseline)));
 const oldPaint=old.armDraw(mock,camera,3);assert.ok(oldPaint);invoke();node.material.map.needsUpdate=true;
 assert.equal(oldPaint.finish(),null);assert.equal(node.onAfterRender,stockHook);
 assert.equal(old.armDraw(mock,camera,4),null,'texture version without same actual paint is not current');
 // Restoring the exact synthetic version counter is test fixture cleanup only.
 node.material.map.version=liveReceipt.textureVersion;

 const stale=old.armDraw(mock,camera,2);assert.ok(stale);invoke();
 if(kind==='raw'){
   // The exact actual browser-store representation changes after callback
   // but before finish; underlying source geometry stays current.
   storage.setItem(key,(raw??'')+' ');const external=storage.getItem(key),afterExternal=storage.writes(key);
   assert.equal(panel.observeFixedFixture().valid,true);
   assert.equal(stale.finish(),null);assert.equal(stale.finish(),null);assert.equal(node.onAfterRender,stockHook);
   assert.equal(storage.getItem(key),external);assert.equal(storage.writes(key),afterExternal);
   assert.equal(h.owner,owner);room.update(.033,true,[]);
   assert.equal(h.readonly,true);assert.equal(old.close(),false);assert.equal(panel.isOpen,false);
   assert.equal(h.owner,owner);assert.equal(storage.getItem(key),external);assert.equal(storage.writes(key),afterExternal);
   room.end();return;
 }
 assert.ok(detail.releaseNative('08-02',owner));
 const successor=Symbol('independent actual QA successor');
 const acquired=await detail.claimNative('08-02',successor,{mode:'coupon',placement});assert.ok(acquired.ok);
 const current=detail.get('08-02');assert.equal(current.owner,successor);assert.equal(current.readonly,false);
 let cancel=0,advance=0,replace=0,releases=0;
 const oc=current.cancel,oa=current.advance,orp=detail.replace,orl=detail.releaseNative;
 current.cancel=(...a)=>{cancel++;return oc(...a);};current.advance=(...a)=>{advance++;return oa(...a);};
 detail.replace=(...a)=>{if(a[0]==='08-02')replace++;return orp(...a);};detail.releaseNative=(...a)=>{if(a[0]==='08-02')releases++;return orl(...a);};
 t.after(()=>{current.cancel=oc;current.advance=oa;detail.replace=orp;detail.releaseNative=orl;});
 assert.equal(panel.observeFixedFixture().valid,true,'same geometric panel remains independently current after actual successor acquisition');
 assert.equal(stale.finish(),null);assert.equal(stale.finish(),null);assert.equal(node.onAfterRender,stockHook);
 assert.equal(old.observe().valid,false);assert.equal(old.close(),false);assert.equal(panel.isOpen,false);
 assert.equal(old.sourceState(),null);
 room.end();assert.equal(current.owner,successor);assert.equal(current.anchor.visible,true);assert.equal(current.readonly,false);
 assert.deepEqual([cancel,advance,replace,releases],[0,0,0,0]);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
 const peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
 detail.releaseNative('08-02',successor);
 });
});


test('typed nonphysical virtual source reader blocks native input without continuous clearance claims',async t=>{
 const {createTableModel,observeTableReferenceEpoch}=await import('../src/lib/crystal-palace/table-model.js');
 for(const kind of ['healthy-known-motion','raw','foreign','graphics-loss','source-move','bench-move','source-id','external-exit'])await t.test(kind,async t=>{
  const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
  let alive=true,lossOwner=null,lossCalls=0,detailRef;
  const graphics=()=>{if(!alive&&lossOwner){const o=lossOwner;lossOwner=null;lossCalls++;detailRef.releaseNative('08-02',o);}return alive;};
  const {room,detail,manager,scene,camera,storage,locks,ready,step,advanceClock,frame}=await routeFixture(t,actual,nav,undefined,graphics,'installed',{graphics:()=>alive,locks:navigator.locks});detailRef=detail;
  room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
  const key=sessionApi.STORAGE_KEY,advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
  const ray=name=>{const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);const r=new T.Raycaster();r.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return r;};
  assert.ok(h.press(owner,'mouse',ray('power')));advance(800);
  assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
  const semi=ray('semi');assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
  assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);
  assert.ok(h.press(owner,'mouse',ray('keySave')));assert.ok(h.press(owner,'mouse',ray('enter')));advance(800);
  const furniture=createTableModel(plan);scene.add(furniture.group);furniture.updateLights();t.after(()=>furniture.dispose());step(3);
  const registeredPlan=installedOwnerWedgeLayout(plan,nav),args={T,scene,bench:furniture.group,routeCard:scene.getObjectByName('Pilot route card'),registeredPlan};
  const rays=Object.fromEntries(['power','semi','keySave'].map(name=>[name,ray(name)]));
  const raw=storage.getItem(key),bank=JSON.parse(raw);assert.equal(bank.activeRun.revision,1);assert.equal(bank.programBank.revision,1);
  assert.equal(room.beginVirtualReferenceModal(Symbol('foreign'),furniture.group,false),null);
  assert.equal(room.beginVirtualReferenceModal(owner,new T.Group(),false),null);assert.equal(room.beginVirtualReferenceModal(owner,furniture.group,true),null);
  assert.equal(manager.beginVirtualReferenceModal(owner,args),null,'caller equivalent plan not actual private pilot plan');
  const oldPanel=manager.panel('prior native');
  if(kind==='healthy-known-motion'){
   assert.ok(h.press(owner,'mouse',rays.keySave));assert.equal(room.beginVirtualReferenceModal(owner,furniture.group,false),null);h.cancel(null);advance(800);
   assert.ok(h.press(owner,'mouse',semi));assert.equal(room.beginVirtualReferenceModal(owner,furniture.group,false),null);h.cancel(null);advance(800);
  }
  const before=storage.getItem(key),writes=storage.writes(key),report=JSON.stringify(h.report());
  let hostAdv=0,rigAdv=0,cancels=0;const oldAdvance=h.advance,oldRig=h.rig.advance,oldCancel=h.cancel;
  h.advance=(...a)=>{hostAdv++;return oldAdvance(...a);};h.rig.advance=(...a)=>{rigAdv++;return oldRig(...a);};h.cancel=(...a)=>{cancels++;return oldCancel(...a);};
  t.after(()=>{h.advance=oldAdvance;h.rig.advance=oldRig;h.cancel=oldCancel;});
  const started=performance.now(),m=room.beginVirtualReferenceModal(owner,furniture.group,false),openMs=performance.now()-started;assert.ok(m);assert.equal(m.kind,'08-02-virtual-source-reference');assert.equal(m.nonphysical,true);assert.equal(m.clearanceCurrent,false);
  assert.equal(room.referenceOpen,true);assert.equal(h.observeReferenceModal(owner,m.token).valid,false);assert.equal(manager.observeReferenceModal(owner,m.token).valid,false);assert.equal(manager.endReferenceModal(owner,m.token),null);
  const result=manager.observeVirtualReferenceModal(owner,m.token);assert.equal(result.valid,true);assert.equal(result.clearanceCurrent,false);assert.equal(result.completeScene,false);assert.equal(result.renderedVisibilityVerified,false);assert.equal(result.inputAuthority,false);assert.equal(result.operationQualified,false);
  assert.equal(manager.observeVirtualReferenceModal(Symbol('foreign'),m.token).valid,false);assert.equal(manager.endVirtualReferenceModal(owner,Symbol('foreign')),null);
  assert.equal(room.beginVirtualReferenceModal(owner,furniture.group,false),null);assert.equal(room.nativeWedgeAudit(camera),null);
  const ev={pointerId:1,clientX:0,clientY:0,shiftKey:false};
  for(const r of Object.values(rays)){assert.equal(room.pointer('down',ev,r),true);assert.equal(room.pointer('up',ev,r),true);assert.equal(manager.pick(r),null);assert.equal(manager.press('mouse',r,[]),false);assert.equal(h.press(owner,'mouse',r),false);}
  for(const c of oldPanel.controls)c.run(1);assert.equal(h.action(owner,{type:'mount'}).ok,false);
  for(const action of ['next','controls','wedgeMode','wedgePlacement','wedgeExport','wedgeProgramExport','reset','exit'])room.command(action);
  assert.equal(room.save(),false);assert.equal(manager.xrClaim(true),null);assert.equal(manager.panel('during').controls.length,0);assert.equal(manager.canSeatCarrier().ok,false);assert.equal(manager.cancel(),false);
  const timings=[];for(let i=0;i<5;i++){const at=performance.now();assert.equal(manager.referenceFrameSafety(),true);const safety=performance.now()-at;const start=performance.now();assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,true);timings.push({safety,observe:performance.now()-start});}
  assert.equal(h.owner,owner);assert.equal(h.anchor.visible,true);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);assert.equal(JSON.stringify(h.report()),report);assert.deepEqual([hostAdv,rigAdv,cancels],[0,0,0]);
  let peer=await sessionApi.acquireEditorLease(locks);assert.equal(peer.held(),false);peer.release();
  console.log('VIRTUAL_REFERENCE_SCOPE_CPU',kind,JSON.stringify({openMs,timings,scope:'no renderer or complete scene claim'}));
  if(kind==='healthy-known-motion'){
   // Raw arbitrary furniture bytes are NOT a current clearance proof. The
   // virtual reference cannot claim it or grant an input even if unknown.
   let batch=null;furniture.group.traverseVisible(o=>{if(!batch&&o.isInstancedMesh&&o.material.visible)batch=o});assert.ok(batch);
   const mat=batch.instanceMatrix,first=mat.array[12],version=mat.version,known=observeTableReferenceEpoch(furniture.group);mat.array[12]+=7;
   try{assert.equal(mat.version,version);assert.equal(observeTableReferenceEpoch(furniture.group),known);const unknown=manager.observeVirtualReferenceModal(owner,m.token);assert.equal(unknown.clearanceCurrent,false);assert.equal(unknown.inputAuthority,false);assert.equal(manager.xrClaim(true),null);}finally{mat.array[12]=first;}
   const close=manager.endVirtualReferenceModal(owner,m.token);assert.ok(close?.epoch);assert.equal(close.revisitRequired,false);assert.equal(manager.referenceOpen,false);assert.equal(manager.xrClaim(true),null);assert.equal(manager.xrClaim(true,close.epoch),owner);
   const second=room.beginVirtualReferenceModal(owner,furniture.group,false,close.epoch);assert.ok(second);const drawer=furniture.controls.find(x=>x.stationId==='prop-table-custom-25-bay-1'&&x.partId==='drawer1');assert.ok(drawer);
   const initial=drawer.object.position.clone();drawer.object.position.addScaledVector(new T.Vector3(...drawer.axis).applyQuaternion(drawer.object.quaternion),drawer.max);drawer.object.updateWorldMatrix(true,true);furniture.updateLights();assert.notEqual(observeTableReferenceEpoch(furniture.group),known);
   assert.equal(manager.observeVirtualReferenceModal(owner,second.token).valid,false);assert.equal(manager.referenceFrameSafety(),false);
   drawer.object.position.copy(initial);drawer.object.updateWorldMatrix(true,true);furniture.updateLights();assert.equal(manager.observeVirtualReferenceModal(owner,second.token).valid,false);
   const retired=manager.endVirtualReferenceModal(owner,second.token);assert.ok(retired?.revisitRequired);assert.equal(retired.epoch,null);assert.equal(manager.referenceOpen,false);
   assert.equal(manager.xrClaim(true,close.epoch),null);assert.equal(h.action(owner,{type:'mount'},close.epoch).ok,false);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);
   // Normal explicit route exit and revisit obtains a distinct actual editor.
   room.end();assert.equal(h.owner,null);await new Promise(r=>setTimeout(r,0));room.start('bond',3);await ready();const current=detail.get('08-02');assert.notEqual(current.owner,owner);assert.equal(current.report().revision,1);assert.equal(current.programStatus().memory.revision,1);assert.equal(storage.getItem(key),before);assert.ok(manager.xrClaim(true));room.end();return;
  }
  if(kind==='source-move'){
   frame.matrix.elements[12]+=.015;assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,false);assert.equal(h.owner,owner);
   manager.referenceFrameSafety();assert.equal(h.owner,null);assert.equal(h.anchor.visible,false);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);assert.equal(manager.endVirtualReferenceModal(owner,m.token),null);room.end();return;
  }
  if(kind==='bench-move'||kind==='source-id'){
   if(kind==='bench-move'){furniture.group.position.x+=.015;assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,false);furniture.group.position.x-=.015;}
   else{const sha=h.anchor.userData.modelSha256;h.anchor.userData.modelSha256='foreign';assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,false);h.anchor.userData.modelSha256=sha;}
   assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,false);const retired=manager.endVirtualReferenceModal(owner,m.token);assert.ok(retired?.revisitRequired);assert.equal(retired.epoch,null);assert.equal(h.owner,owner);assert.equal(manager.xrClaim(true),null);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);room.end();return;
  }
  if(kind==='external-exit'){room.end();assert.equal(h.owner,null);assert.equal(room.referenceOpen,false);assert.equal(manager.endVirtualReferenceModal(owner,m.token),null);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);return;}
  if(kind==='raw'){
   storage.setItem(key,before+' ');assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,false);assert.equal(h.readonly,false);room.update(.033,true,[]);assert.equal(h.readonly,true);
   const closed=manager.endVirtualReferenceModal(owner,m.token);assert.equal(closed?.epoch,null);assert.equal(closed?.readonly,true);assert.equal(storage.getItem(key),before+' ');assert.equal(storage.writes(key),writes+1);assert.equal(manager.xrClaim(true),null);room.end();return;
  }
  if(kind==='foreign'){
   assert.equal(detail.releaseNative('08-02',owner),true);await new Promise(r=>setTimeout(r,0));const successor=Symbol('actual different virtual-route editor');
   const q=await detail.claimNative('08-02',successor,{mode:'coupon',placement:registeredPlan.wedgeMount});assert.ok(q.ok);const next=q.handle,old=next.cancel;let touched=0;next.cancel=(...a)=>{touched++;return old(...a);};
   manager.refresh();room.end();assert.equal(next.owner,successor);assert.equal(next.anchor.visible,true);assert.equal(touched,0);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);next.cancel=old;detail.releaseNative('08-02',successor);return;
  }
  lossOwner=owner;alive=false;assert.equal(manager.observeVirtualReferenceModal(owner,m.token).valid,false);assert.equal(lossCalls,0);assert.equal(h.owner,owner);
  manager.referenceFrameSafety();assert.equal(lossCalls,1);assert.equal(h.owner,null);assert.equal(storage.getItem(key),before);assert.equal(storage.writes(key),writes);alive=true;assert.equal(manager.endVirtualReferenceModal(owner,m.token),null);room.end();
 });
});


test('local synthetic desktop source edges on actual donor inventory and virtual plane Close remain nonauthoritative',async t=>{
 for(const scenario of ['healthy','lamp-prepared','stale-texture','reentrant-texture','known-motion','raw','foreign-owner','graphics-loss'])await t.test(scenario,async t=>{
 const {createTableModel,observeTableReferenceEpoch}=await import('../src/lib/crystal-palace/table-model.js');
 const {createPalaceInroomReference}=await import('../src/lib/crystal-palace/palace-inroom-reference.js');
 const {virtualReferenceDrawGeometry}=await import('../src/lib/crystal-palace/native-reference-desktop.js');
 const {projectPalaceEquipment}=await import('../src/lib/crystal-palace/palace-equipment-projection.js');
 const {RECOVERED_LINK_ONLY_REFERENCES:references}=await import('../src/data/recovered-desktop-reference-links.js');
 const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
 const record=projectPalaceEquipment({equipment:await json('src/data/equipment/zones/08.json'),zones:await json('src/data/equipment/zones.json'),referenceRows:references}).records.get('08-02');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 // Synthetic DOM event protocol only: no trusted browser event or renderer
 // is asserted by this local test. Actual route, meshes, source hit, raw
 // owner/lease and ray geometry are genuine recovered Three fixtures.
 class PointerFixture{constructor(fields){Object.assign(this,fields);}}
 const rect={left:26,top:117.484375,width:1033,height:566};let domHit=true;
 const canvas={isConnected:true,matches:s=>s==='.palace-stage > canvas',getBoundingClientRect:()=>rect,width:1033,height:566};
 const paint=[],ctx={measureText(s){const size=parseInt(this.font.split(' ')[1])||35;const widths={'08-02 · K&S 4523D':1590,'MANUAL WEDGE BONDER':1664,'VIRTUAL · READ-ONLY':1523,'CLEARANCE UNKNOWN':1640,'NO LICENSED COPY':1472,'K&S PORTAL':834,'KTH GALLERY':939,'CLOSE':538};const width=widths[s]??s.length*14;return {width,actualBoundingBoxLeft:-4,actualBoundingBoxRight:width,actualBoundingBoxAscent:size*.75,actualBoundingBoxDescent:2};},fillText(s,x,y,max){paint.push([s,x,y,max,this.font]);},fillRect(){},strokeRect(){}};
 const doc={hidden:false,pointerLockElement:null,defaultView:{PointerEvent:PointerFixture},elementFromPoint(){return domHit?canvas:null;},createElement(type){assert.equal(type,'canvas');return {getContext:()=>ctx,width:0,height:0};}};canvas.ownerDocument=doc;
 let alive=true,lossOwner=null,lossCalls=0,detailRef;const graphics=()=>{if(!alive&&lossOwner){const o=lossOwner;lossOwner=null;lossCalls++;detailRef.releaseNative('08-02',o);}return alive;};
 let blockerProbe=null;const observedNav={...nav,blocksGrab(...args){const callback=blockerProbe;if(callback){blockerProbe=null;callback();}return nav.blocksGrab(...args);}};
 const {room,detail,scene,manager,camera,storage,locks,ready,step,advanceClock,fixtureLamps}=await routeFixture(t,actual,observedNav,undefined,graphics,'installed',{graphics:()=>alive,locks:navigator.locks,canvas,lampPrepared:scenario==='lamp-prepared'});detailRef=detail;
 room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
 const key=sessionApi.STORAGE_KEY,advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
 const ray=name=>{const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);const r=new T.Raycaster();r.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return r;};
 assert.ok(h.press(owner,'mouse',ray('power')));advance(800);assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
 const semi=ray('semi');assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);assert.ok(h.press(owner,'mouse',ray('keySave')));assert.ok(h.press(owner,'mouse',ray('enter')));advance(800);
 const furniture=createTableModel(plan);scene.add(furniture.group);furniture.updateLights();t.after(()=>furniture.dispose());step(3);
 const localFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>url==='/simulations/crystal-palace/equipment/08-02.json'?{ok:true,json:async()=>structuredClone(record)}:localFetch(url,options);t.after(()=>globalThis.fetch=localFetch);
 const panel=createPalaceInroomReference({scene,doc});t.after(()=>panel.dispose());
 // Reproduce exact prior actual desktop operator pose locally, not a live
 // forced camera or a new browser result. Recompute stock world/inverse.
 const priorWorld=new T.Matrix4().fromArray([0.9486708235174331,0,-0.31626518715589796,0,-0.15152918519986144,0.8777490490893227,-0.45452779107053043,0,0.2776014672861461,0.4791206599832548,0.8326949132412116,0,9.131557920712657,1.62,3.094035130576418,1]);
 priorWorld.decompose(camera.position,camera.quaternion,camera.scale);camera.updateMatrixWorld(true);camera.projectionMatrix.fromArray([0.843720783658329,0,0,0,0,1.5398649638145827,0,0,0,0,-1.0002143086759296,-1,0,0,-0.09000964389041682,0]);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 const tag=h.rig.identity,[x0,y0,x1,y1]=tag.rect.print,z=tag.rect.face[4];
 const target=tag.enclosure.localToWorld(new T.Vector3(x0+(x1-x0)*.3,y0+(y1-y0)*.6,z));
 const css=point=>{const q=point.clone().project(camera);return [rect.left+(q.x+1)*rect.width/2,rect.top+(1-q.y)*rect.height/2];};
 const point=css(target),event=(phase,p=point,over={})=>new PointerFixture({type:phase,isTrusted:true,currentTarget:canvas,target:canvas,button:0,buttons:phase==='pointerdown'?1:0,isPrimary:true,pointerId:7,clientX:p[0],clientY:p[1],...over});
 const raw=storage.getItem(key),writes=storage.writes(key);assert.equal(JSON.parse(raw).activeRun.revision,1);assert.equal(JSON.parse(raw).programBank.revision,1);
 const edge=(phase,e=event(phase),epoch)=>room.virtualReferenceDesktopEdge(owner,furniture.group,camera,e,phase,panel,false,epoch,fixtureLamps);
 assert.equal(edge('pointerdown',event('pointerdown',point,{isTrusted:false})),null);domHit=false;assert.equal(edge('pointerdown'),null);domHit=true;
 const freshPowerRay=ray('power'),freshSemiRay=ray('semi');const power=room.nativeWedgeAudit(camera).controls.power;assert.ok(power);assert.equal(edge('pointerdown',event('pointerdown',[rect.left+power[0]*rect.width,rect.top+power[1]*rect.height])),null);
 const card=scene.getObjectByName('Pilot route card'),cpos=card.position.clone(),cq=card.quaternion.clone(),cv=card.visible,direction=target.clone().sub(camera.position).normalize();
 // Desktop normally hides this actual in-world route card. Deliberately
 // expose the existing source mesh in this geometric negative fixture;
 // never call a hidden card an obstruction or insert fake geometry.
 card.visible=true;card.position.copy(target).addScaledVector(direction,-.12);card.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),direction.clone().negate());card.updateWorldMatrix(true,false);
 const directCard=new T.Raycaster(camera.position,direction,.035,2.3).intersectObject(card,false)[0];assert.ok(directCard&&directCard.distance<camera.position.distanceTo(target));
 try{assert.equal(edge('pointerdown'),null,'known real visible route-card obstruction must refuse');}finally{card.visible=cv;card.position.copy(cpos);card.quaternion.copy(cq);card.updateWorldMatrix(true,false);}
 assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
 if(scenario==='lamp-prepared'){
  const {createPalaceLamps,observeOwnedNominalVertexHook}=await import('../src/lib/crystal-palace/palace-lamps.js');
  const actualMaterial=tag.mesh.material[1];assert.ok(observeOwnedNominalVertexHook(fixtureLamps,actualMaterial).ok);
  const attempt=l=>room.virtualReferenceDesktopEdge(owner,furniture.group,camera,event('pointerdown'),'pointerdown',panel,false,undefined,l);
  assert.equal(attempt(undefined),null);assert.equal(attempt({}),null);
  const wrong=createPalaceLamps(scene);try{assert.equal(attempt(wrong),null);}finally{wrong.dispose();}
  const hook=actualMaterial.onBeforeCompile;actualMaterial.onBeforeCompile=()=>{};try{assert.equal(attempt(fixtureLamps),null);}finally{actualMaterial.onBeforeCompile=hook;}
  assert.ok(observeOwnedNominalVertexHook(fixtureLamps,actualMaterial).ok);assert.equal(room.referenceOpen,false);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
 }
 const d=edge('pointerdown');assert.ok(d,'actual source nameplate down on synthetic desktop edge');assert.equal(d.inputAuthority,false);
 assert.equal(edge('pointerup',event('pointerup',point,{pointerId:8})),null);assert.equal(room.referenceOpen,false);
 assert.ok(edge('pointerdown'));room.cancelVirtualReferenceDesktopPair();assert.equal(edge('pointerup'),null);
 assert.ok(edge('pointerdown'));assert.equal(room.virtualReferenceDesktopEdge(owner,furniture.group,camera,event('pointerup'),'pointerup',panel,true),null);assert.equal(edge('pointerup'),null);
 assert.ok(edge('pointerdown'));camera.position.x+=.01;camera.updateMatrixWorld(true);assert.equal(edge('pointerup'),null);camera.position.x-=.01;camera.updateMatrixWorld(true);
 if(scenario==='healthy'){
  assert.ok(edge('pointerdown'));const initial=furniture.group.position.clone(),initialEpoch=observeTableReferenceEpoch(furniture.group);furniture.group.position.x+=.001;furniture.group.updateWorldMatrix(true,true);
  assert.ok(initialEpoch);assert.equal(observeTableReferenceEpoch(furniture.group),initialEpoch);
  assert.equal(edge('pointerup'),null,'actual directly moved bench between edges must refuse even without producer epoch update');
  assert.equal(room.referenceOpen,false);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
  assert.ok(edge('pointerdown'),'fresh nameplate remains reachable after actual bench move');room.cancelVirtualReferenceDesktopPair();
  furniture.group.position.copy(initial);furniture.group.updateWorldMatrix(true,true);
 }
 assert.ok(edge('pointerdown'));const u=edge('pointerup');assert.ok(u?.presentation,'actual source pair and private route grant');assert.equal(u.inputAuthority,false);assert.equal(room.referenceOpen,true);
 const view=u.presentation;await new Promise(r=>setTimeout(r,0));assert.equal(view.observe().valid,true);assert.equal(view.observe().clearanceCurrent,false);assert.equal(view.observe().geometryValid,false);
 const node=scene.getObjectByName('Equipment reference · in-room');assert.ok(node.visible);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
 const closePoint=css(new T.Vector3((1450/1800-.5)*2.05,(.5-1000/1240)*2.05*1240/1800,0).applyMatrix4(node.matrixWorld));
 assert.equal(view.closeEdge(event('pointerdown',closePoint),'pointerdown'),null,'no actual current draw receipt');
 // Synthetic renderer callback only; same actual source plane, source
 // texture and exact pose/projection. No new headful/browser claim.
 let glLost=false;const gl={drawingBufferWidth:1033,drawingBufferHeight:566,isContextLost:()=>glLost},mock=Object.create(T.WebGLRenderer.prototype);
 Object.assign(mock,{domElement:canvas,xr:{isPresenting:false},getContext:()=>gl,getCurrentViewport:v=>v.set(0,0,1033,566)});
 const arm=view.armDraw(mock,camera,1);assert.ok(arm);node.onAfterRender.call(node,mock,scene,camera,node.geometry,node.material,null);const drawn=arm.finish();assert.ok(drawn);const boxes=virtualReferenceDrawGeometry(T,drawn);assert.ok(boxes);assert.ok(boxes.close.width>=44&&boxes.close.height>=44);assert.equal(boxes.lines.length,8);assert.ok(boxes.lines.every(a=>a.height>=12));
 assert.equal(virtualReferenceDrawGeometry(T,{...drawn,cssRect:[0,0,200,100]}),null);
 assert.equal(virtualReferenceDrawGeometry(T,{...drawn,typography:{...drawn.typography,textureVersion:drawn.textureVersion-1}}),null);
 const wrong=structuredClone(drawn);wrong.typography.lines[7].text='FAKE CLOSE';assert.equal(virtualReferenceDrawGeometry(T,wrong),null);
 console.log('VIRTUAL_DESKTOP_FIXTURE_PROJECTION',JSON.stringify({face:u.faceIndex,close:boxes.close,lines:boxes.lines.map(x=>({text:x.text,height:x.height})),scope:'synthetic DOM/draw protocol actual source geometry'}));
 assert.equal(view.closeEdge(event('pointerdown',point),'pointerdown'),null,'non-Close UV never selects an action');
 assert.ok(view.closeEdge(event('pointerdown',closePoint),'pointerdown'));assert.equal(view.closeEdge(event('pointerup',closePoint,{pointerId:8}),'pointerup'),null);assert.equal(room.referenceOpen,true);
 assert.ok(view.closeEdge(event('pointerdown',closePoint),'pointerdown'));view.cancelCloseEdge();assert.equal(view.closeEdge(event('pointerup',closePoint),'pointerup'),null);
 if(scenario==='reentrant-texture'){
  assert.ok(view.closeEdge(event('pointerdown',closePoint),'pointerdown'));let probes=0;blockerProbe=()=>{probes++;node.material.map.needsUpdate=true;};
  assert.equal(view.closeEdge(event('pointerup',closePoint),'pointerup'),null);assert.equal(probes,1);assert.equal(node.visible,false);assert.equal(room.referenceOpen,false);assert.equal(manager.xrClaim(true),null);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);room.end();return;
 }
 if(scenario==='stale-texture'){
  assert.ok(view.closeEdge(event('pointerdown',closePoint),'pointerdown'));node.material.map.needsUpdate=true;
  assert.equal(view.closeEdge(event('pointerup',closePoint),'pointerup'),null);assert.equal(node.visible,false);assert.equal(room.referenceOpen,false);assert.equal(manager.xrClaim(true),null);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);room.end();return;
 }
 if(scenario==='known-motion'){
  const drawer=furniture.controls.find(x=>x.stationId==='prop-table-custom-25-bay-1'&&x.partId==='drawer1');assert.ok(drawer);drawer.object.position.addScaledVector(new T.Vector3(...drawer.axis).applyQuaternion(drawer.object.quaternion),drawer.max);drawer.object.updateWorldMatrix(true,true);furniture.updateLights();assert.equal(view.observe().valid,false);assert.equal(node.visible,false);assert.equal(room.referenceOpen,false);assert.equal(manager.xrClaim(true),null);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);room.end();return;
 }
 if(scenario==='raw'){
  storage.setItem(key,raw+' ');assert.equal(view.observe().valid,false);assert.equal(node.visible,false);assert.equal(room.referenceOpen,false);assert.equal(h.readonly,true);assert.equal(storage.getItem(key),raw+' ');assert.equal(storage.writes(key),writes+1);room.end();return;
 }
 if(scenario==='foreign-owner'){
  assert.ok(detail.releaseNative('08-02',owner));await new Promise(r=>setTimeout(r,0));const successor=Symbol('distinct actual reader successor');const q=await detail.claimNative('08-02',successor,{mode:'coupon',placement:installedOwnerWedgeLayout(plan,nav).wedgeMount});assert.ok(q.ok);const next=q.handle,old=next.cancel;let touched=0;next.cancel=(...a)=>{touched++;return old(...a);};
  assert.equal(view.observe().valid,false);assert.equal(node.visible,false);manager.refresh();room.end();assert.equal(next.owner,successor);assert.equal(next.anchor.visible,true);assert.equal(touched,0);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);next.cancel=old;detail.releaseNative('08-02',successor);return;
 }
 if(scenario==='graphics-loss'){
  assert.ok(view.closeEdge(event('pointerdown',closePoint),'pointerdown'));lossOwner=owner;alive=false;glLost=true;
  assert.equal(view.closeEdge(event('pointerup',closePoint),'pointerup'),null);assert.equal(node.visible,false);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);// The stale virtual presentation already retired its token; the existing ordinary route refresh now owns the real external safety release.
  manager.refresh();assert.equal(lossCalls,1);assert.equal(h.owner,null);alive=true;room.end();return;
 }
 assert.ok(view.closeEdge(event('pointerdown',closePoint),'pointerdown'));const closed=view.closeEdge(event('pointerup',closePoint),'pointerup');assert.ok(closed?.epoch);assert.equal(room.referenceOpen,false);assert.equal(node.visible,false);
 assert.equal(manager.xrClaim(true),null);assert.equal(manager.xrClaim(true,closed.epoch),owner);assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);
 // Explicit separate fresh ordinary action, never a modal/queued edge.
 assert.equal(room.virtualReferenceFreshPower(owner,freshPowerRay),false);
 assert.equal(room.virtualReferenceFreshPower(Symbol('foreign fresh'),freshPowerRay,closed.epoch),false);
 assert.equal(room.virtualReferenceFreshPower(owner,freshSemiRay,closed.epoch),false);
 assert.equal(room.virtualReferenceFreshPower(owner,freshPowerRay,closed.epoch),true);
 assert.ok(room.pointer('down',event('pointerdown'),freshPowerRay,closed.epoch));room.pointer('up',event('pointerup'),freshPowerRay,closed.epoch);
 const off=JSON.parse(storage.getItem(key));assert.equal(off.activeRun.setup.power,false);assert.equal(off.activeRun.revision,1);assert.deepEqual(off.programBank,JSON.parse(raw).programBank);assert.equal(storage.writes(key),writes+1);
 room.end();
 });
});

test('local synthetic raw XR controller protocol on actual source and same virtual pane, no actual XR renderer claimed',async t=>{
 const {createTableModel}=await import('../src/lib/crystal-palace/table-model.js');
 const {createPalaceInroomReference}=await import('../src/lib/crystal-palace/palace-inroom-reference.js');
 const {createVirtualReferenceXRFixture,explicitVirtualReferenceXRQA,isReferenceXRSample,virtualReferenceXRDrawGeometry}=await import('../src/lib/crystal-palace/native-reference-xr.js');
 const {projectPalaceEquipment}=await import('../src/lib/crystal-palace/palace-equipment-projection.js');
 const {RECOVERED_LINK_ONLY_REFERENCES:references}=await import('../src/data/recovered-desktop-reference-links.js');
 const query='wedgeQA=1&wedgeXRQA=1&wedgeVirtualReferenceXRQA=1&route=bond&stop=4&wedgePlacement=installed&graphics=fast';
 assert.ok(explicitVirtualReferenceXRQA(query));for(const q of ['',query+'&route=bond',query+'&other=1',query.replace('Fast','').replace('graphics=fast','graphics=balanced'),query.replace('wedgeVirtualReferenceXRQA=1','wedgeVirtualReferenceXRQA=0')])assert.equal(explicitVirtualReferenceXRQA(q),false);
 for(const scenario of ['healthy','lamp-prepared','stale-texture','known-motion','raw','foreign-owner','graphics-loss'])await t.test(scenario,async t=>{
 const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
 const record=projectPalaceEquipment({equipment:await json('src/data/equipment/zones/08.json'),zones:await json('src/data/equipment/zones.json'),referenceRows:references}).records.get('08-02');
 const actual=packageAtWedge(0,createBench());actual.route='bond';assert.ok(place(actual,'pkg','08-03').ok);
 class RawXRFixture{constructor(fields){Object.assign(this,fields);}}
 class XRFrameFixture extends RawXRFixture{} class XRSessionFixture extends RawXRFixture{async requestReferenceSpace(type){assert.equal(type,'viewer');return this.viewerSpace;}}
 class XRSpaceFixture{} class XRLayerFixture extends RawXRFixture{} class XRSourceFixture extends RawXRFixture{}
 const canvas={isConnected:true,width:1600,height:1200};
 const paint=[],ctx={measureText(s){const size=parseInt(this.font.split(' ')[1])||35;const widths={'08-02 · K&S 4523D':1590,'MANUAL WEDGE BONDER':1664,'VIRTUAL · READ-ONLY':1523,'CLEARANCE UNKNOWN':1640,'NO LICENSED COPY':1472,'K&S PORTAL':834,'KTH GALLERY':939,'CLOSE':538};const width=widths[s]??s.length*14;return {width,actualBoundingBoxLeft:-4,actualBoundingBoxRight:width,actualBoundingBoxAscent:size*.75,actualBoundingBoxDescent:2};},fillText(s,x,y,max){paint.push([s,x,y,max,this.font]);},fillRect(){},strokeRect(){}};
 const doc={hidden:false,defaultView:{XRInputSourceEvent:RawXRFixture,XRFrame:XRFrameFixture,XRSession:XRSessionFixture,XRReferenceSpace:XRSpaceFixture,XRWebGLLayer:XRLayerFixture,XRInputSource:XRSourceFixture},createElement(type){assert.equal(type,'canvas');return {getContext:()=>ctx,width:0,height:0};}};canvas.ownerDocument=doc;
 let alive=true,lossOwner=null,lossCalls=0,detailRef;const graphics=()=>{if(!alive&&lossOwner){const o=lossOwner;lossOwner=null;lossCalls++;detailRef.releaseNative('08-02',o);}return alive;};
 const {room,detail,scene,manager,camera,storage,ready,step,advanceClock,fixtureLamps}=await routeFixture(t,actual,nav,undefined,graphics,'installed',{graphics:()=>alive,locks:navigator.locks,canvas,lampPrepared:scenario==='lamp-prepared'});detailRef=detail;
 room.start('bond',3);await ready();const h=detail.get('08-02'),owner=h.owner;
 const key=sessionApi.STORAGE_KEY,advance=ms=>{advanceClock(ms);manager.refresh();scene.updateMatrixWorld(true);};
 const ray=name=>{const p=room.nativeWedgeAudit(camera).controls[name];assert.ok(p,name);const r=new T.Raycaster();r.setFromCamera(new T.Vector2(p[0]*2-1,1-p[1]*2),camera);return r;};
 assert.ok(h.press(owner,'mouse',ray('power')));advance(800);assert.ok(h.action(owner,{type:'mount'}).ok);advance(800);assert.ok(h.action(owner,{type:'aim',index:0}).ok);advance(800);
 const semi=ray('semi');assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);assert.ok(h.action(owner,{type:'aim',index:1}).ok);advance(800);assert.ok(h.press(owner,'mouse',semi));advance(800);assert.ok(h.release(owner,'mouse'));advance(800);assert.ok(h.press(owner,'mouse',ray('keySave')));assert.ok(h.press(owner,'mouse',ray('enter')));advance(800);
 const furniture=createTableModel(plan);scene.add(furniture.group);furniture.updateLights();t.after(()=>furniture.dispose());step(3);
 const localFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>url==='/simulations/crystal-palace/equipment/08-02.json'?{ok:true,json:async()=>structuredClone(record)}:localFetch(url,options);t.after(()=>globalThis.fetch=localFetch);
 const panel=createPalaceInroomReference({scene,doc});t.after(()=>panel.dispose());
 const priorWorld=new T.Matrix4().fromArray([0.9486708235174331,0,-0.31626518715589796,0,-0.15152918519986144,0.8777490490893227,-0.45452779107053043,0,0.2776014672861461,0.4791206599832548,0.8326949132412116,0,9.131557920712657,1.62,3.094035130576418,1]);
 priorWorld.decompose(camera.position,camera.quaternion,camera.scale);camera.updateMatrixWorld(true);
 camera.projectionMatrix.fromArray([0.843720783658329,0,0,0,0,1.5398649638145827,0,0,0,0,-1.0002143086759296,-1,0,0,-0.09000964389041682,0]);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 const powerRay=ray('power'),tag=h.rig.identity,[x0,y0,x1,y1]=tag.rect.print,z=tag.rect.face[4];
 const target=tag.enclosure.localToWorld(new T.Vector3(x0+(x1-x0)*.3,y0+(y1-y0)*.6,z));
 const eye=camera.position.clone(),rig=new T.Group();scene.add(rig);rig.add(camera);
 const controllers=[new T.Group(),new T.Group()];controllers.forEach(c=>rig.add(c));scene.updateMatrixWorld(true);
 const source=(handedness)=>new XRSourceFixture({handedness,targetRayMode:'tracked-pointer',profiles:['meta-quest-touch-plus','oculus-touch-v3','oculus-touch','generic-trigger-squeeze-thumbstick'],targetRaySpace:{},gamepad:{mapping:'xr-standard',buttons:Array.from({length:7},()=>({pressed:false,value:0})),axes:[null,null,0,0]}});
 const right=source('right'),left=source('left'),ref=new XRSpaceFixture(),viewerSpace=new XRSpaceFixture(),gl={drawingBufferWidth:1600,drawingBufferHeight:1200,isContextLost:()=>!alive};
 const layer=new XRLayerFixture({context:gl,framebufferWidth:1600,framebufferHeight:1200,getViewport:v=>v.viewport});
 const session=new XRSessionFixture({visibilityState:'visible',inputSources:[left,right],renderState:{baseLayer:layer},viewerSpace});
 const mock=Object.create(T.WebGLRenderer.prototype),eyeCameras=[new T.PerspectiveCamera(),new T.PerspectiveCamera()];let visualFrame,serial=0,vp=[0,0,800,1200],views=[],rawPose,viewerPose;
 Object.assign(mock,{domElement:canvas,xr:{isPresenting:true,getSession:()=>session,getReferenceSpace:()=>ref,getBaseLayer:()=>layer,getFrame:()=>visualFrame,getCamera:()=>({cameras:eyeCameras})},getContext:()=>gl,getCurrentViewport:v=>v.fromArray(vp)});
 // Synthetic source/frame/renderer only: actual source face and plane
 // geometry and exact raw storage are real local Three/owner fixtures.
 const look=point=>{
  const base=new T.Matrix4().lookAt(eye,point,new T.Vector3(0,1,0)).setPosition(eye);viewerPose=base.toArray();
  views=['left','right'].map((name,i)=>{
    const m=base.clone().multiply(new T.Matrix4().makeTranslation(i===0?-.03150000050663948:.03150000050663948,0,0));
    const projection=[1.5,0,0,0,0,1,0,0,0,0,-1.0002143383026123,-1,0,0,-0.0900096446275711,0];
    const viewport={x:i*800,y:0,width:800,height:1200};
    const c=eyeCameras[i];c.matrixWorld.copy(m);c.matrixWorldInverse.copy(m).invert();c.projectionMatrix.fromArray(projection);c.viewport=new T.Vector4(viewport.x,viewport.y,viewport.width,viewport.height);c.layers.mask=i===0?3:5;
    return {eye:name,transform:{matrix:m.toArray()},projectionMatrix:projection,viewport};
  });
 };
 const aim=(origin,point)=>{rawPose=new T.Matrix4().lookAt(origin,point,new T.Vector3(0,1,0)).setPosition(origin).toArray();};
 look(target);aim(eye,target);
 const frame=()=>new XRFrameFixture({session,getViewerPose:r=>{assert.equal(r,ref);return {views,transform:{matrix:viewerPose}};},getPose:(space,r)=>{assert.ok(space===right.targetRaySpace||space===left.targetRaySpace||space===viewerSpace);assert.equal(r,ref);return {transform:{matrix:space===viewerSpace?viewerPose:rawPose}};}});
 let view=null,retired=[],seenSample;const scope=await createVirtualReferenceXRFixture({query,T,scene,renderer:mock,canvas,camera,rig,session,referenceSpace:()=>ref,
   resolveSource:x=>({source:x,controller:controllers[x===right?1:0]}),owner:()=>h.owner===owner?owner:null,eligible:()=>room.observeReferenceParked(owner,false).valid,graphics:()=>alive,
   retire:reason=>{retired.push(reason);room.cancelVirtualReferenceXRPair(scope);view?.retire();}});
 assert.ok(scope);const update=()=>{visualFrame=frame();return scope.update(visualFrame);};
 // Previously held thumbrest isn't an arm. Require genuine observed
 // neutral → binary pressed → released on the exact current right source.
 right.gamepad.buttons[6]={pressed:true,value:1};assert.equal(update(),false);
 right.gamepad.buttons[6]={pressed:false,value:0};assert.equal(update(),false);
 right.gamepad.buttons[6]={pressed:true,value:1};assert.equal(update(),false);
 right.gamepad.buttons[6]={pressed:false,value:0};assert.equal(update(),true);
 assert.equal(scope.report().armed,true);
 const raw=storage.getItem(key),writes=storage.writes(key);assert.equal(JSON.parse(raw).activeRun.revision,1);assert.equal(JSON.parse(raw).programBank.revision,1);
 const sameRaw=()=>{assert.equal(storage.getItem(key),raw);assert.equal(storage.writes(key),writes);};
 const simulate=(draw,node,material,group,indices=[0,1])=>{assert.ok(draw);for(const i of indices){vp=eyeCameras[i].viewport.toArray();node.modelViewMatrix.multiplyMatrices(eyeCameras[i].matrixWorldInverse,node.matrixWorld);node.onAfterRender.call(node,mock,scene,eyeCameras[i],node.geometry,material,group);}return draw.finish();};
 const tagDraw=indices=>simulate(room.armVirtualReferenceXRNameplateDraw(owner,furniture.group,camera,scope,mock,visualFrame,++serial,false),tag.mesh,tag.material,tag.geometry.groups.find(g=>g.materialIndex===1),indices);
 assert.equal(tagDraw([0]),null);const tagReceipt=tagDraw();assert.ok(tagReceipt);assert.deepEqual(tagReceipt.eyes.map(x=>x.viewport),[[0,0,800,1200],[800,0,800,1200]]);
 const rawEdge=(type,visitor,source=right,fields={})=>{
  let result=null;
  const event=new RawXRFixture({type,inputSource:source,frame:frame(),target:session,currentTarget:session,...fields});
  assert.equal(scope.event(event,sample=>{seenSample=sample;assert.equal(isReferenceXRSample(sample,{scope,scene,canvas,owner}),true);result=visitor(sample);}),true);
  if(type!=='select')assert.equal(scope.consume(source,type),true);
  if(seenSample)assert.equal(isReferenceXRSample(seenSample,{scope,scene,canvas,owner}),false,'raw sample only valid inside current actual callback');
  return result;
 };
 const sourceEdge=sample=>room.virtualReferenceXREdge(owner,furniture.group,camera,scope,sample,panel,false,undefined,fixtureLamps);
 const end=()=>rawEdge('selectend',()=>assert.fail('end must not dispatch'));
 assert.equal(rawEdge('selectend',sourceEdge),null);sameRaw();
 assert.equal(rawEdge('selectstart',sourceEdge,left),null);assert.equal(rawEdge('select',sourceEdge,left),null);assert.equal(rawEdge('selectend',sourceEdge,left),null);
 aim(powerRay.ray.origin,powerRay.ray.at(1,new T.Vector3()));assert.equal(rawEdge('selectstart',sourceEdge),null);assert.equal(rawEdge('select',sourceEdge),null);end();sameRaw();
 aim(eye,target);assert.ok(rawEdge('selectstart',sourceEdge));aim(eye,target.clone().add(new T.Vector3(.01,0,0)));assert.equal(rawEdge('select',sourceEdge),null);end();aim(eye,target);
 assert.ok(rawEdge('selectstart',sourceEdge));end();assert.equal(room.referenceOpen,false);
 // A current event head pose different from the last drawn XRFrame is
 // refused, even if the controller itself has not moved.
 assert.ok(rawEdge('selectstart',sourceEdge));const oldViewer=viewerPose;viewerPose=viewerPose.slice();viewerPose[12]+=.01;
 assert.equal(rawEdge('select',sourceEdge),null);end();viewerPose=oldViewer;
 // An actually observed intermediate controller departure cannot be
 // hidden by returning to its initial ray before successful select.
 assert.ok(rawEdge('selectstart',sourceEdge));aim(eye,target.clone().add(new T.Vector3(.01,0,0)));assert.equal(update(),true);
 aim(eye,target);assert.equal(update(),true);assert.ok(tagDraw());assert.equal(rawEdge('select',sourceEdge),null);end();
 // Wrong raw frame brand and current session cannot borrow a prior ray.
 assert.equal(rawEdge('selectstart',sourceEdge,right,{frame:{...frame()}}),null);end();
 
 assert.ok(rawEdge('selectstart',sourceEdge));const opened=rawEdge('select',sourceEdge);assert.ok(opened?.presentation);view=opened.presentation;end();
 await new Promise(r=>setTimeout(r,0));assert.equal(view.observe().valid,true);sameRaw();assert.equal(room.referenceOpen,true);
 const node=scene.getObjectByName('Equipment reference · in-room');assert.ok(node.visible);
 const closePoint=new T.Vector3((1450/1800-.5)*2.05,(.5-1000/1240)*2.05*1240/1800,0).applyMatrix4(node.matrixWorld);
 const centre=new T.Vector3().setFromMatrixPosition(node.matrixWorld);
 const closeEdge=s=>view.closeXREdge(s);
 aim(eye,closePoint);assert.equal(rawEdge('selectstart',closeEdge),null);assert.equal(rawEdge('select',closeEdge),null);end();
 // New ordinary head look is synthetic pose data in this local fixture only.
 look(centre);assert.equal(update(),true);const paneDraw=indices=>simulate(view.armXRDraw(mock,camera,visualFrame,++serial),node,node.material,null,indices);
 assert.equal(paneDraw([0]),null);const receipt=paneDraw();assert.ok(receipt);const boxes=virtualReferenceXRDrawGeometry(T,receipt);assert.ok(boxes);
 assert.ok(boxes.eyes.every(e=>e.lines.length===8&&e.lines.every(x=>x.height>=12)&&e.close.width>=44&&e.close.height>=44));
 assert.equal(virtualReferenceXRDrawGeometry(T,{...receipt,eyes:[receipt.eyes[0],{...receipt.eyes[1],viewport:[800,0,0,1200]}]}),null);
 console.log('VIRTUAL_XR_SYNTHETIC_SOURCE_GEOMETRY',JSON.stringify({face:opened.faceIndex,eyes:boxes.eyes.map(e=>({eye:e.eye,close:[e.close.width,e.close.height],glyphMin:Math.min(...e.lines.map(x=>x.height))})),scope:'synthetic raw/frame/draw protocol; actual recovered source geometry'}));
 aim(eye,centre);assert.equal(rawEdge('selectstart',closeEdge),null);assert.equal(rawEdge('select',closeEdge),null);end();
 aim(eye,closePoint);assert.ok(rawEdge('selectstart',closeEdge));end();sameRaw();assert.equal(room.referenceOpen,true);
 assert.ok(rawEdge('selectstart',closeEdge));
 if(scenario==='stale-texture'){node.material.map.needsUpdate=true;assert.equal(rawEdge('select',closeEdge),null);assert.equal(node.visible,false);sameRaw();room.end();return;}
 if(scenario==='known-motion'){const drawer=furniture.controls.find(x=>x.stationId==='prop-table-custom-25-bay-1'&&x.partId==='drawer1');assert.ok(drawer);drawer.object.position.addScaledVector(new T.Vector3(...drawer.axis).applyQuaternion(drawer.object.quaternion),drawer.max);drawer.object.updateWorldMatrix(true,true);furniture.updateLights();assert.equal(view.observe().valid,false);assert.equal(node.visible,false);sameRaw();room.end();return;}
 if(scenario==='raw'){storage.setItem(key,raw+' ');assert.equal(view.observe().valid,false);assert.equal(node.visible,false);assert.equal(h.readonly,true);assert.equal(storage.getItem(key),raw+' ');assert.equal(storage.writes(key),writes+1);room.end();return;}
 if(scenario==='foreign-owner'){assert.ok(detail.releaseNative('08-02',owner));await new Promise(r=>setTimeout(r,0));const successor=Symbol('actual independent successor');const q=await detail.claimNative('08-02',successor,{mode:'coupon',placement:installedOwnerWedgeLayout(plan,nav).wedgeMount});assert.ok(q.ok);const next=q.handle,original=next.cancel;let touched=0;next.cancel=(...a)=>{touched++;return original(...a);};assert.equal(update(),false);assert.equal(node.visible,false);manager.refresh();room.end();assert.equal(next.owner,successor);assert.equal(next.anchor.visible,true);assert.equal(touched,0);sameRaw();next.cancel=original;detail.releaseNative('08-02',successor);return;}
 if(scenario==='graphics-loss'){lossOwner=owner;alive=false;assert.equal(update(),false);assert.equal(node.visible,false);sameRaw();manager.refresh();assert.equal(lossCalls,1);assert.equal(h.owner,null);alive=true;room.end();return;}
 // A foreign held gesture cannot become a fresh native input after Close.
 rawEdge('selectstart',closeEdge,left);
 const done=rawEdge('select',closeEdge);assert.ok(done?.epoch);end();assert.equal(room.referenceOpen,false);assert.equal(node.visible,false);sameRaw();
 const fresh=sample=>room.virtualReferenceXRFreshPower(owner,scope,sample,done.epoch);
 rawEdge('select',fresh,left);rawEdge('selectend',fresh,left);sameRaw();
 aim(powerRay.ray.origin,powerRay.ray.at(1,new T.Vector3()));
 assert.equal(rawEdge('selectend',fresh),null);sameRaw();
 assert.equal(rawEdge('selectstart',fresh),true);end();sameRaw();
 assert.equal(rawEdge('selectstart',fresh),true);assert.equal(rawEdge('select',fresh),true);end();
 const off=JSON.parse(storage.getItem(key));assert.equal(off.activeRun.setup.power,false);assert.equal(off.activeRun.revision,1);assert.deepEqual(off.programBank,JSON.parse(raw).programBank);assert.equal(storage.writes(key),writes+1);
 room.end();
 });
});
