import {stepPassiveCable} from '../../cortex/passive-cable.js';

// I in nA, V in µV, E in V/m (= µV/µm). The same softened Green function
// integrates over the pad in both directions. Field is its negative gradient.
export function fieldAt([x,y,z],sources,sigma,receiverRadius=0) {
  if(!(sigma>0&&Number.isFinite(sigma))) throw Error('Invalid conductivity');
  let voltage=0, ex=0, ey=0, ez=0;
  for(let k=0;k<sources.length;k++){
    const {p,weight,epsilon}=sources[k];
    const a=x-p[0], b=y-p[1], c=z-p[2];
    const r2=a*a+b*b+c*c+epsilon*epsilon+receiverRadius*receiverRadius;
    const term=weight/Math.sqrt(r2), gradient=term/r2;
    voltage+=term;
    ex+=a*gradient; ey+=b*gradient; ez+=c*gradient;
  }
  const scale=1000/(4*Math.PI*sigma);
  return [voltage*scale,ex*scale,ey*scale,ez*scale];
}

export function makeCable(nodes) {
  // Work in deviations from rest, retaining zero-area Allen junctions.
  // The standard cortex constructor assumes positive-area cylinders.
  // This adapter keeps the measured axial conductances and explicit forks
  // while reusing the original stepper and its frozen reference source.
  const vector=()=>new Float64Array(nodes.length);
  const c={
    nodes, n:nodes.length, restMv:0,
    voltageMv:vector(), capacitanceNf:vector(), leakUs:vector(),
    edgeUs:vector(), sumEdgeUs:vector(), diagonal:vector(), rhs:vector(),
    previous:vector(), membraneCurrentNa:vector()
  };
  const half=n=>100*1e4*n.lengthUm/(2*Math.PI*(n.diameterUm/2)**2);
  nodes.forEach((n,i)=>{
    const area=n.areaUm2/(n.insulated?100:1);
    c.capacitanceNf[i]=area*1e-5;    // 1 µF/cm²
    c.leakUs[i]=area*.01/10000;     // 10 kΩ cm²
    if(n.parent<0) return;
    const g=n.edgeUs??1e6/(half(n)+half(nodes[n.parent]));
    if(!(g>0&&Number.isFinite(g)&&n.parent<i)) throw Error('Bad cable connection');
    c.edgeUs[i]=g;
    c.sumEdgeUs[i]+=g; c.sumEdgeUs[n.parent]+=g;
  });
  return c;
}

export const dt=.01, frames=301;
export const peakIndex=values=>values.reduce((best,x,i)=>Math.abs(x)>Math.abs(values[best])?i:best,0);
export function simulate(cell,placed,state,offset=0){
  const {nodes}=cell, {sigma,phase,drive,input}=state;
  const target=nodes[state.target]?.areaUm2>0?state.target:cell.focus;
  const stim=state.mode==='stim';
  const c=makeCable(nodes);
  const sources=nodes.map(n=>({p:[n.centerUm[0]+offset,n.centerUm[1],n.centerUm[2]],
    epsilon:n.diameterUm/2,weight:0}));
  const transfer=Float64Array.from(sources,s=>fieldAt(s.p,placed.samples,sigma,s.epsilon)[0]);
  const extracellularMv=new Float64Array(c.n), injectionNa=new Float64Array(c.n);
  const trace=new Float64Array(frames), applied=new Float64Array(frames);
  const local=new Float64Array(frames), potential=new Float64Array(frames);
  const currents=new Float64Array(frames*c.n), polarization=new Float32Array(frames*c.n);
  const phaseSteps=Math.round(phase/(dt*1000));
  for(let f=1;f<frames;f++){
    const k=f-1-20;
    if(stim){
      applied[f]=k<0?0:k<phaseSteps?-drive:k<2*phaseSteps?drive:0;
      for(let i=0;i<c.n;i++) extracellularMv[i]=applied[f]*transfer[i];
      potential[f]=extracellularMv[target];
    }else{
      const t=Math.max(0,k+.5)*dt/.2;
      // Prescribed inward membrane flux. Include its negative outward
      // contribution once in the source sum so the entire cell balances.
      injectionNa[target]=applied[f]=input*t*Math.exp(1-t);
    }
    stepPassiveCable(c,dt,{extracellularMv,injectionNa});
    local[f]=c.voltageMv[target];
    polarization.set(c.voltageMv,f*c.n);
    let sensed=0;
    for(let i=0;i<c.n;i++){
      const out=c.membraneCurrentNa[i]-injectionNa[i];
      currents[f*c.n+i]=out;
      sensed+=out*transfer[i];
    }
    trace[f]=stim?local[f]:sensed;
  }
  function fieldSources(frame) {
    if(stim) return placed.samples.map(s=>({...s,weight:s.weight*applied[frame]*1000}));
    return sources.map((s,i)=>({...s,weight:currents[frame*c.n+i]})).filter(s=>s.weight);
  }
  return {target,sources,trace,local,applied,potential,currents,polarization,fieldSources,peak:peakIndex(trace)};
}
