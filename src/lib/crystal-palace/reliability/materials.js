// Phase VI material references. These are deterministic calibration models,
// not operating ranges, settings or validated material data for any machine.
// Three conserved artifacts travel between the nine instruments. The strip
// takes a frozen film descriptor on leaving rack A, never a live reference.
const A='mat-strip',B='mat-disc',C='mat-pan';
export const items={
  [A]:['Strip A','mat-A'],[B]:['Disk B','mat-B'],[C]:['Pan C','mat-C']
};
export const leads=[],jacks=[];
export const homes={'14-01':A,'14-03':B,'14-07':C};
const instrument=(name,part,drive,levels,unit,dial,modes,duration)=>({name,part,drive,levels,unit,dial,modes,duration});
export const tools={
  '14-01':instrument('Micro tension',A,'TRAVEL',[.10,.15,.25,.40,.05],'mm','FRAME',['Stiff','Compliant'],2.8),
  '14-02':instrument('Three-point bend',A,'TRAVEL',[.5,.75,1,1.5,.25],'mm','SPAN',['30 mm','36 mm','24 mm','Park'],3.2),
  '14-03':instrument('Oscillatory shear',B,'RATE',[1,2,4,8,.25,.5],'Hz','FLUID',['Newtonian','Maxwell'],3.6),
  '14-04':instrument('Sliding friction',B,'LOAD',[1,2,4,.25,.5],'N','TRACK',['Polished','Matte'],3.6),
  '14-05':instrument('Spherical indent',B,'DEPTH',[1,1.5,2,5,.5],'µm','SITE',['Left','Right'],3),
  '14-06':instrument('Dynamic tension',A,'RATE',[1,2,4,8,.25,.5],'Hz','SHIFT',['Ambient','Cool','Warm'],3.6),
  '14-07':instrument('Mass retention',C,'LOSS',[20,10,30,0],'%','PAN',['2 mg','4 mg','No offset'],3.8),
  '14-08':instrument('Heat flow',C,'ENERGY',[20,40,60,10],'mJ','PEAK',['60 °C','40 °C','80 °C'],3.8),
  '14-09':instrument('Infrared field',C,'SOURCE',[40,55,70,25],'°C','EMISS.',['1.00','0.90','0.50','0.25'],2.2)
};
export const ids=Object.keys(tools);
const ok=message=>({ok:true,message}),no=message=>({ok:false,message});
const num=(v,d=2)=>v.toFixed(d);
const seq=(count,f)=>Array.from({length:count+1},(_,i)=>f(i/count,i));
const period=Math.PI*2;
const valid=(id,part)=>Object.hasOwn(items,part)&&(id==='14-09'||tools[id]?.part===part);
export function initial(){
  return {running:{},film:null,count:0,stations:Object.fromEntries(ids.map(id=>[id,{
    locked:false,drive:0,mode:0,raw:false,last:null
  }]))};
}
export function loaded(s,id,held=[]){
  return Object.keys(items).find(k=>s.locations[k]==='img-'+id&&!held.includes(k));
}
export function access(s,part,slot,held=[],leaving=false){
  if(items[part]?.[1]===slot)return ok(leaving?'Ready':'Stored');
  const id=slot.replace(/^img-/,'');
  if(slot!=='img-'+id||!valid(id,part))return no('Use the marked reference carrier');
  const lab=s.lab.materials;
  if(lab.stations[id].locked||lab.running[id])return no('Open LOCK first');
  return ok(leaving?'Released':'Reference seated · close LOCK');
}
export function placed(s,part,from,to){
  const lab=s.lab.materials;
  if(part===A&&from===items[A][1])lab.film=s.lab.links.film?{...s.lab.links.film}:null;
  if(to===items[A][1])lab.film=null;
}

