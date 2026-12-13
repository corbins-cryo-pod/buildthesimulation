// Experimental geometry substitution. No changes to the fitted stub benchmark.
import {createActiveCable,stepActiveCable} from '../../cortex/active-cable.js';
import {release,field} from './device.js';
import {round} from './experiment.js';

export const axonIds=[571654895,601927090,508378649];
export const commands=['00','10','01','11','soma'];
export const axonSchema='palace-propagation/1';
export const names=['Neither','A only','B only','Both','Soma check'];
export const defaultProtocol={dx:20,dt:.005,gap:10,drive:20};
export const assetPath=(id,dx)=>'/models/cortex/propagation/arbor-'+id+'-'+dx+'.json.gz';
export function validateGeometry(model,id,dx){
  if(model?.schema!=='palace-arbor/1'||model.specimenId!==id||model.dx!==dx||
     !axonIds.includes(id)||![10,20].includes(dx)||!Array.isArray(model.nodes)||!model.nodes.length||
     model.nodes[0].sectionType!=='soma'||!model.nodes.every((n,i)=>Number.isInteger(n.parent)&&
       (i===0?n.parent===-1:n.parent>=0&&n.parent<i&&n.edgeUs>0)&&Number.isFinite(n.areaUm2)&&
       n.areaUm2>=0&&n.lengthUm>=0&&n.centerUm.every(Number.isFinite)))throw Error('Axon reconstruction does not match this cell and mesh.');
  return model;
}
export async function readAsset(file){
  const res=await fetch(file);
  if(!res.ok)throw Error('Could not load the axon experiment. Check the connection and retry.');
  const bytes=await res.arrayBuffer();
  const prefix=new Uint8Array(bytes,0,Math.min(bytes.byteLength,2));
  if(prefix[0]===31&&prefix[1]===139)
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function loadArbor(id,dx){
  return validateGeometry(await readAsset(assetPath(id,dx)),id,dx);
}

// A parent-first traversal retains junctions but gives them zero path length.
// Measure from the first axonal section even when the axon leaves a dendrite.
export function tracePath(nodes){
  const dist=new Float64Array(nodes.length),parents=new Set(),axon=[],roots=[];
  nodes.forEach((node,i)=>{
    if(node.sectionType!=='axon')return;
    const p=node.parent;
    if(nodes[p]?.sectionType!=='axon')roots.push(i);
    parents.add(p);
    dist[i]=(dist[p]||0)+node.lengthUm;
    if(node.areaUm2)axon.push(i);
  });
  if(roots.length!==1)throw Error('Expected one connected axon.');
  const tips=[];
  nodes.forEach((n,i)=>{
    if(n.sectionType==='axon'&&!parents.has(i))tips.push(n.areaUm2?i:n.parent);
  });
  tips.sort((a,b)=>dist[b]-dist[a]||a-b);
  let cursor=tips[0];const route=[];
  while(nodes[cursor]?.sectionType==='axon'){
    if(nodes[cursor].areaUm2)route.push(cursor);
    cursor=nodes[cursor].parent;
  }
  route.reverse();
  const length=dist[tips[0]],arc=i=>dist[i]-nodes[i].lengthUm/2;
  const probes=[.1,.5,.9].map(f=>route.reduce((best,i)=>Math.abs(arc(i)-length*f)<Math.abs(arc(best)-length*f)?i:best,route[0]));
  if(!length||new Set(probes).size!==3)throw Error('Insufficient axon length for three probes.');
  return {axon,route,tips,length,probes,distance:probes.map(arc)};
}

// A crossing by itself may be a polarization transient. Require a positive
// peak and return below -40 mV. Flag additional crossings rather than fitting
// a velocity through different events. Times are interpolated in solver time.
export function eventTracker(n){
  const first=new Float64Array(n).fill(-1),peak=new Float64Array(n).fill(-Infinity);
  const peakAt=new Float64Array(n),recovered=new Uint8Array(n),multiple=new Uint8Array(n);
  return {
    sample(i,a,b,t,dt){
      if(a< -25&&b>=-25){
        const time=t+dt*(-25-a)/(b-a);
        if(first[i]<0)first[i]=time;
        else multiple[i]=1;
      }
      if(first[i]<0)return;
      if(t+dt<=first[i]+3&&b>peak[i]){peak[i]=b;peakAt[i]=t+dt;}
      if(peak[i]>=0&&b< -40)recovered[i]=1;
    },
    event(i){
      if(first[i]<0)return {status:'silent',time:null};
      const status=first[i]<1||multiple[i]||!recovered[i]?'uncertain':'event';
      return {status,time:round(first[i]),peak:round(peak[i]),peakAt:round(peakAt[i]),multiple:!!multiple[i]};
    }
  };
}
export function classify(path,events,dt){
  const probes=path.probes.map(i=>events[i]);
  const between=path.route.slice(path.route.indexOf(path.probes[0]),path.route.indexOf(path.probes[2])+1).map(i=>events[i]);
  if(between.every(e=>e.status==='silent'))return {direction:'silent',speed:null};
  if(between.some(e=>e.status!=='event'))return {direction:'uncertain',speed:null};
  // Require resolved ordering at the three probes and no material reversal
  // on any intervening membrane compartment. Use both crossing and peak time.
  for(const sign of [1,-1]){
    const ordered=['time','peakAt'].every(key=>probes.every((e,j)=>!j||sign*(e[key]-probes[j-1][key])>=2*dt-1e-8));
    const continuous=between.every((e,j)=>!j||sign*(e.time-between[j-1].time)>=-dt-1e-8);
    if(ordered&&continuous){
      const delay=Math.abs(probes[2].time-probes[0].time);
      return {direction:sign>0?'outward':'inward',speed:round((path.distance[2]-path.distance[0])/(1000*delay))};
    }
  }
  return {direction:'uncertain',speed:null};
}
export function runCommand(initial,path,pads,p,command,progress=()=>{}){
  if(!commands.includes(command))throw Error('Unsupported drive.');
  const {dt,drive}=p,soma=command==='soma',c=structuredClone(initial);
  const first=Float64Array.from(pads[0],(x,i)=>soma?0:-drive*(command[0]*x+command[1]*pads[1][i]));
  const second=first.map(x=>-x),inj=new Float64Array(c.n);
  const record=[0,...path.probes],watched=[0,...path.axon],track=eventTracker(c.n);
  const traces=record.map(i=>[round(c.voltageMv[i])]);
  const steps=Math.round(24/dt),stride=Math.round(.02/dt);
  for(let k=0;k<steps;k++){
    const t=k*dt;
    inj[0]=soma&&t>=1&&t<4?2:0;
    const extracellularMv=soma?undefined:t>=1&&t<1.2?first:t>=1.3&&t<1.5?second:undefined;
    stepActiveCable(c,dt,{extracellularMv,injectionNa:inj});
    for(const i of watched)track.sample(i,c.previous[i],c.voltageMv[i],t,dt);
    if((k+1)%stride===0)record.forEach((i,j)=>traces[j].push(round(c.voltageMv[i])));
    if(k%200===0)progress(k/steps);
  }
  const events=[];
  watched.forEach(i=>events[i]=track.event(i));
  const tips=path.tips.map(i=>events[i]);
  return {command,traces,readings:record.map(i=>events[i]),...classify(path,events,dt),
    tips:tips.filter(e=>e.status==='event').length,unknownTips:tips.filter(e=>e.status==='uncertain').length,
    arrivals:path.axon.map(i=>events[i].status==='event'?events[i].time:events[i].status==='silent'?null:-1)};
}
export function simulateAxon(model,recipe,p,progress=()=>{}){
  const {dx,dt,drive,gap}=p,id=model.specimenId;
  validateGeometry(model,id,dx);
  if(![.005,.0025].includes(dt)||![5,10,20,40,80].includes(gap)||!Number.isFinite(drive)||drive<0||drive>100)
    throw Error('Unsupported propagation settings.');
  const {sites,config}=release(recipe),nodes=model.nodes,index=axonIds.indexOf(id);
  const path=tracePath(nodes);
  if(path.tips.length!==model.terminals)throw Error('Incomplete axon reconstruction.');
  const pads=sites.slice(1,3).map(s=>field(nodes,s,sites[index+1],gap));
  const c=createActiveCable(nodes,model.fit);
  const settle=Math.round(100/dt);
  for(let k=0;k<settle;k++){
    stepActiveCable(c,dt);
    if(k%400===0)progress(k/settle*100/220);
  }
  const cases=commands.map((command,j)=>runCommand(c,path,pads,p,command,f=>progress((100+24*(j+f))/220)));
  progress(1);
  return {schema:axonSchema,id,config,dx,dt,drive,gap,settleMs:100,sampleMs:.02,durationMs:24,
    control:{startMs:1,widthMs:3,currentNa:2},stimulus:{startMs:1,phaseMs:.2,interphaseMs:.1,conductivity:.3},
    sources:model.sources,attachment:model.attachment,axonLengthUm:model.axonLengthUm,terminals:model.terminals,
    pathLengthUm:path.length,probes:path.probes,distance:path.distance,cases};
}
