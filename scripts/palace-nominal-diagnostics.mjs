import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

// Windows are half-open, except the last includes the final sample. Use the
// sample index (not Float32 timestamp round-off) to put boundaries on-grid.
export function nominalDiagnostics(record) {
  const {protocol, inputs, rows} = record;
  if (record.status !== 'complete' || protocol?.schema !== 'bts.selectivity-verification/1' ||
      protocol.model?.specimen !== 601927090 || inputs?.ampUa !== 25 || inputs.sigmaSm !== 0.3)
    throw Error('Expected the completed, pinned 25 µA nominal baseline.');
  const {onsetMs, durationMs, sampleMs} = protocol.timing;
  const boundaries = [0, onsetMs, onsetMs + protocol.stimulus.phaseUs/1000,
    onsetMs + 2*protocol.stimulus.phaseUs/1000, durationMs + sampleMs];
  const labels = ['pre-pulse', 'negative phase', 'positive phase', 'recovery'];
  const sequence = [[40,.005],[20,.005],[10,.005],[10,.0025],[10,.00125]];
  const pairs = [];
  function lookup(meshUm,dtMs,control) {
    const matches = rows.filter(r=>r.meshUm===meshUm && r.dtMs===dtMs &&
      r.control===control && r.deltaUm.every(v=>v===0));
    const n = Math.round(durationMs/sampleMs)+1;
    if (matches.length!==1 || matches[0].valid!==true || matches[0].cells.length!==3 ||
        matches[0].cells.some(c=>c.somaMv.length!==n || !c.somaMv.every(Number.isFinite) ||
          c.timeMs.length!==n || !c.timeMs.every((v,i)=>v===Math.fround(i*sampleMs))) ||
        (control && !matches[0].cells.every(c=>c.status==='quiet')))
      throw Error('Invalid or missing nominal trial/control.');
    return matches[0];
  }
  function windowError(a,b,start,end){
    let sum=0, max=0, firstMs=start*sampleMs;
    for(let i=start;i<end;i++){
      const d=Math.abs(a[i]-b[i]);
      sum+=d*d;
      if(d>max){max=d;firstMs=i*sampleMs;}
    }
    return {rmsMv:Math.sqrt(sum/(end-start)), maxMv:max, peakAtMs:firstMs};
  }
  const round=x=>Number(x.toFixed(6));
  for(let i=1;i<sequence.length;i++){
    const coarse=lookup(...sequence[i-1],false), fine=lookup(...sequence[i],false);
    const coarseQuiet=lookup(...sequence[i-1],true), fineQuiet=lookup(...sequence[i],true);
    const c=coarse.cells[0], f=fine.cells[0];
    const windows=labels.map((name,k)=>{
      const start=Math.round(boundaries[k]/sampleMs), end=Math.round(boundaries[k+1]/sampleMs);
      const metrics=windowError(c.somaMv,f.somaMv,start,end);
      const control=windowError(coarseQuiet.cells[0].somaMv,fineQuiet.cells[0].somaMv,start,end);
      return {name,rmsMv:round(metrics.rmsMv),maxMv:round(metrics.maxMv),peakAtMs:round(metrics.peakAtMs),
        quietRmsMv:round(control.rmsMv)};
    });
    pairs.push({axis:i<3?'mesh':'time step',coarse:sequence[i-1],fine:sequence[i],
      coarseStatus:c.status,fineStatus:f.status,
      deltaApMs:c.status==='ap'&&f.status==='ap'?round(f.apCrossingMs-c.apCrossingMs):null,
      windows});
  }
  return {specimen:601927090, ampUa:25, sigmaSm:.3, nominalShiftUm:[0,0,0],sampleMs,
    notes:'Target soma on the unshifted common sample clock. The quiet trial is a control, not subtracted; differences locate divergence in time but do not identify its cause. See the original comparisons for acceptance.',pairs};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const path=process.argv[2]??'public/simulations/neuron-selectivity/verification/baseline.json.gz';
  const bytes=readFileSync(path==='-'?0:path);
  const data=bytes[0]===0x1f&&bytes[1]===0x8b?gunzipSync(bytes):bytes;
  console.log(JSON.stringify(nominalDiagnostics(JSON.parse(data)),null,2));
}