// Strip geometry in mm. Assume a perfect bond, linear kinematics and a
// one-sided coating with illustrative stiffness. Compute EI about the elastic
// centroid of both layers. Thickness follows the Phase I deposition witness.
export function section(film=null){
  const width=4,t=.5,tf=(film?.nm??0)*1e-6;
  const substrate=1800*width*t,coat=65000*width*tf,EA=substrate+coat;
  const centre=(substrate*t/2+coat*(t+tf/2))/EA;
  const EI=substrate*(t*t/12+(centre-t/2)**2)+coat*(tf*tf/12+(centre-t-tf/2)**2);
  return {width,t,tf,EA,EI,centre};
}
const fit=points=>{
  const n=points.length;
  const avg=c=>points.reduce((a,v)=>a+v[c],0)/n;
  const x=avg(0),y=avg(1);
  return points.reduce((a,[u,v])=>a+(u-x)*(v-y),0)/points.reduce((a,[u])=>a+(u-x)**2,0);
};
// Extension is recovered from two channels. The frame sees the full travel
// and the strain gauge sees the specimen only. Saturated channels cannot fit.
export function deformation(id,drive,mode,film){
  const axial=id==='14-01',length=axial?24:[30,36,24,0][mode];
  if(!length)throw new RangeError('Supports parked');
  const {EA,EI,centre}=section(film);
  const stiffness=axial?EA/length:48*EI/length**3;
  const frame=axial?(mode?160:1200):12,limit=axial?30:.5;
  const load=drive/(1/stiffness+1/frame),fixture=load/frame,travel=drive-fixture;
  return {length,EA,EI,centre,frame,travel,fixture,limit,load};
}
export function elastic(id,drive,mode,film){
  const {length,EA,EI,centre,frame,travel,fixture,limit,load}=deformation(id,drive,mode,film);
  const axial=id==='14-01',clipped=load>limit,nonlinear=!axial&&travel>length/20;
  const rows=seq(48,t=>[t*travel,Math.min(limit,t*load),t*drive]);
  const slope=clipped||nonlinear?null:fit(rows);
  const apparent=clipped||nonlinear?null:fit(rows.map(([_,f,x])=>[x,f]));
  const issue=clipped?'Load cell clipped':nonlinear?'Outside small deflection':null;
  const digits=axial?1:4;
  return {rows,axes:['Gauge mm','Force N','Frame mm','Force N'],issue,
    metrics:{length,EA,EI,centre,frame,travel,fixture,force:clipped?null:load,limit,slope,apparent},
    summary:issue??num(slope,digits)+' N/mm',lines:[
      ['Gauge',num(travel,4)+' mm'],['Fixture',num(fixture,4)+' mm'],
      ['Load',clipped?'>'+limit+' N':num(load,4)+' N'],['Apparent',issue?'—':num(apparent,digits)+' N/mm']
    ]};
}
// Recover in-phase and quadrature response from a whole number of cycles.
// Input is dimensionless strain, output Pa in shear or MPa in tension.
export function harmonics(rows){
  let sin=0,cos=0,norm=0;
  for(const [x,y,q] of rows.slice(0,-1)){
    sin+=x*y;cos+=q*y;norm+=x*x;
  }
  return {storage:sin/norm,loss:cos/norm};
}
function dynamic(id,hz,mode,film){
  const shear=id==='14-03',unit=shear?' Pa':' MPa';
  const omega=period*hz,strain=shear ? .03:.002;
  const tau=shear ? .2:[.14,.56,.035][mode],wt=tau*omega;
  const {EA,width,t,tf}=section(film);
  const base=shear?0:EA/(width*(t+tf));
  const g=shear?85:420,viscous=shear&&!mode;
  const real=viscous?0:base+g*wt*wt/(1+wt*wt);
  const imag=viscous?12*omega:g*wt/(1+wt*wt);
  const phase=Math.atan2(imag,real),amplitude=Math.hypot(imag,real);
  const signal=seq(128,t=>[strain*Math.sin(2*period*t),strain*amplitude*Math.sin(2*period*t+phase),strain*Math.cos(2*period*t)]);
  const {storage,loss}=harmonics(signal);
  const rows=signal.map(([x,y],i)=>[x,y,i/(64*hz)]);
  return {rows,axes:['Strain','Stress'+unit,'Time s','Stress'+unit],
    metrics:{hz,strain,storage,loss,phase,unit:unit.trim(),amplitude},summary:'Loss '+num(loss)+unit,
    lines:[['Storage',num(storage)+unit],['Loss',num(loss)+unit],['Lag',num(phase*360/period,1)+'°'],['Strain',num(strain*100,1)+'%']]};
}
function friction(normal,mode){
  const mu=mode ? .32:.15,radius=mode?18:12;
  const rows=seq(128,t=>{
    const a=t*period*2,v=Math.cos(a),sign=Math.abs(v)<1e-9?0:Math.sign(v);
    const f=-sign*normal*mu;
    return [radius*.5*Math.sin(a),f,t,f*radius];
  });
  const moving=rows.filter(row=>row[1]);
  const fitted=moving.reduce((n,row)=>n+Math.abs(row[1]),0)/moving.length/normal;
  return {rows,axes:['Slip mm','Force N','Stroke','N mm'],metrics:{normal,mu:fitted,radius,torque:mu*normal*radius},
    summary:'Kinetic µ '+num(fitted),lines:[['Forward',num(-normal*fitted,3)+' N'],['Return',num(normal*fitted,3)+' N'],
      ['Torque',num(normal*mu*radius,2)+' N mm'],['Radius',radius+' mm']]};
}
function indent(depth,mode){
  const radius=50,e=mode?3.2:1.8,flexure=200,x=mode?12:-12;
  // MPa = µN/µm². The probe compliance is in series with the contact.
  const rows=seq(48,t=>{
    const z=t*depth,f=4/3*e*Math.sqrt(radius*z**3);
    return [z,f,z+f/flexure];
  });
  const issue=depth>radius*.05?'Depth exceeds 5% R':null;
  const reduced=issue?null:fit(rows.map(([z,f])=>[z**1.5,f]))*.75/Math.sqrt(radius);
  const [,force,stroke]=rows.at(-1);
  return {rows,axes:['Depth µm','Force µN','Stroke µm','Force µN'],issue,
    metrics:{x,depth,stroke,force,flexure,radius,reduced},summary:issue??'Reduced '+num(reduced)+' MPa',
    lines:[['Site',x+' mm'],['Tip radius',radius+' µm'],['Flexure',num(stroke-depth,3)+' µm'],['Force',num(force,2)+' µN']]};
}
// Pan C is a sealed calibration replay. The mass and heat-flow curves are
// analytical references, reset on each run. No thermal exposure of a device.
function mass(loss,mode){
  const offset=[2,4,0][mode],start=10;
  const rows=seq(100,t=>{
    const u=Math.max(0,Math.min(1,(t-.3)*2)),blank=.2*t;
    const gross=start*(1-loss/100*u*u*(3-2*u))+offset+blank;
    return [20+100*t,gross-offset-blank,20+100*t,gross];
  });
  const [,net,,gross]=rows.at(-1),retained=100*net/rows[0][1];
  return {rows,axes:['Temp °C','Net mg','Temp °C','Gross mg'],metrics:{offset,start,net,gross,retained},
    summary:num(retained,1)+'% retained',lines:[['Gross',num(gross)+' mg'],['Tare',num(offset)+' mg'],
      ['Drift','0.20 mg'],['Net',num(net)+' mg']]};
}
function heat(energy,mode){
  const peak=[60,40,80][mode],mass=10;
  const rows=seq(100,t=>{
    const time=100*t,temp=20+time,baseline=.4+.002*time;
    const gross=baseline+energy/10*Math.max(0,1-Math.abs(temp-peak)/10);
    return [temp,gross-baseline,time,gross];
  });
  // mW·s / mg == J/g. Integrate the corrected trace against elapsed time.
  let area=0;
  for(let i=1;i<rows.length;i++)area+=(rows[i][1]+rows[i-1][1])*(rows[i][2]-rows[i-1][2])/2;
  const apex=rows.reduce((a,b)=>a[1]>b[1]?a:b);
  return {rows,axes:['Temp °C','Net mW','Time s','Gross mW'],metrics:{energy:area,perGram:area/mass,mass,peak:apex[0]},
    summary:num(area/mass)+' J/g',lines:[['Peak',apex[0]+' °C'],['Integral',num(area,1)+' mJ'],['Mass',mass+' mg'],['Ramp','1 K/s']]};
}
// Relative Planck band response over a rectangular 8–14 µm passband. The
// common scale factor cancels in inversion. Simulate reflected ambient light.
export function radiance(celsius){
  let sum=0;
  for(let i=0;i<24;i++){
    const wave=8+(i+.5)*.25;
    sum+=1/(wave**5*Math.expm1(14387.77/(wave*(273.15+celsius))));
  }
  return sum;
}
const ambient=radiance(20);
// Table inversion keeps pixel cost bounded on mobile headsets.
let table;
export function invert(flux){
  table??=seq(300,t=>radiance(t*150));
  let lo=0,hi=table.length-1;
  if(flux<table[0]||flux>table[hi])return null;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(table[mid]<flux)lo=mid;else hi=mid;
  }
  return .5*(lo+(flux-table[lo])/(table[hi]-table[lo]));
}
export function thermalField(part,temp,mode,film){
  const w=36,h=20,setting=[1,.9,.5,.25][mode];
  const pixels=[],black=part===C;
  const emissivity=black ? 1 : part===B ? .9 : film?.nm>0 ? .25 : .5;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5)/w*2-1,y=(j+.5)/h*2-1;
    if(!black&&(part===B?x*x+y*y>1:Math.abs(y)>.55)){
      pixels.push(null);continue;
    }
    const surface=black?temp:20+(temp-20)*(.18+.82*Math.exp(-4*((x-.18)**2+y*y)));
    const signal=ambient+emissivity*(radiance(surface)-ambient);
    pixels.push(invert(ambient+(signal-ambient)/setting));
  }
  const valid=pixels.filter(n=>n!=null);
  const highest=valid.length?Math.max(...valid):null;
  const issue=!valid.length?'Outside calibration':null;
  return {pixels,w,h,issue,metrics:{highest,emissivity,setting,temp,valid:valid.length},
    summary:issue??'Max '+num(highest,1)+' °C',lines:[['Source',temp+' °C'],['Surface ε',num(emissivity)],['Set ε',num(setting)],['Valid',valid.length+' px']]};
}

