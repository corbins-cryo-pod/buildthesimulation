// 16-11 sample handler, 03-03 synthetic witness, 05-01 stylus and 05-06 four tips.
// All dimensions in the detector math are SI, except named display units.
// The accelerated virtual source is a linear reference fixture. These constants
// are neither process settings nor a calibration of any manufacturer's tool.
export const filmIds=Object.freeze(['reference','blank']);
export const filmSlots=Object.freeze(['rackA','rackB','chamber','stylus','probe','shunt']);
const tags={reference:'REF',blank:'C–01'};
const stations={chamber:'deposition',stylus:'scan',probe:'probe'};
const names={rackA:'rack A',rackB:'rack B',chamber:'chamber',stylus:'stylus stage',probe:'probe stage',shunt:'CH 1 strip fixture'};
const spans={edge:[.12,.52],bare:[.055,.275],film:[.52,.92]};
const times=[10,20,30,40], currents=[1,5,10];
const rate=10, rho=1e-7, edge=.32, maxNm=1000;
const traceIntervals=200, ticksPerSec=600, scanTicks=4*ticksPerSec;
const ok=message=>({ok:true,message}), no=message=>({ok:false,message});
const next=(array,old,value)=>value===undefined||value===null?array[(array.indexOf(old)+1)%array.length]:value;
const toggle=(old,value)=>typeof value==='boolean'?value:!old;

function coupon(id){
  return {id,tag:tags[id],diameterMm:100,angle:0,nm:id==='reference'?100:0,
    rho,revision:0,lastScan:null,lastProbe:null};
}
function clearTrace(scan){
  Object.assign(scan,{id:null,revision:null,running:false,ticks:0,progress:0,
    x:scan.reverse?1:0,trace:[],heightNm:null});
}
export function createFilm(){
  const scan={open:true,position:'edge',reverse:false};
  clearTrace(scan);
  return {
    version:1,remainder:0,seq:0,history:[],
    locations:{reference:'rackA',blank:'rackB'},
    coupons:{reference:coupon('reference'),blank:coupon('blank')},
    deposition:{open:true,running:false,seconds:10,rate,shutter:false,angle:0,ticks:0,progress:0},
    scan,probe:{open:true,down:false,lifted:false,polarity:1,currentMa:1}
  };
}
function record(s,kind,id,details){
  const c=s.coupons[id];
  s.history.push({seq:++s.seq,kind,id,tag:c.tag,revision:c.revision,...details});
  if(s.history.length>96)s.history.shift();
}

// A grip reserves a committed slot. Abandoning the grip restores that seat
// without a second transfer or a transient unowned object in the save file.
export function atFilm(s,slot,held=[]){
  return filmIds.find(id=>s.locations[id]===slot&&!held.includes(id))??null;
}
function reachable(s,slot){
  if(!filmSlots.includes(slot))return no('Use a keyed 100 mm seat');
  const station=s[stations[slot]];
  if(!station)return ok('Rack clear');
  if(station.running)return no(slot==='chamber'?'Chamber busy':'Scan in progress');
  if(station.down)return no('Raise the four tips');
  if(!station.open)return no(slot==='chamber'?'Open the chamber':slot==='stylus'?'Lift the hood':'Lift the shield');
  return ok('Stage clear');
}
export function canLiftFilm(s,id,held=[]){
  if(!filmIds.includes(id))return no('Choose a carrier');
  if(held.includes(id))return no('Already in hand');
  return reachable(s,s.locations[id]);
}
export function canSeatFilm(s,id,slot){
  // slot reservation also blocks a second controller swapping into the
  // first hand's return position before the first move has committed.
  const source=canLiftFilm(s,id);
  if(!source.ok)return source;
  const dest=reachable(s,slot);
  if(!dest.ok)return dest;
  const occupant=atFilm(s,slot);
  if(occupant&&occupant!==id)return no('Reserved for '+tags[occupant]);
  if(id==='reference'&&slot==='chamber')return no('REF is protected · coat C–01');
  return ok(tags[id]+' seated · '+names[slot]);
}
export function seatFilm(s,id,slot){
  const result=canSeatFilm(s,id,slot);
  if(!result.ok||s.locations[id]===slot)return result;
  const from=s.locations[id];
  if(from==='stylus'||slot==='stylus')clearTrace(s.scan);
  if(from==='chamber'||slot==='chamber')resetRun(s.deposition);
  s.locations[id]=slot;
  s.coupons[id].angle=0; // D-flat keys the holder into the same local frame.
  record(s,'move',id,{from,to:slot});
  return result;
}

