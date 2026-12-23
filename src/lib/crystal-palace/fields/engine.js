// One numerical result for every active experiment, including search and
// verification. Preserve both public export schemas at the boundary.
import {trial} from './evoked.js';
import {experiment,designFor,describeDesign,shifts,shifted,outcome} from './selectivity-model.js';
import {recordingPair} from './verification/setup.js';
import {patterns} from './patterns.js';
import {placement,limits} from './geometry.js';

export function asTrial(row,design,controlId=0){
  return {...row,design,amp:row.ampUa,delta:row.deltaUm,controlId};
}

function measureTrial(state,group,solvers,dtMs,{amp,delta,design},controlId,leadCache){
  const row=trial({state:{...state,amp},group,solvers,dtMs,meshUm:10,
    deltaUm:delta,control:amp===0,controlId,leadCache,recording:recordingPair(state)},()=>design);
  return asTrial(row,describeDesign(design),controlId);
}

export function runTrials(state,group,solvers,dtMs,mode,emit,controlId=0){
  const leadCache=new Map();
  return experiment(state,group,solvers,mode,emit,
    args=>measureTrial(state,group,solvers,dtMs,args,controlId,leadCache));
}

// A bounded, deterministic grid, not a continuous optimum. Search alternative
// drive pads in the device frame. Recompute steering at each new nominal pose.
export function candidates(state){
  const {probe,site,at}=placement(state);
  const distance=i=>Math.hypot(...at(i).toArray().map((x,j)=>x-site.center[j]));
  let near,min=Infinity;
  for(let i=0;i<probe.sites.length;i++){
    if(i===state.site||i===state.ref)continue;
    const nm=Math.round(1000*distance(i));
    if(nm<min){min=nm;near=i;}
  }
  const amplitudes=[...new Set([1,.75,.5].map(k=>Math.max(.01,k*state.amp)))];
  const plans=[];
  for(const {id:pattern} of patterns){
    for(const amp of amplitudes)plans.push({pattern,amp,site:state.site,delta:shifts[0]});
    if(near!=null)plans.push({pattern,amp:state.amp,site:near,delta:shifts[0]});
  }
  for(const delta of shifts.slice(1)){
    const pose=shifted(state,delta);
    if(['x','y','z'].every(k=>pose[k]>=limits[k][0]&&pose[k]<=limits[k][1]))
      plans.push({pattern:state.pattern,amp:state.amp,site:state.site,delta});
  }
  return plans;
}

export function candidateSetup(state,plan){
  return {...shifted(state,plan.delta),site:plan.site,pattern:plan.pattern,amp:plan.amp};
}

export const goals={
  isolate:'Target with quiet neighbors',
  current:'Lowest drive for a target AP',
  signal:'Largest neural signal',
  neighbors:'Fewest neighbor APs',
  robust:'Most target-only placements'
};
export function rank(rows,goal){
  const eligible=rows.filter(r=>r.valid&&!r.control&&r.cells[0].fired&&(goal!=='robust'||r.hits!=null));
  const others=r=>r.cells.slice(1).filter(c=>c.fired).length;
  const score=r=>({
    isolate:outcome(r)==='target'?0:1+others(r),
    current:r.amp,signal:-r.peakUv,neighbors:others(r),robust:-(r.hits??0)
  })[goal];
  return eligible.sort((a,b)=>score(a)-score(b)||others(a)-others(b)||a.amp-b.amp||b.peakUv-a.peakUv);
}

export function optimize(state,group,solvers,goal,emit,progress){
  if(!Object.hasOwn(goals,goal))throw Error('Choose a search objective.');
  const plans=candidates(state),rows=[];
  const designs=new Map(),leadCache=new Map();
  function evaluate(setup,delta=shifts[0]){
    const key=[setup.site,setup.pattern,setup.x,setup.y,setup.z].join('/');
    if(!designs.has(key))designs.set(key,designFor(setup,group,setup.pattern));
    const design=designFor(setup,group,setup.pattern,delta,designs.get(key));
    return measureTrial(setup,group,solvers,state.dt,{amp:setup.amp,delta,design},0,leadCache);
  }
  const control=evaluate({...state,amp:0});
  emit(control);
  if(!control.valid)throw Error('Resolve the zero-current control before searching.');
  for(const plan of plans){
    progress('Testing candidate '+(rows.length+1)+' / '+plans.length);
    const row=evaluate(candidateSetup(state,plan));
    row.plan=plan;
    rows.push(row);
    if(goal!=='robust')emit(row);
  }
  if(goal==='robust'){
    const finalists=rank(rows,'isolate').slice(0,5);
    for(const [i,row] of finalists.entries()){
      const setup=candidateSetup(state,row.plan);
      row.hits=Number(row.targetOnly);
      row.checks=[];
      for(const delta of shifts.slice(1)){
        progress('Testing offsets · finalist '+(i+1)+' / '+finalists.length+' · '+(row.checks.length+1)+' / 6');
        const {valid,targetOnly,issues,peakUv}=evaluate(setup,delta);
        row.checks.push({delta,valid,targetOnly,issues,peakUv});
        if(targetOnly)row.hits++;
      }
    }
    for(const row of rows)emit(row);
  }
}
