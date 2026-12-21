// Closed-path optical references. Powers, offsets and clock ticks are model
// units. Only the shared device coordinates use physical dimensions (µm).
import {loaded,sample as mounted,isSpecimen,capture} from './session.js';
import {sample} from './specimen.js';

export const ids=['11-06','11-01','11-02','11-03','11-07','11-05','11-04','11-09','11-08','11-10'];
export const names={
  '11-06':'Optical breadboard','11-01':'LED driver','11-02':'Diode reference','11-03':'Pulse generator',
  '11-07':'Fiber link','11-05':'Power meter','11-04':'Photometry','11-09':'Phase plate',
  '11-08':'Frame camera','11-10':'MicroLED array'
};
export const items={
  'opt-lens':['Collimator','opt-rail'],
  'opt-stop':['Opaque stop','opt-parka'],
  'opt-nd':['Half filter','opt-parkb']
};
export const leads=[],jacks=[];
const opticsSlots=['opt-rail','opt-filter','opt-parka','opt-parkb','opt-parkc'];
export const bands=['Blue','Green','Red'];
const response=[.72,.90,.81]; // relative spectral sensitivity of reference meter
export const periods=[8,12,16],widths=[1,2,4,6],exposures=[1,2,4,8,16,32],gain=[.5,1,2,4];
const ok=(message,reading)=>reading?{ok:true,message,reading}:{ok:true,message};
const no=message=>({ok:false,message});
const fit=(v,min,max)=>Math.min(max,Math.max(min,v));
export function initial(){
  return {
    lock:false,focus:0,dx:0,dy:0,led:true,level:6,band:0,
    diode:false,flux:4,color:2,
    pulse:false,period:0,width:2,linked:true,loss:0,
    tap:0,cal:0,bias:0,last:null,ratio:2,subtract:true,amp:1,
    grating:false,ramp:0,pupil:3,
    exposure:2,gain:1,phase:0,frames:0,
    power:false,site:0,drive:4,thermal:false
  };
}
export function access(s,item,slot){
  const o=s.lab.optics;
  if(isSpecimen(item)){
    if(slot==='img-11-06')return o.lock?no('Open the clamp at 11-06'):ok('Specimen carrier');
    if(slot==='img-11-10')return o.power?no('Raise the array contact first'):ok('Array carrier');
    return no('Fit the carrier at 11-06 or 11-10');
  }
  if(!Object.hasOwn(items,item)||!opticsSlots.includes(slot))return no('Use a keyed mount at 11-06');
  if(slot==='opt-rail'&&item!=='opt-lens')return no('Lens seat · use FILTER');
  if(slot==='opt-filter'&&item==='opt-lens')return no('Use the LENS seat');
  return ok('Kinematic mount');
}

