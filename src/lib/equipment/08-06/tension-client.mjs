import {key,initial,validate,encode,decode,decodeBytes,transition,solve,report,modes,offsets,steps} from './tension-ledger.mjs';
import {createRig} from './tension-rig.mjs';
import {updateCharts} from './tension-charts.mjs';
const el=id=>document.getElementById('dage-ten-'+id);
const status=el('status'), controls=el('controls'), dialog=el('consent');
let raw=null,state=initial(),verified=false,healthy=false,writer=false,departed=false,retired=false,graphicsLost=false,hold=true,release,rig=null,pending=null,importToken=0,storageEvents=0,acquiring=false,graphicsGeneration=0,custodyGeneration=0;
const read=()=>localStorage.getItem(key);
const setStatus=t=>status.textContent=t;
const nativeHealthy=()=>{try{return rig?.nativeLost()===false}catch{return false}};
const authority=()=>healthy&&writer&&typeof release==='function'&&!departed&&!retired&&!hold&&pending===null&&!document.hidden&&nativeHealthy();
function publish(){
 const admitted=authority(),current=verified&&healthy&&!retired&&!departed;
 el('authority').textContent=admitted?'Exclusive writer':'Read only';el('claim').disabled=writer||departed||retired||hold||acquiring||document.hidden||!navigator.locks||!nativeHealthy();
 controls.disabled=!admitted;el('save').disabled=!admitted;el('report').disabled=!admitted;el('file').disabled=!admitted;el('model').hidden=!verified;
 const fields=['mode','offset','step'];
 if(!verified){
  for(const id of fields)el(id).value='';
  for(const id of ['step-minus','step-plus'])el(id).disabled=true;
  el('reading').textContent='No verified spring record.';
  el('comparison').textContent='Current energy and reaction unknown.';
  el('selection').textContent='No current fictional geometry.';
  el('record-table').replaceChildren();updateCharts(el,null,null);return
 }
 const result=solve(state),prefix=current?'':'Last verified snapshot, not current · ';
 for(const id of fields)el(id).value=String(state[id]);
 el('step-minus').disabled=!admitted||state.step===steps[0];el('step-plus').disabled=!admitted||state.step===steps.at(-1);
 el('reading').textContent=prefix+(state.mode==='pull'?'Pull axis':'Lateral analogy')+' · offset '+state.offset+' · step '+state.step+' · revision '+state.revision;
 el('comparison').textContent=prefix+'Stored energy '+result.energy.toFixed(3)+' · axis resistance '+result.axisResistance.toFixed(3)+' · dimensionless';
 el('selection').textContent=prefix+'Restoring vector ('+result.reaction[0].toFixed(3)+', '+result.reaction[1].toFixed(3)+') · no measured force.';
 el('record-table').replaceChildren(...result.legs.map(row=>{
  const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent='Anchor '+row.id;tr.append(th);
  for(const v of [row.rest.toFixed(3),row.length.toFixed(3),row.extension.toFixed(3),row.slack?'Slack':row.extension>0?'Extended':'Reference',row.energy.toFixed(3),'('+row.reaction[0].toFixed(3)+', '+row.reaction[1].toFixed(3)+')']){const td=document.createElement('td');td.textContent=v;tr.append(td)}return tr
 }));
 updateCharts(el,result,state);if(!current)el('chart-note').textContent='Last verified geometry only; current record unknown.';
 if(!hold&&!departed&&!retired&&nativeHealthy())rig?.update(state,result)
}
const notTerminal=()=>!departed&&!retired;
function refresh(admit=()=>notTerminal()&&(!rig||nativeHealthy()),expected){
 if(!admit())return false;
 try{
  const next=read();if(!admit())return false;
  if(expected!==undefined&&next!==expected){retire('Stored revision changed; reload to request fresh authority.');return false}
  const value=next===null?initial():decode(next);if(!admit())return false;
  state=value;raw=next;verified=true;healthy=true;return true;
 }catch{if(admit()){healthy=false;setStatus('Storage unavailable or invalid; no changes or exports.')}return false}
}
function releaseCurrent(){const finish=release;release=undefined;writer=false;finish?.()}
function retire(message){if(departed||retired)return;graphicsGeneration++;custodyGeneration++;retired=true;healthy=false;releaseCurrent();rig?.clearPointer();cancel();setStatus(message);publish()}
function parkDetectedLoss(){
 if(departed||retired||!rig)return;
 if(!graphicsLost){graphicsGeneration++;custodyGeneration++;graphicsLost=true;hold=true;rig.clearPointer();cancel();setStatus('Graphics context held; no writes.');publish()}
 else publish()
}
function still(t){
 if(!notTerminal())return false;
 if(!nativeHealthy()){parkDetectedLoss();return false}
 return authority()&&t.lease===release&&t.graphics===graphicsGeneration&&t.custody===custodyGeneration&&t.events===storageEvents&&t.raw===raw;
}
function sync(){
 if(!notTerminal())return null;
 if(!nativeHealthy()){parkDetectedLoss();return null}
 if(!authority())return null;
 const t={lease:release,graphics:graphicsGeneration,custody:custodyGeneration,events:storageEvents,raw};
 try{const next=read();if(!still(t))return null;if(next!==raw){retire('Stored revision changed; reload to request fresh authority.');return null}return t}
 catch{if(still(t))retire('Storage inaccessible; reload to request fresh authority.');return null}
}
function commit(n){
 const t=sync();if(!t)return false;
 let attempted=false;
 try{
  const next=encode(n);if(!still(t))return false;
  attempted=true;localStorage.setItem(key,next);
  if(!still(t)){retire('Write could not be confirmed; reload to request fresh authority.');return false}
  const persisted=read();
  if(!still(t)||persisted!==next){retire('Write could not be confirmed; reload to request fresh authority.');return false}
  raw=next;state=n;verified=true;setStatus('Saved fictional spring revision '+state.revision);publish();
  if(!nativeHealthy()&&notTerminal())parkDetectedLoss();return true;
 }catch{if(attempted||still(t))retire('Write could not be confirmed; reload to request fresh authority.');return false}
}
function action(id,val){if(!sync())return;try{commit(transition(state,id,val))}catch(e){setStatus(e.message);publish()}}
const choices={mode:modes,offset:offsets,step:steps};
for(const [id,values]of Object.entries(choices))el(id).addEventListener('change',e=>{
 if(!e.isTrusted||e.target!==el(id))return;
 const choice=values.find(v=>String(v)===e.target.value);
 if(choice===undefined){if(sync())setStatus('Unknown or invalid source option; no changes.');publish();return}
 action(id,choice)
});
for(const id of ['step-minus','step-plus','reset'])el(id).addEventListener('click',e=>{if(e.isTrusted&&e.target===el(id))action(id)});
for(const id of ['overview','cards'])el(id).addEventListener('click',e=>{if(e.isTrusted&&!departed)rig?.setView(id)});
function download(e,kind){
 if(!e.isTrusted)return;const t=sync();if(!t)return;
 const content=kind==='state'?encode(state):JSON.stringify(report(state),null,2)+'\n';
 if(!still(t))return;
 const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));let dispatched=false;
 try{
  if(!still(t))return;
  const a=document.createElement('a');a.href=url;a.download=(kind==='state'?'dage-fictional-tension-':'dage-fictional-tension-report-')+state.revision+'.json';
  if(!still(t))return;a.click();dispatched=true;setTimeout(()=>URL.revokeObjectURL(url),1500);return;
 }finally{if(!dispatched)URL.revokeObjectURL(url)}
}
el('save').addEventListener('click',e=>download(e,'state'));
el('report').addEventListener('click',e=>download(e,'report'));
function cancel(){pending=null;importToken++;if(dialog.open)dialog.close();publish();}
el('file').addEventListener('click',e=>{if(!e.isTrusted)return;const t=sync();if(!t){e.preventDefault();return}cancel();if(!still(t))e.preventDefault()});
el('file').addEventListener('cancel',e=>{if(e.isTrusted){const active=authority()||pending!==null;cancel();if(active&&!retired&&!departed&&!hold)setStatus('Import canceled.')}});
el('file').addEventListener('change',async e=>{
 if(!e.isTrusted)return;
 cancel();const admission=sync();if(!admission)return;
 const f=e.target.files?.[0];e.target.value='';if(!f||!still(admission))return;
 const t=++importToken,prior=raw,events=storageEvents;
 try{if(f.size>2048)throw Error('File too large');if(!still(admission))return;const b=new Uint8Array(await f.arrayBuffer());const n=decodeBytes(b);if(t!==importToken||events!==storageEvents||prior!==raw||!still(admission))return;const current=sync();if(!current||!still(current))return;
  pending={n,prior,events};el('import-note').textContent='Replace current fictional spring record with '+(n.mode==='pull'?'pull axis':'lateral analogy')+', offset '+n.offset+', step '+n.step+'?';dialog.showModal();publish()
 }catch(e){if(t===importToken&&events===storageEvents&&prior===raw&&still(admission))setStatus('Import refused: '+e.message)}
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
 if(!e.isTrusted||e.target!==window||!notTerminal())return;let area;try{area=localStorage}catch{return}
 if(e.storageArea!==area||e.key!==key&&e.key!==null)return;
 storageEvents++;custodyGeneration++;if(writer||acquiring){retire('Peer storage transition retired authority; reload to request fresh authority.');return}rig?.clearPointer();cancel();if(!nativeHealthy()){parkDetectedLoss();return}refresh();if(notTerminal())setStatus(healthy?'Peer revision received.':'Peer state invalid.');publish();
});
el('claim').addEventListener('click',e=>{if(e.isTrusted)acquire()});
function park(){if(departed)return;graphicsGeneration++;custodyGeneration++;departed=true;hold=true;releaseCurrent();rig?.clearPointer();cancel();rig?.dispose();publish()}
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document))park()},true);
document.addEventListener('visibilitychange',e=>{if(e.isTrusted&&e.target===document){if(document.hidden){custodyGeneration++;cancel();rig?.clearPointer()}publish()}},true);
window.addEventListener('blur',e=>{if(e.isTrusted&&e.target===window)rig?.clearPointer()},true);
// Capture before the vendor constructor registers its own target listeners.
// Reject counterfeit events before they can change r182's private lost state.
const modelCanvas=el('model');
function rejectGraphics(e){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}
modelCanvas.addEventListener('webglcontextlost',e=>{
 if(!e.isTrusted||e.target!==modelCanvas||rig?.nativeLost()!==true){rejectGraphics(e);return}
 e.preventDefault();if(!notTerminal())return;graphicsGeneration++;custodyGeneration++;graphicsLost=true;hold=true;rig.clearPointer();cancel();setStatus('Graphics context held; no writes.');publish()
},true);
modelCanvas.addEventListener('webglcontextrestored',e=>{
 if(!e.isTrusted||e.target!==modelCanvas||!graphicsLost||rig?.nativeLost()!==false){rejectGraphics(e);return}
 if(departed||retired)return;
 // Native r182 restore runs after this capture listener. A new task, unlike a
 // microtask between listeners, guarantees the vendor callback has returned.
 const generation=++graphicsGeneration;
 setTimeout(()=>{
  const lease=release,hadWriter=writer,events=storageEvents;
  const restoreGuard=()=>generation===graphicsGeneration&&notTerminal()&&graphicsLost&&nativeHealthy()&&events===storageEvents&&writer===hadWriter&&release===lease;
  if(!restoreGuard())return;
  if(hadWriter&&typeof lease!=='function'){retire('Graphics restored without current lease; reload.');return}
  if(!refresh(restoreGuard,hadWriter?raw:undefined)){
   if(!restoreGuard())return;
   if(hadWriter){retire('Storage inaccessible after graphics hold; reload.');return}
  }
  if(!restoreGuard())return;
  rig.invalidateGraphics();graphicsLost=false;hold=false;setStatus(healthy?'Graphics restored; state reread.':'Graphics restored; storage unavailable.');publish()
 },0)
},true);
async function start(){
 refresh();publish();if(!notTerminal())return;
 try{rig=createRig(el('model'),action,()=>{if(!nativeHealthy()){parkDetectedLoss();return false}return authority()},()=>verified&&!hold&&!departed&&!document.hidden&&nativeHealthy());hold=false;publish()}catch(e){setStatus('Graphics unavailable; retained read-only spring review.');publish();return}
 await acquire();
}
async function acquire(){
 if(acquiring||writer||!notTerminal()||hold||document.hidden)return;
 if(!nativeHealthy()){parkDetectedLoss();return}
 if(!navigator.locks){setStatus('Exclusive lock unavailable; read only.');return}
 const generation=graphicsGeneration,epoch=custodyGeneration,events=storageEvents;
 const allowed=()=>notTerminal()&&!hold&&!document.hidden&&nativeHealthy()&&graphicsGeneration===generation&&custodyGeneration===epoch&&storageEvents===events;
 acquiring=true;publish();
 try{await navigator.locks.request(key,{mode:'exclusive',ifAvailable:true},async lock=>{
  if(!allowed()){if(notTerminal()&&!nativeHealthy())parkDetectedLoss();return}
  if(!lock){setStatus('No exclusive lock; read only.');publish();return}
  // The granted callback owns a releasable promise before reading storage or
  // publishing authority. A reentrant terminal event can release it once.
  let finish;const done=new Promise(res=>{finish=res});release=finish;
  const current=()=>allowed()&&release===finish;
  if(!refresh(current)||!current()){
   if(release===finish)releaseCurrent();if(notTerminal()&&!nativeHealthy())parkDetectedLoss();publish();return;
  }
  writer=true;if(current())setStatus("Exclusive writer ready; fictional spring loaded.");publish();
  if(!current()){if(release===finish)releaseCurrent();if(notTerminal()&&!nativeHealthy())parkDetectedLoss();publish();return}
  await done;
  if(release===finish)releaseCurrent();publish()
 })}catch{if(notTerminal())setStatus('Exclusive lock unavailable; read only.');if(release&&!writer)releaseCurrent();publish()}finally{acquiring=false;publish()}
}

start();
