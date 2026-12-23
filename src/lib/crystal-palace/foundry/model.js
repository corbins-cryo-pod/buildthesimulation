import {registerProbe,returnProbe} from './device.js';
import {isStage} from '../imaging/session.js';
import * as lab from '../interface/state.js';
import * as assembly from '../assembly/state.js';
import {isPlug,isJack} from '../pilot/bench.js';
import {restoreSignal,createSignal,stepSignal,signalAction,canSeatSignal,seatSignal,canLiftSignal} from '../pilot/signal.js';
export {isPlug,isJack};
// Matched drawings, independent substrates. Only completed machine cycles change
// a layer. Controls and committed transfers are replayable without the renderer.
import {defaultDesign,review,makePattern,inspect,electrical} from './pattern.js';

export const pilotKey='palace.foundry.1';
export const names={a:'A · Lift-off',b:'B · Etch',ref:'REF',mask:'Photomask',plugA:'Cable A',plugB:'Cable B'};
export const stateFor=(s,id)=>isPlug(id)?s.signal:s;
export const home=(s,id)=>stateFor(s,id).locations[id];
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const nest={a:'nestA',b:'nestB',ref:'nestR',mask:'printer'};
const steps={
  a:['02-08','02-01','02-10','03-01','04-06'],
  b:['03-03','02-08','02-03','02-10','04-01','04-05']
};
const nextStage={
  '02-08':'coated','02-01':'exposed','02-03':'exposed','02-10':'developed',
  '03-01':'deposited','03-03':'metal','04-06':'finished','04-01':'etched','04-05':'finished'
};
const labels={shunt:'Scope · P1–P2','02-08':'Coat & bake','02-01':'Mask aligner','02-03':'Laser writer','02-10':'Develop',
  '03-01':'Evaporator','03-03':'Sputter','04-06':'Lift-off','04-01':'Etch','04-05':'Ash',
  '05-02':'Optics','05-07':'Probe station',nestA:'Nest A',nestB:'Nest B',nestR:'REF nest',printer:'Mask printer',frame:'Mask frame'};
const seconds={'02-08':3,'02-01':2,'02-03':3.2,'02-10':2,'03-01':3,'03-03':3,'04-06':2.4,'04-01':2.8,'04-05':2};
const advances=['width','spacing','bend','offset','shape'];
const optical=id=>id==='05-02',meter=id=>id==='05-07';
const aligns=id=>id==='02-01'||id==='02-03';
const deposit=id=>id==='03-01'||id==='03-03';
const limits={width:[8,48,2],spacing:[100,260,10],bend:[-80,80,10],offset:[-60,60,5]};
const turn=(values,prev,dir)=>values[(values.indexOf(prev)+values.length+dir)%values.length];
const bound=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const activeId=s=>s.route==='etch'?'b':'a';
const stageAfter=(id,n)=>n===0?'blank':nextStage[steps[id][n-1]];
const nextStation=w=>steps[w.id]?.[w.pass];
const sample=(id,n=1)=>({id,serial:id.toUpperCase()+'–'+String(n).padStart(2,'0'),n,rev:null,design:null,
  stage:'blank',pass:0,resist:false,nm:0,pattern:null,optical:null,test:null,tests:{},layers:['substrate','landing pads'],fault:'none',mode:'matched'});
