import {createExperiment} from '../../microfabrication/model.js';
import {createActiveCable,stepActiveCable} from '../../cortex/active-cable.js';
import {round} from './experiment.js';

// Recompute from the recipe, never from the saved measurements or status.
export function release(recipe){
  if(recipe.schema!=='microfabrication-1'||recipe.stage!==9||!recipe.config)
    throw Error('Release the array at stage 10 and save the Microfabrication run first.');
  const r=createExperiment(recipe.config,9);
  if(Object.entries(r.config).some(([key,value])=>recipe.config[key]!==value))
    throw Error('The recipe is incomplete or outside the supported fabrication range.');
  if(r.process.blocked||r.measurements.unintendedExposedAreaUm2||r.channels.some(c=>c.status!=='connected'))
    throw Error('Check for blocked release, open or shorted traces, exposed routing and covered contacts.');
  const {exposed,nx,cellUm}=r.geometry;
  const sites=r.channels.map(channel=>({...channel,points:[]}));
  for(let k=0;k<exposed.length;k++)if(exposed[k]){
    const x=(k%nx+.5)*cellUm,y=(Math.floor(k/nx)+.5)*cellUm;
    for(const s of sites)if(Math.hypot(x-s.xUm,y-s.siteYUm)<=r.config.siteDiameterUm/2)
      s.points.push([x,y]);
  }
  if(sites.some(s=>!s.points.length||s.points.length*cellUm**2!==s.exposedAreaUm2))
    throw Error('Exposed site geometry is unresolved.');
  return {sites,config:r.config,savedAt:typeof recipe.savedAt==='string'?recipe.savedAt:null};
}
export function field(nodes,site,center,gap){
  // Orient the array in XY. Put each arbor entirely on the solution side.
  const minZ=Math.min(...nodes.flatMap(n=>n.pathUm.map((p,i)=>p[2]-(n.pathDiameterUm?.[i]||0)/2)));
  return nodes.map(n=>{
    const [x,y,z]=n.centerUm;
    // mV per µA at 0.3 S/m. Uniform injection over 2 µm area elements.
    return 1000/(4*Math.PI*.3*site.points.length)*site.points.reduce(
      (sum,[px,py])=>sum+1/Math.hypot(x+center.xUm-px,y+center.siteYUm-py,z-minZ+gap),0);
  });
}
export function simulatePair(models,recipe,{drive,gap,dt},progress=()=>{}){
  if(!Number.isFinite(drive)||drive<0||drive>100||![5,10,20,40,80].includes(gap)||![.005,.0025].includes(dt))
    throw Error('Check the array settings.');
  if(models.length!==3||new Set(models.map(m=>m.specimenId)).size!==3)throw Error('Choose three distinct specimens.');
  const {sites,config,savedAt}=release(recipe);
  const cases=['00','10','01','11'].map(command=>({command,events:[]}));
  models.forEach((model,index)=>{
    const nodes=model.variants[40],c=createActiveCable(nodes,model.fit,{kv2TauGuard:model.kv2TauGuard!==false});
    const pads=sites.slice(1,3).map(s=>field(nodes,s,sites[index+1],gap));
    for(let k=0;k<Math.round(100/dt);k++){
      stepActiveCable(c,dt);
      if(k%1000===0)progress((index+k*dt/160)/3);
    }
    for(const [j,row] of cases.entries()){
      const state=structuredClone(c),voltage=[round(c.voltageMv[0])];
      const first=Float64Array.from(pads[0],(x,i)=>-drive*(row.command[0]*x+row.command[1]*pads[1][i]));
      const second=first.map(x=>-x);
      let local=null,soma=null,peak=-Infinity,recovered=false;
      for(let k=0;k<Math.round(15/dt);k++){
        const t=k*dt;
        const extracellularMv=t>=1&&t<1.2?first:t>=1.3&&t<1.5?second:undefined;
        stepActiveCable(state,dt,{extracellularMv});
        const v=state.voltageMv[0];
        if(local===null&&state.voltageMv.some((x,i)=>nodes[i].areaUm2&&x>=-25&&state.previous[i]<-25))local=round(t+dt);
        if(soma===null&&state.previous[0]<-25&&v>=-25)soma=round(t+dt);
        if(soma!==null&&t+dt<=soma+3)peak=Math.max(v,peak);
        if(peak>=0&&v<-40)recovered=true;
        if((k+1)%Math.round(.02/dt)===0)voltage.push(round(v));
      }
      row.events.push({local,soma,voltage,outcome:recovered?1:soma===null?0:null});
      progress((index+(100+(j+1)*15)/160)/3);
    }
  });
  for(const row of cases)row.pattern=row.events.map(e=>e.outcome??'?').join('');
  return {schema:'palace-array/1',specimens:models.map(m=>m.specimenId),config,savedAt,drive,gap,dt,dx:40,
    settleMs:100,sampleMs:.02,conductivity:.3,sites:sites.map(({points,...s})=>s),cases};
}
