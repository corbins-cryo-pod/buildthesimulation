import {MODEL_VERSION,simulate} from './research-model.js';

// One turn, one sample per orientation. Both endpoints would duplicate the seam.
export const angles=Object.freeze(Array.from({length:72},(_,i)=>i*5-180));
export const angleIndex=degrees=>((Math.round(degrees/5)+36)%72+72)%72;

export function solveAngle(setup,angle){
  if(setup.design!=='cuff')throw Error('Select a surface cuff to study rotation.');
  const {target,rival,overlaps}=simulate({...setup,angle});
  return {angle,target:target.score,other:rival.score,otherId:setup.drive?rival.id:'',
    margin:target.score-rival.score,overlaps};
}
export function angleSummary(rows){
  const valid=rows.filter(r=>r.overlaps.length===0);
  const best=[...valid].sort((a,b)=>b.margin-a.margin||Math.abs(a.angle)-Math.abs(b.angle)||a.angle-b.angle)[0];
  return {best,eligible:valid.length,leads:valid.filter(r=>r.margin>0).length};
}
export function angleCsv(s,rows){
  const header='model,design,target,offset_um,drive_uA,width_us,conductivity_S_m,angle_deg,target_peak_mV,other_id,other_peak_mV,margin_mV,overlap_ids';
  return [header,...rows.map(r=>[MODEL_VERSION,'cuff',s.target,s.offset,s.drive,s.width,s.conductivity,
    r.angle,r.target,r.otherId,r.other,r.margin,r.overlaps.join('|')].join(','))].join('\n')+'\n';
}