export function createBench(){
  return {version:1,route:'lift',design:defaultDesign(),revisions:[],revision:null,issue:null,fault:'none',mode:'matched',
    signal:createSignal(),locations:{...nest},wafers:{a:sample('a'),b:sample('b'),ref:sample('ref')},history:[],archive:[],confirm:0,
    tools:Object.fromEntries(Object.keys(seconds).map(id=>[id,{open:true,running:false,progress:0,nm:200,dx:0,dy:0,focus:0}])),
    scope:{overlay:true,focus:0,stage:0},meter:{leftPad:0,rightPad:1,leftTip:false,rightTip:false,bias:10}};
}
function log(s,kind,fields){
  s.history.push({seq:s.history.length+1,kind,...fields});
}
// Transferring a lead configuration is a single replayable operation.
// Apply the topology atomically, including a swap of two occupied jacks.
export function connectSignal(s,signal){
  const next=restoreSignal(signal);
  if(!next)return false;
  s.signal=next;
  log(s,'signal-rack',{signal:restoreSignal(next)});
  return true;
}
export function active(s,slot,held=[]){
  const id=Object.keys(s.locations).find(k=>s.locations[k]===slot&&!held.includes(k));
  return s.wafers[id];
}
function access(s,slot){
  const t=s.tools[slot==='frame'?'02-01':slot];
  if(t?.running)return no('Cycle in progress');
  if(t&&!t.open)return no('Open the loader first');
  if(meter(slot)&&(s.meter.leftTip||s.meter.rightTip))return no('Raise both probes to release the wafer');
  return ok('Accessible');
}
export function lift(s,id,held=[]){
  if(assembly.consumed(s,id))return no('Already part of the assembly');
  if(s.lab&&(lab.owner(id)||isStage(s.locations[id])||id==='board'&&s.locations.board===lab.boardDock))return lab.lift(s,id,held);
  if(s.assembly&&(Object.hasOwn(assembly.names,id)||s.locations[id]==='04-07'))return assembly.lift(s,id,held);
  if(isPlug(id))return canLiftSignal(s.signal,id,held);
  if(!Object.hasOwn(names,id)||held.includes(id))return no('Already in hand');
  if(id==='mask'&&!s.issue)return no('Review and issue a mask first');
  return access(s,s.locations[id]);
}
function accepts(s,id,slot){
  if(slot===nest[id])return ok('Home');
  if(id==='mask')return slot==='frame'?ok('Frame'):no('Mask fits the aligner frame or printer');
  if(slot==='shunt')return s.wafers[id].stage==='finished'?ok('P1–P2'):no('Fit a finished wafer');
  if(optical(slot)||meter(slot))return ok('Inspect');
  const w=s.wafers[id],next=nextStation(w);
  if(id==='ref')return no('Pristine control · inspection only');
  if(next!==slot)return no(next?'Next · '+labels[next]:'Ready for optics or probes');
  if(!w.rev&&(!s.issue||s.revision!==s.issue))return no('Review and issue this revision first');
  return ok('Ready');
}
export function place(s,id,slot,held=[],commit=true){
  if(isPlug(id)){
    const from=home(s,id);
    const result=(commit?seatSignal:canSeatSignal)(s.signal,id,slot,held);
    if(commit&&result.ok&&from!==slot)log(s,'place',{id,slot,from});
    return result;
  }
  if(s.lab&&(lab.owner(id)||isStage(slot)||slot===lab.boardDock)){
    const source=lift(s,id,held.filter(k=>k!==id));
    return source.ok?lab.place(s,id,slot,held,commit):source;
  }
  if(s.assembly&&(Object.hasOwn(assembly.names,id)||slot==='04-07')){
    const source=lift(s,id);
    return source.ok?assembly.place(s,id,slot,held,commit):source;
  }
  if(!Object.hasOwn(labels,slot))return no('Invalid fixture');
  const source=lift(s,id);
  if(!source.ok)return source;
  const available=access(s,slot);
  if(!available.ok)return available;
  const owner=Object.keys(s.locations).find(k=>s.locations[k]===slot);
  if(owner&&owner!==id)return no('Reserved for '+names[owner]);
  const fit=accepts(s,id,slot);
  if(!fit.ok)return fit;
  const from=home(s,id),w=s.wafers[id];
  if(commit&&slot!==from){
    // First process seat fixes the drawing, fault selection and model on this
    // carrier. Recalling or editing the CAD file cannot rewrite a loaded run.
    if(w&&!w.rev&&s.tools[slot]){
      Object.assign(w,{rev:s.issue,design:{...s.revisions[s.issue-1].design},fault:s.fault,mode:s.mode});
    }
    s.locations[id]=slot;
    if(w&&s.tools[slot])s.tools[slot].progress=0;
    s.confirm=0;
    log(s,'place',{id,from,slot,serial:w?.serial??'mask',rev:w?.rev??s.issue});
  }
  return ok(names[id]+' · '+labels[slot]);
}

