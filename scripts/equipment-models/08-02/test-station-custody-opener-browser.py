"""Evidence-only actual same-origin browser OWNER READINESS, not a transfer.
Inert loopback page(s), exact archived source fixture, real Web Locks and
localStorage. No Palace/client activation, no actual workpiece movement,
receiver fit, source operation, headset, or experimental claim.
"""
import argparse
import hashlib
import json
import math
import os
import secrets
from pathlib import Path
import shutil
import time
import traceback
from urllib.parse import urlsplit

KEY='bts.instrument.08-02.session.v2'
MODULE='/equipment-prototypes/08-02/current/station-custody-opener.mjs'
MODULE_DIR='/equipment-prototypes/08-02/current/'
PATH='/__bts_owner_readiness__/'
FIXTURE_SHA='73d712a1d2a7ebaac6d621094f9a0d0ad3f08828619fae707cf1e053d8badc16'
SCOPE='station-owner-readiness-only'
# Measured acceptance threshold, not hard synchronous evaluate cancellation.
# CI separately caps the actual process at 15m (+TERM/KILL grace). Late
# completed actions/observations cannot pass. No retries or timer reset.
BUDGET=30
HERE=Path(__file__).resolve()
FIXTURE=HERE.parents[3]/'tests/fixtures/equipment-08-02-stereo-source-envelope.json'
OBS=r"""
// Context-wide observation of actual storage methods/lifecycle events. The
// original method is called exactly once with unchanged arguments/return;
// no event, lock, source state or successful write is fabricated.
globalThis.qaOwnerDoc=String(performance.timeOrigin)+':'+String(Math.random());
globalThis.qaOwnerEvents=[];globalThis.qaFixtureIntent=null;
function qaOwnerNotify(row){
  const event=Object.freeze({...row,doc:qaOwnerDoc,url:location.href,browserTime:performance.now(),timeOrigin:performance.timeOrigin});
  qaOwnerEvents.push(event);console.debug('__BTS_OWNER__'+JSON.stringify(event));return event;
}
// The old document's console event can disappear during navigation. Arm
// exactly one live same-origin peer before navigating. The actual trusted
// pagehide handler sends the very same immutable receipt to that peer,
// using a short-lived sender channel. No artificial lifecycle event,
// storage operation, source change or network request is introduced.
let qaPagehideOwnerArm=null,qaPagehideOwnerUsed=false,qaPagehidePeer=null,qaPagehidePeerUsed=false;
const qaRelayName=token=>'bts-qa-owner-pagehide:'+token;
const qaRelayToken=token=>typeof token==='string'&&/^[0-9a-f]{32}$/.test(token);
globalThis.qaArmOwnerPagehide=({token,doc,url,peerDoc})=>{
 if(qaPagehideOwnerArm||qaPagehideOwnerUsed||!qaRelayToken(token)||doc!==qaOwnerDoc||url!==location.href||
    typeof peerDoc!=='string'||!peerDoc||peerDoc===doc)throw Error('Invalid pagehide owner arm');
 qaPagehideOwnerUsed=true;
 qaPagehideOwnerArm=Object.freeze({token,doc,url,peerDoc,timeOrigin:performance.timeOrigin,browserTime:performance.now()});
 return qaPagehideOwnerArm;
};
globalThis.qaArmPagehidePeer=({token,doc,url,ownerDoc})=>{
 if(qaPagehidePeer||qaPagehidePeerUsed||!qaRelayToken(token)||doc!==qaOwnerDoc||url!==location.href||
    typeof ownerDoc!=='string'||!ownerDoc||ownerDoc===doc)throw Error('Invalid pagehide peer arm');
 qaPagehidePeerUsed=true;
 const channel=new BroadcastChannel(qaRelayName(token)),records=[];
 const arm=Object.freeze({token,doc,url,ownerDoc,timeOrigin:performance.timeOrigin,browserTime:performance.now()});
 channel.addEventListener('message',e=>{
   records.push(Object.freeze({messageTrusted:e.isTrusted,peerDoc:qaOwnerDoc,receipt:e.data}));
 });
 qaPagehidePeer={channel,arm,records};
 return arm;
};
globalThis.qaReadPagehidePeer=()=>qaPagehidePeer?{arm:qaPagehidePeer.arm,records:qaPagehidePeer.records.slice()}:null;
globalThis.qaClosePagehidePeer=()=>{
 if(!qaPagehidePeer)return false;
 qaPagehidePeer.channel.close();qaPagehidePeer=null;return true;
};
for(const type of ['pagehide','pageshow','storage'])window.addEventListener(type,e=>{
  if(type==='storage'){let area='unknown';try{if(e.storageArea===localStorage)area='localStorage';else if(e.storageArea===sessionStorage)area='sessionStorage';}catch{}
    qaOwnerNotify({kind:type,trusted:e.isTrusted,area,key:e.key,oldValue:e.oldValue,newValue:e.newValue});}
  else{
    const arm=type==='pagehide'&&e.isTrusted===true?qaPagehideOwnerArm:null;
    if(arm)qaPagehideOwnerArm=null; // consume before posting, no retries
    const event=qaOwnerNotify({kind:type,trusted:e.isTrusted,persisted:e.persisted,...(arm?{relayToken:arm.token}:{})});
    if(arm){
      if(event.doc!==arm.doc||event.url!==arm.url||event.timeOrigin!==arm.timeOrigin)throw Error('Pagehide owner arm changed');
      const channel=new BroadcastChannel(qaRelayName(arm.token));
      try{channel.postMessage(Object.freeze({token:arm.token,peerDoc:arm.peerDoc,event}));}
      finally{channel.close();}
    }
  }
},true);
// One monotonically increasing ordinal per actual invocation in this
// document. Console replay cannot create a new call; a distinct call
// always gets a new ordinal even at the same timestamp/value.
let qaOwnerStorageCallOrdinal=0;
for(const name of ['setItem','removeItem','clear']){
 const original=Storage.prototype[name];
 Storage.prototype[name]=function(...args){
   const storageCallOrdinal=++qaOwnerStorageCallOrdinal;
   let success=false,error=null;
   try{const value=original.apply(this,args);success=true;return value;}
   catch(e){error=String(e);throw e;}
   finally{
     let area='unknown';try{if(this===localStorage)area='localStorage';else if(this===sessionStorage)area='sessionStorage';}catch{}
     qaOwnerNotify({kind:'storage-method',storageCallOrdinal,name,area,intent:qaFixtureIntent,key:typeof args[0]==='string'?args[0]:null,
       value:typeof args[1]==='string'?args[1]:null,success,error});
   }
 };
}
"""
OPEN=r"""
async ({modulePath,role,reuse,rapid})=>{
  const api=await import(modulePath);
  if(!reuse||!globalThis.qaOwnerScope)globalThis.qaOwnerScope=api.createStationOwnerScope();
  const prior=globalThis.qaOwnerHandle??null;
  if(rapid&&prior)prior.close();
  // Use actual browser navigator.locks, localStorage, window lifecycle.
  const handle=globalThis.qaOwnerHandle=api.openStationOwnerReadiness({role,scope:qaOwnerScope});
  return await handle.ready;
}
"""
READ=r"""
async arg=>{
 const key=arg.key,h=globalThis.qaOwnerHandle??null;
 const query=await navigator.locks.query();
 const order=rows=>rows.map(x=>({name:x.name,mode:x.mode,clientId:x.clientId??null})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 return {doc:qaOwnerDoc,url:location.href,title:document.title,readyState:document.readyState,
  timeOrigin:performance.timeOrigin,browserTime:performance.now(),raw:localStorage.getItem(key),
  storage:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]),
  report:h?.report()??null,rawSnapshot:h?.rawSnapshot()??null,
  comparison:h?.compareCurrentLiteral(arg.expected)??null,
  hasWriteApi:!!h&&['write','commit','transfer','replace','simulateCommit'].some(k=>typeof h[k]==='function'),
  locks:{held:order(query.held),pending:order(query.pending)},events:qaOwnerEvents.slice(),pagehidePeer:qaReadPagehidePeer(),
  secure:window.isSecureContext,actualLocks:typeof navigator.locks?.request==='function',
  topLevel:window.top===window,iframes:document.querySelectorAll('iframe').length};
}
"""
SEED=r"""
({key,raw,intent,remove})=>{
 qaFixtureIntent=intent;
 try{if(remove)localStorage.removeItem(key);else localStorage.setItem(key,raw);}
 finally{qaFixtureIntent=null;}
 return localStorage.getItem(key);
}
"""
OLD_READER=r"""
async ({key,path})=>{
 const api=await import(path+'session.mjs');
 const lease=await api.acquireEditorLease(navigator.locks,key);
 try{
  const j=api.createSessionStore(localStorage,key,lease.held);
  let bankRefused=false;try{j.programBank();}catch{bankRefused=true;}
  return {leaseHeld:lease.held(),recoveryBlocked:j.recoveryBlocked,programUnavailable:j.programUnavailable,
    raw:j.recoveryRaw(),writable:j.isWritable(),writeOk:j.write(j.initial).ok,
    replaceOk:j.replace(j.initial,api.createSession()).ok,
    ordinaryOk:api.applyDurably(j.initial,{type:'power',now:1000},j).ok,bankRefused};
 }finally{lease.release();}
}
"""
MAKE_PURE=r"""
async ({raw,dir})=>{
 const api=await import(dir+'session.mjs'),source=await import(dir+'coupon-inspection-handoff.mjs'),
       kernel=await import(dir+'coupon-custody-envelope.mjs');
 const env=JSON.parse(raw),old=api.restoreSession(env.activeRun);
 const unmount=api.advanceSession(old,{type:'mount',now:10000000});if(!unmount.ok)throw Error(unmount.notice);
 const literal=JSON.stringify({...env,activeRun:api.snapshotSession(unmount.session)});
 const state=await kernel.openProposedCustodyEnvelope(literal,await source.exactRawSha256(literal));
 const coordinator=kernel.createModeledCustodyCoordinator(state),token=coordinator.acquireModeled('08-02');
 const input={action:'dispatch',actor:'08-02',expectedRaw:state.raw,expectedSequence:state.sequence,expectedOwner:state.owner,
   sampleId:state.source.source.sampleId,revision:state.source.source.revision,sourceRawSha256:state.source.sourceRawSha256,
   geometrySha256:state.source.geometrySha256};
 const prepared=await coordinator.prepareModeled(token,input);
 if(!prepared.ok)throw Error(prepared.message);
 const p=coordinator.simulateCommit(token,prepared.plan,{observedRaw:state.raw,modeledWriteWouldSucceed:true});
 if(!p.ok)throw Error(p.message);
 return {raw:p.state.raw,scope:p.scope,durable:p.durable,storageWrites:p.storageWrites,revision:p.state.data.activeRun.revision,
  bankRevision:p.state.data.programBank.revision,sourceRawSha256:p.state.data.custody.sourceRawSha256};
}
"""
# Defer the actual crypto operation, not its result. No real digest or lock
# is substituted: the original browser digest runs only when explicitly
# released by this isolated asynchronous readiness lifecycle experiment.
DELAY_DIGEST=r"""
async ({modulePath})=>{
 const api=await import(modulePath),subtle=crypto.subtle;
 const own=Object.getOwnPropertyDescriptor(subtle,'digest'),original=subtle.digest.bind(subtle);
 let release;const gate=new Promise(resolve=>{release=resolve;});
 globalThis.qaDigestEntered=false;globalThis.qaDigestCompleted=false;
 Object.defineProperty(subtle,'digest',{configurable:true,value:async(...args)=>{
   qaDigestEntered=true;await gate;
   try{return await original(...args);}finally{qaDigestCompleted=true;}
 }});
 globalThis.qaReleaseDigest=()=>{if(own)Object.defineProperty(subtle,'digest',own);else delete subtle.digest;release();};
 globalThis.qaOwnerScope=api.createStationOwnerScope();
 const h=globalThis.qaOwnerHandle=api.openStationOwnerReadiness({role:'08-02',scope:qaOwnerScope});
 globalThis.qaDelayedReady=h.ready.then(r=>{globalThis.qaDelayedReport=r;return r;});
 return true;
}
"""
MAKE_BANK_FIXTURES=r"""
async ({raw,dir,kind})=>{
 const api=await import(dir+'session.mjs'),program=await import(dir+'program.mjs'),env=JSON.parse(raw);
 if(kind==='missing-bank')return JSON.stringify({...env,programBank:program.emptyBank()});
 if(kind==='direct')return JSON.stringify(env.activeRun);
 if(kind==='interrupted'){
  let session=api.createSession(),now=0;
  for(const [type,extra] of [['power',{}],['mount',{}],['aim',{index:0}],['press',{}]]){
   const r=api.advanceSession(session,{type,...extra,now:now+=1000});if(!r.ok)throw Error(r.notice);session=r.session;
  }
  const snapshot=api.snapshotSession(session);
  // Independent exact source reducer replay of the hypothetical fixture.
  // No opener observation or stored write defines this expectation.
  return {raw:JSON.stringify(snapshot),replayed:api.snapshotSession(api.restoreSession(snapshot))};
 }
 if(kind==='multislot'){
  // Hypothetical *memory* continuation only; not browser storage or a
  // newly observed physical operation. Actual opener will read these
  // seed bytes in browser localStorage later.
  const memory={raw,getItem(){return this.raw;},setItem(k,v){if(k!==api.STORAGE_KEY)throw Error('Unexpected memory key');this.raw=v;}};
  const j=api.createSessionStore(memory);let current=j.initial,now=10000000;
  function go(type,fields={}){const r=api.applyDurably(current,{type,...fields,now:now+=1000},j);if(!r.ok)throw Error(r.notice);current=r.session;}
  const key=(key,fields={})=>go('programKey',{key,...fields});
  const slot=env.programBank.slots[0].slot,other=slot===3?4:3;
  go('mount');key('load');key('enter');key('save');key('setRaw',{value:other});key('enter');key('load');key('enter');
  key('save');key('setRaw',{value:slot});key('enter');key('load');key('enter');
  return memory.raw;
 }
 throw Error('Unknown disposable fixture kind');
}
"""

