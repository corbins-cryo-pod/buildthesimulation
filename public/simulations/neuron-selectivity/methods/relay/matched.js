import {settings,evaluate,hostDistance,keys,outcomes} from './model.js';

// Hold P(B fires | A requested) fixed between arms, not the raw link probability.
export function compare(hit=1,transfer=1,side=0) {
  const spill=.2;
  if(!(hit>0 && hit<=1) || spill*transfer>hit)throw new RangeError('Cannot match the two mechanisms');
  const base={...settings('ideal'),hit,transfer,side};
  const optics={...base,spill};
  const wiring={...base,cross:spill*transfer/hit};
  const left=evaluate(optics),right=evaluate(wiring);
  return {optics,wiring,left,right,distances:left.map((r,i)=>hostDistance(r,right[i]))};
}
export const scenarios=[
  ['Ideal reference',1,1,0],
  ['Transfer 90%',1,.9,0],
  ['C input 10%',1,1,.1],
  ['Optical hit 90%',.9,1,0],
  ['Combined',.9,.9,.1]
];
export const comparisons=scenarios.map(([name,...params])=>({name,...compare(...params)}));

export function csv() {
  const cols=['relayExact','hostExact','a','b','c','delta'];
  const rows=[['model','scenario','mechanism','requestA','requestB',...keys,...cols,'host_TV',...outcomes.map(h=>'P_ABC_'+h)]];
  for (const {name,optics,wiring,left,right,distances} of comparisons) {
    for(const [arm,config,data] of [['optical spill',optics,left],['crossed outputs',wiring,right]]) {
      data.forEach((r,i)=>rows.push(['illustrative-v1',name,arm,...r.command,...keys.map(k=>config[k]),
        ...cols.map(k=>r[k]),distances[i],...outcomes.map(h=>r.host[h])]));
    }
  }
  return rows.map(row=>row.map(x=>typeof x==='number'?Number(x.toFixed(12)):x).join(',')).join('\r\n')+'\r\n';
}
