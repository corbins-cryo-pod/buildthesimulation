import {placement,probes} from './geometry.js';
import {fieldAt,makeCable} from './solve.js';
import {stepPassiveCable} from '../../cortex/passive-cable.js';

export const patterns=[
  {id:'baseline',label:'Selected return',
    description:'Drive the chosen pad against the selected return, then reverse both currents for the same duration.'},
  {id:'split',label:'Split return',
    description:'Split the return equally between the two closest pads. Reverse the currents together.'},
  {id:'steer',label:'Steered return',
    description:'Search 25% return shares on the four closest pads and the chosen return. Rank by passive target depolarization minus the strongest neighbor at the end of the first phase.'},
  {id:'asymmetric',label:'Slow recharge',
    description:'Keep the chosen return. Reverse at a quarter of the current for four times as long.'},
  {id:'switch',label:'Switching return',
    description:'Use the closest pad for the first half and the next closest for the second half. Repeat in the same order with reversed polarity.'}
];

// Rank in the device frame. Round distances to nm before tie-breaking by
// index so a rigid rotation cannot swap two equidistant physical pads.
function nearest(probe,site,count){
  const origin=probe.sites[site].positionMm;
  return probe.sites.map(({positionMm},index)=>({
    index,nm:Math.round(1e6*Math.hypot(...positionMm.map((x,k)=>x-origin[k])))
  })).filter(p=>p.index!==site).sort((a,b)=>a.nm-b.nm||a.index-b.index)
    .slice(0,count).map(p=>p.index);
}

function unitContact(state,probe,index){
  if(index===-1)return {index,id:'distant',center:null,samples:[]};
  // The catalog anchor stays fixed even when another pad supplies samples.
  const site=placement({...state,site:index,ref:-1}).site;
  return {...site,id:probe.sites[index].id};
}

// µV/nA equals mV/µA. Each column is the response to positive unit current
// on one contact in the same coordinate frame as the displayed cell.
function leadColumns({cell,offset},contacts,sigma){
  const points=cell.nodes.map(n=>n.centerUm.map((x,i)=>x+offset[i]));
  return contacts.map(contact=>Float64Array.from(points,(p,i)=>
    fieldAt(p,contact.samples,sigma,cell.nodes[i].diameterUm/2)[0]));
}

function combine(columns,weights){
  const out=new Float64Array(columns[0].length);
  for(let j=0;j<columns.length;j++){
    const w=weights[j];
    if(!w)continue;
    const v=columns[j];
    for(let i=0;i<v.length;i++)out[i]+=w*v[i];
  }
  return out;
}

// All compositions of four equal portions. Include the single-return
// endpoints, since a distributed return need not improve the objective.
function* shares(n,left=4){
  if(n===1){yield [left/4];return;}
  for(let k=left;k>=0;k--){
    for(const rest of shares(n-1,left-k))yield [k/4,...rest];
  }
}

function steer(state,cells,leads,dtMs,lead){
  const target=cells[0].cell;
  const targetNodeIndex=target.nodes[state.target]?.areaUm2>0?state.target:target.focus;
  // Linear superposition applies only to this passive screening pass.
  // The caller must solve the full nonlinear waveform for each trial.
  const count=Math.round(state.phase/(dtMs*1000));
  const responses=leads.map((columns,i)=>columns.map(extracellularMv=>{
    const cable=makeCable(cells[i].cell.nodes);
    for(let t=0;t<count;t++)stepPassiveCable(cable,dtMs,{extracellularMv});
    return cable.voltageMv;
  }));
  let best,candidates=0;
  for(const fractions of shares(responses[0].length-1)){
    candidates++;
    // Reversing the field can change which neighbor depolarizes most, so
    // rank each candidate using the requested leading polarity.
    const weights=[lead,...fractions.map(f=>-lead*f)];
    const targetMvPerUa=responses[0].reduce((sum,v,j)=>sum+v[targetNodeIndex]*weights[j],0);
    let otherMvPerUa=0,otherCellIndex=null,otherNodeIndex=null;
    for(let ci=1;ci<cells.length;ci++){
      const v=combine(responses[ci],weights);
      const nodes=cells[ci].cell.nodes;
      for(let i=0;i<v.length;i++){
        if(nodes[i].areaUm2>0&&v[i]>otherMvPerUa){
          otherMvPerUa=v[i];otherCellIndex=ci;otherNodeIndex=i;
        }
      }
    }
    const marginMvPerUa=targetMvPerUa-otherMvPerUa;
    if(!best||marginMvPerUa>best.marginMvPerUa){
      best={weights,targetMvPerUa,otherMvPerUa,marginMvPerUa,otherCellIndex,otherNodeIndex};
    }
  }
  const {weights,...metrics}=best;
  return {weights,surrogate:{...metrics,candidates,targetNodeIndex}};
}

// cells[0] is the target. Each cell's offset is a world-space translation
// in µm. Phases start at the caller's pulse onset and run contiguously.
// Positive weights source current into tissue. The selected contact leads
// cathodically by default and anodically if state.reverse === 1.
export function preparePattern(state,cells,id='baseline',dtMs=.005){
  const design=patterns.find(p=>p.id===id);
  if(!design)throw Error('Unknown stimulation pattern.');
  const probe=probes.find(p=>p.id===state.device);
  const valid=i=>Number.isInteger(i)&&i>=0&&i<probe?.sites.length;
  if(!valid(state.site)||!(state.ref===-1||valid(state.ref))||state.ref===state.site)
    throw Error('Choose a valid pad and a distinct return.');
  if(!cells.length||!cells.every(({cell,offset})=>cell.nodes.length&&offset.length===3&&offset.every(Number.isFinite)))
    throw Error('Each cell needs a finite 3D offset.');
  const width=state.phase;
  const ticks=width/(dtMs*1000*(id==='switch'?2:1));
  if(!(Number.isInteger(width)&&width%10===0&&width>=20&&width<=1000&&
    Number.isFinite(ticks)&&ticks>=1&&Math.abs(ticks-Math.round(ticks))<1e-8))
    throw Error('Use a phase width from 20 to 1000 µs in 10 µs increments aligned to the time step.');

  const returns=id==='steer'?[...new Set([state.ref,...nearest(probe,state.site,4)])]:
    id==='split'||id==='switch'?nearest(probe,state.site,2):[state.ref];
  const pads=[state.site,...returns].map(i=>unitContact(state,probe,i));
  const leads=cells.map(c=>leadColumns(c,pads,state.sigma));
  const lead=state.reverse===1?1:-1;
  let weights=[lead,-lead],surrogate=null;
  if(id==='split')weights=[lead,-lead/2,-lead/2];
  if(id==='steer')({weights,surrogate}=steer(state,cells,leads,dtMs,lead));

  const drive=id==='switch'?[[lead,-lead,0],[lead,0,-lead]]:[weights];
  const factor=id==='asymmetric'?4:1;
  const schedule=drive.concat(drive.map(row=>row.map(w=>w?-w/factor:0)));
  const used=pads.map((_,i)=>i).filter(i=>drive.some(row=>row[i]!==0));
  const phases=schedule.map((row,j)=>({
    durationUs:width/drive.length*(j<drive.length?1:factor),
    weights:used.map(i=>row[i]),
    fields:leads.map(columns=>combine(columns,row))
  }));
  return {...design,contacts:used.map(i=>pads[i]),phases,surrogate};
}
