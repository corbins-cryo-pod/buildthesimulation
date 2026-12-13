// Preserve the exact assignment schedule proposed before this study.
import {readFileSync} from 'node:fs';
import {design,groups,decodeRun} from '../../../public/models/cortex/validation/culture/network-data.js';
const load=name=>JSON.parse(readFileSync(new URL('../../../public/models/cortex/validation/culture/'+name+'.json',import.meta.url)));
const runs=[...load('network'),...load('network-coverage')];
const ids=design(groups.map(n=>decodeRun(runs.find(r=>r.seed===n))));
if(new Set(Array.from({length:10000},(_,i)=>ids.slice(4*i,4*i+4).join('.'))).size!==10000)throw Error('duplicate assignment');
for(let p=0;p<40;p++){
 const bits=Array.from({length:10000},(_,i)=>Number(ids[4*i+Math.floor(p/10)]===1+p%10));
 if(bits.reduce((a,b)=>a+b)!==1000)throw Error('group size');
 console.log(bits.join(''));
}
