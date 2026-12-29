import {opticalReceipt,canonical,step,SAMPLE} from '../11-05/current/state.mjs';
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
export const fingerprint=async receipt=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(receipt))));
const fail=(p,m)=>{if(!p)throw Error(m)};
export function preflightReceipt(session,receipt){
 const checked=opticalReceipt(receipt);
 const history=[SAMPLE,...session.events.filter(e=>e.accepted&&e.action.type==='input').map(e=>e.action.receipt)];
 const same=history.filter(p=>p.sampleId===checked.sampleId);
 const rev=same.filter(p=>p.revision===checked.revision);
 if(rev.length){
  fail(rev.every(p=>canonical(p)===canonical(checked)),'Source identity collision; same sample/revision has different receipt bytes. Nothing imported.');
  throw Error('Duplicate receipt. Nothing imported.')
 }
 fail(!same.some(p=>p.revision>checked.revision),'Older source revision than receiver history. Nothing imported.');
 const next=step(session,{type:'input',receipt:checked});
 fail(next.committed&&next.accepted,next.reason??'Receiver journal unavailable. Nothing imported.');
 return checked
}
// Ticket is ephemeral and private to the host. No new persisted transfer schema,
// storage key, fabricated live endpoint or cross-station atomic-write claim.
export function createReceiptHandoff({source,meter,digest=fingerprint,onChange=()=>{}}){
 let selected=null,epoch=0,pending=false;
 const publish=()=>onChange(view(),pending);
 const view=()=>selected?Object.freeze({sampleId:selected.receipt.sampleId,revision:selected.receipt.revision,
  outputPower_mW:selected.receipt.outputPower_mW,planes:selected.receipt.referencePlanes,sha256:selected.sha256,
  synthetic:true,measured:false,calibrated:false}):null;
 function cancel(){epoch++;selected=null;pending=false;publish()}
 function state(ticket){
  fail(source.current(ticket.sourceToken)&&meter.current(ticket.meterToken),'Selection stale or authority lost. Nothing imported.');
  const s=source.view().engine.snapshot,r=meter.view().session;
  fail(s.last&&canonical(s.last)===ticket.canonical&&s.revision===ticket.receipt.revision,'Source receipt no longer current. Nothing imported.');
  fail(s.knob!==null&&!s.hold&&['dc','electrical','source','receiver'].every(k=>s.connections[k])&&(s.mode==='CW'||s.connections.mod),'Source path no longer seated. Nothing imported.');
  fail(r.state.power&&r.state.db9&&r.state.fiber&&!r.state.cover,'Seat meter power, DB9 and optical SMA; remove dark shield. Nothing imported.');
  return r
 }
 async function select(){
  cancel();const serial=epoch,st=source.guard(),mt=meter.guard();
  fail(st&&mt,'Both station writer authorities are required. Nothing imported.');
  const s=source.view().engine.snapshot;
  fail(s.last,'Record a current 11-07 teaching receipt first.');
  const receipt=opticalReceipt(s.last),t={receipt,canonical:canonical(receipt),sourceToken:st,meterToken:mt,sha256:null};
  preflightReceipt(state(t),receipt);
  pending=true;publish();
  try{
   const hash=await digest(receipt);
   fail(epoch===serial,'Selection cancelled or replaced.');
   fail(typeof hash==='string'&&/^[0-9a-f]{64}$/.test(hash),'Fingerprint unavailable.');
   preflightReceipt(state(t),receipt);
   selected=Object.freeze({...t,sha256:hash});return view()
  }finally{if(epoch===serial){pending=false;publish()}}
 }
 function confirm(){
  const t=selected;cancel();
  fail(t,'Choose a current source receipt first. Nothing imported.');
  const r=state(t),receipt=preflightReceipt(r,t.receipt);
  fail(source.current(t.sourceToken)&&meter.current(t.meterToken),'Selection stale before commit. Nothing imported.');
  fail(meter.act('input',{receipt},t.meterToken),'Receiver write not verified; inspect journal.');
  return Object.freeze({sampleId:receipt.sampleId,revision:receipt.revision,sha256:t.sha256,synthetic:true,measured:false,calibrated:false})
 }
 return Object.freeze({select,confirm,cancel,view,pending:()=>pending})
}