def utf16_sha(raw):return hashlib.sha256(raw.encode('utf-16-le','surrogatepass')).hexdigest()

def equal(a,b):
    if type(a) is not type(b):return False
    if isinstance(a,dict):return a.keys()==b.keys() and all(equal(a[k],b[k]) for k in a)
    if isinstance(a,list):return len(a)==len(b) and all(equal(x,y) for x,y in zip(a,b))
    return a==b

def safe_origin(origin):
    p=urlsplit(origin)
    return p.scheme=='http' and p.hostname in ('127.0.0.1','localhost','::1') and not (p.username or p.password or p.path or p.query or p.fragment)

def lock_count(q,count):
    # Actual service query snapshot, separate from callback-local reports.
    # No clientId-to-private-lease identity or write authority inference.
    locks=q.get('locks',{})
    held,pending=locks.get('held'),locks.get('pending')
    return (isinstance(held,list) and isinstance(pending,list) and len(held)==count and not pending
            and all(x.get('name')==KEY and x.get('mode')=='exclusive' for x in held))

AUTO=object()

def utf16_length(raw):
    return None if raw is None else len(raw.encode('utf-16-le','surrogatepass'))//2

def digest_of(raw):
    return utf16_sha(raw) if raw else None

def exact_storage(q,raw):
    return 'raw' in q and equal(q['raw'],raw) and equal(q.get('storage'),[] if raw is None else [[KEY,raw]])

def expected_comparison(status,raw,sha,observed_active,match):
    return {'scope':SCOPE,'literalMatchesObserved':match,'readComparisonOnly':True,
            'leaseObservedActive':observed_active,'lockOwnershipVerified':False,'commitAuthority':False,
            'mutationAdmitted':False,'transferAdmitted':False,'rawSha256':sha if match else None,
            'rawLength':utf16_length(raw) if match else None,'status':status}

def verify_projections(q,*,raw,stored,status,role='08-02',sha=AUTO,raw_current=False,source_current=False,
                       observed_active=False,active=None,bank=None,canonical=False,historical=None,historical_bank=None):
    """Strict complete three-object contract; only notice wording varies."""
    if not isinstance(q,dict) or not exact_storage(q,stored) or q.get('hasWriteApi') is not False:return False
    r=q.get('report')
    if not isinstance(r,dict) or not isinstance(r.get('notice'),str) or not r['notice']:return False
    sha=digest_of(raw) if sha is AUTO else sha
    is_history=historical is not None
    match=role=='08-02' and status=='legacy-source-observed' and raw_current and observed_active and isinstance(raw,str)
    expected_report={'scope':SCOPE,'stationId':'08-02','role':role,'storageKey':KEY,'status':status,'notice':r['notice'],
      'rawObservedCurrent':raw_current,'sourceSnapshotObservedCurrent':source_current,'leaseObservedActive':observed_active,
      'readOnly':True,'lockOwnershipVerified':False,'commitAuthority':False,'mutationAdmitted':False,'transferAdmitted':False,
      'receiverAdmitted':False,'rawSha256':sha,'rawLength':utf16_length(raw),'hasSavedRun':active is not None,
      'bankStored':bank is not None,'storedCanonical':canonical,'activeRun':active,'programBank':bank,
      'historicalOnly':is_history,'historicalRun':historical,'historicalProgramBank':historical_bank,'retainedRawAvailable':raw is not None}
    expected_raw={'scope':SCOPE,'exactLiteral':True,'available':raw is not None,'raw':raw,'rawSha256':sha,
      'literalObservedCurrent':raw_current,'sourceSnapshotObservedCurrent':source_current,'historicalOnly':not source_current,
      'lockOwnershipVerified':False,'commitAuthority':False,'mutationAdmitted':False,'transferAdmitted':False}
    expected_compare=expected_comparison(status,raw,sha,observed_active,match)
    return equal(r,expected_report) and equal(q.get('rawSnapshot'),expected_raw) and equal(q.get('comparison'),expected_compare)

def verify_source(q,raw,data,observed_active=True,status=None,*,replayed=AUTO,canonical=True):
    status=status or ('legacy-source-observed' if observed_active else 'legacy-source-readonly')
    bank=data.get('programBank') if data.get('schema')=='bts.ks4523d.station.v1' else None
    run=data['activeRun'] if data.get('schema')=='bts.ks4523d.station.v1' else data
    if replayed is not AUTO:run=replayed
    return verify_projections(q,raw=raw,stored=raw,status=status,role='12-01' if status=='receiver-unavailable' else '08-02',
        raw_current=True,source_current=True,observed_active=observed_active,active=run,bank=bank,canonical=canonical)