// Positive linear phase translates the discrete Fraunhofer pattern one
// bin per step. Normalize after truncation so the split conserves flux.
export function pupilPattern(ramp,pupil){
  const n=17,m=2*pupil+3,weights=[];
  for(let bin=-8;bin<=8;bin++){
    const r=(bin-ramp)*2*Math.PI/n;
    let a=0,b=0;
    for(let j=0;j<m;j++){a+=Math.cos(r*j);b+=Math.sin(r*j);}
    weights.push((a*a+b*b)/(n*m));
  }
  return weights;
}
export function edges(o){
  const clock=periods[o.period];
  return Array.from({length:10},(_,i)=>[clock*i,clock*i+widths[o.width]]);
}
export function litTicks(o,start,length){
  if(!o.pulse)return length;
  const period=periods[o.period],width=widths[o.width];
  const total=t=>Math.floor(t/period)*width+Math.min(t%period,width);
  return total(start+length)-total(start);
}
export function path(s,held=[]){
  const o=s.lab.optics;
  const at=(k,v)=>s.locations['opt-'+k]==='opt-'+v&&!held.includes('opt-'+k);
  const lens=at('lens','rail'),stop=at('stop','filter'),nd=at('nd','filter');
  const band=o.diode?o.color:o.band;
  const peak=(o.diode?o.flux:o.led?o.level:0)/8;
  const coupling=o.linked?1-.125*o.loss:0;
  const fiber=peak*coupling;
  const thru=stop?0:nd?.5:1;
  const gate=o.pulse?widths[o.width]/periods[o.period]:1;
  const power=fiber*thru*(lens?1:.25);
  const spectrum=[0,0,0];spectrum[band]=fiber;
  const diffract=o.grating?pupilPattern(o.ramp,o.pupil):null;
  const fraction=diffract?diffract[8+o.ramp]:1;
  const sigma=(lens?390:760)*(1+.12*o.focus);
  const spacing=150-6.25*o.focus;
  const beam={x:100*o.dx+(o.grating?100*o.ramp:0),y:100*o.dy,sigma};
  const meterPower=power*.1*gate*Math.exp(-.5*(o.tap/1.6)**2);
  const dark=.002;
  const raw=meterPower*response[band]+dark;
  const corrected=Math.max(0,raw-o.bias)/response[o.cal];
  const message=!peak?'Driver off':!coupling?'Fiber open':stop?'Path blocked':!lens?'Divergent beam':nd?'Half filter':'Direct path';
  return {lens,stop,nd,spacing,band,peak,coupling,fiber,spectrum,power,gate,meterPower,raw,corrected,beam,diffract,
    target:.9*power*fraction,spread:.9*power*(1-fraction),message};
}
export const atBeam=({x,y,sigma},u,v)=>Math.exp(-.5*((u-x)**2+(v-y)**2)/sigma**2);
const field=spec=>Math.max(spec.width*1.1,spec.height*1.85);
const read=(o,signal)=>Math.min(1,Math.max(0,signal)*gain[o.gain]);
// Integrate a finite shutter over the same clock as the pulse generator.
// The calibrated camera average is evaluated on a fixed detector lattice.
export function camera(o,p,spec){
  const duration=exposures[o.exposure];
  const start=48*o.frames+o.phase;
  const ticks=litTicks(o,start,duration);
  const multiplier=p.target*ticks/4*gain[o.gain],fov=field(spec);
  const view={mode:'bright',aspect:16/9,fov,beam:p.beam,blur:2+Math.abs(o.focus)*7,
    gain:multiplier,noise:.006,seed:o.frames,scale:true};
  let sum=0,clip=0;
  for(let j=0;j<18;j++)for(let i=0;i<32;i++){
    const u=(i-15.5)*fov/32,v=(j-8.5)*fov/32;
    const intensity=sample(spec,u,v)*atBeam(p.beam,u,v)*p.target*ticks/4;
    const value=read(o,intensity);
    if(value>=1)clip++;sum+=value;
  }
  return {view,metrics:{start,duration,ticks,mean:sum/576,clip,power:p.target,band:p.band}};
}
function marked(spec,index){
  return spec.marks[index%spec.marks.length]??[0,0];
}
export function photometry(o,p,spec){
  const sites=[marked(spec,0),marked(spec,1)];
  const [a,b]=sites.map(([x,y])=>sample(spec,x,y)*atBeam(p.beam,x,y)*p.target);
  const weight=o.ratio/4,signal=weight*a+(1-weight)*b;
  const raw=(signal+.04)*gain[o.amp];
  const baseline=.04*gain[o.amp];
  const value=Math.min(1,raw)-(o.subtract?baseline:0);
  return {a,b,weight,signal,clipped:raw>=1,value,baseline,sites};
}
export function array(o,spec){
  const [x,y]=marked(spec,o.site),beam={x,y,sigma:125};
  const flux=o.power?o.drive/8:0;
  const view={mode:o.thermal?'false':'bright',aspect:16/9,fov:field(spec),beam:o.thermal?{x,y,sigma:230}:beam,
    gain:flux*2,scale:true,blur:o.thermal?21:2,noise:.005};
  return {view,metrics:{site:o.site+1,x,y,flux,return:sample(spec,x,y)*flux,thermal:Number(o.thermal)}};
}

export const controls={
  '11-06':[['dx','X'],['dy','Y'],['focus','FOCUS'],['lock','CLAMP','lever']],
  '11-01':[['led','LED','lever'],['level','LEVEL'],['band','BAND']],
  '11-02':[['diode','DIODE','lever'],['flux','FLUX'],['color','BAND']],
  '11-03':[['pulse','GATE','lever'],['period','PERIOD'],['width','WIDTH']],
  '11-07':[['linked','LINK','lever'],['loss','LOSS']],
  '11-05':[['tap','OFFSET'],['cal','BAND'],['zero','ZERO','button'],['store','STORE','button']],
  '11-04':[['ratio','A / B'],['amp','GAIN'],['subtract','DARK −','lever'],['store','STORE','button']],
  '11-09':[['grating','RAMP','lever'],['ramp','SHIFT'],['pupil','PUPIL']],
  '11-08':[['exposure','SHUTTER'],['gain','GAIN'],['phase','DELAY'],['take','FRAME','button']],
  '11-10':[['power','CONTACT','lever'],['site','SITE'],['drive','DRIVE'],['thermal','HEAT','lever'],['take','FRAME','button']]
};
// Handles on the moving parts operate the same mechanisms as the rail.
export const handles={
  '11-06':['arm','lock'],'11-07':['coupler','linked'],
  '11-05':['traverse','tap'],'11-10':['press','power']
};
const limits={dx:[-4,4],dy:[-3,3],focus:[-4,4],level:[1,8],flux:[1,8],loss:[0,6],
  tap:[-5,5],ratio:[0,4],ramp:[-5,5],pupil:[1,7],drive:[1,8]};