export function simulate({id,drive,mode,film,part}){
  switch(id){
    case '14-01':case '14-02':return elastic(id,drive,mode,film);
    case '14-03':case '14-06':return dynamic(id,drive,mode,film);
    case '14-04':return friction(drive,mode);
    case '14-05':return indent(drive,mode);
    case '14-07':return mass(drive,mode);
    case '14-08':return heat(drive,mode);
    case '14-09':return thermalField(part,drive,mode,film);
  }
}
function recipe(s,id,part){
  const lab=s.lab.materials,m=lab.stations[id],tool=tools[id],film=part===A?lab.film:null;
  return {id,part,serial:'MAT-'+items[part][1].slice(-1),film,drive:tool.levels[m.drive],mode:m.mode};
}
export function progress(id,t){
  if(!['14-01','14-02','14-05'].includes(id))return t;
  const fraction=Math.min(1,t/.85);
  return fraction*fraction*(3-2*fraction);
}
export function complete(s,id){
  const lab=s.lab.materials,task=lab.running[id];
  if(!task)return;
  const r=task.recipe,{summary,metrics,issue}=simulate(r);
  return lab.stations[id].last={...r,kind:tools[id].name,model:'CP-MAT/1',number:++lab.count,summary,metrics,issue:issue??null};
}
export function operate(s,control,dir=1,held=[]){
  const [group,id,op]=control.split(':'),tool=tools[id],lab=s.lab.materials;
  if(group!=='materials'||!ids.includes(id))return no('Unknown instrument');
  const m=lab.stations[id],task=lab.running[id],part=loaded(s,id,held);
  if(op==='view'){m.raw=!m.raw;return ok(m.raw?'Second view':'Primary view');}
  if(op==='stop'){
    if(!task)return no('At rest');
    delete lab.running[id];return ok('Stopped · last report kept');
  }
  if(task)return no('Running · press STOP first');
  if(op==='lock'||op==='arm'){
    if(!part)return no('Seat the reference first');
    m.locked=!m.locked;return ok(m.locked?'Clamped · set drive and RUN':'Lock open');
  }
  if(op==='mode'||op==='drive'){
    const count=op==='mode'?tool.modes.length:tool.levels.length;
    m[op]=(m[op]+dir+count)%count;
    return ok(op==='mode'?tool.modes[m.mode]:tool.levels[m.drive]+' '+tool.unit);
  }
  if(op!=='run')return no('Unknown material control');
  if(!part||!m.locked)return no('Seat the reference and close LOCK');
  if(id==='14-02'&&m.mode===3)return no('Parked · select a nonzero span');
  lab.running[id]={duration:tool.duration,progress:0,recipe:recipe(s,id,part)};
  return ok('Recording · '+tool.name);
}
export function hint(s,id,held=[]){
  const lab=s.lab.materials,m=lab.stations[id];
  if(lab.running[id])return 'Acquiring · STOP discards this trace';
  if(!loaded(s,id,held)){
    const part=tools[id].part,where=s.locations[part];
    return 'Seat '+items[part][0]+' from '+(where.startsWith('img-')?where.slice(4):Object.keys(homes).find(k=>homes[k]===part));
  }
  if(!m.locked)return 'Pull LOCK to secure the reference';
  if(id==='14-02'&&m.mode===3)return 'Unpark the support rollers';
  return m.last?m.last.summary+' · VIEW or release LOCK':'Choose settings · press RUN';
}