def refused(q,status,raw,stored_raw=AUTO,*,sha=AUTO,historical=None,historical_bank=None):
    return verify_projections(q,raw=raw,stored=raw if stored_raw is AUTO else stored_raw,status=status,sha=sha,
        raw_current=status=='legacy-historical',historical=historical,historical_bank=historical_bank)

def opening(q,raw):
    return verify_projections(q,raw=raw,stored=raw,status='opening',sha=None,raw_current=True,observed_active=True)

def empty_source(q):
    return verify_projections(q,raw=None,stored=None,status='legacy-empty',sha=None,raw_current=True,source_current=True)

def no_handle(q,raw):
    return (exact_storage(q,raw) and q.get('hasWriteApi') is False
            and all(key in q and q[key] is None for key in ('report','rawSnapshot','comparison')))

def finite_time(v):
    return type(v) in (int,float) and math.isfinite(v) and v>=0

PAGEHIDE_KEYS={'kind','trusted','persisted','relayToken','doc','url','browserTime','timeOrigin'}

def pagehide_receipt(owner,peer,observed,console_rows):
    # Require one actual peer-delivered receipt; a same-document console
    # report may corroborate it but cannot substitute for it. Neither
    # delivery nor a zero-lock query alone can pass the combined gate.
    if (not isinstance(owner,dict) or owner.keys()!={'token','doc','url','peerDoc','timeOrigin','browserTime'}
        or not isinstance(peer,dict) or peer.keys()!={'token','doc','url','ownerDoc','timeOrigin','browserTime'}):return None
    if (not isinstance(owner['token'],str) or len(owner['token'])!=32 or any(c not in '0123456789abcdef' for c in owner['token'])
        or owner['token']!=peer['token'] or not isinstance(owner['doc'],str) or not isinstance(peer['doc'],str)
        or not owner['doc'] or not peer['doc'] or owner['doc']==peer['doc'] or owner['peerDoc']!=peer['doc'] or peer['ownerDoc']!=owner['doc']
        or not isinstance(owner['url'],str) or owner['url']!=peer['url']
        or not all(finite_time(a[k]) for a in (owner,peer) for k in ('timeOrigin','browserTime'))):return None
    if not isinstance(observed,dict) or observed.keys()!={'arm','records'} or not equal(observed['arm'],peer):return None
    records=observed['records']
    if not isinstance(records,list) or len(records)!=1:return None
    message=records[0]
    if not isinstance(message,dict) or message.keys()!={'messageTrusted','peerDoc','receipt'} or message['messageTrusted'] is not True or message['peerDoc']!=peer['doc']:return None
    receipt=message['receipt']
    if not isinstance(receipt,dict) or receipt.keys()!={'token','peerDoc','event'} or receipt['token']!=owner['token'] or receipt['peerDoc']!=peer['doc']:return None
    event=receipt['event']
    if not isinstance(event,dict) or event.keys()!=PAGEHIDE_KEYS:return None
    expected={'kind':'pagehide','trusted':True,'persisted':event['persisted'],'relayToken':owner['token'],
              'doc':owner['doc'],'url':owner['url'],'browserTime':event['browserTime'],'timeOrigin':owner['timeOrigin']}
    if (not equal(event,expected) or type(event['persisted']) is not bool or not finite_time(event['browserTime'])
        or event['browserTime']<owner['browserTime']):return None
    if not isinstance(console_rows,list) or len(console_rows)>1:return None
    for row in console_rows:
        if not isinstance(row,dict) or row.keys()!=PAGEHIDE_KEYS|{'context','observedMonotonic'} or row['context']!='primary' or not finite_time(row['observedMonotonic']):return None
        if not equal({k:row[k] for k in PAGEHIDE_KEYS},event):return None
    return event

PAGESHOW_KEYS={'kind','trusted','persisted','doc','url','browserTime','timeOrigin'}

def returned_pageshow(q,owner,hidden,away_doc,raw,home):
    # Actual returned document state and its own preserved init-script
    # lifecycle log; no new DOMContentLoaded is required by a BFCache
    # restore. A missing or malformed event/state is still a refusal.
    if not isinstance(q,dict) or q.get('url')!=home or q.get('title')!='Inert readiness QA' or q.get('readyState') not in ('interactive','complete'):return None
    if (not isinstance(q.get('doc'),str) or not q['doc'] or q['doc']==away_doc
        or not finite_time(q.get('timeOrigin')) or not finite_time(q.get('browserTime'))
        or not isinstance(q.get('events'),list) or not lock_count(q,0)):return None
    cached=q['doc']==owner['doc']
    if cached:
        if (hidden.get('persisted') is not True or q['timeOrigin']!=owner['timeOrigin'] or not refused(q,'closed',raw)):return None
        hides=[e for e in q['events'] if isinstance(e,dict) and e.get('relayToken')==owner['token']]
        if len(hides)!=1 or not equal(hides[0],hidden):return None
    elif not no_handle(q,raw):return None
    # A pre-navigation pageshow (persisted:false) may still be present in
    # the retained document's log. Require exactly one later pageshow,
    # using that same document's clock and event fields; not a fresh
    # document interpreted as restored, nor a late/stale old event.
    rows=[e for e in q['events'] if isinstance(e,dict) and e.get('kind')=='pageshow' and e.get('doc')==q['doc']
          and (not cached or not finite_time(e.get('browserTime')) or e['browserTime']>hidden['browserTime'])]
    if len(rows)!=1:return None
    e=rows[0]
    if (e.keys()!=PAGESHOW_KEYS or e['trusted'] is not True or e['persisted'] is not cached or e['url']!=home
        or not equal(e['timeOrigin'],q['timeOrigin']) or not finite_time(e['browserTime']) or e['browserTime']>q['browserTime']):return None
    return e

def pageshow_console_matches(event,rows):
    # Optional context console stream may replay the same event on
    # restoration. Do not count duplicates as distinct lifecycle proofs.
    if not isinstance(rows,list):return False
    for row in rows:
        if (not isinstance(row,dict) or row.keys()!=PAGESHOW_KEYS|{'context','observedMonotonic'} or row['context']!='primary'
            or not finite_time(row['observedMonotonic']) or not equal({k:row[k] for k in PAGESHOW_KEYS},event)):return False
    return True

STORAGE_CALL_FIELDS=('context','kind','name','area','intent','key','value','success','error')
STORAGE_CALL_KEYS=set(STORAGE_CALL_FIELDS)|{'storageCallOrdinal','doc','url','browserTime','timeOrigin','observedMonotonic'}
LOCAL_STORAGE_CALL_KEYS=STORAGE_CALL_KEYS-{'context','observedMonotonic'}

def exact_storage_call_events(events,replay=None):
    # Canonicalize only replay of an exact actual invocation receipt.
    # Every distinct ordinal, including identical same-time/same-value
    # calls, remains a distinct operation for the original expected list.
    if not isinstance(events,list):raise ValueError('Storage event log unavailable')
    seen={};latest={};canonical=[];duplicates=[];replayed_ids=set()
    for e in events:
        if not isinstance(e,dict) or e.get('kind') not in ('pagehide','pageshow','storage','storage-method'):
            raise ValueError('Malformed observed event kind')
        if e['kind']!='storage-method':
            if 'storageCallOrdinal' in e:raise ValueError('Storage ordinal attached to non-invocation evidence')
            continue
        if (e.keys()!=STORAGE_CALL_KEYS or type(e['storageCallOrdinal']) is not int or not 1<=e['storageCallOrdinal']<2**53
            or not all(isinstance(e[k],str) and e[k] for k in ('context','doc','url','name','area'))
            or e['name'] not in ('setItem','removeItem','clear') or not all(v is None or isinstance(v,str) for v in (e['intent'],e['key'],e['value'],e['error']))
            or type(e['success']) is not bool or e['success'] and e['error'] is not None
            or not all(finite_time(e[k]) for k in ('browserTime','timeOrigin','observedMonotonic'))):
            raise ValueError('Malformed actual Storage invocation receipt')
        doc=(e['context'],e['doc'],e['timeOrigin']);identity=(*doc,e['storageCallOrdinal'])
        prior=seen.get(identity)
        if prior is not None:
            if not equal({k:v for k,v in prior.items() if k!='observedMonotonic'},{k:v for k,v in e.items() if k!='observedMonotonic'}):
                raise ValueError('Conflicting Storage invocation ordinal')
            # The only admitted duplicate observer report is the exact
            # original call preserved once in the actual same-doc BFCache
            # return, received first before navigation and replayed during
            # this single actual back. Other replay-shaped duplicates fail.
            if (not isinstance(replay,dict) or replay.keys()!={'context','doc','timeOrigin','ordinaryAwayStarted','backStarted','backObserved','originalLocalCall'}
                or identity in replayed_ids or doc!=(replay['context'],replay['doc'],replay['timeOrigin'])
                or not all(finite_time(replay[k]) for k in ('ordinaryAwayStarted','backStarted','backObserved'))
                or not prior['observedMonotonic']<replay['ordinaryAwayStarted']<=replay['backStarted']<=e['observedMonotonic']<=replay['backObserved']
                or not isinstance(replay['originalLocalCall'],dict) or replay['originalLocalCall'].keys()!=LOCAL_STORAGE_CALL_KEYS
                or not equal({k:e[k] for k in LOCAL_STORAGE_CALL_KEYS},replay['originalLocalCall'])):
                raise ValueError('Duplicate Storage receipt lacks exact actual restored-document witness')
            replayed_ids.add(identity);duplicates.append({'context':e['context'],'doc':e['doc'],'timeOrigin':e['timeOrigin'],
                'storageCallOrdinal':e['storageCallOrdinal'],'browserTime':e['browserTime'],'originalObservedMonotonic':prior['observedMonotonic'],
                'replayObservedMonotonic':e['observedMonotonic'],'intent':e['intent'],'name':e['name'],'key':e['key'],
                'valueLengthUTF16':utf16_length(e['value']),'valueSha256UTF16LE':None if e['value'] is None else utf16_sha(e['value'])})
            continue
        if e['storageCallOrdinal']!=latest.get(doc,0)+1:raise ValueError('Missing, reordered or nonconsecutive actual Storage invocation ordinal')
        latest[doc]=e['storageCallOrdinal'];seen[identity]=e
        canonical.append({k:e[k] for k in STORAGE_CALL_FIELDS})
    return canonical,duplicates

