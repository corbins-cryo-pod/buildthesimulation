import {key,initial,validate,encode,decode,decodeBytes,transition,solve,report} from './ledger.mjs';
import {createRig} from './ledger-rig.mjs';
const el=id=>document.getElementById('macs-ledger-'+id);
const status=el('status'), controls=el('controls'), dialog=el('consent');
let raw=null,state=initial(),healthy=false,writer=false,departed=false,retired=false,graphicsLost=false,hold=true,release,rig=null,pending=null,importToken=0,storageEvents=0,acquiring=false,graphicsGeneration=0;
const read=()=>localStorage.getItem(key);
const setStatus=t=>status.textContent=t;
const nativeHealthy=()=>{try{return rig?.nativeLost()===false}catch{return false}};
const authority=()=>healthy&&writer&&!departed&&!retired&&!hold&&pending===null&&!document.hidden&&nativeHealthy();
function publish(){
 const result=solve(state),f=result.summary;
 el('authority').textContent=authority()?'Exclusive writer':'Read only';el('claim').disabled=writer||departed||retired||hold||acquiring||document.hidden||!navigator.locks||!nativeHealthy();
 controls.disabled=!authority();el('save').disabled=!authority();el('report').disabled=!authority();el('file').disabled=!authority();
 el('fixture').value=state.fixture;el('group').value=state.group;el('view').value=state.view;
 el('reading').textContent=result.parentId+' / '+state.group+' · declared '+f.declared+' · reported '+f.recorded+' · class A '+f.A+' · class B '+f.B+' · unclassified '+f.unclassified+' · missing '+f.missing+' · revision '+state.revision;
 el('bounds').textContent=state.view==='bounds'?'Arithmetic bounds only: A '+f.bounds.A.join('–')+'; B '+f.bounds.B.join('–')+'. Each bound independently assigns every unresolved record to its category. Not a prediction.':'Reported label counts only. Explicit unclassified and missing source records are distinct.';
 el('group-table').replaceChildren(...result.byGroup.map(row=>{
  const tr=document.createElement('tr');for(const val of [row.group,row.declared,row.recorded,row.A,row.B,row.unclassified,row.missing,state.view==='bounds'?row.bounds.A.join('–'):'—',state.view==='bounds'?row.bounds.B.join('–'):'—']){const td=document.createElement('td');td.textContent=String(val);tr.append(td)}return tr;
 }));
 el('record-table').replaceChildren(...f.records.map(row=>{const tr=document.createElement('tr');for(const val of [row.id,row.label,row.source,result.parentId]){const td=document.createElement('td');td.textContent=val;tr.append(td)}return tr}));
 if(!hold&&!departed&&nativeHealthy())rig?.update(state,result);
}
function refresh(){
 try{const next=read();state=next===null?initial():decode(next);raw=next;healthy=true;return true}
 catch{healthy=false;setStatus('Storage unavailable or invalid; no changes or exports.');return false}
}
function retire(message){graphicsGeneration++;retired=true;writer=false;release?.();release=undefined;rig?.clearPointer();cancel();refresh();setStatus(message);publish()}
function parkDetectedLoss(){
 if(departed||retired||!rig)return;
 if(!graphicsLost){graphicsGeneration++;graphicsLost=true;hold=true;rig.clearPointer();cancel();setStatus('Graphics context held; no writes.');publish()}
 else publish()
}
function sync(){
 if(!nativeHealthy()){parkDetectedLoss();return false}
 if(!authority()||document.hidden)return false;
 try{if(read()!==raw){retire('Stored revision changed; reload to request fresh authority.');return false}return true}
 catch{retire('Storage inaccessible; reload to request fresh authority.');return false}
}
function commit(n){
 if(!sync())return false;
 try{const next=encode(n);localStorage.setItem(key,next);if(read()!==next)throw Error();raw=next;state=n;setStatus('Saved fictional record revision '+state.revision);publish();return true}
 catch{retire('Write could not be confirmed; reload to request fresh authority.');return false}
}
function action(id,val){if(!sync())return;try{commit(transition(state,id,val))}catch(e){setStatus(e.message);publish()}}
const handlers={fixture:e=>action('fixture',e.target.value),group:e=>action('group',e.target.value),view:e=>action('view',e.target.value)};
for(const [id,fn] of Object.entries(handlers))el(id).addEventListener('change',e=>{if(e.isTrusted)fn(e)});
el('reset').addEventListener('click',e=>{if(e.isTrusted)action('reset')});
for(const id of ['overview','records'])el(id).addEventListener('click',e=>{if(e.isTrusted&&!departed)rig?.setView(id)});
el('save').addEventListener('click',e=>{
 if(!e.isTrusted||!sync())return;const url=URL.createObjectURL(new Blob([encode(state)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='octo-fictional-records-'+state.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
});
el('report').addEventListener('click',e=>{
 if(!e.isTrusted||!sync())return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(report(state),null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='octo-fictional-report-'+state.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
});
function cancel(){pending=null;importToken++;if(dialog.open)dialog.close();publish();}
el('file').addEventListener('click',e=>{if(!e.isTrusted)return;if(!sync()){e.preventDefault();return}cancel()});
el('file').addEventListener('cancel',e=>{if(e.isTrusted){const active=authority()||pending!==null;cancel();if(active&&!retired&&!departed&&!hold)setStatus('Import canceled.')}});
el('file').addEventListener('change',async e=>{
 if(!e.isTrusted)return;
 cancel();if(!sync())return;
 const f=e.target.files?.[0];e.target.value='';if(!f)return;
 const t=++importToken,prior=raw,events=storageEvents;
 try{if(f.size>2048)throw Error('File too large');const b=new Uint8Array(await f.arrayBuffer());const n=decodeBytes(b);if(t!==importToken||events!==storageEvents||prior!==raw||!sync())return;
  pending={n,prior,events};el('import-note').textContent='Replace current fictional record state with '+n.fixture+' / '+n.group+' / '+n.view+'?';dialog.showModal();publish()
 }catch(e){if(t===importToken&&events===storageEvents&&prior===raw&&authority())setStatus('Import refused: '+e.message)}
});
el('reject').addEventListener('click',e=>{if(e.isTrusted)cancel()});
dialog.addEventListener('cancel',e=>{if(e.isTrusted){e.preventDefault();cancel()}});
dialog.addEventListener('close',()=>{if(!dialog.open&&pending){pending=null;publish()}});
el('accept').addEventListener('click',e=>{
 if(!e.isTrusted||!pending)return;
 const p=pending;pending=null;dialog.close();
 if(p.events!==storageEvents||p.prior!==raw||!sync()){publish();return}
 if(state.revision===Number.MAX_SAFE_INTEGER){setStatus('Revision exhausted');publish();return}
 commit(validate({...p.n,revision:state.revision+1}))
});
window.addEventListener('storage',e=>{
 if(!e.isTrusted||e.target!==window)return;let area;try{area=localStorage}catch{return}
 if(e.storageArea!==area||e.key!==key&&e.key!==null)return;
 storageEvents++;if(writer||acquiring){retire('Peer storage transition retired authority; reload to request fresh authority.');return}rig?.clearPointer();cancel();refresh();setStatus(healthy?'Peer revision received.':'Peer state invalid.');publish();
});
el('claim').addEventListener('click',e=>{if(e.isTrusted)acquire()});
function park(){if(departed)return;graphicsGeneration++;departed=true;hold=true;rig?.clearPointer();cancel();writer=false;release?.();rig?.dispose();publish()}
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))park()},true);
document.addEventListener('visibilitychange',e=>{if(e.isTrusted&&e.target===document){if(document.hidden){cancel();rig?.clearPointer()}publish()}},true);
window.addEventListener('blur',e=>{if(e.isTrusted&&e.target===window)rig?.clearPointer()},true);
// Capture before the vendor constructor registers its own target listeners.
// Reject counterfeit events before they can change r182's private lost state.
const modelCanvas=el('model');
function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
modelCanvas.addEventListener('webglcontextlost',e=>{
 if(!e.isTrusted||e.target!==modelCanvas||rig?.nativeLost()!==true){rejectGraphics(e);return}
 e.preventDefault();graphicsGeneration++;graphicsLost=true;hold=true;rig.clearPointer();cancel();setStatus('Graphics context held; no writes.');publish()
},true);
modelCanvas.addEventListener('webglcontextrestored',e=>{
 if(!e.isTrusted||e.target!==modelCanvas||!graphicsLost||rig?.nativeLost()!==false){rejectGraphics(e);return}
 if(departed||retired)return;
 // Native r182 restore runs after this capture listener. A new task, unlike a
 // microtask between listeners, guarantees the vendor callback has returned.
 const generation=++graphicsGeneration;
 setTimeout(()=>{
  if(generation!==graphicsGeneration||departed||retired||!graphicsLost||rig?.nativeLost()!==false)return;
  if(writer&&typeof release!=='function'){retire('Graphics restored without current lease; reload.');return}
  try{if(writer&&read()!==raw){retire('Stored revision changed during graphics hold; reload.');return}}catch{retire('Storage inaccessible after graphics hold; reload.');return}
  if(!refresh()&&writer){retire('Storage inaccessible after graphics hold; reload.');return}
  graphicsLost=false;hold=false;setStatus(healthy?'Graphics restored; state reread.':'Graphics restored; storage unavailable.');publish()
 },0)
},true);
async function start(){
 refresh();publish();
 try{rig=createRig(el('model'),action,()=>{if(!nativeHealthy()){parkDetectedLoss();return false}return authority()},()=>!hold&&!departed&&!document.hidden&&nativeHealthy());hold=false;publish()}catch(e){setStatus('Graphics unavailable; retained read-only record comparison.');publish();return}
 await acquire();
}
async function acquire(){
 if(acquiring||writer||departed||retired||hold||document.hidden)return;
 if(!nativeHealthy()){parkDetectedLoss();return}
 if(!navigator.locks){setStatus('Exclusive lock unavailable; read only.');return}
 acquiring=true;publish();
 try{await navigator.locks.request(key,{mode:'exclusive',ifAvailable:true},async lock=>{
  if(departed||retired||document.hidden)return;if(!nativeHealthy()){parkDetectedLoss();return}if(!lock){setStatus('No exclusive lock; read only.');publish();return}
  if(!refresh()){setStatus('Storage unavailable; no authority.');return}writer=true;publish();await new Promise(res=>{release=res});release=undefined;writer=false;publish()
 })}catch{if(!retired&&!departed)setStatus('Exclusive lock unavailable; read only.');publish()}finally{acquiring=false;publish()}
}
start();
