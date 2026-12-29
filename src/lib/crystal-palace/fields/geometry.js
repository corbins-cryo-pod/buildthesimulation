// One world unit is one micrometre. This is the only conversion of device mm.
import {Matrix4, Vector3} from 'three';
import {getDeviceModel, getContactGeometry} from '../../devices/catalog.js';
import {specimens} from './cells.js';
import {instruments} from './instruments.js';

export const probes=instruments.map(([id,name,anchor])=>{
  const model=getDeviceModel(id), sites=getContactGeometry(model);
  const circle=model.kind==='flat-cuff'||model.siteShape==='circle';
  const size=1000*(model.siteSize??model.contacts[anchor].diameter);
  return {id,name,model,sites,anchor,size,circle};
});

export function defaultPose(probe) {
  return {site:probe.anchor,ref:probe.model.kind==='neuropixels'?12:-1,x:-54,y:0,z:probe.size>100?-310:-55,spin:0,tilt:0};
}
export const initial={cell:specimens[0].id,device:probes[0].id,mode:'stim',...defaultPose(probes[0]),
  sigma:.3,drive:1,phase:200,input:1,target:-1,neighbor:0,layer:'voltage',slice:0,frame:-1};
export const limits={x:[-40000,40000],y:[-40000,40000],z:[-40000,40000],spin:[-180,180],tilt:[-180,180],
  sigma:[.05,2],drive:[0,20],phase:[20,1000],input:[0,5],neighbor:[0,1000],slice:[-20000,20000],
  target:[-1,10000],frame:[-1,300]};
export function fromSearch(search){
  const p=new URLSearchParams(search), state={...initial};
  const cell=specimens.find(s=>s.id===p.get('cell'))??specimens.find(s=>s.tissue===p.get('anatomy'));
  const probe=probes.find(s=>s.id===p.get('device'))??probes[0];
  Object.assign(state,defaultPose(probe),{cell:cell?.id??state.cell,device:probe.id});
  if(p.get('mode')==='record') state.mode='record';
  if(['field','membrane','off'].includes(p.get('layer'))) state.layer=p.get('layer');
  for(const [key,[lo,hi]] of Object.entries({...limits,site:[0,probe.sites.length-1],ref:[-1,probe.sites.length-1]})){
    const n=Number(p.get(key));
    if(!p.get(key)?.trim()||!Number.isFinite(n)||n<lo||n>hi) continue;
    if(['frame','target','site','ref','phase'].includes(key)&&!Number.isInteger(n)) continue;
    state[key]=n;
  }
  if(state.ref===state.site) state.ref=-1;
  state.phase=10*Math.round(state.phase/10);
  return state;
}

export function placement(state){
  const probe=probes.find(p=>p.id===state.device);
  const {model,sites,anchor,size,circle}=probe;
  const long=!['surface-grid','time4h'].includes(model.kind);
  // Rotate the probe face toward +Z, then use a rigid pose about a fixed pad.
  // Changing the selected electrode never translates the body.
  const matrix=new Matrix4().makeTranslation(state.x,state.y,state.z)
    .multiply(new Matrix4().makeRotationZ(state.spin*Math.PI/180))
    .multiply(new Matrix4().makeRotationY(state.tilt*Math.PI/180))
    .multiply(new Matrix4().makeRotationZ(model.kind==='neuropixels'?Math.PI:0))
    .multiply(new Matrix4().makeRotationX(long?-Math.PI/2:0))
    .multiply(new Matrix4().makeScale(1000,1000,1000))
    .multiply(new Matrix4().makeTranslation(...sites[anchor].positionMm.map(x=>-x)));
  const at=i=>new Vector3(...sites[i].positionMm).applyMatrix4(matrix);
  const u=new Vector3(1,0,0).transformDirection(matrix);
  const v=new Vector3(0,long?0:1,long?1:0).transformDirection(matrix);
  function pad(index,sign) {
    const center=at(index);
    const samples=[];
    // Equal area midpoint grid for squares, equal area sunflower for disks.
    const count=size>100?16:8;
    const total=count*count;
    const epsilon=size*(circle?1:2/Math.sqrt(Math.PI))/(4*count);
    for(let k=0;k<total;k++){
      const r=Math.sqrt((k+.5)/total)*size/2, theta=k*Math.PI*(3-Math.sqrt(5));
      const dx=circle?r*Math.cos(theta):size*((k%count+.5)/count-.5);
      const dy=circle?r*Math.sin(theta):size*((Math.floor(k/count)+.5)/count-.5);
      const point=center.clone().addScaledVector(u,dx).addScaledVector(v,dy);
      samples.push({p:point.toArray(),epsilon,weight:sign/total});
    }
    return {index,center:center.toArray(),samples};
  }
  const site=pad(state.site,1), ref=state.ref<0?null:pad(state.ref,-1);
  return {probe,matrix,at,site,ref,samples:site.samples.concat(ref?.samples??[])};
}

// Conservative collision check in local millimetres. Expand the substrate
// envelope by each segment radius. The shank taper and cuff corners are boxed.
export function intersectsDevice(cell,placed,offset=0){
  const {model:m}=placed.probe, inverse=placed.matrix.clone().invert();
  const half=m.width/2, h=m.thickness/2;
  const boxes=m.kind==='time4h'?[-.1,.1].map(z=>[[-half,0,z-h],[half,m.length,z+h]]):
    m.kind==='neuropixels'?[[[-half,-h,0],[half,h,m.length]]]:
    m.kind==='flat-cuff'?cuffBoxes(m):[[[-half,-m.length/2,-m.thickness],[half,m.length/2,0]]];
  const p=new Vector3(),q=new Vector3();
  const [dx,dy,dz]=Array.isArray(offset)?offset:[offset,0,0];
  const point=(v,a)=>v.set(a[0]+dx,a[1]+dy,a[2]+dz).applyMatrix4(inverse);
  function crosses(radius){
    for(const [lo,hi] of boxes){
      let enter=0,exit=1;
      for(let k=0;k<3;k++){
        const start=p.getComponent(k), delta=q.getComponent(k)-start;
        if(Math.abs(delta)<1e-15){
          if(start<lo[k]-radius||start>hi[k]+radius){enter=2;break;}
        }else{
          const a=(lo[k]-radius-start)/delta,b=(hi[k]+radius-start)/delta;
          enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
        }
      }
      if(enter<=exit) return true;
    }
    return false;
  }
  for(const n of cell.nodes){
    if(!n.areaUm2) continue;
    if(n.kind==='soma'&&cell.info.tissue!=='cochlea'){
      point(p,n.centerUm);q.copy(p);
      if(crosses(n.diameterUm/2000)) return true;
    }else for(let j=1;j<n.pathUm.length;j++){
      point(p,n.pathUm[j-1]);point(q,n.pathUm[j]);
      if(crosses(Math.max(n.pathDiameterUm[j-1],n.pathDiameterUm[j])/2000))return true;
    }
  }
  return false;
}

function cuffBoxes(m){
  const w=m.innerWidth/2,h=m.innerHeight/2,t=m.wallThickness;
  return [[[-w-t,h,0],[w+t,h+t,m.length]],[[-w-t,-h-t,0],[w+t,-h,m.length]],
    [[w,-h,0],[w+t,h,m.length]],[[-w-t,-h,0],[-w,h,m.length]]];
}