def bfcache_storage_replay_witness(result):
    # Derive witness only from already observed real owner/returned page
    # states, not from a console duplicate or matching value alone.
    if result.get('bfcache',{}).get('verified') is not True:return None
    original=result['states']['actual-owner']['state'];backStage=result['states']['actual-back'];back=backStage['state']
    relay=result['pagehideRelay'];owner=relay['owner'];hidden=relay['event'];away=relay['away']['state']['doc']
    event=returned_pageshow(back,owner,hidden,away,original['raw'],owner['url'])
    if (event is None or event['persisted'] is not True or original['doc']!=back['doc'] or original['timeOrigin']!=back['timeOrigin']
        or not equal(original['raw'],back['raw']) or not equal(event,result['bfcache']['pageshow']) or not equal(hidden,result['bfcache']['pagehide'])):
        raise ValueError('BFCache write replay witness is not an exact actual restored document')
    logs=[[e for e in q['events'] if e.get('kind')=='storage-method'] for q in (original,back)]
    if len(logs[0])!=1 or len(logs[1])!=1 or not equal(logs[0][0],logs[1][0]) or logs[0][0].keys()!=LOCAL_STORAGE_CALL_KEYS:
        raise ValueError('Actual initial and returned document do not retain one identical original call')
    if logs[0][0]['doc']!=back['doc'] or logs[0][0]['timeOrigin']!=back['timeOrigin'] or logs[0][0]['storageCallOrdinal']!=1:
        raise ValueError('Original actual call does not bind to the restored document')
    def action(name):
        rows=[x for x in result['actions'] if x.get('action')==name]
        if len(rows)!=1 or rows[0].get('completed') is not True:raise ValueError('Missing one completed real history action')
        return rows[0]
    awayBegin=action('ordinary-navigation-away')['beganMonotonic'];backBegin=action('ordinary-back')['beganMonotonic'];backObserved=backStage['observedMonotonic']
    if not all(finite_time(t) for t in (awayBegin,backBegin,backObserved)) or not awayBegin<=backBegin<=backObserved:raise ValueError('Actual navigation timing mismatch')
    return {'context':'primary','doc':back['doc'],'timeOrigin':back['timeOrigin'],'ordinaryAwayStarted':awayBegin,
            'backStarted':backBegin,'backObserved':backObserved,'originalLocalCall':logs[0][0]}

