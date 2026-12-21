// The same keyed carrier travels to every instrument. Each observation
// freezes the marker readings and the instrument coordinate transform.
import {markers,measure,solve,travel,recover,transform,imagePlane,count} from './register-model.js';

export const phantom='reg-phantom',rack='reg-home';
export const items={[phantom]:['Landmark phantom',rack]},leads=[],jacks=[];
export const modes={
  '15-01':['Coordinate frame','TILT',['Flat','Pitch +6°','Roll −6°','D offset']],
  '15-02':['Stereo verifier','OPTIC',['Full field','Zoom ×2','Oblique','D offset']],
  '15-03':['Gait carriage','DRIVE',['Short','Wide','Gap 13','Straight']],
  '15-04':['Track reader','PLOT',['XY trace','X / time','Y / time','Speed']],
  '15-05':['MR contrast','WEIGHT',['A','B','Difference','Density']],
  '15-06':['Micro-CT','VIEWS',['12 views','36 views','72 views','V insert']],
  '15-07':['Echo scanner','GAIN',['×1','×1.6','×2.2','×3.1']],
  '15-08':['Motion power','PULSE',['Low','Medium','High','Stopped']],
  '15-09':['Emission camera','EXPOSE',['Short','Medium','Long','Dark']]
};
export const ids=Object.keys(modes);
export const manual=id=>id==='15-01'||id==='15-02';
export const tracks=id=>id==='15-03'||id==='15-04';
export const series=id=>!manual(id)&&!tracks(id);
export const place=id=>'img-'+id;
export const seated=(s,id,held=[])=>s.locations[phantom]===place(id)&&!held.includes(phantom);
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const turn=(n,l)=>(n+l)%l;
export function initial(){
  const stations=Object.fromEntries(ids.map((id,i)=>[id,{
    locked:false,x:[4,-4,2,4,6,-2,2,-6,4][i],y:i%2?2:-2,
    yaw:i%2?-10:10,mode:0,marks:[],index:series(id)?8:0,corrected:false,result:null
  }]));
  return {running:{},stations,counter:0,reference:null,track:null};
}
export function access(s,item,slot,held=[],leaving=false){
  if(item!==phantom)return no('Use the landmark phantom');
  if(slot===rack)return ok(leaving?'Carrier ready':'Returned to the fixture tray');
  const id=slot.slice(4);
  if(!ids.includes(id)||slot!==place(id))return no('Use the phantom cradle');
  const q=s.lab.register;
  if(q.running[id]||q.stations[id].locked)return no('Release the rail latch first');
  return ok(leaving?'Carrier free':'Seated · pull LOCK');
}
function clear(deck){
  deck.marks=[];
  deck.corrected=false;
  deck.result=null;
}
export function placed(s,item,from,to){
  if(to!==rack)clear(s.lab.register.stations[to.slice(4)]);
}
export function settings(id,d){
  return {x:d.x,y:d.y,yaw:d.yaw,mode:d.mode,pitch:id==='15-01'&&d.mode===1?6:0,
    roll:id==='15-01'&&d.mode===2?-6:0,fault:manual(id)&&d.mode===3};
}
function begin(s,id,d){
  const q=s.lab.register,deck=settings(id,d);
  if(manual(id)&&d.marks.length!==4)return no('MARK each bead · A to D');
  if(id==='15-04'&&!q.track)return no('Record motion at 15-03 first');
  const scan={id,deck,serial:'CAST-01',index:d.index};
  if(id==='15-06'&&d.mode===3){
    const src=s.lab.volume?.stack;
    if(!src||src.volume?.planes!==17)return no('Capture a stack on the Volume route');
    // Pin even if the operator starts a new run on the Phase V fixtures.
    scan.insert=structuredClone(src);
  }
  if(id==='15-04')scan.recorded=structuredClone(q.track);
  if(id!=='15-01'&&q.reference)scan.reference=structuredClone(q.reference);
  const duration=manual(id)?1.05:tracks(id)?2.4:1.8;
  q.running[id]={progress:0,duration,scan};
  return ok(manual(id)?'Fitting four beads':tracks(id)?'Tracking the cast':'Scanning 17 sections');
}
export function complete(s,id){
  const q=s.lab.register,task=q.running[id];
  if(!task)return;
  const d=q.stations[id],a=task.scan;
  const points=manual(id)?d.marks.slice():markers.map((_,i)=>measure(a.deck,i));
  const check=measure(a.deck,4);
  const fit=solve(points,check);
  const n=++q.counter;
  const result={...a,n,points,check,fit};
  d.result=result;
  d.corrected=fit.ok;
  const reading={kind:modes[id][0],serial:a.serial,n,source:id,model:'CP-REG/1',
    fit,points,check,profile:modes[id][2][a.deck.mode],synthetic:true};
  if(!fit.ok)return reading;
  // The fourth bead is part of the fit. Only E is an independent check.
  if(id==='15-01')q.reference={n,fit};
  if(a.reference){
    result.target=transform(a.reference.fit,fit.target);
    reading.target=result.target;
    reading.reference=a.reference.n;
  }
  if(tracks(id)){
    const record=id==='15-03'?{n,fit,...travel(a.deck)}:a.recorded;
    if(id==='15-03')q.track=record;
    const path=recover(record,record.fit);
    result.path=path;
    result.path.samples=path.local.map(p=>p&&transform(fit,p));
    result.path.source=record.n;
    result.path.dt=record.dt;
    reading.trajectory={source:record.n,samples:record.samples,dt:record.dt,
      distance:path.distance,seconds:path.seconds,speed:path.speed};
  }else if(series(id)){
    const view=imagePlane(result,d.index);
    const {insert:f}=result;
    reading.section={index:d.index,valid:view.valid,z:view.z,mean:view.mean??null,units:f?'µm':'mm'};
    if(f)reading.insert={serial:f.sample.serial,revision:f.sample.revision,n:f.n,
      source:f.volume.source,missing:f.volume.missing,pitch:f.volume.pitch,dz:f.volume.dz};
  }
  return reading;
}