// Binary mask in the 100 mm carrier. Match fabrication.js's edge exclusion,
// flat and 18 mm step datum. The stylus traverses the interior at z = 0.5.
export function surfaceNm(c,x,z=.5){
  if(!c||!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x-.5,z-.5)>.5||z>.95)return null;
  // The witness mask isolates a 20 × 2 mm resistor on the lower half.
  const u=Math.abs(x-.5),v=Math.abs(z-.62);
  if(u<.11&&v<.02&&(u>.1||v>.01))return 0;
  return x>=edge&&z<=.92&&Math.hypot(x-.5,z-.5)<=.475?c.nm:0;
}
export function scanX(s){
  const [lo,hi]=spans[s.scan.position];
  return lo+(hi-lo)*s.scan.x;
}
// Exact rigid spherical envelope of a 1 µm-radius tip passing over a step.
// The display samples sparsely compared with the microscopic tip radius.
export function stylusNm(c,x){
  const surface=surfaceNm(c,x);
  if(surface===null)return null;
  const radiusNm=1000, distanceNm=Math.max(edge-x,x-.975)*c.diameterMm*1e6;
  if(distanceNm<=0||distanceNm>=radiusNm)return surface;
  return Math.max(surface,c.nm+Math.sqrt(radiusNm**2-distanceNm**2)-radiusNm);
}
function plateauStep(trace){
  const n=20;
  let delta=0;
  for(let i=0;i<n;i++)delta+=trace[trace.length-i-1]-trace[i];
  return Math.abs(delta/n);
}
function sampleTrace(c,a){
  const [lo,hi]=spans[a.position];
  const count=1+Math.floor(a.ticks*traceIntervals/scanTicks);
  while(a.trace.length<count){
    const i=a.trace.length;
    const x=(a.reverse?traceIntervals-i:i)/traceIntervals;
    a.trace.push(stylusNm(c,lo+(hi-lo)*x));
  }
}

// Forward voltage from the two logarithmic 2-D current-source potentials.
// The inner pair senses their difference. Equal 1 mm pitch, uniform local
// infinite sheet, negligible sense current, no finite-edge correction.
const tipsM=[.0165,.0175,.0185,.0195];
export function probeReading(s,held=[]){
  const id=atFilm(s,'probe',held),p=s.probe;
  const missing=message=>({ok:false,id,message,voltageMv:null,sheetOhms:null,currentMa:0});
  if(!id)return missing('Seat a coupon');
  if(!p.down)return missing('Lower the four tips');
  const c=s.coupons[id];
  const thickness=tipsM.map(m=>surfaceNm(c,.5+m/(c.diameterMm*.001)));
  if(!thickness[0])return missing('Open · no film');
  if(thickness.some(h=>h!==thickness[0]))return missing('Outside uniform field');
  const [source,left,right,sink]=tipsM;
  const currentMa=p.polarity*p.currentMa;
  // Breaking the inner sense contact invalidates V without interrupting the
  // ideal source through the two outer contacts.
  if(p.lifted)return {...missing('V+ open · restore contact'),currentMa};
  const conductivity=1/c.rho;
  const coeff=(currentMa*.001)/(2*Math.PI*conductivity*thickness[0]*1e-9);
  const potential=x=>coeff*Math.log(Math.abs((x-sink)/(x-source)));
  const voltageMv=1000*(potential(left)-potential(right));
  const sheetOhms=(Math.PI/Math.LN2)*(voltageMv/currentMa);
  return {ok:true,id,message:'Live',voltageMv,currentMa,sheetOhms};
}
function logProbe(s,held){
  const r=probeReading(s,held);
  if(!r.id)return;
  const c=s.coupons[r.id];
  if(r.ok){
    c.lastProbe={revision:c.revision,voltageMv:r.voltageMv,sheetOhms:r.sheetOhms,currentMa:r.currentMa};
    record(s,'probe',r.id,c.lastProbe);
  }else record(s,'open',r.id,{});
}