def pure():
    from copy import deepcopy
    raw=FIXTURE.read_bytes();assert hashlib.sha256(raw).hexdigest()==FIXTURE_SHA
    text=raw.decode('utf-8');data=json.loads(text);digest=utf16_sha(text);length=utf16_length(text)
    r={'scope':SCOPE,'stationId':'08-02','role':'08-02','storageKey':KEY,'readOnly':True,
       'mutationAdmitted':False,'transferAdmitted':False,'receiverAdmitted':False,'status':'legacy-source-observed','notice':'source observed',
       'rawObservedCurrent':True,'sourceSnapshotObservedCurrent':True,'leaseObservedActive':True,
       'lockOwnershipVerified':False,'commitAuthority':False,'rawSha256':digest,'rawLength':length,
       'hasSavedRun':True,'bankStored':True,'storedCanonical':True,'activeRun':data['activeRun'],'programBank':data['programBank'],
       'historicalOnly':False,'historicalRun':None,'historicalProgramBank':None,'retainedRawAvailable':True}
    snap={'scope':SCOPE,'raw':text,'rawSha256':digest,'literalObservedCurrent':True,'sourceSnapshotObservedCurrent':True,
          'exactLiteral':True,'available':True,'historicalOnly':False,'lockOwnershipVerified':False,'commitAuthority':False,
          'mutationAdmitted':False,'transferAdmitted':False}
    c={'scope':SCOPE,'literalMatchesObserved':True,'readComparisonOnly':True,'mutationAdmitted':False,'transferAdmitted':False,
       'lockOwnershipVerified':False,'commitAuthority':False,'leaseObservedActive':True,'rawSha256':digest,'rawLength':length,
       'status':'legacy-source-observed'}
    q={'report':r,'raw':text,'storage':[[KEY,text]],'hasWriteApi':False,'rawSnapshot':snap,'comparison':c,
       'locks':{'held':[{'name':KEY,'mode':'exclusive','clientId':'mock'}],'pending':[]}}
    assert verify_source(q,text,data) and lock_count(q,1)
    # Independent review's exact malformed combined shape.
    bad=deepcopy(q);bad['report']['rawLength']=False
    bad['rawSnapshot'].update(rawSha256='bad',literalObservedCurrent=False,mutationAdmitted=True,transferAdmitted=True)
    bad['comparison'].update(leaseObservedActive=False,rawSha256='bad',rawLength=False,status='lease-lost')
    assert not verify_source(bad,text,data)
    negatives=1
    def reject_mutations(shape,check):
        total=0
        for obj in ('report','rawSnapshot','comparison'):
            for k,v in shape[obj].items():
                missing=deepcopy(shape);del missing[obj][k];assert not check(missing),(obj,k,'missing');total+=1
                wrong=deepcopy(shape);wrong[obj][k]=not v if type(v) is bool else False
                assert not check(wrong),(obj,k,'wrong literal/type');total+=1
            for k in ('ok','leaseHeld','authority','write','extra'):
                extra=deepcopy(shape);extra[obj][k]=True;assert not check(extra),(obj,k,'extra');total+=1
        for field,value in [('raw',shape['raw']+'!'),('storage',[]),('hasWriteApi',True),('hasWriteApi',0)]:
            wrong={**shape,field:value};assert not check(wrong),(field,value);total+=1
        return total
    negatives+=reject_mutations(q,lambda v:verify_source(v,text,data))
    stale=deepcopy(q);stale['raw']=text+' ';stale['storage']=[[KEY,text+' ']]
    stale['report'].update(status='stale',notice='raw changed',rawObservedCurrent=False,sourceSnapshotObservedCurrent=False,leaseObservedActive=False,
                           hasSavedRun=False,bankStored=False,storedCanonical=False,activeRun=None,programBank=None)
    stale['rawSnapshot'].update(literalObservedCurrent=False,sourceSnapshotObservedCurrent=False,historicalOnly=True)
    stale['comparison'].update(status='stale',literalMatchesObserved=False,leaseObservedActive=False,rawLength=None,rawSha256=None)
    assert refused(stale,'stale',text,text+' ')
    negatives+=reject_mutations(stale,lambda v:refused(v,'stale',text,text+' '))
    historical=deepcopy(stale);historical['raw']=text;historical['storage']=[[KEY,text]]
    historical['report'].update(status='legacy-historical',rawObservedCurrent=True,historicalOnly=True,historicalRun=data['activeRun'])
    historical['rawSnapshot']['literalObservedCurrent']=True;historical['comparison']['status']='legacy-historical'
    assert refused(historical,'legacy-historical',text,historical=data['activeRun'])
    assert not refused(historical,'legacy-historical',text,historical=None)
    delayed=deepcopy(stale);delayed['report']['rawSha256']=None;delayed['rawSnapshot']['rawSha256']=None
    assert refused(delayed,'stale',text,text+' ',sha=None)
    assert not refused(delayed,'stale',text,text+' ')
    blank=deepcopy(stale);blank['raw']='';blank['storage']=[[KEY,'']]
    blank['report'].update(status='retained-raw',rawLength=0,rawSha256=None)
    blank['rawSnapshot'].update(raw='',rawSha256=None);blank['comparison']['status']='retained-raw'
    assert refused(blank,'retained-raw','')
    bad=deepcopy(blank);bad['report']['rawLength']=False;assert not refused(bad,'retained-raw','')
    astral='valid \U0001f600';astral_q=deepcopy(blank);astral_q['raw']=astral;astral_q['storage']=[[KEY,astral]]
    astral_q['report'].update(rawLength=8,rawSha256=utf16_sha(astral));astral_q['rawSnapshot'].update(raw=astral,rawSha256=utf16_sha(astral))
    assert utf16_length(astral)==8 and len(astral)==7 and refused(astral_q,'retained-raw',astral)
    astral_q['report']['rawLength']=len(astral);assert not refused(astral_q,'retained-raw',astral)
    for locks in [{'held':[],'pending':[]},{'held':[{'name':KEY,'mode':'shared'}],'pending':[]},{'held':[{'name':'wrong','mode':'exclusive'}],'pending':[]},
                  {'held':[{'name':KEY,'mode':'exclusive'}],'pending':[{}]}]:
        assert not lock_count({**q,'locks':locks},1)
    assert safe_origin('http://127.0.0.1:4321') and not safe_origin('https://example.com') and not safe_origin('http://127.0.0.1:4321/?x=1')
    assert utf16_sha('bad\ud800')!=hashlib.sha256('bad'.encode()).hexdigest()
    print(f'Pure exact three-projection/UTF16/storage/authority checks passed ({negatives} malformed shape rejects), no actual browser claim.')
    # Test the receipt matcher against explicit hypothetical shapes only.
    # Actual trusted pagehide/MessageEvent and lock service are mandatory
    # in the separate headful browser gate.
    token='a'*32;url='http://127.0.0.1:4321'+PATH+'home'
    owner={'token':token,'doc':'owner','url':url,'peerDoc':'peer','timeOrigin':10,'browserTime':20}
    peer={'token':token,'doc':'peer','url':url,'ownerDoc':'owner','timeOrigin':15,'browserTime':5}
    event={'kind':'pagehide','trusted':True,'persisted':False,'relayToken':token,'doc':'owner','url':url,'browserTime':25,'timeOrigin':10}
    receipt={'token':token,'peerDoc':'peer','event':event}
    message={'messageTrusted':True,'peerDoc':'peer','receipt':receipt}
    observed={'arm':peer,'records':[message]};console={**event,'context':'primary','observedMonotonic':100}
    assert equal(pagehide_receipt(owner,peer,observed,[]),event)
    assert equal(pagehide_receipt(owner,peer,observed,[console]),event)
    assert pagehide_receipt(owner,peer,None,[console]) is None
    assert pagehide_receipt(owner,peer,observed,[console,console]) is None
    malformed=0
    for wrong_owner,wrong_peer in [({**owner,'token':'b'*32},peer),(owner,{**peer,'ownerDoc':'other'}),
        ({**owner,'peerDoc':'other'},peer),({**owner,'doc':'peer'},peer),({**owner,'timeOrigin':False},peer),
        ({**owner,'extra':True},peer),(owner,{**peer,'url':url+'?other'}),(owner,{**peer,'token':None})]:
        assert pagehide_receipt(wrong_owner,wrong_peer,{**observed,'arm':wrong_peer},[]) is None;malformed+=1
    def rejected(path,value,remove=False):
        nonlocal malformed
        q=deepcopy(observed);at=q
        for key in path[:-1]:at=at[key]
        if remove:del at[path[-1]]
        else:at[path[-1]]=value
        assert pagehide_receipt(owner,peer,q,[]) is None,(path,value);malformed+=1
    for path,value in [
        (['arm','doc'],'other'),(['records'],[]),(['records'],[message,message]),
        (['records',0,'messageTrusted'],False),(['records',0,'peerDoc'],'other'),
        (['records',0,'receipt','token'],'b'*32),(['records',0,'receipt','peerDoc'],'other'),
        (['records',0,'receipt','event','kind'],'pageshow'),(['records',0,'receipt','event','trusted'],False),
        (['records',0,'receipt','event','persisted'],0),(['records',0,'receipt','event','relayToken'],'b'*32),
        (['records',0,'receipt','event','doc'],'other'),(['records',0,'receipt','event','url'],url+'?foreign'),
        (['records',0,'receipt','event','browserTime'],19),(['records',0,'receipt','event','browserTime'],False),
        (['records',0,'receipt','event','browserTime'],float('nan')),(['records',0,'receipt','event','timeOrigin'],11),
        (['records',0,'receipt','event','extra'],True)]:rejected(path,value)
    for key in event:rejected(['records',0,'receipt','event',key],None,True)
    for bad in [{**console,'trusted':False},{**console,'persisted':True},{**console,'relayToken':'b'*32},{**console,'context':'other'},{**console,'extra':True}]:
        assert pagehide_receipt(owner,peer,observed,[bad]) is None;malformed+=1
    print(f'Pure relay receipt shape/dedup/actual-document correlation: {malformed} malformed cases rejected; no browser lifecycle claim.')
    # Hypothetical back-state fixtures only. Actual restored source bytes,
    # trusted pageshow, and service lock query remain mandatory in Chrome.
    persisted_hide={**event,'persisted':True}
    cached_event={'kind':'pageshow','trusted':True,'persisted':True,'doc':'owner','url':url,'browserTime':30,'timeOrigin':10}
    initial_show={**cached_event,'persisted':False,'browserTime':5}
    cached=deepcopy(stale);cached.update(doc='owner',url=url,title='Inert readiness QA',readyState='complete',timeOrigin=10,browserTime=31,raw=text,storage=[[KEY,text]],
      events=[initial_show,persisted_hide,cached_event],locks={'held':[],'pending':[]})
    cached['report']['status']='closed';cached['comparison']['status']='closed'
    assert equal(returned_pageshow(cached,owner,persisted_hide,'away',text,url),cached_event)
    fresh_event={**cached_event,'doc':'fresh','persisted':False,'timeOrigin':40,'browserTime':5}
    fresh={**cached,'doc':'fresh','timeOrigin':40,'browserTime':7,'events':[fresh_event],'report':None,'rawSnapshot':None,'comparison':None}
    assert equal(returned_pageshow(fresh,owner,persisted_hide,'away',text,url),fresh_event)
    back_bad=0
    for key,value in [('url',url+'?other'),('title','wrong'),('readyState','loading'),('doc','away'),('timeOrigin',11),('browserTime',29),
                      ('raw',text+' '),('locks',{'held':[{'name':KEY,'mode':'exclusive'}],'pending':[]}),('events',[])]:
        assert returned_pageshow({**cached,key:value},owner,persisted_hide,'away',text,url) is None;back_bad+=1
    for changed in ({**cached_event,'trusted':False},{**cached_event,'persisted':False},{**cached_event,'browserTime':24},
                    {**cached_event,'doc':'foreign'},{**cached_event,'timeOrigin':11},{**cached_event,'extra':1}):
        assert returned_pageshow({**cached,'events':[initial_show,persisted_hide,changed]},owner,persisted_hide,'away',text,url) is None;back_bad+=1
    for events in ([initial_show,cached_event],[persisted_hide,cached_event,cached_event],[initial_show,{**persisted_hide,'relayToken':'wrong'},cached_event]):
        assert returned_pageshow({**cached,'events':events},owner,persisted_hide,'away',text,url) is None;back_bad+=1
    assert returned_pageshow(cached,owner,event,'away',text,url) is None
    assert returned_pageshow({**fresh,'report':cached['report']},owner,persisted_hide,'away',text,url) is None
    co={**cached_event,'context':'primary','observedMonotonic':101}
    assert pageshow_console_matches(cached_event,[]) and pageshow_console_matches(cached_event,[co,co])
    assert not pageshow_console_matches(cached_event,[{**co,'persisted':False}])
    print(f'Pure exact return state, trusted actual-document event and zero-lock matcher: {back_bad} malformed cases rejected; no browser lifecycle claim.')
    # Hypothetical Storage trace unit fixtures only; the browser must
    # supply actual invocation ordinals and its own restored local log.
    first={'context':'primary','kind':'storage-method','name':'setItem','area':'localStorage','intent':'legacy-fixture','key':KEY,
           'value':text,'success':True,'error':None,'storageCallOrdinal':1,'doc':'owner','url':url,'browserTime':8,'timeOrigin':10,'observedMonotonic':12}
    replay_witness={'context':'primary','doc':'owner','timeOrigin':10,'ordinaryAwayStarted':20,'backStarted':30,'backObserved':40,
                    'originalLocalCall':{k:first[k] for k in LOCAL_STORAGE_CALL_KEYS}}
    duplicate={**first,'observedMonotonic':35}
    distinct={**first,'storageCallOrdinal':2,'observedMonotonic':41}
    expected=[{k:first[k] for k in STORAGE_CALL_FIELDS}]
    seen,replays=exact_storage_call_events([first,duplicate],replay_witness)
    assert equal(seen,expected) and len(replays)==1 and replays[0]['storageCallOrdinal']==1
    assert equal(exact_storage_call_events([first],None)[0],expected)
    assert equal(exact_storage_call_events([first,duplicate,distinct],replay_witness)[0],expected+expected)
    assert not equal(exact_storage_call_events([first,distinct],replay_witness)[0],expected)
    storage_bad=0
    def storage_reject(events,replay=replay_witness):
        nonlocal storage_bad
        try:exact_storage_call_events(events,replay)
        except ValueError:storage_bad+=1;return
        raise AssertionError('Unexpected canonicalization of malformed invocation receipts')
    storage_reject([first,duplicate],None)
    storage_reject([first,duplicate,duplicate])
    for change in [{'observedMonotonic':29},{'observedMonotonic':41},{'value':text+' '},{'key':'other'},{'intent':'other'},
                   {'success':False},{'browserTime':9},{'url':url+'?other'},{'name':'removeItem'},{'error':'err'}]:
        storage_reject([first,{**duplicate,**change}])
    for k in STORAGE_CALL_KEYS:
        bad=deepcopy(first);del bad[k]
        storage_reject([bad])
    for ordinal in (False,0,1.0,3,2**53):
        storage_reject([{**first,'storageCallOrdinal':ordinal}])
    storage_reject([first,{**distinct,'storageCallOrdinal':3}])
    storage_reject([{**first,'kind':'pageshow'}])
    for change in [{'doc':'other'},{'timeOrigin':11},{'context':'async'},
                   {'originalLocalCall':{**replay_witness['originalLocalCall'],'value':text+' '}}]:
        storage_reject([first,duplicate],{**replay_witness,**change})
    # Distinct documents must not be silently coalesced, even with the
    # same value/time/ordinal. They add an actual separate operation.
    foreign={**first,'doc':'foreign','observedMonotonic':36}
    assert equal(exact_storage_call_events([first,foreign],replay_witness)[0],expected+expected)
    print(f'Pure immutable Storage invocation/replay correlation: {storage_bad} malformed cases rejected; distinct same-value/same-time calls conserved.')

