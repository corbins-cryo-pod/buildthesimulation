// The same carrier, inputs and readout are used by direct XR contact, mouse
// and the downloadable record. Keep identity omissions separate from damage.
import {paths} from './probe-checks.js';
import * as reticle from './physics-64d.js';
import * as silicon from './physics-silicon.js';
import * as films from './physics-films.js';
import * as peripheral from './physics-peripheral.js';
import {network,readout,electrical,loadDefaults,terminal} from './physics-ac.js';

const families={'01':silicon,'02':silicon,'03':reticle,'04':films,'05':peripheral,
 '06':peripheral,'07':peripheral,'09':silicon,'10':films,'11':films,'12':peripheral,
 '13':silicon,'15':films,'16':silicon,'17':films};
const cache=new WeakMap();
export function setup(line){
 if(!cache.has(line)){
   const layout=paths(line),knobs=families[line.id].controls(line);
   cache.set(line,{knobs,layout,n:layout.length,models:new Map()});
 }
 return cache.get(line);
}
const steps=[1,10,100,1000],freqs=[10,30,100,300,1000,3000,10000,30000,100000],loads=[100,1000,1,10];
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const inside=(x,n)=>integer(x,0,n-1);
const wrap=(n,max)=>(n%max+max)%max;
const result=(ok,message)=>({ok,message});
const first=line=>line.id==='03'?32:1;
export function blank(line){
 return {values:{},targets:{},channel:first(line),knob:0,page:0,step:0,freq:4,load:0,down:false,tests:[]};
}
export function station(line,s){
 const k=setup(line).knobs.findIndex(x=>x.stage===s.index+1);
 if(k>=0)s.physics.knob=k;
 s.physics.page=0;s.physics.step=0;
}
export function inputs(line,s,standard=false){
 const a=s.physics,p={face:s.face,bank:s.bank,targets:{}};
 for(const k of setup(line).knobs){
   p[k.key]=standard?k.nominal:a.values[k.key]??k.nominal;
   if(k.local)p.targets[k.key]=!standard&&a.targets[k.key]||first(line);
 }
 return p;
}
// Prior cuff saves assigned the drive coating at 6 and site coating at 9.
// Validate filed inputs in their original order. All new operations follow
// the source sequence, without changing previously filed experiments.
function filingStage(line,s,k){
 if(line.id==='05'&&s?.history[5]?.title==='Actuator film'&&s.history[s.index]&&s.history[s.index].channel===undefined){
   if(k.key==='drive')return 6;
   if(k.key==='coverage')return 9;
 }
 return k.stage;
}
function check(line,data,stage=line.total,s){
 if(!data||typeof data.values!=='object'||!data.values||Array.isArray(data.values)||
   typeof data.targets!=='object'||!data.targets||Array.isArray(data.targets))return false;
 const {knobs,n}=setup(line);
 for(const [name,value] of Object.entries(data.values)){
   const k=knobs.find(x=>x.key===name&&filingStage(line,s,x)<=stage);
   if(!k||!Number.isFinite(value)||value<k.min||value>k.max||value===k.nominal||
     Math.abs((value-k.min)/k.step-Math.round((value-k.min)/k.step))>1e-6||
     (k.local&&!integer(data.targets[name],1,n)))return false;
 }
 return Object.keys(data.targets).every(name=>Object.hasOwn(data.values,name)&&knobs.find(k=>k.key===name)?.local);
}
function validTest(line,t){
 return t&&integer(t.channel,1,setup(line).n)&&inside(t.freq,freqs.length)&&inside(t.load,loads.length);
}
export function intact(line,r){
 // Old v1 sessions have no physical measurements. They migrate at nominal
 // settings with their original records still identifiable in the export.
 const a=r.physics,{knobs}=setup(line);
 let recorded=false;
 for(const rec of r.history){
   if(rec.fabrication===undefined){if(recorded)return false;continue;}
   recorded=true;
   const at={history:r.history,index:rec.ordinal-1,physics:rec.fabrication};
   if(!check(line,rec.fabrication,rec.ordinal,at))return false;
   if(JSON.stringify(committed(line,at))!==JSON.stringify(rec.fabrication))return false;
 }
 if(a===undefined)return !recorded;
 if(a?.wear!==undefined&&(r.history.length!==line.total||!validWear(line,r.serial,a.wear)))return false;
 if(!check(line,a)||!validTest(line,a)||!inside(a.knob,knobs.length)||!inside(a.page,6)||!inside(a.step,steps.length)||
   typeof a.down!=='boolean'||a.down&&(!r.locked||r.running)||!Array.isArray(a.tests)||a.tests.length>20||
   !inside(a.recall??0,Math.max(1,a.tests.length)))return false;
 if(r.history.length>r.index&&recorded&&JSON.stringify(committed(line,r))!==JSON.stringify(r.history.at(-1).fabrication))return false;
 return a.tests.every(t=>validTest(line,t)&&check(line,t)&&integer(t.stage,1,r.index+1)&&
   (t.wear===undefined||t.stage===line.total&&a.wear&&validWear(line,r.serial,t.wear)&&t.wear.revision<=a.wear.revision)&&
   (t.face==='top'||line.id==='03'&&t.face==='bottom')&&(t.bank===0||['02','09'].includes(line.id)&&t.bank===1));
}
export function forecast(line,s,standard=false){
 const p=inputs(line,s,standard),wear=standard?null:s.physics.wear;
 const key=JSON.stringify([p,wear]);
 const {models,layout}=setup(line);
 if(!models.has(key)){
   const body=simulate(line,p,line.id==='03'?paths(line,s.face):layout,wear);
   const net=network(body.channels);
   const alerts=body.channels.filter(c=>c.open||c.flags.length||net.adj[c.channel-1].length).length;
   if(models.size>=3)models.delete(models.keys().next().value);
   models.set(key,{...body,p,net,alerts});
 }
 return models.get(key);
}
export function setting(line,s){
 const a=s.physics,{n,knobs}=setup(line),k=knobs[a.knob],val=a.values[k.key]??k.nominal;
 return {k,val,n,amount:steps[a.step],hz:freqs[a.freq],inputMeg:loads[a.load],at:a.targets[k.key]??a.channel};
}
function sample(model,a){
 const c=model.channels[a.channel-1],key=[a.channel,a.freq,a.load].join('/');
 if(model.lastKey!==key){
   model.last=readout(model.net,a.channel,freqs[a.freq],{inputMeg:loads[a.load]});
   model.lastKey=key;
 }
 return {c,ac:model.last};
}
export function view(line,s){
 const model=forecast(line,s),standard=forecast(line,s,true);
 return {model,standard,...sample(model,s.physics),ref:sample(standard,s.physics),...setting(line,s)};
}
export function committed(line,s){
 // Only commit changes through this operation. A later trim on an earlier
 // layer is a simulated revision. No previous operation is ever rewritten.
 const a=s.physics,values={},targets={},rework=[];
 const prior=s.history[s.index-1]?.fabrication;
 for(const k of setup(line).knobs){
   const {key,local}=k,stage=filingStage(line,s,k);
   if(stage>s.index+1)continue;
   if(Object.hasOwn(a.values,key)){
     values[key]=a.values[key];
     if(local)targets[key]=a.targets[key];
   }
   if(stage<=s.index&&(prior?.values[key]!==values[key]||prior?.targets[key]!==targets[key]))rework.push(key);
 }
 return {values,targets,rework};
}
export function hold(line,s){
 return forecast(line,s).holds.find(x=>x.stage<=s.index+1)?.message;
}
export function actuate(line,s,key,dir,held){
 const a=s.physics,sign=Math.sign(dir)||1;
 if(a.down&&!['scope','channel','stride','frequency','inputLoad','contactTest','param'].includes(key))return result(false,'Raise TEST before moving the fixture');
 if(!['scope','param','trim','minus','channel','stride','frequency','inputLoad','contactTest','normal'].includes(key))return;
 if(s.running||held.length)return result(false,'Park the tray and stop motion first');
 if(key==='scope'){
   a.page=wrap(a.page+sign,6);
   return result(true,['Work order','Process forecast','Response comparison','Inspection map','Parameter sweep','Saved trials'][a.page]);
 }
 const {knobs,n}=setup(line),{k,val,amount}=setting(line,s);
 if(key==='contactTest'){
   if(!s.locked)return result(false,'Lock the carrier on the right chuck first');
   a.down=!a.down;
   if(a.down){a.page=2;return result(true,'Fixture engaged · scan channels');}
   const {channel,freq,load,values,targets}=a;
   a.recall=0;
   a.tests.push({stage:s.index+1,face:s.face,bank:s.bank,channel,freq,load,values:{...values},targets:{...targets},...(a.wear?{wear:a.wear}:{})});
   if(a.tests.length>20)a.tests.shift();
   return result(true,'Test captured · contact lifted');
 }
 if(a.page===5&&key==='channel'){
   if(!a.tests.length)return result(false,'Lower then lift TEST to save a trial');
   a.recall=wrap((a.recall??0)+sign,a.tests.length);
   return result(true,'Saved trial '+(a.tests.length-a.recall));
 }
 if(key==='channel'){
   a.channel=wrap(a.channel-1+amount*sign,n)+1;
   a.page||=3;return result(true,'Path '+a.channel+' / '+n);
 }
 if(key==='stride'){
   a.step=wrap(a.step+sign,steps.length);a.page||=1;return result(true,'Channel and trim ×'+steps[a.step]);
 }
 if(key==='frequency'||key==='inputLoad'){
   if(!electrical(forecast(line,s).channels[a.channel-1])){a.page=2;return result(false,'No electrode sweep on this path');}
   if(key==='frequency')a.freq=wrap(a.freq+sign,freqs.length);
   else a.load=wrap(a.load+sign,loads.length);
   a.page=2;return result(true,freqs[a.freq]+' Hz · '+loads[a.load]+' MΩ');
 }
 if(key==='param'){
   a.knob=wrap(a.knob+sign,knobs.length);a.page=1;return result(true,knobs[a.knob].label);
 }
 if(!s.locked||s.history.length>s.index)return result(false,'Trim requires an unfiled, clamped carrier');
 if(a.page===5)a.page=1;
 const v=key==='normal'?k.nominal:Math.max(k.min,Math.min(k.max,
     Number((val+(key==='minus'?-1:sign)*amount*k.step).toFixed(9))));
 if(v===k.nominal){delete a.values[k.key];delete a.targets[k.key];}
 else{a.values[k.key]=v;if(k.local)a.targets[k.key]=a.channel;}
 a.page||=1;
 return result(true,k.label+' · '+v+' '+k.unit+(k.local?' at ID '+a.channel:''));
}
export function report(line,s,full=false){
 const {model,standard,ac,c,ref,hz,inputMeg}=view(line,s);
 const tests=s.physics.tests.map(t=>{
   const test=forecast(line,{physics:t,bank:t.bank,face:t.face});
   return {...t,hz:freqs[t.freq],inputMeg:loads[t.load],...sample(test,t)};
 });
 return {
  revision:2,captureBasis:'Saved settings are evaluated using the current solver revision.',scope:'Reduced-order endpoint sensitivity at the indicated settings. Earlier stops project unmade layers. No calibrated yield or clinical prediction.',
  basis:s.history.length===line.total&&s.history.at(-1)?.fabrication?'Final model':'Forecast including defaults and planned adjustments',
  ...(s.physics.wear?{wear:s.physics.wear}:{}),
  controls:setup(line).knobs,inputs:model.p,metrics:model.metrics,assumptions:model.assumptions,holds:model.holds,
  fixture:{...loadDefaults,inputMeg,hz,sourceUvRms:100,noiseBandHz:[300,7000]},
  ...(full?{
    parameterSweep:sweep(line,s),changeHistory:effects(line,s),
    readings:model.channels.map(row=>({channel:row.channel,
     reference:terminal(standard.net,row.channel,hz,inputMeg),
     tray:terminal(model.net,row.channel,hz,inputMeg)}))
  }:{}),
  paths:model.channels,bridges:model.net.edges,selected:{c,ac},nominal:{...ref,metrics:standard.metrics},
  captures:tests,rework:committed(line,s).rework
 };
}

