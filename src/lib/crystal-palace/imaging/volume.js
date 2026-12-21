// Section and projection fixtures. Only dry replicas of accepted devices enter
// these compact teaching instruments. Each exposure freezes its own geometry.
// No destructive edit, wet preparation or instrument recipes are represented.
import {column,sample as density} from './specimen.js';
import {sample,capture,loaded,isSpecimen} from './session.js';
import {scanner} from './volume-ct.js';

export const items={}, leads=[], jacks=[];
export const consoleId='01-04';
export const instruments={
  // Label, physical dial, dial detents, generic hardware profile, axial series
  '13-01':['FE-SEM','RELIEF',[1,2,3,4],'column'],
  '13-02':['FIB-SEM','ΔZ µm',[.025,.05,.1,.2],'dual',true],
  '13-03':['PLASMA FIB','ΔZ µm',[1,2,4,8],'plasma',true],
  '13-04':['BLOCK FACE','ΔZ µm',[.1,.25,.5,1],'block',true],
  '13-05':['TEM','SLAB µm',[.1,.2,.4,.8],'lens'],
  '13-06':['CRYO TEM','TILT °',[-30,-15,0,15,30],'tilt'],
  '13-07':['ULTRAMICROTOME','ΔZ µm',[.02,.04,.08,.16],'knife',true],
  '13-08':['LOCK REPLICA','DRIFT',[0,1,2,3],'press'],
  '13-09':['SUBSTITUTION','PHASE',[0,1,2,3],'drum'],
  '13-10':['VACUUM COATER','SHELL',[0,1,2,3],'bell'],
  '13-11':['DRYER','STRAIN %',[0,2,4,6],'vessel'],
  '13-12':['GLOW DISCHARGE','MASK',[0,1,2,3],'ring'],
  '13-13':['CRYOSTAT','ΔZ µm',[.25,.5,1,2],'cabinet',true],
  '13-14':['ROTARY CUT','ΔZ µm',[1,2,3,4],'rotary',true],
  '13-15':['MICRO CT','VIEWS',[16,32,48,64],'ct',true]
};
export const ids=[...Object.keys(instruments),consoleId];
export const isStack=id=>!!instruments[id]?.[4];
const ok=message=>({ok:true,message}), no=message=>({ok:false,message});
const ring=(i,n)=>(i+n)%n, clip=(x,a,b)=>Math.min(b,Math.max(x,a));
const round=x=>Math.round(x*1e5)/1e5;
const home=()=>({i:0,j:0,index:8,angle:2});
export function initial(){
  return {running:{},stations:Object.fromEntries(Object.keys(instruments).map(id=>[id,{
    locked:false,skip:false,target:0,origin:null,setting:id==='13-06'?2:1,zoom:0
  }])),last:{},stack:null,cursor:home()};
}

