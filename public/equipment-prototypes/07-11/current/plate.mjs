// Unitless fixed integer records on a 4 × 6 fictional coordinate board. No samples or instrument signals.
export const ROWS=Object.freeze(['A','B','C','D']),COLS=Object.freeze([1,2,3,4,5,6]),MAPS=Object.freeze(['P','Q','U']),CAPS=Object.freeze([25,50,75]),FIXTURE='BTS-ABSTRACT-PLATE-0711-01';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x},need=(q,m)=>{if(!q)throw Error(m)};
const ids=ROWS.flatMap(r=>COLS.map(c=>r+c));export const IDS=Object.freeze(ids);
const VALUES=freeze({P:[0,7,14,21,28,35,4,11,null,25,32,39,8,15,22,29,36,43,12,19,26,null,40,47],Q:[5,20,35,50,65,80,9,24,39,null,69,84,13,28,43,58,null,88,17,32,47,62,77,92],U:Array(24).fill(null)});
export function plate(map,cap,selected,row,col){
 need(MAPS.includes(map)&&CAPS.includes(cap)&&IDS.includes(selected)&&(row==='all'||ROWS.includes(row))&&(col===0||COLS.includes(col)),'Unknown fictional coordinate review.');
 const records=IDS.map((id,i)=>{const r=ROWS[Math.floor(i/6)],c=COLS[i%6],value=VALUES[map][i],member=(row==='all'||row===r)&&(col===0||col===c);return {id,row:r,column:c,source:value,display:value===null?null:Math.min(value,cap),above:value!==null&&value>cap,member}});
 const chosen=records.filter(r=>r.member),known=chosen.filter(r=>r.source!==null),n=known.length,sum=known.reduce((a,r)=>a+r.source,0),displaySum=known.reduce((a,r)=>a+r.display,0);
 return freeze({fixture:FIXTURE,map,cap,row,column:col,records,selected:records.find(x=>x.id===selected),memberIds:chosen.map(x=>x.id),knownIds:known.map(x=>x.id),unknownIds:chosen.filter(x=>x.source===null).map(x=>x.id),count:chosen.length,known:n,missing:chosen.length-n,sourceSum:n?sum:null,sourceMean:n?{numerator:sum,denominator:n}:null,displaySum:n?displaySum:null,above:known.filter(x=>x.above).length,scope:'Fixed author-assigned unitless drawing values. Missing is not zero; display truncation is not a physical limit. No sample, assay, instrument signal or measurement.'});
}