function designAction(s,id,dir,held){
  if(advances.includes(id)){
    const d=s.design;
    if(id==='shape')d.shape=d.shape==='round'?'square':'round';
    else{
      const [min,max,step]=limits[id];
      const value=bound(d[id]+dir*step,min,max);
      if(value===d[id])return no('At limit · reverse the dial');
      d[id]=value;
    }
    s.revision=null;
    return ok(id+' · '+d[id]+(id==='shape'?'':' µm')+' · review needed');
  }
  if(id==='review'){
    const result=review(s.design);
    if(!result.ok)return no(result.message);
    const old=s.revisions.find(r=>advances.every(k=>r.design[k]===s.design[k]));
    if(!old)s.revisions.push({id:s.revisions.length+1,design:{...s.design},review:{...result}});
    s.revision=old?.id??s.revisions.length;
    return ok('R'+s.revision+' approved · issue mask');
  }
  if(id==='revision'){
    if(!s.revisions.length)return no('Review a drawing first');
    const r=s.revisions[s.revision===null?s.revisions.length-1:(s.revision-1+dir+s.revisions.length)%s.revisions.length];
    s.revision=r.id;s.design={...r.design};
    return ok('Recalled R'+r.id);
  }
  if(id==='issue'){
    if(!s.revision)return no('Review the drawing first');
    if(s.locations.mask!=='printer'||held.includes('mask'))return no('Return the plate to the printer');
    s.issue=s.revision;
    return ok('R'+s.issue+' · mask printed and writer file sent');
  }
  if(id==='fault'||id==='mode'){
    s[id]=turn(id==='fault'?['none','shift','open','short']:['matched','process'],s[id],dir);
    return ok('For new wafers · '+s[id]);
  }
  if(id==='replace'){
    const k=activeId(s),w=s.wafers[k];
    if(s.locations[k]!==nest[k]||held.includes(k))return no('Return '+w.serial+' to its nest');
    if(!w.rev)return no('Fresh blank in nest');
    if(!s.confirm){s.confirm=4;return ok('Press again to archive '+w.serial+' and load a blank');}
    s.confirm=0;
    s.archive.push(w);s.wafers[k]=sample(k,w.n+1);
    return ok(w.serial+' archived · fresh '+s.wafers[k].serial);
  }
  return no('Unknown control');
}
export function exposure(s,id,w){
  const t=s.tools[id],shift=w.fault==='shift';
  return {dx:t.dx+(shift?18:0),dy:t.dy-(shift?12:0),fault:shift?'none':w.fault,
    bias:w.mode==='matched'?0:(id==='02-01'?2:-2),nm:w.nm||s.tools['03-01'].nm};
}
function processAction(s,id,action,dir,held){
  const t=s.tools[id],w=active(s,id,held);
  if(t.running){
    if(action!=='abort')return no('Cycle in progress · abort first');
    t.running=false;t.progress=0;
    return ok('Aborted · previous layers preserved');
  }
  if(action==='door'){
    if(t.open&&held.some(k=>s.locations[k]===id||id==='02-01'&&s.locations[k]==='frame'))return no('Reseat the held part');
    t.open=!t.open;
    return ok(t.open?'Loader open':'Loader closed');
  }
  if(action==='run'){
    if(!w)return no('Load the wafer first');
    if(t.open)return no('Close the loader first');
    if(nextStation(w)!==id)return no('Already processed · open to unload');
    if(id==='02-01'&&(s.locations.mask!=='frame'||held.includes('mask')))return no('Open and install the photomask');
    if(aligns(id)&&w.rev!==s.issue)return no('Load R'+w.rev+' at the design desk');
    if(aligns(id)&&t.focus!==0)return no('Bring the marks into focus');
    t.running=true;t.progress=0;
    return ok('Running · '+w.serial);
  }
  if(action==='nm'&&deposit(id)){
    t.nm=turn([100,150,200,250,300],t.nm,dir);
    return ok(t.nm+' nm nominal');
  }
  if(aligns(id)){
    if(action==='zero'){
      const shifted=(w?.fault??s.fault)==='shift';
      t.dx=shifted?-18:0;t.dy=shifted?12:0;t.focus=0;
      return ok('Fiducials registered');
    }
    if(['dx','dy','focus'].includes(action)){
      const focus=action==='focus';
      t[action]=bound(t[action]+dir*(focus?1:2),focus?-2:-120,focus?2:120);
      return ok(action+' · '+t[action]+(focus?'':' µm'));
    }
  }
  return no('Inactive control');
}
function finish(s,id){
  const t=s.tools[id],w=active(s,id);
  if(!t.running||!w||nextStation(w)!==id)return false;
  if(id==='02-08'){w.resist=true;w.layers.push('resist');}
  if(aligns(id)){
    w.registration=exposure(s,id,w);
    w.pattern=makePattern(w.design,w.registration);
  }
  if(id==='02-10')w.layers[w.layers.length-1]='patterned resist';
  if(deposit(id)){
    w.nm=t.nm;
    w.layers.push('metal');
    if(w.registration){
      w.registration.nm=w.nm;
      w.pattern=makePattern(w.design,w.registration);
    }
  }
  if(id==='04-01')w.layers[2]='patterned metal';
  if(id==='04-06'||id==='04-05'){
    w.resist=false;
    w.layers=['substrate','landing pads','patterned metal'];
  }
  w.stage=stageAfter(w.id,++w.pass);
  t.running=false;t.progress=1;
  log(s,'complete',{id,serial:w.serial,rev:w.rev,stage:w.stage,layers:[...w.layers],nm:w.nm,registration:w.registration&&{...w.registration}});
  return true;
}
export function tick(s,dt){
  if(!(dt>0&&Number.isFinite(dt)))return;
  if(s.lab)lab.tick(s,dt);
  if(s.assembly)assembly.tick(s,dt);
  stepSignal(s.signal,dt);
  s.confirm=Math.max(0,s.confirm-dt);
  for(const id in s.tools){
    const t=s.tools[id];
    if(!t.running)continue;
    t.progress=Math.min(1,t.progress+dt/seconds[id]);
    if(t.progress>=1-1e-9)finish(s,id);
  }
}