function resetRun(d){
  Object.assign(d,{running:false,shutter:false,angle:0,ticks:0,progress:0});
}
function runLength(d){return d.seconds*ticksPerSec/5;}
function door(s,key,value,held){
  const slot={door:'chamber',hood:'stylus',shield:'probe'}[key];
  const part=s[stations[slot]];
  if(part.running||part.down)return no(part.down?'Raise the four tips':'Cycle in progress');
  const open=toggle(part.open,value);
  if(!open&&held.some(id=>s.locations[id]===slot))return no('Seat the carrier before closing');
  part.open=open;
  return ok(({door:'Chamber',hood:'Hood',shield:'Shield'})[key]+(open?' open':' closed'));
}
export function filmAction(s,action,value,held=[]){
  const {deposition:d,scan:a,probe:p}=s;
  if(['door','hood','shield'].includes(action))return door(s,action,value,held);
  if(action==='duration'){
    if(d.running)return no('Chamber busy');
    const seconds=next(times,d.seconds,value);
    if(!times.includes(seconds))return no('Select a marked duration');
    resetRun(d);d.seconds=seconds;
    return ok(seconds+' s · simulated time');
  }
  if(action==='deposit'){
    if(d.running)return no('Chamber busy');
    if(d.open)return no('Close the chamber');
    if(atFilm(s,'chamber',held)!=='blank')return no('Seat C–01 in the chamber');
    if(d.rate!==rate)return no('Missing rate calibration');
    if(s.coupons.blank.nm+d.seconds*d.rate>maxNm)return no('1 µm range exceeded · start a new run');
    resetRun(d);d.shutter=d.running=true;
    record(s,'start','blank',{seconds:d.seconds});
    return ok('Shutter open · 5× clock');
  }
  if(action==='abort'){
    if(!d.running)return no('Chamber idle');
    record(s,'abort','blank',{seconds:d.seconds,progress:d.progress});
    resetRun(d);
    return ok('Aborted · original film preserved');
  }
  if(action==='position'||action==='reverse'){
    if(a.running)return no('Stop the scan first');
    if(action==='position'){
      const target=next(Object.keys(spans),a.position,value);
      if(!Object.keys(spans).includes(target))return no('Use a marked position');
      a.position=target;
    }else a.reverse=toggle(a.reverse,value);
    clearTrace(a);
    return ok(a.position.toUpperCase()+' · '+(a.reverse?'reverse':'forward'));
  }
  if(action==='scan'){
    if(a.running){
      record(s,'stop',a.id,{});clearTrace(a);
      return ok('Scan stopped');
    }
    const id=atFilm(s,'stylus',held);
    if(!id)return no('Seat a coupon under the stylus');
    clearTrace(a);
    a.id=id;a.revision=s.coupons[id].revision;a.running=true;
    sampleTrace(s.coupons[id],a);
    return ok('Stylus scanning');
  }
  if(action==='tips'){
    if(!p.down&&!atFilm(s,'probe',held))return no('Seat a coupon below the tips');
    p.down=toggle(p.down,value);p.lifted=false;
    if(p.down)logProbe(s,held);
    return ok(p.down?'Tips lowered':'Tips raised');
  }
  if(action==='contact'){
    if(!p.down)return no('Lower the four tips');
    p.lifted=toggle(p.lifted,value);logProbe(s,held);
    return ok(p.lifted?'One contact open':'Four tips down');
  }
  if(action==='polarity'||action==='current'){
    if(action==='polarity')p.polarity=-p.polarity;
    else{
      const current=next(currents,p.currentMa,value);
      if(!currents.includes(current))return no('Choose a marked current');
      p.currentMa=current;
    }
    if(p.down)logProbe(s,held);
    return ok((p.polarity>0?'+':'−')+p.currentMa+' mA');
  }
  return no('Unknown instrument control');
}

