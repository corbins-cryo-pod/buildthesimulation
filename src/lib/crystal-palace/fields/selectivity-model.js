import {loadCell,specimens} from './cells.js';
import {fromSearch,initial,limits,placement,intersectsDevice} from './geometry.js';
import {limits as screens} from './verification/compare.js';
import {patterns,preparePattern} from './patterns.js';
import {fieldAt} from './solve.js';

export const cortical=specimens.filter(c=>c.modelId);
export const defaults={...initial,cell:'601927090',x:0,z:-55,ref:-1,phase:500,amp:25,
  count:2,spacing:150,angle:0,other:'copy',reverse:0,pattern:'baseline',dt:.005};
export const timing={settleMs:100,onsetMs:.2,durationMs:12,sampleMs:.025};

export function parseSetup(search){
  const params=new URLSearchParams(search);
  const requested={...defaults,...Object.fromEntries(params)};
  for(const [key,[lo,hi]] of Object.entries({...limits,ref:[-1,1e6]})){
    const n=Number(requested[key]);
    if(!(n>=lo&&n<=hi)||!String(requested[key]).trim()||
      (['ref','target','phase'].includes(key)&&!Number.isInteger(n)))requested[key]=defaults[key];
  }
  const state={...defaults,...fromSearch(requested),mode:'stim',neighbor:0,frame:-1};
  const known=id=>cortical.some(c=>c.id===id);
  if(!known(requested.cell))state.cell=defaults.cell;
  if(known(params.get('other')))state.other=params.get('other');
  if(patterns.some(p=>p.id===params.get('pattern')))state.pattern=params.get('pattern');
  if(state.layer==='membrane')state.layer='voltage';
  for(const [k,min,max] of [['spacing',20,1000],['angle',-180,180],['amp',.01,100]]){
    const v=Number(params.get(k));
    if(params.get(k)?.trim()&&v>=min&&v<=max)state[k]=v;
  }
  if([1,2,4].includes(+params.get('count')))state.count=+params.get('count');
  if(+params.get('reverse')===1)state.reverse=1;
  if(+params.get('dt')===.0025)state.dt=.0025;
  return state;
}

export async function population(state,readAsset,meshUm=10){
  const cell=await loadCell(state.cell,readAsset,meshUm);
  const other=state.other==='copy'?cell:await loadCell(state.other,readAsset,meshUm);
  return arrangePopulation(state,cell,other);
}

export function arrangePopulation(state,cell,other){
  return [{cell,offset:[0,0,0]},...Array.from({length:state.count},(_,i)=>{
    const a=(state.angle/180+2*i/state.count)*Math.PI;
    return {cell:other,offset:[Math.cos(a),Math.sin(a),0].map(v=>Math.round(v*state.spacing*1e6)/1e6)};
  })];
}

export function intersections(cells,placed){
  return cells.flatMap(({cell,offset},i)=>intersectsDevice(cell,placed,offset)?[i]:[]);
}

export const shifts=[[0,0,0],...[0,1,2].flatMap(i=>[-5,5].map(v=>[0,1,2].map(j=>i===j?v:0)))];
export function shifted(state,delta){
  return {...state,x:state.x+delta[0],y:state.y+delta[1],z:state.z+delta[2]};
}

// Lock the nominal current split, even for a passively optimized pattern.
// Translating the probe changes only its lead fields, never its control law.
export function designFor(state,cells,id,delta=[0,0,0],nominal,reproject=false){
  const base=nominal??preparePattern(state,cells,id,state.dt);
  if(!reproject&&!delta.some(Boolean))return base;
  const move=p=>p.map((x,k)=>x+delta[k]);
  const contacts=base.contacts.map(c=>({...c,center:c.center&&move(c.center),
    samples:c.samples.map(s=>({...s,p:move(s.p)}))}));
  const phases=base.phases.map(({durationUs,weights})=>{
    const sources=contacts.flatMap((c,i)=>c.samples.map(s=>({...s,weight:s.weight*weights[i]})));
    const fields=cells.map(({cell,offset})=>Float64Array.from(cell.nodes,n=>
      fieldAt(n.centerUm.map((x,k)=>x+offset[k]),sources,state.sigma,n.diameterUm/2)[0]));
    return {durationUs,weights,fields};
  });
  return {...base,contacts,phases};
}