// One-factor sweep. Sample valid detents plus the actual setting, reference
// and immediate neighbors. Local experiments stay on the original target.
export function sweep(line,s){
 const a=s.physics,{k,val,hz,inputMeg,at}=setting(line,s),span=k.max-k.min;
 const values=new Set([k.min,k.max,k.nominal,val]);
 const rounded=v=>Math.min(k.max,Math.max(k.min,Number(v.toFixed(9))));
 for(let i=1;i<12;i++)values.add(rounded(k.min+k.step*Math.round(span*i/(12*k.step))));
 for(const d of [-1,1])values.add(rounded(val+d*k.step));
 const input=inputs(line,s);
 if(k.local)input.targets[k.key]=at;
 const ids=line.id==='03'?paths(line,s.face):setup(line).layout;
 const points=[...values].sort((x,y)=>x-y).map(value=>{
   const b=simulate(line,{...input,[k.key]:value},ids,a.wear);
   const c=b.channels[a.channel-1],net=network(b.channels),pt=terminal(net,c.channel,hz,inputMeg);
   const flagged=b.channels.filter(r=>r.open||r.flags.length||net.adj[r.channel-1].length).length;
   const metrics={};
   if(pt){
     metrics['Signal · µV']=100*pt.gain;
     metrics['Pickup · %']=pt.coupling*100;
     metrics['|Z| · kΩ']=pt.impedanceOhm==null?null:pt.impedanceOhm/1000;
   }
   if(c.seriesOhm>0||c.open)metrics['Series · Ω']=c.open?null:c.seriesOhm;
   for(const [name,x] of Object.entries(c.detail||{}))if(typeof x==='number')metrics[name]=x;
   if(c.parasiticPf!=null)metrics['Shunt · pF']=c.parasiticPf;
   if(c.kind==='wire')metrics['Leak · µS']=c.leakOhm?1e6/c.leakOhm:0;
   if(line.id==='05'){
     const r=b.channels.at(-1).detail.freeRadiusMm;
     metrics['Free radius · mm']=r;
     metrics['Radial clearance · mm']=r==null?null:r-(k.key==='mandrel'?value:input.mandrel)/2;
   }
   if(line.id==='02')metrics['Mean bank · µV']=b.channels.reduce((y,r)=>y+r.detail.responseUv,0)/384;
   if(line.id==='06'){
     const d=k.key==='diameter'?value:input.diameter;
     const slack=k.key==='slack'?value:input.slack;
     metrics['Wire reserve · mm']=Math.hypot(6*Math.PI,20)*(1+slack/100)-Math.hypot(Math.PI*d*1.5,20);
   }
   metrics['Flagged paths']=flagged;
   metrics['Transfer holds']=b.holds.length;
   return {value,metrics,flagged,holds:b.holds.length,open:!!c.open,flags:c.flags};
 });
 const keys=new Set(points.flatMap(o=>Object.keys(o.metrics)));
 const reports=[];
 for(const key of keys){
   const vec=points.map(o=>o.metrics[key]??null);
   const finite=vec.filter(Number.isFinite);
   if(!finite.length)continue;
   const low=Math.min(...finite),high=Math.max(...finite);
   if(high-low>1e-7*Math.max(1,Math.abs(high))||finite.length<vec.length)
     reports.push({name:key,low,high,vec});
 }
 return {control:k.key,channel:a.channel,target:k.local?at:null,points,reports};
}

