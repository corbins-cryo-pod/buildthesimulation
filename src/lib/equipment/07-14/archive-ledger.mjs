// An invented dry archive of labeled cards. This is not a freezer operating model.
export const key='bts.equipment.07-14.dry-archive.v1';
export const schema='bts.tsx60086a.dry-archive.v1';
export const parentId='BTS-FICTIONAL-DRY-ARCHIVE-01';
export const slots=Object.freeze(Array.from({length:12},(_,i)=>'S'+String(i+1).padStart(2,'0')));
export const items=Object.freeze(Array.from({length:8},(_,i)=>Object.freeze({id:'CARD-'+String(i+1).padStart(2,'0'),origin:'FICTITIOUS-SOURCE-'+String(i+1).padStart(2,'0'),category:['K','L','M'][i%3]})));
export const initial=()=>({schema,equipment:'07-14',revision:0,locations:slots.slice(0,8),selected:items[0].id,destination:slots[8]});
const validItem=v=>items.some(r=>r.id===v);
const validSlot=v=>slots.includes(v);
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|locations|selected|destination'||s.schema!==schema||s.equipment!=='07-14'||!Number.isSafeInteger(s.revision)||s.revision<0||!Array.isArray(s.locations)||Object.getPrototypeOf(s.locations)!==Array.prototype||Object.keys(s.locations).join('|')!=='0|1|2|3|4|5|6|7'||s.locations.length!==8||!s.locations.every(validSlot)||new Set(s.locations).size!==8||!validItem(s.selected)||!validSlot(s.destination))throw new TypeError('Invalid fictional archive state.');
 return {...s,locations:[...s.locations]};
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){if(typeof raw!=='string')throw new TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw new TypeError('Noncanonical state.');return s}
export function decodeBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>2048)throw new TypeError('Invalid import bytes.');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);
 if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw new TypeError('Encoding mismatch.');return decode(raw);
}
export function transition(s,action,value){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw new RangeError('Revision exhausted.');
 const n={...s,revision:s.revision+1};
 if(action==='item')n.selected=value;
 else if(action==='slot')n.destination=value;
 else if(action==='move'){
  if(value!==undefined)throw new TypeError('Unexpected move value.');
  if(n.locations.includes(n.destination))throw new RangeError('Destination occupied; select an empty slot.');
  n.locations[items.findIndex(r=>r.id===s.selected)]=n.destination;
 }else if(action==='reset'){
  if(value!==undefined)throw new TypeError('Unexpected reset value.');
  return validate({...initial(),revision:n.revision});
 }else throw new RangeError('Unsupported archive action.');
 return validate(n);
}
export function solve(s){
 s=validate(s);const rows=items.map((r,i)=>({...r,slot:s.locations[i]})),selected=rows.find(r=>r.id===s.selected);
 const cells=slots.map(id=>({id,item:rows.find(r=>r.slot===id)?.id??null}));
 const empty=cells.filter(c=>c.item===null).map(c=>c.id);
 const counts={declared:items.length,occupied:cells.length-empty.length,empty:empty.length,slots:slots.length};
 if(counts.occupied!==counts.declared||counts.occupied+counts.empty!==counts.slots)throw Error('Archive conservation.');
 return {parentId,rows,cells,counts,empty,selected,destination:s.destination,canMove:empty.includes(s.destination),scope:'Fictional labeled dry cards in abstract slots. No real freezer model, stock, sample, temperature, thermal prediction or handling.',measured:false,prediction:false,calibrated:false};
}
export function report(s){s=validate(s);const r=solve(s);return {schema:'bts.tsx60086a.dry-archive-report.v1',equipment:s.equipment,revision:s.revision,...r,note:'Read-only report. Only canonical state is portable.'}}
export const targets=Object.freeze(Object.fromEntries([...items.map(r=>['Item_'+r.id,Object.freeze(['item',r.id])]),...slots.map(id=>['Slot_'+id,Object.freeze(['slot',id])]),['Move_card',Object.freeze(['move'])]]));
