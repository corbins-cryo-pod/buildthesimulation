// Numerical checks for a fixed population. A finer run supplies a
// comparison waveform, never a measurement. Do not shift or resample traces.
export const limits=Object.freeze({
  eventTimeMs:.1,
  voltageRmsMv:1,
  voltageMaximumMv:5,
  neuralNormalizedRms:.05,
  neuralFloorUv:.01,
  currentResidualNa:1e-8
});

const intervals=480, durationMs=12;
function finiteVector(v,n){
  if(!Array.isArray(v)||v.length!==n)return false;
  for(const x of v)if(!Number.isFinite(x))return false;
  return true;
}

function validate(run,label,grid,issues,cellCount){
  if(run?.valid!==true){
    issues.push(label+' trial is invalid or incomplete.');
    return;
  }
  if(!finiteVector(run.deltaUm,3)||!Number.isFinite(run.ampUa)||
     ![run.sigmaSm,run.dtMs,run.meshUm].every(x=>Number.isFinite(x)&&x>0)){
    issues.push(label+' trial has invalid settings.');
  }
  if(!Number.isFinite(run.maxResidualNa)||run.maxResidualNa<0)
    issues.push(label+' trial lacks a valid current balance check.');
  // Neural samples represent completed intervals. Soma traces also include t=0.
  if(!finiteVector(run.neuralUv,intervals))
    issues.push(label+' neural trace must contain 480 finite interval samples.');
  if(!Array.isArray(run.cells)||run.cells.length!==cellCount){
    issues.push(label+' trial requires a target and '+(cellCount-1)+' neighbors.');
    return;
  }
  for(const [i,cell] of run.cells.entries()){
    const name=label+' cell '+(i+1);
    if(!['ap','quiet','local'].includes(cell?.status)){
      issues.push(name+' has an unresolved or unknown response.');
      continue;
    }
    const t=cell.apCrossingMs;
    if(cell.status==='ap'?!(Number.isFinite(t)&&t>=0&&t<=durationMs):t!==null)
      issues.push(name+' has inconsistent event timing.');
    if(!finiteVector(cell.somaMv,intervals+1))
      issues.push(name+' has an incomplete or nonfinite soma trace.');
    // The solver exports Float32 times. Check their physical grid as well as
    // exact equality between cells, including the two sides of the comparison.
    if(!finiteVector(cell.timeMs,intervals+1)||cell.timeMs.some((x,k)=>
      x!==grid?.[k]||Math.fround(x)!==Math.fround(k*durationMs/intervals)))
      issues.push(name+' has a different or incomplete time grid.');
  }
}

function difference(a,b){
  let maximum=0;
  for(let i=0;i<a.length;i++)maximum=Math.max(maximum,Math.abs(a[i]-b[i]));
  if(maximum===0)return {maximum,rms:0};
  // Scaling first avoids overflow when squaring and keeps the exact inclusive
  // limit for a constant difference such as the 0.01 µV absolute floor.
  let sum=0;
  for(let i=0;i<a.length;i++)sum+=((a[i]-b[i])/maximum)**2;
  return {maximum,rms:maximum*Math.sqrt(sum/a.length)};
}

export function compare(a,b,cellCount=3){
  const issues=[];
  const failed={pass:false,issues,maxTimingMs:null,maxRmsMv:null,maxErrorMv:null,
    neuralRmsUv:null,neuralLimitUv:null};
  const grid=a?.cells?.[0]?.timeMs;
  validate(a,'Coarse',grid,issues,cellCount);
  validate(b,'Fine',grid,issues,cellCount);
  if(issues.length)return failed;
  if(a.ampUa!==b.ampUa||a.sigmaSm!==b.sigmaSm)
    issues.push('Drive or conductivity differs between trials.');
  if(a.deltaUm.some((x,i)=>x!==b.deltaUm[i]))
    issues.push('Probe placement differs between trials.');
  if(issues.length)return failed;

  if(Math.max(a.maxResidualNa,b.maxResidualNa)>limits.currentResidualNa)
    issues.push('Current balance residual exceeds the limit.');
  let maxTimingMs=null,maxRmsMv=0,maxErrorMv=0,unmatched=false;
  for(const [i,left] of a.cells.entries()){
    const right=b.cells[i];
    if(left.status!==right.status){
      issues.push((i?'Neighbor '+i:'Target')+' response changed from '+left.status+' to '+right.status+'.');
      if(left.status==='ap'||right.status==='ap')unmatched=true;
    }else if(left.status==='ap'){
      maxTimingMs=Math.max(maxTimingMs??0,Math.abs(left.apCrossingMs-right.apCrossingMs));
    }
    const {rms,maximum}=difference(left.somaMv,right.somaMv);
    maxRmsMv=Math.max(maxRmsMv,rms);
    maxErrorMv=Math.max(maxErrorMv,maximum);
  }
  const neuralRmsUv=difference(a.neuralUv,b.neuralUv).rms;
  const peakUv=Math.max(...b.neuralUv.map(Math.abs));
  const neuralLimitUv=Math.max(limits.neuralFloorUv,limits.neuralNormalizedRms*peakUv);
  if(![maxRmsMv,maxErrorMv,neuralRmsUv].every(Number.isFinite)){
    issues.push('Waveform difference exceeded the numeric range.');
    return failed;
  }
  // Subtraction at the inclusive boundary (e.g. 2.1 − 2.0 ms) can add
  // roundoff. Allow one machine epsilon at the scale of the raw samples.
  if(maxTimingMs!==null&&maxTimingMs>limits.eventTimeMs+durationMs*Number.EPSILON)
    issues.push('Somatic event timing differs beyond the limit.');
  if(maxRmsMv>limits.voltageRmsMv)issues.push('Somatic RMS error exceeds the limit.');
  if(maxErrorMv>limits.voltageMaximumMv)issues.push('Maximum somatic error exceeds the limit.');
  if(neuralRmsUv>neuralLimitUv+peakUv*Number.EPSILON)issues.push('Neural recording RMS error exceeds the limit.');
  return {pass:issues.length===0,issues,maxTimingMs:unmatched?null:maxTimingMs,
    maxRmsMv,maxErrorMv,neuralRmsUv,neuralLimitUv};
}