// Reproduce a capture and retest today's projection with the exact same
// address, bank, orientation and fixture. Browsing never moves a local fault.
export function recalled(line,s){
 const a=s.physics,index=a.tests.length-1-(a.recall??0);
 const t=a.tests[index];
 if(!t)return null;
 const recorded=forecast(line,{physics:t,bank:t.bank,face:t.face});
 const latest=forecast(line,{physics:a,bank:t.bank,face:t.face});
 const delta=setup(line).knobs.filter(k=>recorded.p[k.key]!==latest.p[k.key]||
   k.local&&recorded.p.targets[k.key]!==latest.p.targets[k.key]).map(k=>k.label);
 if((a.wear?.revision??0)!==(t.wear?.revision??0))delta.push('Durability');
 return {index:index+1,stage:t.stage,channel:t.channel,hz:freqs[t.freq],inputMeg:loads[t.load],
    face:t.face,bank:t.bank,prior:sample(recorded,t),current:sample(latest,t),delta};
}

// Counterfactual replay of filed settings. Hold the test address and load
// constant across the entire build. No new measurement or change to a tray.
// A group of simultaneous edits is one comparison, never independent causes.
export function effects(line,s){
 const a=s.physics,{knobs}=setup(line);
 const {channel,freq,load}=a;
 function endpoint(data){
   const model=forecast(line,{face:s.face,bank:s.bank,physics:data});
   const {c,ac}=sample(model,a);
   return {flagged:model.alerts,open:!!c.open,flags:c.flags,bridges:model.net.adj[channel-1].map(x=>x[0]),
     dryOhm:c.open?null:c.seriesOhm??null,detail:c.detail,
     response:ac?{impedanceOhm:ac.point.impedanceOhm,signalUv:ac.transferUv,noiseUv:ac.totalUv,
       pickup:ac.point.coupling,phaseDeg:ac.point.phaseDeg}:null};
 }
 let prior={values:{},targets:{}},last=endpoint(prior);
 const initial=last,events=[],unknown=[];
 for(const record of s.history){
   const data=record.fabrication;
   if(!data){unknown.push(record.ordinal);continue;}
   const edits=[];
   for(const k of knobs){
     const key=k.key;
     const from=prior.values[key]??k.nominal,to=data.values[key]??k.nominal;
     const was=prior.targets[key]??null,at=data.targets[key]??null;
     if(from!==to||was!==at)edits.push({key,label:k.label,unit:k.unit,from,to,was,at});
   }
   if(edits.length){
     const after=endpoint(data);
     events.push({stage:record.ordinal,title:record.title,edits,before:last,after});
     last=after;
   }
   prior=data;
 }
 return {channel,face:s.face,bank:s.bank,hz:freqs[freq],inputMeg:loads[load],initial,events,unknown,
   scope:'Endpoint forecasts from filed edits at one common test setting. Unfiled layers and unknown legacy inputs use defaults. Simultaneous changes are grouped.'};
}