// The shutter stages a new revision. Only a complete revolution sequence
// commits material. Abort is a simulation rollback, not a real process.
function advanceRun(s,ticks){
  const d=s.deposition,length=runLength(d);
  d.ticks=Math.min(length,d.ticks+ticks);
  d.progress=d.ticks/length;
  d.angle=2*Math.PI*((d.ticks%(2*ticksPerSec))/(2*ticksPerSec));
  if(d.ticks!==length)return;
  d.shutter=d.running=false;
  const c=s.coupons.blank;
  c.nm+=d.seconds*d.rate;c.revision++;
  c.lastProbe=c.lastScan=null;
  record(s,'deposit','blank',{seconds:d.seconds,rate:d.rate,nm:c.nm});
}
function advanceScan(s,ticks){
  const a=s.scan,c=s.coupons[a.id];
  a.ticks=Math.min(scanTicks,a.ticks+ticks);
  a.progress=a.ticks/scanTicks;
  a.x=a.reverse?1-a.progress:a.progress;
  sampleTrace(c,a);
  if(a.ticks!==scanTicks)return;
  a.running=false;a.heightNm=plateauStep(a.trace);
  c.lastScan={revision:c.revision,heightNm:a.heightNm,position:a.position,reverse:a.reverse};
  record(s,'scan',a.id,c.lastScan);
}
export function stepFilm(s,dtSeconds,held=[]){
  if(!Number.isFinite(dtSeconds)||dtSeconds<=0)return;
  const time=s.remainder+Math.min(60,dtSeconds)*ticksPerSec;
  const ticks=Math.floor(time+1e-9);
  s.remainder=time-ticks<1e-9?0:time-ticks;
  const d=s.deposition,a=s.scan;
  if(d.running&&(d.open||atFilm(s,'chamber',held)!=='blank'||d.rate!==rate))filmAction(s,'abort');
  if(a.running&&(atFilm(s,'stylus',held)!==a.id||s.coupons[a.id].revision!==a.revision))clearTrace(a);
  // Preserve event order even if one long frame finishes both jobs.
  const scanFirst=a.running&&d.running&&scanTicks-a.ticks<runLength(d)-d.ticks;
  if(scanFirst)advanceScan(s,ticks);
  if(d.running)advanceRun(s,ticks);
  if(a.running&&!scanFirst)advanceScan(s,ticks);
}