export function operate(s,control,dir=1,held=[]){
  const [key,id,op,...tail]=control.split(':');
  if(key!=='register'||!ids.includes(id)||tail.length||![-1,1].includes(dir))return no('Unknown control');
  const q=s.lab.register,d=q.stations[id];
  if(q.running[id]){
    if(op!=='run')return no('RUN to cancel first');
    delete q.running[id];
    return ok('Stopped · last result retained');
  }
  if(!seated(s,id,held))return no('Seat the cast from 15-01');
  if(op==='lock'){
    d.locked=!d.locked;
    if(d.locked)clear(d);
    return ok(d.locked?manual(id)?'MARK four beads, then RUN':'Clamped · press RUN':'Carriage released');
  }
  if(!d.locked)return no('Close LOCK first');
  if(op==='x'||op==='y'||op==='yaw'){
    const length=op==='yaw'?5:2,limit=op==='yaw'?20:8;
    if(Math.abs(d[op]+length*dir)>limit)return no('Travel limit · reverse the dial');
    d[op]+=length*dir;clear(d);
    return ok(op.toUpperCase()+'   '+d[op]+(op==='yaw'?'°':' mm'));
  }
  if(op==='mode'){
    d.mode=turn(d.mode+dir,4);
    // Reader plot selection changes only the presentation of saved samples.
    if(id!=='15-04')clear(d);
    return ok(modes[id][1]+' · '+modes[id][2][d.mode]);
  }
  if(op==='mark'&&manual(id)){
    if(d.marks.length===4)clear(d);
    const index=d.marks.length;
    d.marks.push(measure(settings(id,d),index));
    return ok('ABCD'[index]+(index===3?' fixed · press RUN':' fixed · mark '+'ABCD'[index+1]));
  }
  if(op==='index'&&!manual(id)){
    d.index=turn(d.index+dir,tracks(id)?count:17);
    const skip=tracks(id)?d.result?.path?.local[d.index]===null:d.result?.insert?.volume.missing===d.index;
    return ok(skip?'Missing · no interpolation':(tracks(id)?'Frame ':'Slice ')+(d.index+1));
  }
  if(op==='view'){
    if(!d.result?.fit.ok)return no('Obtain a valid fit with RUN');
    d.corrected=!d.corrected;
    return ok(d.corrected?'Cast coordinates':'Instrument coordinates');
  }
  if(op==='run')return begin(s,id,d);
  return no('Unknown control');
}
export function hint(s,id,held=[]){
  const q=s.lab.register,d=q.stations[id];
  if(q.running[id])return 'Acquiring · RUN to stop';
  if(!seated(s,id,held))return held.includes(phantom)?'Release on the cradle':s.locations[phantom]===rack?
    'Grip the cast at 15-01':'Bring the cast from '+s.locations[phantom].slice(4);
  if(!d.locked)return 'Close LOCK';
  if(d.result){
    if(!d.result.fit.ok)return 'Residual too large · change mode and remark';
    if(d.result.insert?.volume.missing===d.index)return 'Missing slice · turn Z';
    if(d.result.path?.local[d.index]===null)return 'Missing frame · turn FRAME';
    if(d.result.target&&d.corrected){
      const r=d.result;
      return 'Frame #'+r.reference.n+'   E   '+r.target.map(v=>v.toFixed(2)).join('  /  ')+' mm   ·   VIEW for raw';
    }
    return 'VIEW compares alignment · LOCK to release';
  }
  if(manual(id)&&d.marks.length<4)return 'MARK bead '+'ABCD'[d.marks.length]+' · '+d.marks.length+'/4 saved';
  if(id==='15-04'&&!q.track)return 'Run 15-03 to record a track first';
  return 'RUN to acquire';
}
