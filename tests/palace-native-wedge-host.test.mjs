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
import {nativeWedgePhaseLayout,metricWedgeRow} from '../src/lib/crystal-palace/assembly/wedge-native-layout.js';
import {createRoutes,routePlan} from '../src/lib/crystal-palace/culture/routes.js';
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
import {createBench,restore} from '../src/lib/crystal-palace/foundry/model.js';
import * as asset from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import * as rigApi from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import * as sessionApi from '../public/equipment-prototypes/08-02/current/session.mjs';
import * as rawRecovery from '../public/equipment-prototypes/08-02/current/raw-recovery.mjs';
import * as deviceApi from '../public/equipment-prototypes/08-02/current/device.mjs';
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
  assert.ok(overlaps(plan.revisedFootprints.stations['08-02'],plan.revisedFootprints.stations['08-01']),
    'Report the approved installed envelope conflict rather than silently relocating it');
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
  const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),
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
    base:new URL('https://example.test/models/'),nativeWedgeFactory:args=>createNativeWedgeDetail({...args,T,storage,locks,now:()=>time,modules:{asset,rig:rigApi,session:sessionApi,raw:rawRecovery,device:deviceApi}})});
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

async function routeFixture(t,actual,roomNav=nav){
  const html=await readFile(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async url=>{
    if(String(url)==='/equipment-prototypes/08-02/')return new Response(html);
    throw Error('unexpected extra asset '+url);
  };
  t.after(()=>globalThis.fetch=originalFetch);
  const noop=()=>{},ctx=new Proxy({},{get:(_,p)=>p==='createLinearGradient'?()=>({addColorStop:noop}):p==='measureText'?s=>({width:s.length*10}):noop});
  const element=()=>({getContext:()=>ctx,remove:noop,querySelector:()=>({}),addEventListener:noop,setAttribute:noop});
  const storage=memory(),locks=editorLocks();
  for(const [name,value] of Object.entries({document:{createElement:element},localStorage:storage})){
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
  scene.add(frame);
  let time=0,feet,note='',xr=false;
  const targets={portFrame:id=>id==='08-02'?frame:null,coverInstrument(id,value){if(id==='08-02')proxy.visible=!value;}};
  const detail=createWorkingDetail({scene,targets,loader:new GLTFLoader(),disposeModel:noop,base:new URL('https://example.test/models/'),
    nativeWedgeFactory:args=>createNativeWedgeDetail({...args,T,storage,locks,now:()=>time,modules:{asset,rig:rigApi,session:sessionApi,raw:rawRecovery,device:deviceApi}})});
  const covered=new Set();
  const cover=(id,on)=>{on?covered.add(id):covered.delete(id);detail.replace(id,on);};
  const manager=createNativeWedgeRoute({getDetail:()=>detail,cover,announce:s=>note=s,blocked:(...args)=>roomNav.blocksGrab(...args)});
  const room=createCultureRoom({scene,plan,nav:roomNav,layout,stage,canvas:element(),cover,nativeWedge:manager,
    announce:s=>note=s,disposeModel:noop,onRoute:noop,
    go(p){feet=p;camera.position.set(p.x,1.64,p.z);camera.rotation.set(Math.atan2(p.aimHeight-1.64,p.aimRange),p.yaw,0,'YXZ');camera.updateMatrixWorld();},
    view:()=>({xr,feet,eye:camera.position,yaw:feet.yaw,direction:camera.getWorldDirection(new T.Vector3())})});
  t.after(()=>{room.dispose();detail.dispose();});
  function step(n=1){for(let i=0;i<n;i++){time+=33;detail.update(time,camera.position,true);room.update(.033,true,[]);scene.updateMatrixWorld(true);}}
  async function ready(){for(let i=0;i<250;i++){step();if(manager.ready&&room.nativeWedgeAudit(camera)?.ready)return;await new Promise(r=>setTimeout(r,10));}assert.fail('Native stop did not mount: '+note);}
  return {room,detail,scene,manager,camera,storage,locks,proxy,step,ready,noop,
    setXR(value){xr=value;},advanceClock(ms){time+=ms;}};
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
