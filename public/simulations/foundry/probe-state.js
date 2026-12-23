import * as phys from './physics.js';
import {specimen,processEvidence} from './probe-specimen.js';
import {modes,counts} from './probe-catalog.js';
import {paths,evaluate,registration} from './probe-checks.js';
export const keyFor=line=>'palace.probe.1.'+line.key;
const good=message=>({ok:true,message}),bad=message=>({ok:false,message});
export function stage(line,s){return line.steps[s.index];}
export function finished(line,s){return s.history.length===line.total;}
export const complete=s=>s.history.length>s.index;
export const speed=x=>receipt(x)?.65:1.8;
export const receipt=x=>!x.equipmentId||x.mode==='external'||x.mode==='review'||x.fit.status==='incompatible';
export const zero=x=>receipt(x)?0:1+((x.ordinal-1)%3);
export function guidance(line,s,held=[]){
  const x=stage(line,s);
  if(s.preview)return 'Finished example · park on left and press BACK';
  if(s.running)return 'Operation in progress · STOP cancels';
  if(s.physics?.down)return 'Raise TEST to save the reading and free the fixture';
  if(complete(s)){
    if(s.locked)return finished(line,s)?'TEST to measure again · FREE to unload':'Pull LOCK to release';
    if(finished(line,s))return 'Complete · LINK transfers the parked probe to 10-11';
    return 'Carry the tray to NEXT or park it on the left first';
  }
  if(held.length||s.seat==='shelf')return 'Move the carrier from the left rest to the right chuck';
  if(!s.locked)return 'Pull LOCK to secure the carrier';
  if(x.fit.status==='incompatible'&&!s.ack)return 'Part does not fit · ACK the recorded handoff';
  if(receipt(x)&&!s.ack)return 'Check the record · ACK to accept the handoff';
  if(s.offset)return 'Turn ALIGN to zero · Shift or reverse for −';
  if(s.fault)return 'Missing ID '+s.fault+' · clear FAULT before committing';
  const issue=phys.hold(line,s);
  if(issue)return issue;
  return receipt(x)?'Press FILE to record this handoff':'Press RUN to update this workpiece';
}
function stepRecord(line,s){
  const x=stage(line,s);
  return {ordinal:x.ordinal,id:x.station,equipment:x.equipmentId||null,mode:x.mode,title:x.title,
    fixtureFit:x.fit.status,reference:receipt(x),alignment:receipt(x)?null:s.offset,face:s.face,bank:s.bank,serial:s.serial,
    from:s.index,to:s.index+1};
}
export function passport(line,s,full=false){
  const quality=evaluate(line,s);
  return {scope:'Educational replay of the Foundry sequence. No machine recipe, biological result, physical acceptance or clinical release.',
    label:line.label,profile:line.key,serial:s.serial,comparison:line.comparison,hypothetical:line.hypothetical,
    status:finished(line,s)?'REFERENCE MODEL COMPLETE':'IN PROGRESS',qualified:false,
    completed:s.history.length,required:line.total,types:counts(line),limits:line.gap,
    ...(full?{specimen:specimen(line,s)}:{}),
    physics:phys.report(line,s,full),tests:s.tests,identity:quality,channelTable:paths(line,s.face),
    stages:line.steps.map((x,i)=>({title:x.title,station:x.machine,equipment:x.equipmentId||null,mode:modes[x.mode],
      ...(full&&s.history[i]?{evidence:processEvidence(line,s,i+1)}:{}),
      record:s.history[i]||null,expectedInput:x.before,expectedOutput:x.after,source:x.evidence,gap:x.limit,fixtureFit:x.fit,settings:x.settings,operation:x.operation}))};
}
let lastSerial=0;
function initial(line,index=0){
  // A reset can follow a handoff within one clock tick. Don't let the new
  // carrier accept a wear report addressed to the retired serial.
  lastSerial=Math.max(Date.now(),lastSerial+1);
  return {version:1,key:line.key,serial:'CP-'+line.key+'-'+lastSerial.toString(36).toUpperCase(),index,
    seat:'shelf',preview:false,locked:false,offset:zero(line.steps[index]),ack:false,running:false,progress:0,
    physics:phys.blank(line),history:[],tests:[],face:'top',fault:0,bank:0,page:0};
}
export function nextIssue(line,s,held){
  if(s.preview)return 'Park the example and return to your tray first';
  if(!complete(s))return 'Finish this stop before moving on';
  if(finished(line,s))return 'Final model · review the log or change design';
  if(s.locked)return 'Release LOCK before traveling';
  if(s.seat!=='shelf'&&!held)return 'Carry the tray or park it on the left';
  return '';
}
export function advance(line,s,held){
  if(nextIssue(line,s,held))return false;
  const index=s.index+1;
  Object.assign(s,{index,seat:'shelf',ack:false,offset:zero(line.steps[index]),progress:0,page:0});
  phys.station(line,s);
  return true;
}
export function workflow(line){
  const createBench=()=>initial(line);
  function restore(r){
    if(!r||r.version!==1||r.key!==line.key||typeof r.serial!=='string'||!r.serial.startsWith('CP-'+line.key+'-')||
      !Number.isInteger(r.index)||!line.steps[r.index]||!Array.isArray(r.history)||
      ![r.index,r.index+1].includes(r.history.length)||!['shelf','chuck'].includes(r.seat)||
      !['top','bottom'].includes(r.face)||![0,1].includes(r.bank)||!Array.isArray(r.tests)||
      !Number.isInteger(r.offset)||Math.abs(r.offset)>3||!Number.isInteger(r.fault)||r.fault<0||r.fault>paths(line).length)return null;
    const validView=o=>['top','bottom'].includes(o.face)&&[0,1].includes(o.bank)&&
      (o.face==='top'||line.id==='03')&&(!o.bank||['02','09'].includes(line.id));
    // An old, acknowledged bare-chuck refusal grants no authority to run
    // on the new adapter. Keep the serial and any previously filed handoff.
    if(stage(line,r).fit.status==='adapted'&&r.ack===true&&r.locked&&r.seat==='chuck')
      r={...r,ack:false,offset:complete(r)?0:zero(stage(line,r))};
    if(!validView(r)||typeof r.locked!=='boolean'||typeof r.ack!=='boolean'||r.tests.length>100||
        (r.ack&&(!r.locked||!receipt(stage(line,r))))||(r.offset&&receipt(stage(line,r))))return null;
    for(const t of r.tests){
      if(!t||!validView(t)||!Number.isInteger(t.stage)||t.stage<1||t.stage>r.index+1||
        !Number.isInteger(t.offset)||Math.abs(t.offset)>3||
        !Number.isInteger(t.fault)||t.fault<0||t.fault>paths(line).length)return null;
      const qc=evaluate(line,t);
      const centers=line.id==='03'&&t.stage===6?registration(5*t.offset).filter(p=>p.site).length:null;
      if(t.centersInside!==centers||t.eligible!==(qc.ok&&!t.offset&&(centers===null||centers===64))||
        JSON.stringify(t.affected)!==JSON.stringify(qc.inWindow))return null;
    }
    for(const [i,rec] of r.history.entries()){
      if(!rec||!validView(rec))return null;
      if(rec.channel!==undefined&&(!Number.isInteger(rec.channel)||rec.channel<1||rec.channel>phys.setup(line).n))return null;
      const expected=stepRecord(line,{...r,index:i,bank:rec.bank,face:rec.face,offset:0});
      // Older desk comparisons had a zeroed dummy alignment. Preserve
      // their evidence but never require the reference operation again.
      const x=line.steps[i];
      if(!x.equipmentId&&x.mode==='reference'&&rec.reference===false&&rec.alignment===0){
        expected.reference=false;expected.alignment=0;
      }
      if(x.fit.status==='adapted'&&rec.fixtureFit===x.fit.bare.status&&rec.reference===true&&rec.alignment===null){
        expected.fixtureFit=x.fit.bare.status;expected.reference=true;expected.alignment=null;
      }
      // Early cuff records swapped the two polymer captions. Only accept
      // the historical title at its exact ordinal on pre-channel saves.
      const legacyTitle=line.id==='05'&&rec.channel===undefined&&({6:'Actuator film',9:'Interface film'})[i+1];
      if(legacyTitle&&rec.title===legacyTitle)expected.title=legacyTitle;
      if(Object.keys(expected).some(key=>rec[key]!==expected[key]))return null;
    }
    if(r.locked&&r.seat!=='chuck'||complete(r)&&(r.offset||r.fault))return null;
    if(!phys.intact(line,r))return null;
    if(!line.steps[r.index].equipmentId&&line.steps[r.index].mode==='reference'&&r.offset)
      r={...r,offset:0};
    return {...initial(line),physics:r.physics??phys.blank(line),index:r.index,serial:r.serial,face:r.face,bank:r.bank,history:r.history,tests:r.tests.slice(-100),
      seat:r.seat,locked:!!r.locked,ack:!!r.ack&&!!r.locked,offset:r.offset,fault:r.fault,progress:complete(r)?1:0};
  }
  function lift(s){
    return s.locked||s.running?bad('Release the clamp first'):good('Lift');
  }
  function place(s,id,slot,held,commit){
    if(s.preview&&slot!=='shelf')return bad('Display model only · return it to the left');
    if(id!=='probe'||!['shelf','chuck'].includes(slot)||s.locked||s.running)return bad('Seat unavailable');
    if(commit){s.seat=slot;s.ack=false;}
    return good(slot==='chuck'?'Carrier registered · close LOCK':'Carrier parked');
  }
  function operate(s,key,dir=1,held=[]){
    const x=stage(line,s);
    if(key==='model'){
      if(held.length||s.locked||s.running||s.seat!=='shelf')return bad('Return your carrier to the left first');
      s.preview=!s.preview;
      return good(s.preview?'Finished example · your progress is unchanged':'Your original workpiece');
    }
    if(s.preview)return bad('Return the example with BACK first');
    const outcome=phys.actuate(line,s,key,dir,held);
    if(outcome)return outcome;
    if(key==='page'){
      const cycle=s.history.length?[0,4,1,2,3]:[0,1,2,3];
      s.page=s.physics.page?(finished(line,s)?4:0):cycle[(cycle.indexOf(s.page)+1)%cycle.length];
      s.physics.page=0;s.traceBack=0;
      return good(['Work order','Source settings','Capability limits','Identity check','Filed changes'][s.page]);
    }
    if(key==='select'&&s.page===4&&!s.physics.page&&!s.running){
      const count=phys.effects(line,s).events.length;
      if(!count)return bad('No changes in the filed settings');
      s.traceBack=((s.traceBack||0)+Math.sign(dir)+count)%count;
      return good('Change '+(count-s.traceBack)+' of '+count);
    }
    if(s.running){
      if(key!=='run')return bad('Press STOP before changing the fixture');
      s.running=false;s.progress=0;return good('Stopped · no change recorded');
    }
    if(held.length||s.seat!=='chuck')return bad('Place the carrier on the right chuck');
    if(key==='lock'){
      if(complete(s)&&!s.locked){
        if(!finished(line,s))return bad('Already recorded · unload this tray');
        if(s.physics.page!==2)return bad('Open SCOPE 2 to reclamp for a final test');
        s.locked=true;return good('Read-only retest · TEST lowers the contact');
      }
      s.locked=!s.locked;s.ack=false;return good(s.locked?'Clamp locked':'Clamp released');
    }
    if(complete(s)&&!(finished(line,s)&&key==='face'))return bad('Recorded · unload this tray');
    if(!s.locked)return bad('Close LOCK before using the controls');
    if(key==='align'){
      if(receipt(x)){s.ack=!s.ack;return good(s.ack?'Handoff acknowledged':'Receipt withdrawn');}
      s.offset=s.offset===3&&dir>0?-3:s.offset===-3&&dir<0?3:s.offset+Math.sign(dir);
      return good('Registration '+s.offset+' ticks');
    }
    if(['face','align','fault','select'].includes(key))s.physics.page=0;
    if(key==='face'){
      if(line.id==='03'){s.face=s.face==='top'?'bottom':'top';s.page=3;return good('Connector face · '+s.face);}
      if(['02','09'].includes(line.id)){s.bank=1-s.bank;s.page=3;return good(s.bank?'Last 384 identities':'First 384 identities');}
      return bad('No alternate connector or selection');
    }
    if(key==='fault'){
      s.fault=s.fault?0:1;s.page=3;
      return good(s.fault?'First ID interrupted · teaching fault':'Test fault cleared');
    }
    if(key==='select'){
      const n=paths(line).length;
      s.fault=s.fault?(s.fault-1+Math.sign(dir)+n)%n+1:1;s.page=3;
      return good('Test omission · ID '+s.fault);
    }
    if(key!=='run')return bad('Unknown input');
    if(receipt(x)&&!s.ack)return bad('Press ACK to confirm the handoff');
    const qc=evaluate(line,s);
    const measure=line.id==='03'&&s.index===5?registration(5*s.offset).filter(p=>p.site).length:null;
    const ok=qc.ok&&s.offset===0&&(measure===null||measure===64);
    s.tests.push({stage:x.ordinal,offset:s.offset,centersInside:measure,fault:s.fault,face:s.face,bank:s.bank,
      affected:qc.inWindow,eligible:ok});
    s.tests=s.tests.slice(-100);
    if(!ok)return bad(s.offset?'Registration off by '+s.offset+' ticks'+(measure===null?'':' · '+measure+' of 64 centers on metal'):'Missing ID '+s.fault+' · clear the test fault');
    const issue=phys.hold(line,s);
    if(issue){s.physics.page=1;return bad(issue);}
    s.physics.page=0;s.running=true;s.progress=0;s.page=0;
    return good(receipt(x)?'Filing record':'Updating the workpiece');
  }
  function tick(s,dt){
    if(!s.running||!Number.isFinite(dt)||dt<=0)return;
    s.progress=Math.min(1,s.progress+dt/speed(stage(line,s)));
    if(s.progress>=1){
      s.running=false;
      if(!complete(s)&&s.locked&&s.seat==='chuck'&&!s.fault&&!s.offset&&!s.physics.down&&!phys.hold(line,s))s.history.push({...stepRecord(line,s),channel:s.physics.channel,fabrication:phys.committed(line,s)});
    }
  }
  return {pilotKey:keyFor(line),stationIds:[...new Set([...line.steps.map(x=>x.station),'01-01','05-02','05-07'])],
    names:{probe:'Probe carrier'},isPlug:()=>false,isJack:()=>false,createBench,restore,stateFor:s=>s,home:s=>s.seat,
    lift,place,tick,operate,hint:(s,k,held)=>guidance(line,s,held),inventory:s=>s.serial+' · '+s.history.length+' / '+line.total};
}