export function describeDesign(design){
  const {id,contacts,phases,surrogate}=design;
  return {id,contacts:contacts.map(({index,id,center})=>({index,id,center})),
    phases:phases.map(({durationUs,weights})=>({durationUs,weights})),surrogate};
}

export function outcome(row){
  if(row.overlap.length)return 'overlap';
  if(row.valid===false)return 'unknown';
  if(row.cells.some(c=>c.fired==null))return 'unknown';
  if(row.cells.slice(1).some(c=>c.fired))return row.cells[0].fired?'shared':'miss';
  if(!row.cells[0].fired)return row.cells.some(c=>c.status==='local')?'local':'quiet';
  return row.cells.slice(1).some(c=>c.status==='local')?'branch':'target';
}

function bracket(rows,test){
  const i=rows.findIndex(test);
  if(i<0)return {lo:rows.at(-1).amp,hi:null};
  return {lo:rows[i-1].amp,hi:rows[i].amp,reversal:rows.slice(i+1).some(r=>!test(r))};
}

// Only compare brackets from the same design, including its zero control.
// Unclassified trials cannot become artificial non-events in the window.
export function summarize(samples){
  const rows=samples.toSorted((a,b)=>a.amp-b.amp);
  if(rows.length<2||rows[0].amp!==0||rows[0].cells.some(c=>c.status!=='quiet'))
    return {error:'A quiet zero-current control is required.'};
  if(rows.some(r=>r.overlap.length))return {error:'Possible tissue–device intersection. Move the probe.'};
  if(rows.some(r=>r.valid===false||r.cells.some(c=>c.fired==null)))return {error:'Unresolved response. Reduce the ceiling or halve the time step.'};
  const target=bracket(rows,r=>r.cells[0].fired);
  const neighbor=bracket(rows,r=>r.cells.slice(1).some(c=>c.fired));
  if(rows[0].cells.some((_,i)=>bracket(rows,r=>r.cells[i].fired).reversal))return {error:'A response disappears at higher drive. Inspect individual trials.'};
  const gap=target.hi!==null&&neighbor.hi!==null?
    [neighbor.lo-target.hi,neighbor.hi-target.lo]:null;
  return {target,neighbor,gap};
}

// The same trial schedule serves the historical voltage-only runners and
// the workspace, which measures current and voltage in one integration.
export function experiment(state,cells,solvers,mode,emit,measure){
  const rows=[];
  const baseline=preparePattern(state,cells,state.pattern,state.dt);
  function test(id,amp,delta=shifts[0]){
    const nominal=id===state.pattern?baseline:undefined;
    const design=designFor(state,cells,id,delta,nominal);
    const row=measure?measure({amp,delta,design}):voltageOnly(amp,delta,design);
    rows.push(row);
    emit?.(row);
  }
  function voltageOnly(amp,delta,design){
    const overlap=intersections(cells,placement(shifted(state,delta)));
    const responses=cells.map(({cell},ci)=>{
      const solver=solvers.get(cell.info.id);
      if(!amp){
        if(!solver.control)solver.control=solver.trial({...timing,phases:[],amplitude:0});
        return solver.control;
      }
      return solver.trial({...timing,amplitude:amp,
        phases:design.phases.map(p=>({durationUs:p.durationUs,field:p.fields[ci]}))});
    });
    return {amp,delta,design:describeDesign(design),overlap,cells:responses};
  }
  test(state.pattern,0);
  if(rows[0].cells.some(c=>c.status!=='quiet')||rows[0].maxResidualNa>screens.currentResidualNa)return rows;
  if(mode==='sweep'){
    for(const k of [1,2,2.5,3,4,5,6,7,7.5,8,9,10])test(state.pattern,state.amp*(k/10));
    for(let i=0;i<2;i++){
      const {target,neighbor,error}=summarize(rows);
      if(error)break;
      const midpoints=new Set([target,neighbor].filter(b=>b.hi!==null).map(b=>(b.lo+b.hi)/2));
      for(const a of midpoints)test(state.pattern,a);
    }
  }else if(mode==='compare'){
    for(const p of patterns)test(p.id,state.amp);
  }else if(mode==='jitter'){
    for(const d of shifts)test(state.pattern,state.amp,d);
  }else test(state.pattern,state.amp);
  return rows;
}