const cycles={band:3,color:3,period:3,width:4,cal:3,amp:4,exposure:6,gain:4,phase:8,site:4};
export function operate(s,control,dir=1,held=[]){
  const [prefix,id,op,...extra]=control.split(':'),o=s.lab.optics;
  const k=op&&handles[id]?.[0]===op?handles[id][1]:op;
  const command=ids.includes(id)&&controls[id].find(c=>c[0]===k);
  if(prefix!=='optics'||extra.length||!command||![-1,1].includes(dir))return no('Unknown optical control');
  const [,label,mode]=command;
  if(mode==='lever'){
    if(!o[k]&&(k==='power'||k==='lock')&&!mounted(s,id,held))return no('Seat the specimen before clamping');
    o[k]=!o[k];
    return ok(label+' · '+(o[k]?'ON':'OFF'));
  }
  if(!mode){
    if(k==='site'&&o.power)return no('Raise contact before indexing');
    if(Object.hasOwn(limits,k)){
      const next=fit(o[k]+dir,...limits[k]);if(next===o[k])return no('Travel limit');o[k]=next;
    }else{
      const n=cycles[k];o[k]=(o[k]+n+dir)%n;
    }
    const values={band:bands,color:bands,cal:bands,period:periods,width:widths,amp:gain,gain,exposure:exposures};
    return ok(label+' · '+(values[k]?.[o[k]]??(k==='site'?o[k]+1:o[k])));
  }
  const p=path(s,held);
  if(k==='zero'){
    if(p.meterPower>0)return no('Insert the stop at 11-06 to zero');
    o.bias=p.raw;return ok('Dark reference removed');
  }
  if(id==='11-05'){
    const reading={corrected:p.corrected,value:p.corrected.toFixed(5)+' rel',offset:o.tap,cal:o.cal,band:p.band,raw:p.raw,bias:o.bias};
    o.last=reading;return ok('Meter · '+reading.value,reading);
  }
  const mount=id==='11-10'?id:'11-06';
  const spec=mounted(s,mount,held);
  if(!spec)return no('Load a carrier at '+mount);
  if(id==='11-10'?!o.power:!o.lock)return no('Clamp the carrier at '+mount);
  if(id==='11-04'){
    const {a,b,weight,clipped,value}=photometry(o,p,spec);
    return ok('Weighted · '+value.toFixed(4),{serial:spec.serial,a,b,weight,clipped,value:value.toFixed(4)+' rel'});
  }
  const isArray=id==='11-10';
  const frame=isArray?array(o,spec):camera(o,p,spec);
  const saved=capture(s,id,held,{item:loaded(s,mount,held),sample:spec,
    mode:isArray?o.thermal?'Heat proxy':'MicroLED':'Camera',...frame});
  if(saved.ok&&!isArray)o.frames++;
  return saved;
}
export function hint(s,id,held=[]){
  const o=s.lab.optics;
  if(id==='11-06')return !loaded(s,id,held)?'Dock REF from 12-01 or a device on right':o.lock?'Adjust X / Y · capture at 11-08':'Clamp the carrier · lens and filter lift';
  if(id==='11-10')return !loaded(s,id,held)?'Seat a carrier for array mapping':o.power?'Switch HEAT or capture frame':'Choose site then lower contact';
  if((id==='11-04'||id==='11-08')&&!o.lock)return 'Load and clamp at 11-06';
  return ({
    '11-01':'Drive LED · diode takes priority',
    '11-02':'Compare the sealed diode reference',
    '11-03':'Gate the light on a shared clock',
    '11-04':'Weight the two marked sites',
    '11-05':'Zero with stop then match the band',
    '11-07':'Pull coupler to interrupt the path',
    '11-08':'Capture mounted target to the archive',
    '11-09':'Shift the order or change the pupil'
  })[id]??'';
}
