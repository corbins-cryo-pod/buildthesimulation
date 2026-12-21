// Dry pattern, hydraulic analogue and load-cell references, all in model units.
// No machine recipe or live specimen is represented by these fixtures.
export const ids=Array.from({length:12},(_,n)=>'06-'+String(n+1).padStart(2,'0'));
export const leads=['pr-in','pr-out'];
export const jacks=['pr-rest-in','pr-rest-out','pr-inlet','pr-outlet'];
export const items={
  'pr-plate':['Pattern plate','pr-06-10'],
  'pr-pad':['Spring witness','pr-store'],
  'pr-in':['Drive line','pr-rest-in'],'pr-out':['Return line','pr-rest-out']
};
const tools=ids.slice(0,6),oven='06-11',master='06-10',press='06-12';
const slot=id=>'pr-'+id;
const has=(s,k,id,held)=>s.locations[k]===slot(id)&&!held.includes(k);
const plateAt=(s,id,held)=>has(s,'pr-plate',id,held);
const ok=(message,reading)=>reading?{ok:true,message,reading}:{ok:true,message};
const no=message=>({ok:false,message});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const turn=(n,dir,count)=>((n+dir)%count+count)%count;
const service=(s,held)=>s.lab.links.service&&!held.includes('svc-link');
export const modes={
  '06-01':['Spot',['1 grid','2 grid','3 grid','4 grid']],
  '06-02':['Order',['A → B','B → A']],
  '06-03':['Mask',['1 2 3','3 2 1','Dark']],
  '06-04':['Offset',['Centre','+1','+2','+3']],
  '06-05':['Axis',['Aligned','Spread','Random']],
  '06-06':['Frame',['0°','90°','180°','270°']],
  '06-11':['Inertia',['×1','×2','×4']]
};
export function initial(){
  return {running:{},guard:Object.fromEntries(Object.keys(modes).map(id=>[id,false])),
    selector:Object.fromEntries(Object.keys(modes).map(id=>[id,0])),
    pitch:4,omit:0,offset:0,serial:0,drawing:null,part:null,inspection:null,published:null,finish:null,
    flow:{source:0,drive:3,open:true,target:3,limit:5,pressure:0,setting:null,travel:0,step:1,volume:0},
    ram:0,stored:{}};
}
export function access(s,itemId,slotId,held=[],leaving=false){
  const p=s.lab.print;
  if(itemId==='pr-plate'){
    const id=slotId.slice(3);
    if(slot(id)!==slotId||!(id===master||Object.hasOwn(modes,id)))return no('Use the pattern cradle');
    if(p.running[id]||p.guard[id])return no('Open guard before moving the plate');
    if(!leaving&&id!==master){
      if(!p.drawing)return no('Issue a design at 06-10');
      if(id===oven&&!p.part)return no('Make a pattern first');
      if(tools.includes(id)&&p.part)return no('Return to 06-10 to issue a fresh plate');
    }
  }else if(itemId==='pr-pad'){
    if(slotId==='pr-06-12'&&p.ram>0)return no('Home the probe first');
    if(!['pr-store','pr-06-12'].includes(slotId))return no('Use the spring tester');
  }else if(leads.includes(itemId)){
    if(!jacks.includes(slotId))return no('Use the dry channel ports');
    if(slotId!=='pr-rest-'+itemId.slice(3)&&slotId!==itemId+'let')return no('Match the collar colour');
  }else return no('Use a marked fixture');
  return ok('Seated');
}

