// A perturbation of the fitted passive cable about zero. All voltage
// changes here are ranking features, never inferred action potentials.
import {createActiveCable} from '../../cortex/active-cable.js';
import {stepPassiveCable} from '../../cortex/passive-cable.js';
import {axonIds,validateGeometry} from './propagation.js';
import {release,field} from './device.js';

export const modes={
  single:[[0,1,0,0],[0,0,1,0]],
  outer:[[-.25,.75,0,0],[0,0,.75,-.25]],
  cross:[[0,.75,-.25,0],[0,-.25,.75,0]],
  paired:[[-.5,.5,0,0],[0,0,.5,-.5]]
};
export const poses=[[0,0],[-5,0],[5,0],[0,-5],[0,5]];
export const defaults={drive:20,gap:10,range:20,dx:20,dt:.005};
export const designSchema='palace-design-search/1';
export const recipeFor=(study,row)=>({schema:'microfabrication-1',stage:9,
  config:{...study.config,pitchUm:row.pitch,openingDiameterUm:row.opening}});
export function commandsFor(mode){
  const [a,b]=modes[mode];
  return [a.map(()=>0),a,b,a.map((w,i)=>w+b[i])];
}
export function fixedCenter(study,row,pose,index){
  const [x,y]=study.anchors[index];
  return {xUm:x-row.x-pose[0],siteYUm:y-row.y-pose[1]};
}
export function designFields(model,cellIndex,study,row,pose){
  const {sites}=release(recipeFor(study,row));
  if(model.specimenId!==axonIds[cellIndex])throw Error('Incorrect design cell order.');
  const center=fixedCenter(study,row,pose,cellIndex);
  const pads=sites.map(s=>field(model.nodes,s,center,study.settings.gap));
  return modes[row.mode].map(weights=>Float64Array.from(pads[0],(_,i)=>
    weights.reduce((sum,w,k)=>sum+w*pads[k][i],0)));
}

export function makeCable(model){
  const c=createActiveCable(model.nodes,model.fit);
  c.restMv=0;
  c.watch=model.nodes.flatMap((n,i)=>i===0||n.sectionType==='axon'&&n.areaUm2?[i]:[]);
  return c;
}
// Unit pulse with the same 200/100/200 µs timing as the active experiment.
// All four basis responses must be combined BEFORE taking a maximum.
export function unitResponse(c,pad,step){
  const count=Math.round(.8/step),trace=new Float64Array(count*c.watch.length);
  const first=Float64Array.from(pad,x=>-x);
  c.voltageMv.fill(0);
  let k=0;
  for(let j=0;j<count;j++){
    const us=Math.round(j*step*1000);
    const extracellularMv=us<200?first:us>=300&&us<500?pad:undefined;
    stepPassiveCable(c,step,{extracellularMv});
    for(const i of c.watch)trace[k++]=c.voltageMv[i];
  }
  return trace;
}
export function mixedPeak(traces,weights){
  const [a,b,c,d]=traces,[w,x,y,z]=weights;
  let peak=0;
  for(let i=0;i<a.length;i++){
    peak=Math.max(peak,a[i]*w+b[i]*x+c[i]*y+d[i]*z);
  }
  if(!Number.isFinite(peak))throw Error('Passive voltage failed.');
  return peak;
}
export function contrast(peaks){
  const terms=peaks.slice(1).map(([a,b,c],j)=>{
    const weak=j===0?a:j===1?b:Math.min(a,b);
    const spill=j===0?Math.max(b,c):j===1?Math.max(a,c):c;
    return {weak,spill,margin:weak-spill,command:['10','01','11'][j]};
  });
  return {...terms.reduce((a,b)=>a.margin<=b.margin?a:b),peaks};
}
function evaluate(cables,study,row,sites,pose,patterns,step){
  const {drive,gap}=study.settings;
  const results=patterns.map(mode=>({weights:commandsFor(mode),peaks:[[0,0,0],[],[],[]]}));
  for(const [j,c] of cables.entries()){
    const center=fixedCenter(study,row,pose,j);
    const basis=sites.map(s=>unitResponse(c,field(c.nodes,s,center,gap),step));
    for(const {weights,peaks} of results)for(let i=1;i<4;i++)peaks[i].push(mixedPeak(basis,weights[i])*drive);
  }
  return results.map(r=>contrast(r.peaks));
}

export function runSearch(models,recipe,settings=defaults,progress=()=>{},step=.02){
  const {drive,gap,range,dx,dt}=settings;
  if(!Number.isFinite(drive)||drive<=0||drive>100||![5,10,20,40,80].includes(gap)||
    ![10,20,30].includes(range)||dx!==20||dt!==.005||![.01,.02].includes(step)||models.length!==3)
    throw Error('Unsupported search settings.');
  const base=release(recipe),config=base.config;
  const anchors=base.sites.slice(1).map(s=>[s.xUm,s.siteYUm]);
  const cables=models.map((m,j)=>makeCable(validateGeometry(m,axonIds[j],dx)));
  const settingsCopy={drive,gap,range,dx,dt};
  const study={schema:designSchema,settings:settingsCopy,config,anchors,
    sources:models.map(m=>({id:m.specimenId,hashes:m.sources})),
    passiveStep:step,poses,patterns:modes,rows:[],rejected:[],finalists:[],baselineId:null};
  const pitches=[config.pitchUm,config.pitchUm-8,config.pitchUm+8];
  const openings=[config.openingDiameterUm,config.openingDiameterUm-12,config.openingDiameterUm+12];
  const placements=[0,-range,range],patterns=Object.keys(modes);
  const masks=new Map();
  let index=0,done=0;
  for(const pitch of pitches)for(const opening of openings){
    let sites;
    try{({sites}=release(recipeFor(study,{pitch,opening})));}
    catch(e){
      study.rejected.push({pitch,opening,reason:e.message});
      done+=9;progress(done/90);continue;
    }
    masks.set(pitch+':'+opening,sites);
    for(const x of placements)for(const y of placements){
      const params={pitch,opening,x,y};
      const scores=evaluate(cables,study,params,sites,poses[0],patterns,step);
      patterns.forEach((mode,i)=>{
        const id='D'+String(++index).padStart(3,'0');
        if(index===1)study.baselineId=id;
        const areas=sites.map(s=>s.exposedAreaUm2);
        study.rows.push({...params,mode,id,areas,...scores[i]});
      });
      progress(++done/90);
    }
  }
  // Freeze the shortlist before testing offsets. Others retain nominal rank
  // and are not reported as though they have been tested for robustness.
  const nominal=(a,b)=>b.margin-a.margin||a.id.localeCompare(b.id);
  study.rows.sort(nominal);
  study.rows.forEach((r,j)=>r.rank=j+1);
  const baseline=study.rows.find(r=>r.id===study.baselineId);
  const finalists=[...new Set([...study.rows.slice(0,8),baseline])];
  for(const [i,r] of finalists.entries()){
    const sites=masks.get(r.pitch+':'+r.opening);
    r.margins=[r.margin,...poses.slice(1).map(p=>evaluate(cables,study,r,sites,p,[r.mode],step)[0].margin)];
    r.worst=Math.min(...r.margins);
    progress((81+9*(i+1)/finalists.length)/90);
  }
  study.finalists=finalists.sort((a,b)=>b.worst-a.worst||nominal(a,b)).map(r=>r.id);
  study.bestId=study.finalists[0];
  return study;
}
