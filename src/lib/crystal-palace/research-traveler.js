import {MODEL_VERSION,normalizeSetup} from './research-model.js';
import {inspectPlacement,placementMatches} from './research-notebook.js';

export const stationIds=Object.freeze(['01-01','05-02']);
export const origins=Object.freeze({bench:'In-room panel',foundry:'Foundry page',desk:'Research desk'});
export const stationLabel=station=>station==='01-01'?'Mask review':'Clearance review';
export const specimenIn=view=>view.specimens.find(s=>s.id===view.activeId);

// This short drawing reference is for visual comparison. It grants no trust.
// The full setup, station and specimen ID are checked when crossing a boundary.
export function drawingKey(setup){
  // Match placementMatches(). Sampled arc coordinates can differ by a few
  // floating point bits between JS engines even for the same saved setup.
  const s=normalizeSetup(setup);
  const source=JSON.stringify([MODEL_VERSION,s.design,s.opposing,s.angle===-180?180:s.angle,s.offset]);
  let value=2166136261;
  for(let i=0;i<source.length;i++)value=Math.imul(value^source.charCodeAt(i),16777619);
  return (value>>>0).toString(16).padStart(8,'0').toUpperCase();
}

const cache=new WeakMap();
export function travelerFor(specimen){
  if(!specimen)return null;
  if(cache.has(specimen))return cache.get(specimen);
  const {setup,checks=[]}=specimen;
  const geometry=inspectPlacement(setup);
  const last=checks.at(-1);
  const conflict=geometry.overlaps>0;
  const mask=checks.findLast(e=>e.station==='01-01');
  const maskCurrent=!!mask && placementMatches(mask.setup,setup);
  const inspectionCurrent=maskCurrent && last?.station==='05-02' && placementMatches(last.setup,setup);
  const out=Object.freeze({key:drawingKey(setup),gap:geometry.clearanceUm,closestId:geometry.closestId,
    conflict,maskCurrent,inspectionCurrent,inspected:inspectionCurrent&&!conflict,
    width:geometry.widthUm,span:geometry.sourceSpanUm,count:checks.length,lastStation:last?.station??null});
  if(Object.isFrozen(specimen))cache.set(specimen,out);
  return out;
}

// A physical operator panel may only sign for the specimen it displayed.
// Recheck against the full placement on confirmation, even when the panel
// stayed on screen during a switch, a tracking loss or a construction edit.
export function stationTicket(station,specimen){
  if(!stationIds.includes(station)||!specimen)return null;
  return {station,id:specimen.id,setup:{...specimen.setup}};
}
export function ticketStation(ticket,specimen,readyAt){
  return ticket && specimen && ticket.id===specimen.id && stationIds.includes(ticket.station) &&
    placementMatches(ticket.setup,specimen.setup) && readyAt(ticket.station) ? ticket.station : null;
}

export function checkCaption(check){
  const s=check.setup;
  const placement=(s.design==='cuff'?s.angle+'° · ':'')+s.offset+' µm shift';
  const gap=inspectPlacement(s);
  const result=check.station==='01-01'?gap.widthUm.toFixed(1)+' µm stroke':gap.summary;
  return placement+' · '+result;
}
export function runReviewLabel(specimen,run){
  if(!specimen||!run?.checkCount)return 'No foundry review recorded at save';
  const last=specimen.checks?.[run.checkCount-1];
  if(!last)return 'No matching review';
  const state=!placementMatches(last.setup,run.setup)?'Different placement':
    last.station==='01-01'?'Mask only':inspectPlacement(last.setup).overlaps?'Overlap flagged':'Clearance checked';
  return state+' · check '+run.checkCount+' · '+origins[last.origin]+' · '+drawingKey(last.setup);
}

// Use the existing portable notebook schema so a single-specimen handoff
// includes its historical checks and runs without exposing other projects.
export function exportSpecimen(view){
  const active=specimenIn(view);
  if(!active)throw Error('Select a specimen before exporting.');
  const {format,version,modelVersion,activeId}=view;
  return JSON.stringify({format,version,modelVersion,activeId,specimens:[active],
    runs:view.runs.filter(r=>r.specimenId===activeId)});
}
