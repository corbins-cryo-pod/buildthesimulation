import {append,blankRaw,parseRaw,rods,scaffold,compile,simulate,centerUm,DEFAULT_KERNEL,encodeRawUTF16LE} from '../../../public/equipment/06-01/voxel.mjs';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const receipt=raw=>({raw,sha256:raw===null?null:hash(raw),utf16LE:raw===null?null:Buffer.from(encodeRawUTF16LE(raw)).toString('base64'),state:parseRaw(raw).state});
const corruptUnits=[65,0,13,10,55296,55357,56832,56320,90];
if(process.argv[2]==='--verify'){
 const rows=JSON.parse(readFileSync(process.argv[3],'utf8'));if(!Array.isArray(rows)||!rows.length)throw Error('No actual raw receipts');
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),required=['corrupt-original','corrupt-after-download','corrupt-before-repair'];let actual=[];
 console.log(JSON.stringify(rows.map(row=>{const{name,raw,kind,rawMalformed}=row;if(typeof name!=='string')throw Error('Missing raw name');
  if(kind==='canonical'){if('rawMalformed'in row||!same(Object.keys(row).sort(),['kind','name','raw'])||(raw!==null&&typeof raw!=='string')||required.includes(name))throw Error('Canonical marker/type misuse');return{name,kind,...receipt(raw)}}
  if(kind!=='corrupt'||raw!==null||!same(Object.keys(row).sort(),['kind','name','raw','rawMalformed'])||!rawMalformed||!same(Object.keys(rawMalformed).sort(),['encoding','units'])||rawMalformed.encoding!=='UTF16LE-code-units'||!same(rawMalformed.units,corruptUnits)||!required.includes(name)||actual.includes(name))throw Error('Malformed raw marker/units/name');
  actual.push(name);const exact=String.fromCharCode(...rawMalformed.units);let rejected=false;try{parseRaw(exact)}catch{rejected=true}if(!rejected)throw Error('Not corrupt');
  return{name,kind,codeUnits:Array.from({length:exact.length},(_,i)=>exact.charCodeAt(i)),utf16LE:Buffer.from(encodeRawUTF16LE(exact)).toString('base64')}
 })));
 if(actual.length&&!same(actual,required))throw Error('Incomplete or reordered malformed custody receipts');
 process.exit(0)
}
const A=blankRaw(),B=append(null,'design',rods(4)),C=append(null,'design',scaffold());let writing=append(append(C,'mount'),'begin'),complete=writing;for(const _ of compile(scaffold(),DEFAULT_KERNEL).layers)complete=append(complete,'step');
const stable=x=>Array.isArray(x)?x.map(stable):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const capped=JSON.parse(A);for(let i=0;i<31;i++)for(const action of ['mount','begin','hold','recover'])capped.events.push({seq:capped.events.length+1,action,payload:null});for(const action of ['mount','begin','hold'])capped.events.push({seq:capped.events.length+1,action,payload:null});const cap127=JSON.stringify(stable(capped));
const records=Object.fromEntries(Object.entries({A,B,C,writing,held:append(writing,'hold'),complete,parked:append(complete,'eject'),cap127,cap128:append(cap127,'recover')}).map(([k,v])=>[k,receipt(v)]));
const sim=simulate(scaffold(),DEFAULT_KERNEL),sampleInstances=[0,sim.solids.length-1].map(i=>{const [x,y,z]=centerUm(...sim.solids[i]);return {i,translation:[x*.01,z*.01,-y*.01].map(Math.fround)}});
console.log(JSON.stringify({records,benchmark:[1,2,3,4,5].map(n=>({spacingUm:n,...simulate(rods(n),DEFAULT_KERNEL).metrics})),scaffold:{layers:compile(scaffold(),DEFAULT_KERNEL).layers,metrics:sim.metrics,sampleInstances},corruptUnits}));