export function access(s,item,slot,held=[],leaving=false){
  const id=slot.slice(4),q=s.lab.volume;
  if(slot!=='img-'+id||!Object.hasOwn(instruments,id)||!isSpecimen(item))return no('Use a dry replica carrier');
  if(q.stations[id].locked||q.running[id])return no('Release the carrier latch first');
  return ok(leaving?'Carrier free':'Seated · close latch');
}
export function placed(s,item,from,to){
  // A previously stored frame remains available in the archive; a new
  // insertion may not be mistaken for that frame, even for the same serial.
  const id=to.slice(4),q=s.lab.volume;
  delete q.last[id];
  q.stations[id].target=0;
  q.stations[id].origin=null;
}
const scanMode=id=>id==='13-15'?'ct':['13-05','13-06'].includes(id)?'tem':'sem';
const zAt=(v,index)=>round(v.center+(index-(v.planes-1)/2)*v.dz);
export function recipe(id,spec,deck){
  const [method,parameter,values]=instruments[id],setting=values[deck.setting];
  const stack=isStack(id),ct=id==='13-15';
  const width=ct?65:129,height=ct?41:81;
  const fov=Math.max(spec.width,spec.height*width/height)*1.07/2**deck.zoom;
  // Sample centres are on the wafer datum. Model depth is independent of
  // lateral pitch and the console labels this anisotropy explicitly.
  const {x:cx=0,y:cy=0,z}=deck.origin??{};
  const metalPlane=Math.min(.05,(spec.nm||200)/2000);
  const center=stack||scanMode(id)==='tem'?(z??metalPlane):0;
  return {source:id,method,parameter,setting,width,height,cx,cy,zoom:deck.zoom,
    pitch:fov/width,center,dz:stack?(ct?(spec.kind==='board'?23:spec.kind==='plate'?11:6):setting):0,index:stack?8:0,
    planes:stack?17:1,missing:stack&&deck.skip?9:null,
    x:cx,y:cy,z:center};
}
export function position(v,cursor){
  return {x:round(v.cx+cursor.i*v.pitch),y:round(v.cy+cursor.j*v.pitch),z:zAt(v,cursor.index)};
}
const caches=new WeakMap();
function cache(frame){
  let result=caches.get(frame);
  if(!result){
    result={slices:[]};caches.set(frame,result);
  }
  return result;
}
// CT acquisitions use the same grid. Hold just one set of detector rays
// across the retained archive, rather than one projection matrix per scan.
let currentScanner;
// The same signed sample coordinates drive each orthogonal reslice. Keep
// missing data distinct from a measured zero, including during reconstruction and export.
function section(frame,index){
  const v=frame.volume,{width:w,height:h,source:id,setting:k}=v;
  const z=zAt(v,index),pixels=new Uint8ClampedArray(w*h);
  for(let j=0;j<h;j++){
    const y=v.cy+((h-1)/2-j)*v.pitch;
    for(let i=0;i<w;i++){
      const x=v.cx+(i-(w-1)/2)*v.pitch;
      pixels[j*w+i]=255*density(frame.sample,x,y,z);
    }
  }
  if(id==='13-15'){
    if(currentScanner?.views!==k)currentScanner=scanner(w,h,k);
    return currentScanner.reconstruct(currentScanner.project(pixels));
  }
  return pixels;
}
function projection(frame){
  const {volume:v,sample:spec}=frame;
  const {width:w,height:h,source:id,setting:k,pitch:p}=v;
  const pixels=new Uint8ClampedArray(w*h);
  const row=i=>Math.floor(i/w),x=i=>v.cx+(i%w-(w-1)/2)*p,y=i=>v.cy+((h-1)/2-row(i))*p;
  if(id==='13-05'||id==='13-06'){
    // Integrate the intersection lengths in the virtual TEM slab. The
    // tilt fixture additionally shears columns through the centre of the
    // digital section. Contrast is an attenuation proxy, not calibrated.
    const tilt=id==='13-06'?k*Math.PI/180:0,slab=id==='13-05'?k:60;
    for(let i=0;i<pixels.length;i++){
      let mass=0;
      if(tilt){
        for(let step=0;step<24;step++){
          const q=slab*((step+.5)/24-.5);
          mass+=density(spec,x(i)+q*Math.tan(tilt),y(i),v.center+q)/24;
        }
      }else for(const [a,b,r] of column(spec,x(i),y(i))){
        mass+=r*Math.max(0,Math.min(v.center+slab/2,b)-Math.max(v.center-slab/2,a))/slab;
      }
      pixels[i]=245*Math.exp(-2.8*mass/Math.cos(tilt));
    }
    return pixels;
  }
  const raw=new Float32Array(w*h);
  for(let i=0;i<raw.length;i++){
    const scale=id==='13-11'?1/(1-k*.01):1;
    raw[i]=density(spec,x(i)*scale,y(i)*scale);
  }
  for(let i=0;i<raw.length;i++){
    const value=raw[i],a=i%w?raw[i-1]:value,b=i%w<w-1?raw[i+1]:value;
    const u=i>=w?raw[i-w]:value,d=i<raw.length-w?raw[i+w]:value;
    let q=value;
    // The processing exhibits are dry, reversible image-space analogues.
    // Their dials perturb a digital control, never the source device.
    if(id==='13-01')q=.1+value*.73+k*((a-b)*.07+Math.hypot(a-b,u-d)*.12);
    if(id==='13-08'){
      q=value*.6;
      for(let j=1;j<=k;j++)q+=.4*raw[i-Math.min(j,i%w)]/k;
      if(!k)q=value;
    }
    if(id==='13-09')q=value?(.12+value*(1-.2*k)+.16*k*(1-value)):0;
    if(id==='13-10')q=Math.max(value,Math.max(a,b,u,d)*k/4);
    if(id==='13-12')q=value*(1-.17*k*Math.hypot(x(i)-v.cx,y(i)-v.cy)/(w*p/2));
    pixels[i]=q*255;
  }
  return pixels;
}
export function sliceRaster(frame,index=frame.volume.index){
  const v=frame.volume,c=cache(frame);
  if(!Number.isInteger(index)||index<0||index>=v.planes||index===v.missing)
    return {width:v.width,height:v.height,pixels:new Uint8ClampedArray(v.width*v.height),valid:false};
  return c.slices[index]??={width:v.width,height:v.height,valid:true,
    pixels:v.planes===1?projection(frame):section(frame,index)};
}
export function orthogonal(frame,cursor){
  const {width,height,planes}=frame.volume;
  const i=(width-1)/2+cursor.i,j=(height-1)/2-cursor.j;
  const rows=Array.from({length:planes},(_,r)=>sliceRaster(frame,planes-1-r));
  const xz=rows.map(row=>row.valid?row.pixels.slice(j*width,(j+1)*width):null);
  const yz=rows.map(row=>row.valid?Uint8ClampedArray.from({length:height},(_,k)=>row.pixels[(height-1-k)*width+i]):null);
  return {xz,yz,xy:rows[planes-1-cursor.index],i,j};
}
function metadata(frame,cursor){
  const {sample:spec,volume:v}=frame;
  const {x,y,z}=position(v,cursor),image=sliceRaster(frame,cursor.index);
  const mean=image.valid?round(image.pixels.reduce((a,b)=>a+b,0)/image.pixels.length):null;
  const view={mode:scanMode(v.source),x:v.cx,y:v.cy,z,fov:v.pitch*v.width,aspect:v.width/v.height,section:v.planes>1,thickness:v.dz||.1,scale:true};
  const metrics={x,y,z,planes:v.planes-(v.missing===null?0:1),pitch:round(v.pitch),...(image.valid?{mean}:{})};
  return {mode:v.method,view,metrics,volume:{...v,index:cursor.index,x,y,z,mean,angle:cursor.angle},sample:spec,item:spec.item};
}
export function complete(s,id){
  const q=s.lab.volume,job=q.running[id];
  if(!job)return;
  const result=capture(s,id,[],metadata(job.frame,{...home(),index:job.frame.volume.index}));
  if(result.ok){
    caches.set(result.reading,cache(job.frame));
    q.last[id]=result.reading;
    if(isStack(id)){q.stack=result.reading;q.cursor=home();}
    return result.reading;
  }
}
export function operate(s,control,dir=1,held=[]){
  const [prefix,id,op,...tail]=control.split(':');
  if(prefix!=='volume'||!ids.includes(id)||tail.length||![1,-1].includes(dir))return no('Invalid control');
  const q=s.lab.volume;
  if(id===consoleId){
    if(!q.stack)return no('Acquire a series on 13-02 or 13-15');
    const c=q.cursor,v=q.stack.volume;
    if(op==='save'){
      const result=capture(s,id,held,{...metadata(q.stack,c),parent:q.stack.n});
      if(result.ok)q.last[id]=result.reading;
      return result;
    }
    if(op==='angle')c.angle=ring(c.angle+dir,24);
    else if(op==='z')c.index=ring(c.index+dir,v.planes);
    else if(op==='x')c.i=clip(c.i+dir,-(v.width-1)/2,(v.width-1)/2);
    else if(op==='y')c.j=clip(c.j+dir,-(v.height-1)/2,(v.height-1)/2);
    else if(op==='home')q.cursor=home();
    else return no('Choose an axis');
    return ok(q.cursor.index===v.missing?'Missing slice · no interpolation':'Section '+(q.cursor.index+1)+' of '+v.planes);
  }
  const deck=q.stations[id];
  if(q.running[id]){
    if(op!=='stop')return no('In motion · stop first');
    delete q.running[id];return ok('Cancelled · previous frame retained');
  }
  if(op==='lock'){
    if(!deck.locked&&!loaded(s,id,held))return no('Load a specimen first');
    deck.locked=!deck.locked;
    return ok(deck.locked?'Captured in stage · press SCAN':'Latch released');
  }
  if(op==='target'){
    if(!deck.locked)return no('Close the carrier latch');
    const spec=sample(s,id,held);
    if(!spec)return no('Seat the carrier');
    // Recall the registered microscope point only for this exact revision.
    // Marks stay in substrate coordinates even through a cutaway tilt.
    const p=s.lab.micro?.register[spec.item];
    const options=[null];
    if(p?.source===JSON.stringify([spec.item,spec.serial,spec.revision]))
      options.push({label:'Scope',x:p.x,y:p.y,z:p.z});
    spec.marks.forEach(([x,y],i)=>options.push({label:'M'+(i+1),x,y}));
    deck.target=ring(deck.target+dir,options.length);
    deck.origin=options[deck.target];
    return ok(deck.origin?deck.origin.label+' · '+deck.origin.x+', '+deck.origin.y+' µm':'Centred field');
  }
  if(op==='set'){
    const [,label,values]=instruments[id];
    deck.setting=ring(deck.setting+dir,values.length);
    return ok(label+'   '+values[deck.setting]);
  }
  if(op==='zoom'){
    deck.zoom=ring(deck.zoom+dir,4);
    return ok('Field ×'+2**deck.zoom);
  }
  if(op==='gap'&&isStack(id)){
    deck.skip=!deck.skip;
    return ok(deck.skip?'Drop slice 10 on next acquisition':'Record all planes');
  }
  if(op!=='scan')return no('No such control');
  if(!deck.locked)return no('Close the latch');
  const spec=sample(s,id,held);
  if(!spec)return no('Load a device or calibrated reference');
  q.running[id]={progress:0,duration:isStack(id)?2.25:1.6,frame:{sample:spec,volume:recipe(id,spec,deck)}};
  return ok(isStack(id)?'Acquiring replica stack':'Reading replica');
}
export function hint(s,id,held=[]){
  const q=s.lab.volume;
  if(id===consoleId)return !q.stack?'Acquire a stack at 13-02':q.cursor.index===q.stack.volume.missing?'Missing slice · turn Z':'Turn XYZ or rotate volume · save plane';
  if(q.running[id])return 'Acquiring · keep carrier seated';
  if(!loaded(s,id,held))return 'Bring a device or REF from 12-01';
  if(!q.stations[id].locked)return 'Close carrier latch';
  return q.last[id]?'Release latch or repeat scan':'Turn dials · press SCAN';
}