// Apply accumulated contact damage to newly evaluated source rows *before*
// the AC solve. No change to permanent process settings, pre-wear snapshots,
// or the unworn reference. The extra series element sits beyond all die-side shunts.
function simulate(line,p,layout,wear){
 const body=families[line.id].simulate(line,p,layout);
 if(!wear?.contacts.length)return body;
 const {channels,metrics}=body;
 for(const {id,addedOhm,open} of wear.contacts){
   const c=channels[id-1];
   if(!electrical(c)||(!open&&!addedOhm))continue;
   c.terminalWear={addedOhm,open,originalOpen:!!c.open,originalOhm:c.seriesOhm};
   c.detail={...c.detail,wearOhm:addedOhm,fracture:+open};
   c.seriesOhm+=addedOhm;
   c.open=!!(c.open||open);
   c.flags.push(open?'Fatigue fracture':'Contact wear');
   delete c.noiseReference;
 }
 if(line.id==='03'){
   const intact=channels.filter(c=>!c.open).map(c=>c.seriesOhm);
   const range=intact.length?Math.round(Math.min(...intact))+'–'+Math.round(Math.max(...intact))+' Ω':'All paths open';
   metrics.find(([label])=>label==='Trace + joint')[1]=range;
   metrics.find(([label])=>label==='Dry opens')[1]=String(channels.length-intact.length);
 }
 body.assumptions.push('Durability changes the path series resistance and can interrupt continuity. Interface chemistry and parasitic branches retain the fabricated values.');
 metrics.push(['Wear revision',String(wear.revision)]);
 return body;
}

export function validWear(line,serial,w){
  if(!w||w.serial!==serial||w.key!==line.key||!Number.isSafeInteger(w.revision)||w.revision<1||
     !Array.isArray(w.contacts)||!w.contacts.length||w.contacts.length>setup(line).n)return false;
  const ids=new Set();
  const {layout}=setup(line);
  // Only metal traces with a linked conductor cross-section can be stressed.
  if(!['03','04','05','07','10','11'].includes(line.id)&&line.branch!=='passive')return false;
  for(const x of w.contacts){
    if(!x||!integer(x.id,1,setup(line).n)||ids.has(x.id)||!Number.isFinite(x.addedOhm)||
       x.addedOhm<0||x.addedOhm>1e12||typeof x.open!=='boolean')return false;
    if(['reference','actuator','grouped return'].includes(layout[x.id-1].net))return false;
    ids.add(x.id);
  }
  return true;
}