// One design contains four progressively spaced test cells. xyz dimensions
// are screen grid units. Keep actual and nominal structures independent.
export function imprint(w,h,offset){
  return {width:w,depth:-h,registered:Math.abs(offset)<w/2};
}
export function makePart(drawing,id,setting){
  const {pitch,omit}=drawing;
  const limit=id==='06-01'?setting+1:[0,2,2,1,2,3][tools.indexOf(id)];
  const regions=Array.from({length:4},(_,i)=>{
    const gap=pitch+i;
    const dropped=i+1===omit||id==='06-03'&&setting===2;
    const unresolved=gap<=limit;
    // Grid cells can be unresolved without any intended dropout.
    return {gap,dropped,unresolved,centres:dropped?[]:unresolved?[0]:[-gap/2,gap/2]};
  });
  const result={id,setting,serial:drawing.serial,limit,regions};
  if(id==='06-02'){
    const r=.5,length=8;
    result.strands=(setting?['B','A']:['A','B']).map((material,z)=>({material,z,length,volume:Math.PI*r*r*length}));
  }
  if(id==='06-03')result.layers=setting===2?[0,0,0,0]:setting?[3,2,1,0]:[1,2,3,0];
  if(id==='06-04')Object.assign(result,{slices:10,clipped:setting+3>5});
  if(id==='06-05'){
    const angles=Array.from({length:12},(_,i)=>(i-5.5)*Math.PI/12*[0,.6,1][setting]);
    const avg=f=>angles.reduce((v,t)=>v+f(2*t),0)/angles.length;
    Object.assign(result,{angles,order:Math.hypot(avg(Math.cos),avg(Math.sin))});
  }
  if(id==='06-06')Object.assign(result,{bands:[4,8],angle:setting*Math.PI/2});
  return result;
}
export function inspectPart(p){
  const {part}=p;
  const marked=k=>part.regions.flatMap((v,i)=>v[k]?[i+1]:[]);
  const masterFit=imprint(p.drawing.pitch,2,p.offset);
  return {serial:part.serial,missing:marked('dropped'),unresolved:marked('unresolved'),
    clipped:!!part.clipped,masterFit,offset:p.offset};
}
export const thermal=(t,tau)=>1-Math.exp(-t/tau);
export const displaced=travel=>Math.PI*4*clamp(travel,0,10);
export const contact=ram=>({displacement:Math.max(ram-2,0),load:Math.max(ram-2,0)*2.5});
export function links(s,held=[]){
  const present=(id,loc)=>s.locations[id]===loc&&!held.includes(id);
  return {inlet:present('pr-in','pr-inlet'),outlet:present('pr-out','pr-outlet')};
}
// Two equal R=2 lanes receive the same pressure. The remote regulator has a
// first-order step response over five time constants, with a hard source limit.
export function response(s,held=[]){
  const {flow:f,running}=s.lab.print,{inlet,outlet}=links(s,held),ready=service(s,held);
  const q=running['06-08'];
  const actual=q?q.from+(q.to-q.from)*thermal(q.progress*5,1):f.pressure;
  const P=f.source?(ready?actual:0):f.drive;
  const connected=inlet&&outlet&&f.open;
  const branch=connected?P/2:0;
  return {inlet,outlet,ready,connected,branch,total:branch*2,
    residence:branch>0?1/branch:null,regulator:ready?actual:0,limited:f.target>f.limit};
}
function start(p,id,duration,fields={}){
  p.running[id]={progress:0,duration,...fields};
  return ok('In motion · '+id);
}
export function complete(s,id){
  const p=s.lab.print,job=p.running[id];
  if(!job)return;
  if(tools.includes(id))p.part=makePart(p.drawing,id,p.selector[id]);
  if(id===oven)p.finish={serial:p.part.serial,level:thermal(4,2**p.selector[id]),tau:2**p.selector[id]};
  if(id==='06-08'){
    p.flow.pressure=job.from+(job.to-job.from)*thermal(5,1);
    p.flow.setting={target:p.flow.target,limit:p.flow.limit,from:job.from,to:job.to};
  }
}
function register(p,id,reading){
  p.stored[id]=reading;
  return ok('Reading captured',reading);
}
export function operate(s,control,dir=1,held=[]){
  const [prefix,id,op,...suffix]=control.split(':');
  if(prefix!=='print'||!ids.includes(id)||suffix.length||![1,-1].includes(dir))return no('Invalid control');
  const p=s.lab.print,f=p.flow;
  if(p.running[id]){
    if(op!=='abort')return no('Wait or stop this cycle');
    delete p.running[id];
    return ok('Stopped · previous state retained');
  }
  if(id===master){
    if(op==='pitch'){
      p.pitch=1+turn(p.pitch-1,dir,6);
      return ok('Design spacing · '+p.pitch);
    }
    if(op==='skip'){
      p.omit=turn(p.omit,dir,5);
      return ok(p.omit?'Skip site '+p.omit:'All sites present');
    }
    if(op==='offset'){
      p.offset=turn(p.offset+3,dir,7)-3;p.inspection=null;
      return ok('Port offset · '+p.offset);
    }
    if(!plateAt(s,id,held))return no('Return plate to the jig');
    if(op==='issue'){
      p.drawing={pitch:p.pitch,omit:p.omit,serial:++p.serial};
      p.part=p.finish=p.inspection=null;
      return ok('Plate '+p.serial+' · choose a tool');
    }
    if(!p.part)return no('Pattern the plate first');
    if(op==='scan'){
      p.inspection=inspectPart(p);
      return register(p,id,p.inspection);
    }
    if(op==='link'){
      const m=p.inspection;
      if(!m)return no('Inspect the plate first');
      if(!m.masterFit.registered)return no('Centre the replica and scan again');
      if(m.clipped||m.missing.length>1||m.unresolved.length)return no('Resolve all sites before registration');
      p.published={serial:m.serial,mask:m.missing[0]??0};
      s.lab.links.pattern=p.published.mask;
      return ok('Recording mask · '+(p.published.mask?'omit '+p.published.mask:'complete'),p.published);
    }
  }
  if(Object.hasOwn(modes,id)){
    if(op==='tool'){
      const choices=modes[id][1];
      p.selector[id]=turn(p.selector[id],dir,choices.length);
      return ok(modes[id][0]+' · '+choices[p.selector[id]]);
    }
    if(op==='cover'){
      if(held.includes('pr-plate')&&s.locations['pr-plate']===slot(id))return no('Reseat the plate first');
      p.guard[id]=!p.guard[id];
      return ok(p.guard[id]?'Latched':'Open');
    }
    if(op==='run'){
      if(!plateAt(s,id,held)||!p.drawing)return no('Seat the issued plate');
      if(!p.guard[id])return no('Latch the guard');
      if(id===oven?!p.part:!!p.part)return no(id===oven?'Load a pattern':'Already patterned');
      return start(p,id,id===oven?4:2.4);
    }
  }
  if(id==='06-07'){
    if(op==='valve'){f.open=!f.open;return ok(f.open?'Line open':'Line shut');}
    if(op==='drive'){f.drive=turn(f.drive,dir,9);return ok('Manual pressure · '+f.drive);}
    if(op==='source'){f.source=1-f.source;return ok(f.source?'06-08 regulator':'Local drive');}
    if(op==='store'){
      const q=response(s,held);
      if(!q.connected)return no('Patch both lines and open valve');
      if(f.source&&!q.ready)return no('Restore line at 16-14');
      return register(p,id,q);
    }
  }
  if(id==='06-08'){
    if(!service(s,held))return no('Restore line at 16-14');
    if(op==='target'||op==='limit'){
      f[op]=1+turn(f[op]-1,dir,8);
      return ok(op+' · '+f[op]);
    }
    if(op==='run')return start(p,id,2,{from:f.pressure,to:Math.min(f.target,f.limit)});
    if(op==='store'){
      if(!f.setting||f.target!==f.setting.target||f.limit!==f.setting.limit)return no('Apply new settings first');
      return register(p,id,{...f.setting,pressure:f.pressure,limited:f.target>f.limit});
    }
  }
  if(id==='06-09'){
    if(op==='step'){f.step=1+turn(f.step-1,dir,4);return ok('Stroke · '+f.step);}
    if(op==='advance'){
      if(f.travel===10)return no('Empty · return piston');
      f.travel=clamp(f.travel+f.step,0,10);f.volume=displaced(f.travel);
      return ok('Swept volume · '+f.volume.toFixed(2));
    }
    if(op==='home'){f.travel=f.volume=0;return ok('Piston home');}
    if(op==='store')return register(p,id,{travel:f.travel,volume:f.volume});
  }
  if(id===press){
    if(op==='home'){p.ram=0;return ok('Probe clear');}
    if(!has(s,'pr-pad',id,held))return no('Seat the spring witness');
    if(op==='depth'){p.ram=clamp(p.ram+dir,0,8);return ok('Load · '+contact(p.ram).load);}
    if(op==='store')return register(p,id,contact(p.ram));
  }
  return no('Control unavailable');
}
export function hint(s,id,held=[]){
  const p=s.lab.print;
  if(p.running[id])return 'Travel · '+Math.floor(p.running[id].progress*100)+'%';
  if(id===master){
    if(!plateAt(s,id,held))return 'Bring the plate to the jig';
    if(!p.drawing)return 'Choose spacing · issue the plate';
    if(!p.part)return 'Carry plate to one tool · stops 2 to 7';
    if(!p.inspection)return 'Scan replica and compare with design';
    if(!p.inspection.masterFit.registered)return 'Centre the port and scan again';
    if(p.inspection.clipped||p.inspection.missing.length>1||p.inspection.unresolved.length)return 'Revise design or use a finer tool';
    return p.published?.serial===p.serial?'Registered · carry on to Recording':'Link mask to Recording';
  }
  if(Object.hasOwn(modes,id)){
    if(!p.drawing)return 'Issue a plate at 06-10';
    if(!plateAt(s,id,held))return p.part?'Finish at 06-11 · inspect at 06-10':'Seat the plate in the cradle';
    if(id===oven?p.finish:p.part)return 'Open and return plate to 06-10';
    return p.guard[id]?'Choose tool setting · start':'Latch the guard';
  }
  if(id==='06-07'){
    const q=response(s,held);
    return !q.connected?'Patch both collars · open valve':p.flow.source&&!q.ready?'Restore line at 16-14':'Compare lane rates · record reading';
  }
  if(id==='06-08')return service(s,held)?'Adjust target and limit · apply':'Restore line at 16-14';
  if(id==='06-09')return 'Select travel · advance the piston';
  return !has(s,'pr-pad',id,held)?'Move spring witness beneath probe':'Turn depth dial · home to release';
}
