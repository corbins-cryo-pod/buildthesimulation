// Fictional source-record provenance, deliberately unrelated to instrument use.
export const key='bts.equipment.07-09.opaque-records.v1';
export const schema='bts.lonza.fictional-opaque-records.v1';
export const parentId='BTS-FICTIONAL-OPAQUE-ARCHIVE-01';
export const conditions=Object.freeze(['C01','C02','C03','C04','C05','C06']);
export const records=Object.freeze([
 ['R01','C01','Label K'],['R02','C02','Label L'],['R03','C03','Label K'],
 ['R04','C04',null],['R05','C05','Label L'],['R06','C06','Label K']
].map(([recordId,conditionId,observation],i)=>Object.freeze({recordId,conditionId,fictionalItemId:'ITEM-'+String(i+1).padStart(2,'0'),observation,provenance:observation===null?'fictional record; observation not supplied':'fictional supplied observation'})));
const byId=Object.freeze(Object.fromEntries(records.map(r=>[r.conditionId,r])));
export const initial=()=>({schema,equipment:'07-09',revision:0,left:'C01',right:'C04',focus:'left',view:'labels'});
const validId=v=>typeof v==='string'&&Object.hasOwn(byId,v);
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|left|right|focus|view'||s.schema!==schema||s.equipment!=='07-09'||!Number.isSafeInteger(s.revision)||s.revision<0||!validId(s.left)||!validId(s.right)||s.left===s.right||!['left','right'].includes(s.focus)||!['labels','provenance'].includes(s.view))throw new TypeError('Invalid fictional record comparison.');
 return {...s};
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){if(typeof raw!=='string')throw new TypeError('Expected canonical text');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw new TypeError('Noncanonical record state');return s}
export function decodeBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>2048)throw new TypeError('Invalid import bytes');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);
 if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw TypeError('Encoding mismatch');return decode(raw);
}
export function transition(s,action,value){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw new RangeError('Revision exhausted');
 const n={...s,revision:s.revision+1};
 if(action==='focus')n.focus=value;
 else if(action==='view')n.view=value;
 else if(action==='condition'){
  if(!validId(value))throw new TypeError('Unknown opaque condition identifier');
  const active=s.focus,other=active==='left'?'right':'left';
  if(n[other]===value)n[other]=n[active];n[active]=value;
 }else if(action==='swap'){if(value!==undefined)throw new TypeError('Unexpected swap value');[n.left,n.right]=[n.right,n.left]}
 else if(action==='reset'){if(value!==undefined)throw new TypeError('Unexpected reset value');return validate({...initial(),revision:n.revision})}
 else throw new RangeError('Unsupported record action');
 return validate(n);
}
export function solve(s){
 s=validate(s);const pair=[byId[s.left],byId[s.right]],counts={declared:records.length,reported:records.filter(r=>r.observation!==null).length,unknown:records.filter(r=>r.observation===null).length};
 if(counts.reported+counts.unknown!==counts.declared||counts.unknown!==1)throw Error('Fictional record conservation');
 const comparison=pair.some(r=>r.observation===null)?null:pair[0].observation===pair[1].observation?'Same supplied label':'Different supplied labels';
 return {parentId,records,pair,counts,comparison,scope:'Fictional source records only; opaque condition identifiers do not encode settings. Labels are nominal, not scores, rankings, or measurements.',measured:false,prediction:false,calibrated:false};
}
export function report(s){
 s=validate(s);const r=solve(s);
 return {schema:'bts.lonza.fictional-opaque-report.v1',equipment:s.equipment,revision:s.revision,parentId:r.parentId,left:r.pair[0],right:r.pair[1],comparison:r.comparison,counts:r.counts,records:r.records,scope:r.scope,measured:false,prediction:false,calibrated:false,note:'A missing observation remains null. Neither label implies a preferred condition. Import only canonical state, not this report.'};
}
export const targets=Object.freeze(Object.fromEntries([
 ...conditions.map(c=>['Record_'+c,Object.freeze(['condition',c])]),
 ...['left','right'].map(c=>['Focus_'+c,Object.freeze(['focus',c])]),
 ...['labels','provenance'].map(c=>['View_'+c,Object.freeze(['view',c])]),
 ['Swap_pair',Object.freeze(['swap'])]
]));
