// Deterministic nonbiological teaching fixture. Coordinates and frame indices
// are authored units, not microscope pixels, time, cells or acquisition.
export const FIXTURE='S3-ABSTRACT-FOUR-WELL-MASKS-001',STEPS=6;
export const WELLS=Object.freeze(['W1','W2','W3','W4']),GROUPS=Object.freeze(['all',...WELLS]),POLICIES=Object.freeze(['provided','withhold-W4']);
export const SIZE=8,PIXELS=SIZE*SIZE;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const require=(q,m)=>{if(!q)throw Error(m)};
const valid=(f,w,p)=>Number.isInteger(f)&&f>=0&&f<=STEPS&&WELLS.includes(w)&&POLICIES.includes(p);
const counts=freeze([[16,28,0,42],[24,20,8,32],[32,0,16,48],[40,36,24,56],[32,48,32,64],[24,40,40,32],[16,24,48,16]]);
// Deliberately missing observations at fixed indices; zero mask at frame 0
// W3 and frame 2 W2 is not missing. W4 is missing at 1,5 and W1 at 4.
const missing=freeze(['1:W4','3:W3','4:W1','5:W4']);
export function mask(frame,well,policy='provided'){
 require(valid(frame,well,policy),'Unknown authored frame, well, or mask policy.');
 if(missing.includes(frame+':'+well)||policy==='withhold-W4'&&well==='W4')return null;
 const w=WELLS.indexOf(well),n=counts[frame][w],phase=(frame*11+w*17)%PIXELS;
 // Multiplication by 13 permutes all 64 residues; exact count, changing
 // disconnected patterns; no model of growth or spatial continuity.
 return freeze(Array.from({length:PIXELS},(_,i)=>((13*i+phase)%PIXELS)<n?1:0));
}
export function summarize(frame,selection='all',policy='provided'){
 require(Number.isInteger(frame)&&frame>=0&&frame<=STEPS&&GROUPS.includes(selection)&&POLICIES.includes(policy),'Unknown authored selection.');
 const chosen=selection==='all'?WELLS:[selection];
 const wells=WELLS.map(w=>{const m=mask(frame,w,policy);return {well:w,selected:chosen.includes(w),mask:m,known:m!==null,marked:m===null?null:m.reduce((a,b)=>a+b,0),pixels:PIXELS,fraction:m===null?null:m.reduce((a,b)=>a+b,0)/PIXELS}});
 const q=wells.filter(w=>w.selected),known=q.filter(w=>w.known),total=q.length*PIXELS,observed=known.length*PIXELS,marked=known.reduce((a,w)=>a+w.marked,0);
 return freeze({frame,selection,policy,wells,total,observed,unobserved:total-observed,marked:observed?marked:null,occupied:observed?marked/observed:null,coverage:observed/total,lower:marked/total,upper:(marked+total-observed)/total,complete:observed===total});
}
export function series(selection='all',policy='provided'){return freeze(Array.from({length:STEPS+1},(_,i)=>{const {frame,occupied,coverage,lower,upper,observed,total,marked}=summarize(i,selection,policy);return {frame,occupied,coverage,lower,upper,observed,total,marked}}))}