// mV and mA. Bound each I–V point at the same compliance limit as the bench.
export function observe(w,m){
  const a=m.leftPad,b=m.rightPad;
  if(!w||w.stage!=='finished'||!m.leftTip||!m.rightTip)return null;
  const r=electrical(w.pattern,a,b);
  const point=v=>{
    if(r.ohms===null)return {mv:v,ma:0};
    const ma=bound(v/r.ohms,-10,10);
    return {mv:ma*r.ohms,ma};
  };
  return {...r,a,b,...point(m.bias),curve:[-100,-50,-10,0,10,50,100].map(v=>v?point(v):{mv:0,ma:0})};
}
function detector(s,id,dir,held){
  const m=s.meter,q=s.scope;
  if(id==='overlay'){q.overlay=!q.overlay;return ok(q.overlay?'Drawing overlay':'Surface only');}
  if(id==='focus'||id==='stage'){
    q[id]=turn(id==='focus'?[-2,-1,0,1,2]:[-1,0,1],q[id],dir);
    return ok(id+' · '+q[id]);
  }
  if(id==='measure'){
    const w=active(s,'05-02',held);
    if(!w)return no('Place the wafer under the objective');
    if(w.stage!=='finished')return no(w.stage==='blank'?'Blank control · no features':'Finish removing the resist first');
    if(q.focus!==0)return no('Bring the edges into focus');
    w.optical=inspect(w.pattern);
    const {dx,dy,width}=w.optical;
    return ok('Recorded · Δ '+dx+', '+dy+' µm · width '+(width??'—')+' µm');
  }
  const w=active(s,'05-07',held);
  if(id==='leftPad'||id==='rightPad'){
    if(m[id.replace('Pad','Tip')])return no('Lift this probe before translating');
    m[id]=(m[id]+2)%4;
    return ok('Pad '+(m[id]+1));
  }
  if(id==='leftTip'||id==='rightTip'){
    if(!w&&!m[id])return no('Seat a wafer first');
    m[id]=!m[id];return ok(m[id]?'Probe down':'Probe raised');
  }
  if(id==='bias'){
    m.bias=turn([-100,-50,-10,10,50,100],m.bias,dir);
    return ok(m.bias+' mV');
  }
  if(id==='sweep'){
    if(!w||!m.leftTip||!m.rightTip)return no('Seat wafer and lower both probes');
    if(w.stage!=='finished'&&w.stage!=='blank')return no('Complete pattern transfer before probing');
    w.test=observe(w,m)??{a:m.leftPad,b:m.rightPad,mv:m.bias,ma:0,ohms:null,sheet:null,status:'open',curve:[-100,-50,-10,0,10,50,100].map(mv=>({mv,ma:0}))};
    w.tests[w.test.a+'-'+w.test.b]=w.test;
    return ok('Sweep recorded · '+(w.test.ohms===null?'OPEN':w.test.ohms.toFixed(2)+' Ω · '+w.test.status));
  }
  return designAction(s,id,dir,held);
}
export function operate(s,control,step=1,held=[]){
  const [op,id]=control.split(':'),dir=step<0?-1:1;
  if(control!=='replace')s.confirm=0;
  if(s.lab&&lab.matches(control))return lab.operate(s,control,dir,held);
  if(s.assembly&&assembly.matches(control))return assembly.operate(s,control,dir,held);
  const prior=s.archive.length;
  let result;
  if(control.startsWith('ac-'))result=signalAction(s.signal,control.slice(3),dir);
  else if(control==='lift'||control==='etch'){
    s.route=control;result=ok(control==='lift'?'A · contact mask':'B · maskless writer');
  }else if(id&&Object.hasOwn(s.tools,id))result=processAction(s,id,op,dir,held);
  else result=detector(s,control,dir,held);
  if(result.ok){
    const target=id||(control==='measure'?'05-02':control==='sweep'?'05-07':null);
    const w=target&&active(s,target);
    const record={control,dir,route:s.route,serial:w?.serial,rev:w?.rev??s.revision};
    if(control==='replace')record.commit=s.archive.length!==prior;
    if(control==='measure')record.optical=w.optical;
    if(control==='sweep')record.test=w.test;
    log(s,'action',record);
  }
  return result;
}