def run(a):
    from playwright.sync_api import sync_playwright
    assert safe_origin(a.base)
    origin=a.base;out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    fixture_bytes=FIXTURE.read_bytes()
    assert hashlib.sha256(fixture_bytes).hexdigest()==FIXTURE_SHA
    raw=fixture_bytes.decode('utf-8');source=json.loads(raw)
    result={'verified':False,'scope':'Actual isolated Chrome same-origin Web Locks query snapshots/local callback observations and exact localStorage/readiness; no verified lock-token identity or commit authority. Registered writes are disposable fixture setup only. No live client, transfer, receiver, Quest, or hardware.',
      'fixtureSha256':FIXTURE_SHA,'fixtureRawSha256UTF16LE':utf16_sha(raw),'states':{},'actions':[],'events':[],'expectedWrites':[],
      'timingScope':'30s measured completed-action/observation acceptance threshold, not hard synchronous evaluate cancellation; CI outer actual process capped 15m (+TERM/KILL grace). Late results cannot pass; no retries or timer resets.',
      'requests':[],'responses':[],'errors':[],'warnings':[],'bfcache':{'verified':False,'status':'not-observed'}}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2,ensure_ascii=True))
    save()
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage'],
            ignore_default_args=['--disable-back-forward-cache'])
        contexts=[]
        def context(label):
            c=b.new_context(viewport={'width':1100,'height':800},service_workers='block')
            contexts.append(c);c.add_init_script(OBS)
            def console(m):
                if m.text.startswith('__BTS_OWNER__'):
                    try:
                        row=json.loads(m.text[len('__BTS_OWNER__'):]);row['context']=label;row['observedMonotonic']=time.monotonic()
                        result['events'].append(row);save()
                    except Exception as e:result['errors'].append({'kind':'observer','context':label,'error':str(e)});save()
                elif m.type in ('error','warning'):
                    result['errors' if m.type=='error' else 'warnings'].append({'kind':'console','context':label,'text':m.text});save()
            c.on('console',console)
            c.on('weberror',lambda e:(result['errors'].append({'kind':'weberror','context':label,'error':str(e.error)}),save()))
            c.on('requestfailed',lambda r:(result['errors'].append({'kind':'requestfailed','context':label,'url':r.url,'failure':r.failure}),save()))
            def response(r):
                row={'context':label,'url':r.url,'status':r.status};result['responses'].append(row)
                if r.status>=400:result['errors'].append({'kind':'response',**row});save()
            c.on('response',response)
            def route(r):
                req=r.request;u=req.url;headers=req.all_headers()
                row={'context':label,'url':u,'method':req.method,'resource':req.resource_type,'cookie':bool(headers.get('cookie')),
                     'authorization':bool(headers.get('authorization'))};result['requests'].append(row)
                p=urlsplit(u);local=u.startswith(origin+'/') and req.method=='GET' and not row['cookie'] and not row['authorization']
                if local and p.path in (PATH+'home',PATH+'away') and req.is_navigation_request():
                    r.fulfill(status=200,content_type='text/html',body='<!doctype html><title>Inert readiness QA</title><link rel="icon" href="data:,"><p>Read-only station readiness evidence. No laboratory client.</p>');return
                if local and p.path.startswith(MODULE_DIR) and not p.query and p.path.endswith('.mjs'):
                    r.continue_();return
                result['errors'].append({'kind':'unexpected-network',**row});save();r.abort('blockedbyclient')
            c.route('**/*',route)
            return c
        def act(name,fn):
            t=time.monotonic();row={'action':name,'beganMonotonic':t,'budgetSeconds':BUDGET,'budgetKind':'measured acceptance threshold, not hard evaluate timeout','completed':False};result['actions'].append(row);save()
            value=fn();row['returnedMonotonic']=time.monotonic();row['seconds']=row['returnedMonotonic']-t;save()
            assert row['seconds']<=BUDGET,('Actual completed action exceeded measured acceptance threshold',row)
            row['completed']=True;save();return value
        def page(c,which='home'):
            p=c.new_page();p.set_default_timeout(BUDGET*1000)
            act('inert-'+which,lambda:p.goto(origin+PATH+which,wait_until='domcontentloaded',timeout=BUDGET*1000))
            assert p.title()=='Inert readiness QA';return p
        def seed(p,label,value,intent,remove=False):
            record={'context':label,'kind':'storage-method','name':'removeItem' if remove else 'setItem','area':'localStorage',
                'intent':intent,'key':KEY,'value':None if remove else value,'success':True,'error':None}
            result['expectedWrites'].append(record);save()
            v=act('fixture:'+intent,lambda:p.evaluate(SEED,{'key':KEY,'raw':value,'intent':intent,'remove':remove}))
            assert v==(None if remove else value)
        def read(p,expected=None):
            q=p.evaluate(READ,{'key':KEY,'expected':expected});assert isinstance(q,dict)
            assert q['secure'] is True and q['actualLocks'] is True and q['topLevel'] is True and q['iframes']==0,q
            return q
        def clean():
            assert not result['errors'] and not result['warnings'],(result['errors'],result['warnings'])
        def wait(label,p,pred,expected=None):
            start=time.monotonic();deadline=start+BUDGET;last=None
            while time.monotonic()<=deadline:
                last=read(p,expected);observed=time.monotonic();clean()
                if observed<=deadline and pred(last):
                    result['states'][label]={'observedMonotonic':observed,'seconds':observed-start,'state':last};save();return last
                if observed>deadline:break
                p.wait_for_timeout(100)
            result['states'][label+'-timeout']={'seconds':time.monotonic()-start,'state':last};save()
            raise AssertionError('Actual '+label+' not observed within measured acceptance threshold')
        def wait_flag(label,p,expr):
            start=time.monotonic();deadline=start+BUDGET;last=None
            while time.monotonic()<=deadline:
                last=p.evaluate(expr);now=time.monotonic();clean()
                if last is True and now<=deadline:
                    result['states'][label]={'observedMonotonic':now,'seconds':now-start,'value':last};save();return
                if now>deadline:break
                p.wait_for_timeout(100)
            result['states'][label+'-timeout']={'seconds':time.monotonic()-start,'value':last};save()
            raise AssertionError('Actual '+label+' not observed within measured acceptance threshold')
        def launch(p,role='08-02',reuse=False,rapid=False):
            return act('open:'+role,lambda:p.evaluate(OPEN,{'modulePath':MODULE,'role':role,'reuse':reuse,'rapid':rapid}))
        def close_handle(p):
            return act('close-owner',lambda:p.evaluate('()=>qaOwnerHandle.close()'))
        def await_event(label,p,pred):
            deadline=time.monotonic()+BUDGET
            while time.monotonic()<=deadline:
                clean();rows=[x for x in result['events'] if pred(x)]
                if rows:return rows
                p.wait_for_timeout(100)
            raise AssertionError('Actual '+label+' event not observed')
        def relay_console_rows(owner,token_only=False):
            return [e for e in result['events'] if e.get('kind')=='pagehide' and
                    (e.get('relayToken')==owner['token'] if token_only else e.get('doc')==owner['doc'] and e.get('context')=='primary')]
        def observe_navigation_release(p,navigated,owner,peer):
            start=time.monotonic();deadline=start+BUDGET;last=None;away=None
            witness=result['pagehideRelay'];witness.update(startedMonotonic=start,deadlineMonotonic=deadline,samples=[],verified=False);save()
            while time.monotonic()<=deadline:
                # Always sample the real service and read-only peer even
                # if no pagehide receipt has arrived. Retain partial last
                # observation before evaluating either gate.
                last=read(p,raw);observed=time.monotonic()
                rows=relay_console_rows(owner)
                received=last.get('pagehidePeer')
                event=pagehide_receipt(owner,peer,received,rows)
                ready=last['doc']==peer['doc'] and last['url']==peer['url'] and verify_source(last,raw,source,False)
                released=ready and lock_count(last,0)
                witness['samples'].append({'observedMonotonic':observed,'locks':last['locks'],'peerDoc':last['doc'],
                    'peerProjectionExact':ready,'relayReceiptExact':event is not None,'consoleCount':len(rows)})
                witness['last']={'observedMonotonic':observed,'seconds':observed-start,'state':last,'consoleRows':rows}
                save();clean()
                # Obtain actual new-document witness only after the first
                # peer service query is saved, so even a navigation-side
                # observation failure retains the real post-navigation lock.
                if away is None:
                    away=read(navigated,raw);witness['away']={'observedMonotonic':time.monotonic(),'state':away};save()
                    assert away['doc']!=owner['doc'] and away['url']==origin+PATH+'away' and no_handle(away,raw)
                    # Require a fresh peer sample after the new document
                    # witness, in the very same original deadline.
                    if time.monotonic()>deadline:break
                    p.wait_for_timeout(100);continue
                accepted=time.monotonic();clean()
                if accepted<=deadline and released and event is not None:
                    witness.update(verified=True,event=event,peerReceipt=received,consoleCorroborated=bool(rows))
                    result['states']['actual-owner-released-on-navigation']={'observedMonotonic':observed,'acceptedMonotonic':accepted,'seconds':accepted-start,'state':last}
                    save();return [event]
                if accepted>deadline:break
                p.wait_for_timeout(100)
            result['states']['actual-owner-released-on-navigation-timeout']={'seconds':time.monotonic()-start,'state':last};save()
            raise AssertionError('Actual trusted pagehide relay AND exact read-only peer/zero lock not observed within measured acceptance threshold')
        def recheck_relay():
            # Late original-console corroboration may arrive after peer
            # receipt; compare it to the same event, never count it twice.
            witness=result['pagehideRelay'];rows=relay_console_rows(witness['owner'],True)
            assert witness['verified'] is True and equal(pagehide_receipt(witness['owner'],witness['peer'],witness['peerReceipt'],rows),witness['event'])
            witness['finalConsoleRows']=rows;witness['consoleCorroborated']=bool(rows);save()
        def recheck_back():
            witness=result['backObservation'];event=witness['event'];hidden=witness['oldPagehide']
            # Original pre-hide console replay may arrive when reattaching
            # to the old document. Only later pageshow events for this
            # exact returned document may corroborate its own event log.
            rows=[e for e in result['events'] if e.get('kind')=='pageshow' and e.get('doc')==event['doc'] and
                  (witness['oldDoc']!=event['doc'] or not finite_time(e.get('browserTime')) or e['browserTime']>hidden['browserTime'])]
            assert pageshow_console_matches(event,rows)
            witness['consoleRows']=rows;witness['consoleCorroborated']=bool(rows);save()
        def wait_no_lock(label,p,expected,status='closed'):
            return wait(label,p,lambda q:refused(q,status,expected) and lock_count(q,0),expected)
        def check_writes():
            result['writeWitness']={'verified':False,'scope':'Actual Storage invocation ordinals; only exact actual restored-document console replays may be counted once. Original observer evidence retained.'};save()
            replay=bfcache_storage_replay_witness(result)
            observed,duplicates=exact_storage_call_events(result['events'],replay)
            result['writeWitness'].update(consoleReports=sum(e.get('kind')=='storage-method' for e in result['events']),
                canonicalCalls=len(observed),replayedReports=duplicates);save()
            assert len(result['expectedWrites'])==14
            assert equal(observed,result['expectedWrites']),(observed,result['expectedWrites'])
            result['writeWitness'].update(verified=True,scope='Observed actual Storage method invocations and exact source-key/raw snapshots; no writable adapter API or global adversarial authority claim.',fixtureCalls=len(observed),adapterCalls=0,sourceKey=KEY);save()
        try:
            c=context('primary');a0=page(c);seed(a0,'primary',raw,'legacy-fixture')
            launch(a0);first=wait('actual-owner',a0,lambda q:verify_source(q,raw,source) and lock_count(q,1),raw)
            assert first['report']['storedCanonical'] is True
            mismatch=act('literal-whitespace-refusal',lambda:a0.evaluate('raw=>qaOwnerHandle.compareCurrentLiteral(raw)',raw+' '))
            assert mismatch['literalMatchesObserved'] is False
            assert equal(mismatch,expected_comparison('legacy-source-observed',raw,utf16_sha(raw),True,False))
            observer=page(c);launch(observer)
            competing=wait('actual-competing-readonly',observer,lambda q:verify_source(q,raw,source,False) and lock_count(q,1),raw)
            receiver=page(c);launch(receiver,'12-01')
            wait('actual-receiver-not-admitted',receiver,lambda q:verify_source(q,raw,source,False,'receiver-unavailable') and lock_count(q,1),raw)
            original_doc=first['doc'];token=secrets.token_hex(16)
            assert original_doc!=competing['doc'] and first['url']==competing['url']==origin+PATH+'home'
            owner_arm=act('arm-exact-old-owner-pagehide',lambda:a0.evaluate('arg=>qaArmOwnerPagehide(arg)',
                        {'token':token,'doc':original_doc,'url':first['url'],'peerDoc':competing['doc']}))
            peer_arm=act('arm-live-readonly-peer-pagehide',lambda:observer.evaluate('arg=>qaArmPagehidePeer(arg)',
                       {'token':token,'doc':competing['doc'],'url':competing['url'],'ownerDoc':original_doc}))
            assert owner_arm.keys()=={'token','doc','url','peerDoc','timeOrigin','browserTime'} and peer_arm.keys()=={'token','doc','url','ownerDoc','timeOrigin','browserTime'}
            assert owner_arm['token']==peer_arm['token']==token and owner_arm['doc']==peer_arm['ownerDoc']==original_doc
            assert owner_arm['peerDoc']==peer_arm['doc']==competing['doc'] and owner_arm['url']==peer_arm['url']==first['url']
            assert all(finite_time(a[k]) for a in (owner_arm,peer_arm) for k in ('timeOrigin','browserTime'))
            before=read(observer,raw)
            assert verify_source(before,raw,source,False) and lock_count(before,1) and equal(before['pagehidePeer'],{'arm':peer_arm,'records':[]})
            result['pagehideRelay']={'scope':'Actual same-origin peer delivery of one old-document trusted pagehide; no synthetic lifecycle, write or lock identity authority.',
                'owner':owner_arm,'peer':peer_arm,'before':before,'verified':False};save()
            act('ordinary-navigation-away',lambda:a0.goto(origin+PATH+'away',wait_until='domcontentloaded',timeout=BUDGET*1000))
            hidden=observe_navigation_release(observer,a0,owner_arm,peer_arm)
            assert len(hidden)==1 and hidden[0]['trusted'] is True and isinstance(hidden[0]['persisted'],bool),hidden
            assert act('close-observation-peer-channel',lambda:observer.evaluate('()=>qaClosePagehidePeer()')) is True
            # One genuine browser history traversal, with the same
            # measured 30s command threshold. BFCache can restore a live
            # document without emitting another DOMContentLoaded.
            try:
                act('ordinary-back',lambda:a0.go_back(wait_until='commit',timeout=BUDGET*1000))
            except BaseException:
                diag={'scope':'Failure-only observation, never a pass or second navigation','commandException':traceback.format_exc(),
                      'observedMonotonic':time.monotonic(),'playwrightReportedURL':a0.url}
                result['backCommandFailure']=diag;save()
                for label,p in [('actualLivePeer',observer),('returnedDocumentIfObservable',a0)]:
                    try:diag[label]=read(p,raw)
                    except BaseException:diag[label+'Error']=traceback.format_exc()
                    save()
                raise
            away_doc=result['pagehideRelay']['away']['state']['doc'];home=origin+PATH+'home'
            back=wait('actual-back',a0,lambda q:returned_pageshow(q,owner_arm,hidden[0],away_doc,raw,home) is not None,raw)
            restored=[returned_pageshow(back,owner_arm,hidden[0],away_doc,raw,home)]
            assert restored[0] is not None
            result['backObservation']={'scope':'Actual returned document own trusted pageshow log; exact current read-only/zero lock separately observed.',
                'event':restored[0],'oldDoc':original_doc,'awayDoc':away_doc,'returnedDoc':back['doc'],'oldPagehide':hidden[0]};save()
            if back['doc']==original_doc:
                assert hidden[0]['persisted'] is True and restored[-1]['trusted'] is True
                assert refused(back,'closed',raw)
                result['bfcache']={'verified':True,'status':'actual-persisted-return','pagehide':hidden[0],'pageshow':restored[-1]}
            else:
                assert back['report'] is None and no_handle(back,raw)
                result['bfcache']={'verified':False,'status':'navigation-only-or-cache-evicted','pagehide':hidden[0],'returnedDoc':back['doc'],'pageshow':restored[0]}
            save()
            launch(a0,reuse=True);wait('explicit-reopen',a0,lambda q:verify_source(q,raw,source) and lock_count(q,1),raw)
            launch(a0,reuse=True,rapid=True)
            wait('same-scope-immediate-retirement-reopen',a0,lambda q:verify_source(q,raw,source) and lock_count(q,1),raw)
            wait('old-observer-never-promoted',observer,lambda q:verify_source(q,raw,source,False) and lock_count(q,1),raw)
            # One deliberately noncooperating fixture write in a different
            # actual tab. It is not an adapter write or physical specimen.
            active_state=read(a0,raw);assert verify_source(active_state,raw,source) and lock_count(active_state,1)
            active_doc=active_state['doc'];changed=raw+' '
            seed(observer,'primary',changed,'different-tab-exact-raw-change')
            stale_event=await_event('trusted-cross-tab-storage',observer,lambda e:e['context']=='primary' and e.get('doc')==active_doc and e.get('kind')=='storage' and e.get('key')==KEY)
            assert len(stale_event)==1 and stale_event[0]['trusted'] is True and stale_event[0]['area']=='localStorage' and stale_event[0]['oldValue']==raw and stale_event[0]['newValue']==changed,stale_event
            wait('actual-stale-owner-released',a0,lambda q:refused(q,'stale',raw,changed) and lock_count(q,0),raw)
            wait('actual-old-readonly-stale',observer,lambda q:refused(q,'stale',raw,changed) and lock_count(q,0),raw)
            launch(a0,reuse=True);wait('explicit-reopen-changed-literal',a0,lambda q:verify_source(q,changed,source) and lock_count(q,1),changed)
            close_handle(a0);wait_no_lock('actual-explicit-release',a0,changed)
            # Receiver without competition still cannot keep an editor lock.
            launch(receiver,'12-01',reuse=True)
            wait('receiver-alone-refuses-and-releases',receiver,lambda q:verify_source(q,changed,source,False,'receiver-unavailable') and lock_count(q,0),changed)
            close_handle(receiver)
            wait('receiver-explicitly-closed',receiver,lambda q:verify_projections(q,raw=changed,stored=changed,status='closed',role='12-01') and lock_count(q,0),changed)

            # Independent disposable context: actual digest delayed, real
            # storage event retires the opener while hashing; late original
            # digest completes without remount or readiness.
            c2=context('async');d=page(c2);seed(d,'async',raw,'async-fixture');peer=page(c2)
            assert act('start-real-digest-with-observed-delay',lambda:d.evaluate(DELAY_DIGEST,{'modulePath':MODULE})) is True
            wait_flag('real-digest-entered',d,'()=>qaDigestEntered===true')
            before=wait('async-opening-holds-real-lease',d,lambda q:opening(q,raw) and lock_count(q,1),raw)
            changed2=raw+'\n';seed(peer,'async',changed2,'during-digest-different-tab-change')
            ev=await_event('trusted-digest-stale-storage',peer,lambda e:e['context']=='async' and e.get('doc')==before['doc'] and e.get('kind')=='storage' and e.get('key')==KEY)
            assert len(ev)==1 and ev[0]['trusted'] is True and ev[0]['area']=='localStorage' and ev[0]['oldValue']==raw and ev[0]['newValue']==changed2
            wait('actual-digest-stale-before-completion',d,lambda q:refused(q,'stale',raw,changed2,sha=None) and q['report']['rawSha256'] is None and lock_count(q,0),raw)
            act('release-original-browser-digest',lambda:d.evaluate('()=>qaReleaseDigest()'))
            wait_flag('original-digest-completed',d,'()=>qaDigestCompleted===true')
            wait('actual-late-digest-cannot-reactivate',d,lambda q:refused(q,'stale',raw,changed2,sha=None) and q['report']['rawSha256'] is None and lock_count(q,0),raw)

            # Real external exclusive steal may enter before the old
            # local callback observes loss. Browser observation below is
            # scheduled after callback entry (not the synchronous Node
            # reproducer), and cannot prove a contemporaneous lock identity.
            cs=context('steal');so=page(cs);seed(so,'steal',raw,'steal-fixture');sp=page(cs)
            launch(so);wait('source-observed-before-external-steal',so,lambda q:verify_source(q,raw,source) and lock_count(q,1),raw)
            act('issue-one-real-exclusive-steal',lambda:sp.evaluate("""key=>{
              let release;const gate=new Promise(resolve=>release=resolve);
              globalThis.qaStealEntered=false;globalThis.qaStealReleased=false;globalThis.qaReleaseSteal=()=>release();
              globalThis.qaStealRequest=navigator.locks.request(key,{mode:'exclusive',steal:true},lock=>{
                globalThis.qaStealLock={name:lock.name,mode:lock.mode};globalThis.qaStealEntered=true;return gate;
              }).then(()=>{globalThis.qaStealReleased=true;});
              return true;
            }""",KEY))
            wait_flag('real-steal-callback-entered',sp,'()=>qaStealEntered===true')
            assert sp.evaluate('()=>qaStealLock')=={'name':KEY,'mode':'exclusive'}
            observed=read(so,raw)
            assert (verify_source(observed,raw,source) or refused(observed,'lease-lost',raw)) and lock_count(observed,1)
            assert observed['comparison']['lockOwnershipVerified'] is False and observed['comparison']['commitAuthority'] is False
            result['states']['old-source-after-real-steal-callback']={'state':observed,
                'scope':'Observed in a later browser task; not proof of instantaneous lock identity or callback race.'};save()
            wait('old-source-observes-loss',so,lambda q:refused(q,'lease-lost',raw) and lock_count(q,1),raw)
            act('release-real-external-steal',lambda:sp.evaluate('()=>qaReleaseSteal()'))
            wait_flag('real-steal-request-settled',sp,'()=>qaStealReleased===true')
            wait('old-source-not-reactivated-after-steal',so,lambda q:refused(q,'lease-lost',raw) and lock_count(q,0),raw)

            c3=context('retained');x=page(c3)
            pure_plan=act('build-hypothetical-pure-fixture-no-storage',lambda:x.evaluate(MAKE_PURE,{'raw':raw,'dir':MODULE_DIR}))
            assert pure_plan['scope']=='pure-replay-only' and pure_plan['durable'] is False and pure_plan['storageWrites']==0
            assert pure_plan['revision']==1 and pure_plan['bankRevision']==1
            result['hypotheticalPureFixture']={k:v for k,v in pure_plan.items() if k!='raw'};save()
            for label,value in [('pure-v2',pure_plan['raw']),('future-v2',json.dumps({**json.loads(pure_plan['raw']),'custody':{**json.loads(pure_plan['raw'])['custody'],'scope':'future-live-unsupported'}},separators=(',',':')))]:
                seed(x,'retained',value,label)
                launch(x,reuse=True);wait('actual-refused-'+label,x,lambda q:refused(q,'retained-unsupported-custody',value) and lock_count(q,0),value)
                old=act('actual-old-reader-'+label,lambda:x.evaluate(OLD_READER,{'key':KEY,'path':MODULE_DIR}))
                assert old=={'leaseHeld':True,'recoveryBlocked':True,'programUnavailable':True,'raw':value,'writable':False,'writeOk':False,'replaceOk':False,'ordinaryOk':False,'bankRefused':True},old
                result['states']['old-reader-'+label]=old;save();wait_no_lock('old-reader-released-'+label,x,value,'retained-unsupported-custody')
                assert read(x,value)['raw']==value and read(x,value)['storage']==[[KEY,value]]
            for kind in ('missing-bank','direct','interrupted','multislot'):
                fixture=act('build-disposable-'+kind,lambda k=kind:x.evaluate(MAKE_BANK_FIXTURES,{'raw':raw,'dir':MODULE_DIR,'kind':k}))
                value=fixture['raw'] if kind=='interrupted' else fixture
                seed(x,'retained',value,kind);launch(x,reuse=True)
                if kind=='missing-bank':
                    wait('actual-bank-witness-mismatch',x,lambda q:refused(q,'retained-raw',value) and lock_count(q,0),value)
                elif kind=='direct':
                    q=wait('actual-portable-bankless-history',x,lambda q:refused(q,'legacy-historical',value,historical=source['activeRun']) and lock_count(q,0),value)
                    assert q['report']['historicalOnly'] is True and equal(q['report']['historicalRun'],source['activeRun'])
                    assert q['report']['historicalProgramBank'] is None
                elif kind=='interrupted':
                    q=wait('actual-interrupted-readonly-replay',x,lambda q:verify_source(q,value,json.loads(value),replayed=fixture['replayed'],canonical=False) and lock_count(q,1),value)
                    assert json.loads(value)['setup']['phase']=='search1' and q['report']['activeRun']['setup']['phase']=='reset'
                    assert q['report']['storedCanonical'] is False and q['report']['activeRun']['events'][-1]['action']=='recovery-cancel'
                    assert q['raw']==value and q['rawSnapshot']['raw']==value
                    close_handle(x);wait_no_lock('actual-interrupted-release',x,value)
                else:
                    data=json.loads(value);q=wait('actual-valid-multislot-readiness',x,lambda q:verify_source(q,value,data) and lock_count(q,1),value)
                    assert q['report']['storedCanonical'] is True and data['programBank']['revision']==3
                    close_handle(x);wait_no_lock('actual-multislot-release',x,value)
            seed(x,'retained','bad JSON','corrupt-raw');launch(x,reuse=True)
            wait('actual-corrupt-raw-retained',x,lambda q:refused(q,'retained-raw','bad JSON') and lock_count(q,0),'bad JSON')
            seed(x,'retained','', 'empty-raw');launch(x,reuse=True)
            wait('actual-empty-raw-retained',x,lambda q:refused(q,'retained-raw','') and lock_count(q,0),'')
            seed(x,'retained',None,'remove-fixture',remove=True);launch(x,reuse=True)
            q=wait('actual-no-saved-run',x,lambda q:empty_source(q) and lock_count(q,0),None)
            assert q['storage']==[] and q['raw'] is None and q['report']['activeRun'] is None and q['report']['programBank'] is None and q['comparison']['literalMatchesObserved'] is False
            recheck_relay();recheck_back();clean();check_writes();result['verified']=True;save()
        except BaseException:
            result['verified']=False;result['failure']=traceback.format_exc();save();raise
        finally:
            # Preserve actual partial evidence before and after context
            # cleanup. No retry, no hidden fallback or re-open on failure.
            for c in contexts:
                try:c.close()
                except Exception as e:result['errors'].append({'kind':'context-close','error':str(e)})
            try:b.close()
            except Exception as e:result['errors'].append({'kind':'browser-close','error':str(e)})
            if result['verified']:
                try:recheck_relay();recheck_back();clean();check_writes()
                except BaseException:result['verified']=False;result['failure']=traceback.format_exc();save();raise
            save()

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--artifacts');p.add_argument('--pure',action='store_true')
    a=p.parse_args()
    if a.pure:pure()
    else:
        if not a.artifacts:p.error('--artifacts required for actual browser observation')
        run(a)
