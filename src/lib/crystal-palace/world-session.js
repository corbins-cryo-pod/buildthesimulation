export const checkpointInterval = 5*60*1000;
const prefix = 'palace.owner-draft.v1.';
const explainTime = date => new Date(date).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});

// Network writes are driven solely by the five-minute checkpoint. Releases stage local drafts.
function browserStore(name) {
  try { return globalThis[name]; } catch { return null; }
}
export function createWorldSession({capture,apply,show,request=fetch,local=browserStore('localStorage'),session=browserStore('sessionStorage'),
  now=Date.now,schedule=setInterval,unschedule=clearInterval,uuid=()=>crypto.randomUUID()}) {
  let role='visitor', revision=0, savedAt=null, ready=false, busy=false, closed=false, conflict=false;
  let draft=null, retry=null, nextAt=Infinity, timer=null, tab=uuid(), initialLoad=null;
  try { tab=session.getItem('palace.edit-tab') || tab; session.setItem('palace.edit-tab',tab); } catch {}
  const draftKey=prefix+tab;
  function status(message) { if(!closed) show({role,message,conflict,ready}); }
  function store() {
    try {
      if(draft) local.setItem(draftKey,JSON.stringify(draft));
      else local.removeItem(draftKey);
      return true;
    } catch {return false;}
  }
  function findDraft() {
    try {
      const parse=k=>JSON.parse(local.getItem(k) || 'null');
      const own=parse(draftKey);
      if(own) return {key:draftKey,entry:own};
      // A closed tab may leave its final, pre-checkpoint edit on this device.
      const other=Object.keys(local).filter(k=>k.startsWith(prefix)).map(key=>({key,entry:parse(key)}));
      return other.filter(d=>d.entry?.world?.version === 1).sort((a,b)=>b.entry.edited-a.entry.edited)[0];
    } catch {return null;}
  }
  function describe() {
    if (role !== 'owner') return status((role==='guest'?'Signed-in guest':'Guest visit')+' · Your changes stay in this visit.');
    if (conflict) return status(retry?.sameRevision ? 'This device has an unsaved owner draft. Choose which layout to open.' :
      'A newer layout was saved. Choose which layout to keep.');
    if (draft) return status('Owner · Changes waiting for the '+explainTime(nextAt)+' checkpoint.');
    status('Owner · '+(savedAt?'Last saved at '+explainTime(savedAt)+'.':'Shared lab ready.')+' Changes save every five minutes.');
  }
  async function read() {
    const res=await request('/api/palace/world',{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if (!res.ok) throw Error('read');
    const row=await res.json();
    if (!['owner','guest','visitor'].includes(row.role) || !Number.isSafeInteger(row.revision) || (row.world && row.world.version!==1)) throw Error('schema');
    return row;
  }
  async function load() {
    try {
      const row=await read();
      if (closed) return;
      role=row.role; revision=row.revision; savedAt=row.savedAt;
      apply(row.world,row.serverTime);
      if(role==='owner') {
        const found=findDraft();
        if(found?.entry?.world?.version===1) {
          const entry=found.entry;
          if(JSON.stringify(row.world)===JSON.stringify(entry.world)) {
            try {local.removeItem(found.key);} catch {}
          } else {
            draft=entry;
            conflict=entry.revision!==revision || found.key!==draftKey;
            if(!conflict) apply(draft.world,row.serverTime);
            // Keep other tabs' drafts independent until the owner chooses one.
            if(conflict) retry={key:found.key,operation:entry.operation,sameRevision:entry.revision===revision};
          }
        }
      }
      ready=true; nextAt=now()+checkpointInterval;
      if (!timer) timer=schedule(tick,checkpointInterval);
      describe();
    } catch {status('Shared lab unavailable. You can explore locally or retry loading the saved lab.');}
  }
  async function start() {
    if (!initialLoad) initialLoad=load().finally(()=>{initialLoad=null;});
    return initialLoad;
  }
  function edited() {
    if (!ready || role!=='owner' || conflict || closed) return;
    draft={revision,world:capture(),edited:now(),operation:uuid()};
    if(store()) describe();
    else status('Owner · Changes in memory until the next checkpoint. Keep this tab open.');
  }
  async function tick() {
    if (closed || !ready || busy || now()<nextAt) return;
    nextAt+=(1+Math.floor((now()-nextAt)/checkpointInterval))*checkpointInterval;
    if(role!=='owner' || !draft || conflict) return;
    const sending=draft; busy=true;
    try {
      const res=await request('/api/palace/world',{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({world:sending.world,operation:sending.operation,revision:sending.revision}),signal:AbortSignal.timeout(20000)});
      if(closed) return;
      if(res.status===409) {conflict=true; describe();return;}
      if([401,403].includes(res.status)) {
        role='visitor'; ready=false; status('Owner session ended. Sign in to resume your pending checkpoint.');return;
      }
      if(!res.ok) throw Error('write');
      const result=await res.json();
      if (result.revision!==sending.revision+1 || !Number.isFinite(result.savedAt)) throw Error('response');
      revision=result.revision; savedAt=result.savedAt;
      if(draft===sending) draft=null;
      else draft.revision=revision;
      store(); describe();
    } catch {status('Upload did not finish. Your changes will retry at the next five-minute checkpoint.');}
    finally {busy=false;}
  }
  async function resolve(useDraft) {
    if(!conflict || busy) return;
    busy=true;
    try {
      const row=await read();
      if(closed) return;
      if(row.role!=='owner') {role=row.role;ready=false;status('Sign in as owner to recover edits.');return;}
      savedAt=row.savedAt; revision=row.revision;
      if(useDraft) {apply(draft.world,row.serverTime);draft={...draft,revision,operation:uuid()};}
      else {draft=null;apply(row.world,row.serverTime);}
      if(retry?.key && retry.key!==draftKey) {
        try {
          if(JSON.parse(local.getItem(retry.key))?.operation===retry.operation) local.removeItem(retry.key);
        } catch {}

      }
      retry=null;conflict=false;store();describe();
    } catch {status('Could not load the latest shared layout. Try again.');}
    finally {busy=false;}
  }
  return {start,edited,tick,resolve,dispose(){closed=true;unschedule(timer);}};
}
