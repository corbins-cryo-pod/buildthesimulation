import {createActiveCable,stepActiveCable} from '../../cortex/active-cable.js';
import {axonIds,commands,tracePath,runCommand,validateGeometry} from './propagation.js';
import {designFields} from './design.js';

const patterns=commands.slice(0,4);
const score={event:'1',outward:'1',inward:'1',silent:'0',uncertain:'?',failed:'!'};

function solve(initial,path,pads,settings,command,progress){
  let result;
  try{
    result=runCommand(initial,path,pads,settings,command,progress);
  }catch(error){
    // A trial outside the solver's numerical domain is not a negative result.
    if(!/^(Active solution left the supported voltage domain|Nonpositive intracellular calcium)/.test(error.message))throw error;
    return {soma:'failed',direction:'failed',tips:null,uncertainTips:null,axon:null,
      uncertainAxon:null,somaPeakMv:null,reason:error.message};
  }
  const {readings,direction,tips,unknownTips,arrivals,traces}=result;
  return {soma:readings[0].status,direction,tips,uncertainTips:unknownTips,
    axon:arrivals.filter(t=>t!==null&&t!==-1).length,
    uncertainAxon:arrivals.filter(t=>t===-1).length,
    somaPeakMv:Math.max(...traces[0])};
}

function summarize(pose,rows){
  const column=k=>rows.map(cells=>cells.map(c=>c[k]));
  const pattern=k=>column(k).map(codes=>codes.map(code=>score[code]).join(''));
  const errors=[];
  const outside=rows.map((cells,j)=>{
    let count=0;
    cells.forEach((cell,i)=>{
      if(cell.reason)errors.push({command:patterns[j],cell:'ABC'[i],reason:cell.reason});
      // C is always unrequested. Count every axonal compartment once,
      // including tips, even when the monitored path has no crossing.
      if(patterns[j][i]==='1'||count===null)return;
      count=cell.reason?null:count+cell.axon+cell.uncertainAxon;
    });
    return count;
  });
  return {pose:[...pose],soma:pattern('soma'),path:pattern('direction'),tips:column('tips'),
    uncertainTips:column('uncertainTips'),outside,direction:column('direction'),
    axon:column('axon'),uncertainAxon:column('uncertainAxon'),somaPeakMv:column('somaPeakMv'),errors};
}

// warm, if supplied, must be the three unforced 100 ms states at this same
// mesh and integration step. runCommand clones each state before stimulation.
export function validateDesign(models,study,row,poses,progress=()=>{},warm=null){
  const {dx,dt,drive,gap}=study.settings;
  if(dx!==20||dt!==.005||!Number.isFinite(drive)||drive<0||drive>100||!Number.isFinite(gap)||gap<=0)
    throw Error('Invalid active design settings. Use a 20 µm mesh and 5 µs step.');
  if(models.length!==3||(warm!==null&&(!Array.isArray(warm)||warm.length!==3))||
     !Array.isArray(poses)||!poses.length||poses.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)))
    throw Error('Supply all three traced cells and at least one finite XY offset.');
  const trials=poses.map(()=>patterns.map(()=>[]));
  const settle=warm?0:Math.round(100/dt),steps=Math.round(24/dt);
  const total=models.reduce((sum,m)=>sum+m.nodes.length,0)*(settle+(1+3*poses.length)*steps);
  let done=0;
  for(const [i,m] of models.entries()){
    validateGeometry(m,axonIds[i],dx);
    const nodes=m.nodes,path=tracePath(nodes),n=nodes.length;
    if(path.tips.length!==m.terminals)throw Error('Incomplete axon reconstruction.');
    const initial=warm?warm[i]:createActiveCable(nodes,m.fit);
    if(initial?.n!==n||initial.voltageMv?.length!==n)throw Error('Conditioned state does not match this cell.');
    for(let k=0;k<settle;k++){
      stepActiveCable(initial,dt);
      if(k%400===0)progress((done+k*n)/total);
    }
    done+=settle*n;
    let baseline;
    for(const [a,pose] of poses.entries()){
      const pads=designFields(m,i,study,row,pose);
      if(pads.length!==2||pads.some(v=>v.length!==n||!v.every(Number.isFinite)))
        throw Error('Invalid design field for this cell.');
      for(const [j,command] of patterns.entries()){
        // The no-drive control is invariant under array translation.
        if(!j&&baseline){trials[a][j].push(baseline);continue;}
        const outcome=solve(initial,path,pads,study.settings,command,f=>progress((done+f*n*steps)/total));
        if(!j)baseline=outcome;
        trials[a][j].push(outcome);
        done+=steps*n;
        progress(done/total);
      }
    }
  }
  return {id:row.id,dx,dt,drive,gap,commands:patterns.slice(),specimens:axonIds.slice(),
    checks:poses.map((pose,i)=>summarize(pose,trials[i]))};
}