const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const fraction=x=>Number.isFinite(x)&&x>=0&&x<=1;
const bool=x=>typeof x==='boolean';
function validMeasure(entry,kind){
  if(kind==='probe')return currents.includes(Math.abs(entry.currentMa))&&
    Number.isFinite(entry.sheetOhms)&&entry.sheetOhms>0&&entry.sheetOhms<=1.001&&
    Number.isFinite(entry.voltageMv)&&Math.abs(entry.voltageMv/entry.currentMa*Math.PI/Math.LN2-entry.sheetOhms)<1e-10;
  return Object.keys(spans).includes(entry.position)&&bool(entry.reverse)&&int(entry.heightNm,maxNm);
}
function validCoupon(c,id){
  if(!c||c.id!==id||c.tag!==tags[id]||c.angle!==0||c.diameterMm!==100||c.rho!==rho||
    !int(c.revision,10)||!int(c.nm,maxNm)||c.nm%100!==0)return false;
  if(id==='reference'?(c.revision!==0||c.nm!==100):
    (c.nm<c.revision*100||c.nm>c.revision*400))return false;
  const {lastScan:a,lastProbe:p}=c;
  if(a!==null&&(!a||a.revision!==c.revision||!validMeasure(a,'scan')||
    a.heightNm!==(a.position==='edge'?c.nm:0)))return false;
  if(p!==null&&(!p||p.revision!==c.revision||!validMeasure(p,'probe')||!c.nm||
    Math.abs(p.sheetOhms-c.rho/(c.nm*1e-9))>1e-10))return false;
  return true;
}
function validLog(s){
  if(!int(s.seq,Number.MAX_SAFE_INTEGER-1)||!Array.isArray(s.history)||s.history.length!==Math.min(96,s.seq))return false;
  const loc={...s.locations},rev={reference:0,blank:s.coupons.blank.revision};
  let nm=s.coupons.blank.nm;
  for(let i=s.history.length-1,n=s.seq;i>=0;i--,n--){
    const e=s.history[i];
    if(!e||e.seq!==n||!filmIds.includes(e.id)||e.tag!==tags[e.id]||e.revision!==rev[e.id])return false;
    if(e.kind==='move'){
      if(e.to!==loc[e.id]||!filmSlots.includes(e.from)||Object.values(loc).includes(e.from))return false;
      loc[e.id]=e.from;
    }else if(e.kind==='scan'||e.kind==='probe'){
      if(loc[e.id]!== (e.kind==='scan'?'stylus':'probe')||!validMeasure(e,e.kind))return false;
    }else if(e.kind==='stop'||e.kind==='open'){
      if(loc[e.id]!== (e.kind==='stop'?'stylus':'probe'))return false;
    }else if(['start','abort','deposit'].includes(e.kind)){
      if(e.id!=='blank'||loc.blank!=='chamber'||!times.includes(e.seconds))return false;
      if(e.kind==='deposit'){
        if(e.rate!==rate||e.nm!==nm||!rev.blank)return false;
        nm-=rate*e.seconds;rev.blank--;
      }
      if(e.kind==='abort'&&!fraction(e.progress))return false;
    }else return false;
  }
  return nm>=rev.blank*100&&nm<=rev.blank*400&&
    (s.seq>96||(rev.blank===0&&loc.blank==='rackB'&&loc.reference==='rackA'));
}
function validRun(s){
  const d=s.deposition;
  if(!d||!bool(d.open)||!bool(d.running)||d.shutter!==d.running||
    !times.includes(d.seconds)||d.rate!==rate||!int(d.ticks,runLength(d)))return false;
  if(d.running&&(d.open||s.locations.blank!=='chamber'||d.ticks===runLength(d)||
     s.coupons.blank.nm+d.seconds*rate>maxNm))return false;
  if(!d.running&&d.ticks!==0&&(d.ticks!==runLength(d)||s.locations.blank!=='chamber'))return false;
  return d.progress===d.ticks/runLength(d)&&d.angle===2*Math.PI*((d.ticks%(2*ticksPerSec))/(2*ticksPerSec));
}
function validScan(s){
  const a=s.scan;
  if(!a||!bool(a.open)||!bool(a.reverse)||!bool(a.running)||!Object.keys(spans).includes(a.position)||
    !Array.isArray(a.trace)||!int(a.ticks,scanTicks)||a.progress!==a.ticks/scanTicks||
    a.x!==(a.reverse?1-a.progress:a.progress))return false;
  if(a.id===null)return a.revision===null&&!a.running&&a.ticks===0&&!a.trace.length&&a.heightNm===null;
  if(!filmIds.includes(a.id)||atFilm(s,'stylus')!==a.id||a.revision!==s.coupons[a.id].revision||
      a.running!==(a.ticks<scanTicks))return false;
  // Reject forged, stale or partially written traces before rendering them.
  const copy={...a,trace:[]};
  sampleTrace(s.coupons[a.id],copy);
  return copy.trace.length===a.trace.length&&copy.trace.every((v,i)=>v===a.trace[i])&&
    a.heightNm===(a.running?null:plateauStep(copy.trace));
}
export function restoreFilm(s){
  if(s?.version!==1||!fraction(s.remainder)||s.remainder===1||
    !s.locations||!s.coupons||Object.keys(s.locations).length!==2||Object.keys(s.coupons).length!==2||
    !filmIds.every(id=>filmSlots.includes(s.locations[id])&&validCoupon(s.coupons[id],id))||
    s.locations.reference===s.locations.blank||s.locations.reference==='chamber')return null;
  const p=s.probe;
  if(!p||!bool(p.down)||!bool(p.open)||!bool(p.lifted)||(p.lifted&&!p.down)||
     (p.down&&!atFilm(s,'probe'))||!currents.includes(p.currentMa)||![-1,1].includes(p.polarity))return null;
  return validRun(s)&&validScan(s)&&validLog(s)?s:null;
}

// Ideal equipotential contacts spanning the short edges, with no lateral
// leakage through the isolation trench. Read material, never saved metrology.
export function witnessLoad(f,held=[]){
  const id=atFilm(f,'shunt',held);
  if(!id)return null;
  const c=f.coupons[id],nm=surfaceNm(c,.5,.62);
  return {id,tag:c.tag,revision:c.revision,ohms:nm?c.rho*.020/(.002*nm*1e-9):null};
}