// Discard cached readouts during restore. Replaying successful actions also
// reconstructs every intermediate revision and every archived pair of tests.
export function restartAssembly(s){lab.releaseBoard(s);assembly.restart(s,sample);}
const validRoute=id=>['lift','etch'].includes(id)||assembly.onRoute(id)||lab.onRoute(id);
// The event stream contains the pinned probe packet and all successful
// interactions. Captured microscopy planes, clips and measurement caches
// are regenerated by replay. Avoid multiplying a mask by every exposure
// and every copy of that exposure in the archive or interrupted jobs.
export function storageSnapshot(s){
  if(!s.lab?.probe&&!s.lab?.stowed?.length)return s;
  const state={imaging:{}};
  if(s.lab.probe)state.probe={serial:s.lab.probe.serial,key:s.lab.probe.key};
  for(const name of Object.keys(lab.domains)){
    const running={};
    for(const [k,t] of Object.entries(s.lab[name]?.running??{}))running[k]={progress:t.progress};
    state[name]={running};
  }
  const history=s.history.map(({reading,...event})=>event);
  return {version:s.version,route:s.route,locations:s.locations,history,
    signal:{phase:s.signal.phase,locations:s.signal.locations},tools:s.tools,
    assembly:{tools:s.assembly.tools},lab:state};
}
export function restore(raw){
  if(raw?.version!==1||!Array.isArray(raw.history)||!validRoute(raw.route))return null;
  const s=createBench();
  if(raw.assembly)assembly.initAssembly(s);
  if(raw.lab)lab.initLab(s);
  try{
    for(const e of raw.history){
      if(e.seq!==s.history.length+1)return null;
      if(e.kind==='signal-rack'){
        if(!connectSignal(s,e.signal))return null;
      }else if(e.kind==='handoff'){
        if(!s.lab||!registerProbe(s,e.packet,e).ok)return null;
      }else if(e.kind==='return-probe'){
        if(!s.lab||!returnProbe(s,e.serial).ok)return null;
      }else if(e.kind==='interface'){
        if(!s.lab||!lab.replay(s,e,place))return null;
      }else if(e.kind==='assembly'){
        if(e.op==='new')lab.releaseBoard(s);
        if(e.op==='seat'&&s.lab&&!lift(s,e.id).ok)return null;
        if(!s.assembly||!assembly.replay(s,e,sample))return null;
      }else if(e.kind==='place'){
        if(!place(s,e.id,e.slot).ok)return null;
      }else if(e.kind==='complete'){
        if(!Object.hasOwn(s.tools,e.id)||!finish(s,e.id))return null;
      }else if(e.kind==='action'){
        if(!validRoute(e.route))return null;
        s.route=e.route;
        if(e.control==='replace'&&!e.commit)s.confirm=0;
        if(!operate(s,e.control,e.dir).ok)return null;
      }else return null;
      const event=s.history.at(-1);
      if(e.seq!==event?.seq||event.serial!==e.serial||event.rev!==e.rev||event.commit!==e.commit||event.kind!==e.kind)return null;
    }
    if(s.lab&&!lab.recoverProgress(s,raw))return null;
    // Older saves lack homes for stations added later. Never trust supplied
    // frame buffers or material descriptions in place of the event stream.
    const introduced=k=>k==='rec-probe'&&!s.lab?.probe||(!raw.lab?.imaging&&lab.newItem(k))||
      (!raw.lab?.durability&&lab.reliabilityGroup(lab.owner(k)));
    if(Object.keys(s.locations).some(k=>s.locations[k]!==raw.locations[k]&&
        !(raw.locations[k]===undefined&&introduced(k))))return null;
    for(const [id,t] of Object.entries(s.assembly?.tools??{})){
      if(!t.running)continue;
      const progress=raw.assembly.tools[id].progress;
      if(!Number.isFinite(progress)||progress<0||progress>=1)return null;
      t.progress=progress;
    }
    for(const [id,t] of Object.entries(s.tools)){
      if(t.running){
        const p=raw.tools[id].progress;
        if(!Number.isFinite(p)||p<0||p>=1)return null;
        t.progress=p;
      }
    }
    if(['plugA','plugB'].some(k=>s.signal.locations[k]!==raw.signal.locations[k]))return null;
    if(!(raw.signal.phase>=0&&raw.signal.phase<1&&Number.isFinite(raw.signal.phase)))return null;
    s.signal.phase=raw.signal.phase;
    s.route=raw.route;s.confirm=0;
    return s;
  }catch{return null;}
}
export function deviceLoad(s,held=[]){
  const w=active(s,'shunt',held);
  if(!w?.pattern||w.stage!=='finished')return null;
  const {ohms}=electrical(w.pattern,0,1);
  return {id:w.id,tag:w.serial,revision:w.rev,ohms,device:true};
}
export function hint(s,station,held){
  if(station==='09-03'&&s.locations['rec-probe']==='09-03')
    return 'Dry series path '+s.lab.probe.channel+' · HI/LO on N1–N2 · next path N3–N4';
  if(station==='09-03'&&s.locations.board===lab.boardDock&&!held.includes('board'))return 'Board at Record · release the MEA clamp';
  if(s.route==='record'&&station==='10-11'&&s.locations.board==='09-03'&&!held.includes('board')&&s.locations['rec-ref']!==lab.boardDock)
    return 'Board at stop 9 · park leads before lifting';
  if(lab.onRoute(s.route)&&station!=='09-03')return lab.hint(s,station,held);
  if(assembly.onRoute(s.route)||lab.onRoute(s.route))return assembly.hint(s,station,held);
  if(station==='16-13'||station.startsWith('09-')){
    if(held.some(id=>s.wafers[id]))return 'Seat the device beneath the scope · P1–P2';
    const ports=['plugA','plugB'].filter(k=>!held.includes(k)).map(k=>s.signal.locations[k]);
    if(!ports.includes('out1'))return 'Take a plug from the rack to OUT 1';
    if(!ports.includes('ch1'))return 'Seat the other end in CH 1';
    if(!s.signal.output)return 'Enable output on the generator';
    return deviceLoad(s,held)?'Lift device to compare the unloaded trace':'Bring A or B from the desk to P1–P2';
  }
  const id=activeId(s),w=s.wafers[id],here=active(s,station,held),t=s.tools[station];
  if(station==='01-01'){
    if(!s.revision)return 'Set the drawing dials · press REVIEW';
    if(s.revision!==s.issue)return s.locations.mask==='frame'?'Return the photomask to the printer':'Press ISSUE to print and send R'+s.revision;
    if(held.includes('mask'))return 'Carry mask to stop 3 · seat in the upper frame';
    if(held.includes(id))return 'Next · '+(labels[nextStation(w)]??'Inspect or probe');
    if(w.test&&s.locations[id]===nest[id])return id==='a'?'Select ETCH for run B or advance to the signal bench':'Compare the side displays · next for signal bench';
    if(id==='a'&&s.locations.mask==='printer'&&!w.pass)return 'Take mask to stop 3 · carry A in the other hand or return';
    return s.locations[id]===nest[id]?'Pick up '+w.serial+' and advance':w.serial+' · '+labels[s.locations[id]];
  }
  if(optical(station))return here?(here.optical?'Move to probes for a separate test':'Focus the image · record the overlay'):'Seat wafer under the objective';
  if(meter(station))return here?(here.test?'Raise both tips before moving':'Lower both tips · sweep to record'):'Place wafer below the two tips';
  if(station==='02-01'&&s.locations.mask!=='frame')return 'Fit mask from design desk in frame';
  if(!here)return 'Load '+w.serial+' · '+(labels[nextStation(w)]??'ready to inspect');
  if(t.running)return labels[station]+' · '+Math.round(100*t.progress)+'%';
  if(nextStation(here)!==station)return t.open?'Lift '+here.serial+' · '+(labels[nextStation(here)]??'inspect next'):'Open the loader and retrieve '+here.serial;
  return t.open?'Close the loader':aligns(station)?'Align marks and run · zero cancels the shift':'Start the cycle';
}

// Print the actual locations, even when the part is on the other route.
export function inventory(s,held){
  if(lab.onRoute(s.route))return lab.inventory(s,held);
  if(assembly.onRoute(s.route))return assembly.inventory(s,held);
  return ['a','b','mask'].map(id=>{
    const k=home(s,id);
    const loc=held.includes(id)?'HAND':k===nest[id]?'DESK':k==='frame'?'02-01':k==='shunt'?'09-05':k;
    return (id==='mask'?'MASK':id.toUpperCase())+' '+loc;
  }).join('   /   ');
}
