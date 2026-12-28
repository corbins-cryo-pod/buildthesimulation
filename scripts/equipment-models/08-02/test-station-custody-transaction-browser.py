"""Evidence-only actual Chrome cooperating Storage transaction substrate.

No production writer, actual workpiece/scene/receiver/input authority, or
user browser. The exact approved private transaction code is exercised only
via an intercepted inert loopback fixture module outside dist/public.
"""
import argparse
import hashlib
import json
import math
import os
import runpy
import secrets
import shutil
import subprocess
import time
import traceback
from pathlib import Path
from urllib.parse import urlsplit

HERE=Path(__file__).resolve()
ROOT=HERE.parents[3]
PRIOR=runpy.run_path(str(HERE.with_name('test-station-custody-opener-browser.py')))
KEY='bts.instrument.08-02.session.v2'
ORIGIN='http://127.0.0.1:4321'
DIR='/equipment-prototypes/08-02/current/'
PATH='/__bts_custody_transaction__/'
MODULE=PATH+'core-fixture.mjs'
CORE=DIR+'station-custody-transaction-foundation.mjs'
CODEC=DIR+'station-custody-live-codec.mjs'
CORE_SHA='1dee0792ba57b6461fd2599300dcb10b56b1a56fc2e8f573f7c5e00b6f848f93'
CODEC_SHA='13979b4e8d5890af108233140b72d5c8f4d065f47aea821fcfcd17a1d802dd34'
PRIOR_SHA='800ec1baa37a544b219af9bfa91d8f82941516660f1a45e47e8496798fef975e'
FIXTURE_SHA='73d712a1d2a7ebaac6d621094f9a0d0ad3f08828619fae707cf1e053d8badc16'
SOURCE_SHA='293839886897f2ce531b297c4e96f9962af58c06b04965de6ac3863236a98a1a'
SOURCE_UTF8='9561d7b6c7b0015b1b0498dc05357a7221add50b9fb80707a4abd613e55a6800'
MODEL_SHA='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
SCOPE='cooperating-local-virtual-custody-v1'
TITLE='Inert transaction QA'
BUDGET=30
sha=lambda b:hashlib.sha256(b).hexdigest()
exact=PRIOR['equal']
utf16_sha=PRIOR['utf16_sha']
utf16_length=PRIOR['utf16_length']

# This appended entry is NEVER served by a product site or published as a
# writable public module. It is appended to exact checked source only in
# the QA response. No existing function/body or runtime export is changed.
# Capability is private to the original lexical WeakSet, with real native
# Storage and Web Locks captured here. No caller-supplied storage/boolean.
ENTRY=r"""
// ISOLATED TEST RESPONSE ONLY, not a product module.
function browserFixtureGuard(){
 if(location.origin!=='http://127.0.0.1:4321'||location.pathname!=='/__bts_custody_transaction__/home'||
    window.top!==window||document.querySelectorAll('iframe').length!==0||
    document.querySelector('meta[name="bts-disposable-transaction"]')?.content!=='isolated-loopback-test-only'||
    window.isSecureContext!==true||typeof navigator.locks?.request!=='function')throw Error('Outside disposable fixture document.');
}
export function openDisposableBrowserFixture(role){
 browserFixtureGuard();
 const permit=freeze({kind:'private-disposable-loopback-browser-test'});fixturePermits.add(permit);
 let handle=null,retired=false,fault=null,ordinal=0,nestedTicket=null,nestedOutcome=null;
 const provider=[];
 const note=(kind,fields={})=>provider.push(Object.freeze({ordinal:++ordinal,kind,doc:qaOwnerDoc,timeOrigin:performance.timeOrigin,
   browserTime:performance.now(),key:STORAGE_KEY,...fields}));
 const storage=localStorage,locks=navigator.locks;
 const takeFault=kind=>{if(fault!==kind)return false;fault=null;return true;};
 function onHide(e){
  if(e.isTrusted!==true)return;
  retired=true;handle?.close();
  window.removeEventListener('pagehide',onHide,true);
 }
 window.addEventListener('pagehide',onHide,true);
 const store={
  read(key){
   browserFixtureGuard();if(key!==STORAGE_KEY)throw Error('Outside disposable key.');
   if(takeFault('close-before-read')){note('injected-close-before-read');handle.close();}
   if(takeFault('nested-before-read')){nestedOutcome=handle.commit(nestedTicket);nestedTicket=null;note('injected-nested-result',{code:nestedOutcome.code});}
   if(takeFault('read-before-write')||takeFault('readback-now')){
    note('read',{nativeInvoked:false,fault:'injected-read-fault',value:null});throw Error('Injected disposable read fault.');
   }
   const value=storage.getItem(key);note('read',{nativeInvoked:true,value});return value;
  },
  write(key,next){
   browserFixtureGuard();if(key!==STORAGE_KEY||typeof next!=='string')throw Error('Outside disposable key/value.');
   note('write-attempt',{value:next});
   if(takeFault('quota-injected')){
    note('write-result',{nativeInvoked:false,success:false,error:'Injected quota refusal'});throw new DOMException('Injected quota refusal','QuotaExceededError');
   }
   qaFixtureIntent='fixture-transaction-write';
   try{storage.setItem(key,next);note('write-result',{nativeInvoked:true,success:true,error:null});}
   catch(e){note('write-result',{nativeInvoked:true,success:false,error:String(e)});throw e;}
   finally{qaFixtureIntent=null;}
   if(takeFault('readback-fault')){fault='readback-now';note('injected-postwrite-read-fault');}
   else if(takeFault('close-after-write')){note('injected-close-after-write');handle.close();}
   else if(takeFault('throw-after-write')){note('injected-throw-after-write');throw Error('Injected fault after actual Storage setItem.');}
  }
 };
 handle=openFixtureOwner(permit,store,locks,role);
 if(retired)handle.close();
 void handle.settled.then(()=>window.removeEventListener('pagehide',onHide,true));
 return Object.freeze({owner:handle,fixtureOnly:true,actualBrowserStorage:true,productionMutationAvailable:false,
   providerEvents:()=>provider.slice(),nestedOutcome:()=>nestedOutcome,
   injectFault(kind,ticket=null){
    if(fault!==null||!['quota-injected','read-before-write','close-before-read','nested-before-read','readback-fault','close-after-write','throw-after-write'].includes(kind))
     throw Error('Unknown/overlapping disposable fault.');
    if(kind==='nested-before-read'){if(!ticket)throw Error('Exact private ticket required.');nestedTicket=ticket;}
    else if(ticket!==null)throw Error('No ticket for this fault.');
    fault=kind;return true;
   }});
}
"""
IMPORTS=('./session.mjs','./coupon-inspection-handoff.mjs','./station-custody-live-codec.mjs')

def projected_core(source):
    assert sha(source)==CORE_SHA, 'Exact approved transaction source changed'
    text=source.decode('utf-8')
    original=text
    manifest=[]
    for relative in IMPORTS:
        before="from '"+relative+"';";after="from '"+DIR+relative[2:]+"';"
        assert text.count(before)==1 and after not in text
        text=text.replace(before,after,1);manifest.append({'from':before,'to':after})
    restored=text
    for row in reversed(manifest):
        restored=restored.replace(row['to'],row['from'],1)
    assert restored==original and sha(restored.encode())==CORE_SHA
    assert "from './" not in text
    body=text+ENTRY
    return body,{'originalSha256':CORE_SHA,'projectedCoreSha256':sha(text.encode()),'entrySha256':sha(ENTRY.encode()),
        'generatedSha256':sha(body.encode()),'reversibleExact':True,'importChanges':manifest,'servedOnlyInFixtureRoute':True}

OPEN=r"""async ({path,role})=>{
 const module=await import(path),q=module.openDisposableBrowserFixture(role);globalThis.qaTx=q;globalThis.qaTxTickets=new Map();
 return await q.owner.ready;
}"""
READ=r"""async ({key})=>{
 const q=globalThis.qaTx??null,h=q?.owner??null,query=await navigator.locks.query();
 const order=rows=>rows.map(x=>({name:x.name,mode:x.mode,clientId:x.clientId??null})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 return {doc:qaOwnerDoc,url:location.href,title:document.title,readyState:document.readyState,timeOrigin:performance.timeOrigin,browserTime:performance.now(),
  raw:localStorage.getItem(key),storage:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]),
  report:h?.report()??null,fixtureOnly:q?.fixtureOnly??null,actualBrowserStorage:q?.actualBrowserStorage??null,providerEvents:q?.providerEvents()??[],
  locks:{held:order(query.held),pending:order(query.pending)},events:qaOwnerEvents.slice(),pagehidePeer:qaReadPagehidePeer(),
  secure:isSecureContext,actualLocks:typeof navigator.locks?.request==='function',topLevel:window.top===window,iframes:document.querySelectorAll('iframe').length};
}"""
MAKE_SOURCE=r"""async ({raw,dir})=>{
 const api=await import(dir+'session.mjs'),s=await import(dir+'coupon-inspection-handoff.mjs'),before=JSON.parse(raw),actual=api.restoreSession(before.activeRun);
 const remove=api.advanceSession(actual,{type:'mount',now:10000001});if(!remove.ok)throw Error(remove.notice);
 const out=JSON.stringify({...before,activeRun:api.snapshotSession(remove.session)},null,2);
 return {raw:out,sha:await s.exactRawSha256(out),beforeReceipt:api.assemblyReceipt(actual),afterReceipt:api.assemblyReceipt(remove.session)};
}"""
PREPARE=r"""async ({dir,action,actor,label,patch})=>{
 const h=qaTx.owner,before=h.report().current;if(!before)throw Error('No current fixture record.');
 const api=await import(dir+'station-custody-live-codec.mjs'),source=await import(dir+'coupon-inspection-handoff.mjs');
 const request={action,actor,expectedRaw:before.raw,expectedRawSha256:before.rawSha256,expectedSequence:before.sequence,expectedOwner:before.owner,
  sampleId:before.source.source.sampleId,sourceRevision:before.source.source.revision,sourceRawSha256:before.source.sourceRawSha256,
  geometrySha256:before.source.geometrySha256,sourceModelSha256:source.SOURCE_MODEL_SHA256,...patch};
 // Separate structural replay from exact raw, not a copy of the private
 // ticket or a substitute accepted write. The core then prepares itself.
 const independent=await api.openLiveCustodyEnvelope(before.raw,before.rawSha256);
 const candidate=await api.proposeLiveCustodyTransition(independent,request);
 const p=await h.prepare(request);
 if(p.ok)qaTxTickets.set(label,p.ticket);
 return {prepared:p,candidate};
}"""
COMMIT=r"""({label,fault,other})=>{
 const q=qaTx,token=qaTxTickets.get(label),before=q.providerEvents().length;
 if(fault)q.injectFault(fault,other?qaTxTickets.get(other):null);
 const result=q.owner.commit(token);
 return {result,provider:q.providerEvents().slice(before),nested:q.nestedOutcome(),report:q.owner.report()};
}"""
DELAY=r"""async ({dir,mode,path})=>{
 const subtle=crypto.subtle,own=Object.getOwnPropertyDescriptor(subtle,'digest'),real=subtle.digest.bind(subtle);
 let release;const gate=new Promise(r=>{release=r;});globalThis.qaTxDigestEntered=false;globalThis.qaTxDigestCompleted=false;
 Object.defineProperty(subtle,'digest',{configurable:true,value:async(...args)=>{
   qaTxDigestEntered=true;await gate;try{return await real(...args);}finally{qaTxDigestCompleted=true;}
 }});
 globalThis.qaTxReleaseDigest=()=>{if(own)Object.defineProperty(subtle,'digest',own);else delete subtle.digest;release();};
 if(mode==='open'){
  const module=await import(path);globalThis.qaTx=module.openDisposableBrowserFixture('08-02');globalThis.qaTxTickets=new Map();globalThis.qaTxDelayed=qaTx.owner.ready;
 }else{
  const source=await import(dir+'coupon-inspection-handoff.mjs'),h=qaTx.owner,s=h.report().current;
  globalThis.qaTxDelayed=h.prepare({action:'dispatch',actor:'08-02',expectedRaw:s.raw,expectedRawSha256:s.rawSha256,expectedSequence:s.sequence,expectedOwner:s.owner,
    sampleId:s.source.source.sampleId,sourceRevision:s.source.source.revision,sourceRawSha256:s.source.sourceRawSha256,geometrySha256:s.source.geometrySha256,sourceModelSha256:source.SOURCE_MODEL_SHA256});
 }
 return true;
}"""
STEAL=r"""({key})=>{
 let release;const hold=new Promise(r=>{release=r;});globalThis.qaTxThiefEntered=false;globalThis.qaTxThiefRelease=release;
 globalThis.qaTxThief=navigator.locks.request(key,{mode:'exclusive',steal:true},lock=>{
   if(!lock||lock.name!==key||lock.mode!=='exclusive')throw Error('Unexpected actual external steal callback');
   qaTxThiefEntered=true;return hold;
 });return true;
}"""

def no_authority(r):
    return (isinstance(r,dict) and r.get('scope')==SCOPE and r.get('fixtureOnly') is True and r.get('durable') is False
        and all(r.get(k) is False for k in ('productionMutationAvailable','liveMutationAdmitted','lockOwnershipVerified','commitAuthority','sceneApplied','actualInputVerified','operationQualified','rawFreshnessVerified')))
def result_scope(r):
    return isinstance(r,dict) and r.get('fixtureOnly') is True and all(r.get(k) is False for k in ('durable','productionMutationAvailable','liveMutationAdmitted','sceneApplied','operationQualified'))
def state_ok(q,raw,status=None,active=None,held=None):
    if not (isinstance(q,dict) and q.get('title')==TITLE and q.get('url') in (ORIGIN+PATH+'home',ORIGIN+PATH+'away')
       and all(q.get(k) is True for k in ('secure','actualLocks','topLevel')) and type(q.get('iframes')) is int and q['iframes']==0
       and exact(q.get('raw'),raw) and exact(q.get('storage'),[[KEY,raw]] if raw is not None else [])):return False
    if held is not None and not PRIOR['lock_count'](q,held):return False
    if status is None:return q.get('report') is None and q.get('fixtureOnly') is None and q.get('actualBrowserStorage') is None
    r=q.get('report')
    return (q.get('fixtureOnly') is True and q.get('actualBrowserStorage') is True and no_authority(r)
      and r.get('storageKey')==KEY and r.get('status')==status and r.get('nodeLeaseObservedActive') is active)
def record_ok(s,raw,source,sequence,seat,complete):
    if not (isinstance(s,dict) and s.get('raw')==raw and s.get('rawSha256')==utf16_sha(raw) and type(s.get('sequence')) is int and s['sequence']==sequence
       and s.get('seat')==seat and s.get('complete') is complete and s.get('structurallyValidated') is True and s.get('scope')==SCOPE
       and all(s.get(k) is False for k in ('durable','liveMutationAdmitted','sourceMutationAdmitted','actualInputVerified','operationQualified'))):return False
    data=s.get('data');original=json.loads(source);st=s.get('source',{});identity=st.get('source',{})
    owners={'08-02:home-tray':'08-02','12-01:transfer-tray':'virtual-transfer-tray','img-12-01':'12-01'}
    if not isinstance(data,dict) or not exact(data,json.loads(raw)) or not exact(data.get('activeRun'),original['activeRun']) or not exact(data.get('programBank'),original['programBank']):return False
    if s.get('owner')!=owners.get(seat) or st.get('sourceRaw')!=source or st.get('sourceRawSha256')!=utf16_sha(source) or type(identity.get('revision')) is not int or identity['revision']!=1:return False
    if sequence==0:return data.get('schema')=='bts.ks4523d.station.v1' and raw==source
    c=data.get('custody');geometry='9427bd8903694a0f491b680296e5e4aa0d4176a2326cff9d41fc2ba7a2e6d4b1'
    if not (data.get('schema')=='bts.ks4523d.station.v2' and isinstance(c,dict) and c.get('schema')=='bts.08-02-12-01-live-custody-journal.v1' and c.get('scope')==SCOPE
      and c.get('sourceRaw')==source and c.get('sourceRawSha256')==utf16_sha(source) and c.get('sourceModelSha256')==MODEL_SHA and c.get('geometrySha256')==geometry
      and type(c.get('sequence')) is int and c['sequence']==sequence and c.get('seat')==seat and c.get('owner')==owners.get(seat) and c.get('complete') is complete
      and c.get('sampleId')==identity.get('sampleId') and type(c.get('sourceRevision')) is int and c['sourceRevision']==1
      and isinstance(c.get('events'),list) and len(c['events'])==sequence):return False
    actions=[e.get('action') if isinstance(e,dict) else None for e in c['events']]
    normal=['dispatch','seat','inspect','unseat','return'];abort=['dispatch','return']
    if actions not in (normal[:sequence],abort[:sequence]):return False
    moves={'dispatch':('08-02','08-02:home-tray','12-01:transfer-tray'),'seat':('12-01','12-01:transfer-tray','img-12-01'),
           'inspect':('12-01','img-12-01','img-12-01'),'unseat':('12-01','img-12-01','12-01:transfer-tray'),
           'return':('08-02','12-01:transfer-tray','08-02:home-tray')}
    current='08-02:home-tray';inspection=None
    for i,e in enumerate(c['events'],1):
        actor,previous,destination=moves[e['action']]
        if not (previous==current and type(e.get('sequence')) is int and e['sequence']==i and e.get('actor')==actor
          and e.get('from')==previous and e.get('to')==destination and e.get('ownerBefore')==owners[previous] and e.get('ownerAfter')==owners[destination]
          and e.get('scope')==SCOPE and e.get('virtualRecordOnly') is True and e.get('actualInputVerified') is False and e.get('operationQualified') is False
          and 'modeledOnly' not in e and e.get('sampleId')==c['sampleId'] and type(e.get('sourceRevision')) is int and e['sourceRevision']==1
          and e.get('sourceRawSha256')==utf16_sha(source) and e.get('geometrySha256')==geometry and e.get('sourceModelSha256')==MODEL_SHA):return False
        current=destination
        if e['action']=='inspect':
            inspection=i;g=e.get('geometryReference')
            if not (isinstance(g,dict) and g.get('geometricReferenceOnly') is True and g.get('actualFitVerified') is False and g.get('operationQualified') is False
              and all(g.get(k,'missing') is None for k in ('opticalImage','measuredDimensions','measuredContinuity','calibration'))):return False
        elif 'geometryReference' in e:return False
    r=c.get('receiver')
    return (current==seat and complete is (actions[-1]=='return') and isinstance(r,dict) and r.get('stationId')=='12-01'
       and r.get('seatedInRecord') is (seat=='img-12-01') and exact(r.get('inspectionSequence','missing'),inspection)
       and all(r.get(k) is False for k in ('actualFitVerified','actualInputVerified','actualRetentionVerified','operationQualified')) and r.get('opticalImage','missing') is None)
def provider_ok(events,before,candidate):
    # EXACT native provider sequence for one ordinary confirmed fixture
    # commit, and independent literal compare/readback. No invented call.
    if type(events) is not list or len(events)!=4:return False
    a,b,c,d=events;common={'key','ordinal','doc','timeOrigin','browserTime','kind'}
    if not all(isinstance(x,dict) and x.get('key')==KEY and type(x.get('ordinal')) is int and x['ordinal']>0
      and isinstance(x.get('doc'),str) and bool(x['doc']) and all(type(x.get(k)) in (int,float) and math.isfinite(x[k]) and x[k]>=0 for k in ('timeOrigin','browserTime')) for x in events):return False
    return ([x['ordinal'] for x in events]==list(range(a['ordinal'],a['ordinal']+4))
       and all(x.get('doc')==a.get('doc') and x.get('timeOrigin')==a.get('timeOrigin') for x in events)
       and [x['browserTime'] for x in events]==sorted(x['browserTime'] for x in events)
       and a.keys()==common|{'nativeInvoked','value'} and b.keys()==common|{'value'} and c.keys()==common|{'nativeInvoked','success','error'} and d.keys()==a.keys()
       and a.get('kind')=='read' and a.get('nativeInvoked') is True and exact(a.get('value'),before)
       and b.get('kind')=='write-attempt' and exact(b.get('value'),candidate)
       and c.get('kind')=='write-result' and c.get('nativeInvoked') is True and c.get('success') is True and c.get('error','missing') is None
       and d.get('kind')=='read' and d.get('nativeInvoked') is True and exact(d.get('value'),candidate))
def returned_event(q,owner,hidden,away_doc,raw):
    if not state_ok(q,raw,'closed',False,0) or q.get('doc')!=owner['doc'] or q.get('doc')==away_doc or q.get('timeOrigin')!=owner['timeOrigin'] or hidden.get('persisted') is not True:return None
    hides=[x for x in q['events'] if x.get('relayToken')==owner['token']]
    if len(hides)!=1 or not exact(hides[0],hidden):return None
    rows=[x for x in q['events'] if x.get('kind')=='pageshow' and x.get('doc')==q['doc'] and type(x.get('browserTime')) in (int,float) and x['browserTime']>hidden['browserTime']]
    if len(rows)!=1:return None
    e=rows[0]
    if e.keys()!=PRIOR['PAGESHOW_KEYS'] or e.get('trusted') is not True or e.get('persisted') is not True or e.get('url')!=ORIGIN+PATH+'home' or e.get('timeOrigin')!=owner['timeOrigin'] or e['browserTime']>q['browserTime']:return None
    return e

def pure():
    from copy import deepcopy
    assert sha(HERE.with_name('test-station-custody-opener-browser.py').read_bytes())==PRIOR_SHA
    source=(ROOT/'public'/CORE.lstrip('/')).read_bytes()
    body,manifest=projected_core(source)
    assert manifest['reversibleExact'] and len(manifest['importChanges'])==3 and sha(body.encode())==manifest['generatedSha256']
    try:projected_core(source+b'\n');raise AssertionError('wrong source accepted')
    except AssertionError as e:assert 'Exact approved' in str(e)
    for js in [OPEN,READ,MAKE_SOURCE,PREPARE,COMMIT,DELAY,STEAL,PRIOR['OBS'],PRIOR['SEED'],PRIOR['OLD_READER']]:
        subprocess.run(['node','--input-type=module','--check'],input=('void ('+js+');' if js.strip().startswith(('async','(')) else js).encode(),check=True,capture_output=True)
    subprocess.run(['node','--input-type=module','--check'],input=body.encode(),check=True,capture_output=True)
    r={'scope':SCOPE,'fixtureOnly':True,'durable':False,'productionMutationAvailable':False,'liveMutationAdmitted':False,'lockOwnershipVerified':False,
       'commitAuthority':False,'sceneApplied':False,'actualInputVerified':False,'operationQualified':False,'rawFreshnessVerified':False}
    assert no_authority(r)
    for k in ('productionMutationAvailable','liveMutationAdmitted','lockOwnershipVerified','commitAuthority','sceneApplied','actualInputVerified','operationQualified','rawFreshnessVerified'):
        assert not no_authority({**r,k:True})
        assert not no_authority({**r,k:0})
    b='old';n='new';common={'key':KEY,'doc':'actual','timeOrigin':3,'browserTime':4}
    ev=[{**common,'ordinal':11,'kind':'read','nativeInvoked':True,'value':b},{**common,'ordinal':12,'kind':'write-attempt','value':n},
        {**common,'ordinal':13,'kind':'write-result','nativeInvoked':True,'success':True,'error':None},{**common,'ordinal':14,'kind':'read','nativeInvoked':True,'value':n}]
    assert provider_ok(ev,b,n)
    for i,k,v in [(0,'value','other'),(0,'nativeInvoked',False),(1,'value','other'),(2,'success',False),(2,'nativeInvoked',False),(3,'value','old'),(3,'doc','other'),(3,'ordinal',15),(3,'browserTime',3),(3,'browserTime',False),(3,'fake',0)]:
        q=deepcopy(ev);q[i][k]=v;assert not provider_ok(q,b,n)
    assert not provider_ok(ev+ev,b,n)
    # Execute the exact appended lexical adapter against actual Node Web
    # Locks and an explicitly MOCK browser DOM/storage in a child process.
    # Only the file URL projection differs here; no HTTP/Chrome claim.
    import base64
    node_body=body
    for rel in IMPORTS:
        url=(ROOT/'public'/DIR.lstrip('/')/rel[2:]).as_uri()
        before="from '"+DIR+rel[2:]+"';";assert node_body.count(before)==1
        node_body=node_body.replace(before,"from '"+url+"';",1)
    module_url='data:text/javascript;base64,'+base64.b64encode(node_body.encode()).decode()
    node=r"""
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const args=JSON.parse(process.argv[1]),m=await import(args.module),api=await import(args.session),source=await import(args.source);
const archived=JSON.parse(readFileSync(args.fixture,'utf8')),old=api.restoreSession(archived.activeRun),removed=api.advanceSession(old,{type:'mount',now:10000001});
assert.equal(removed.ok,true);assert.deepEqual(api.assemblyReceipt(old),api.assemblyReceipt(removed.session));
let raw=JSON.stringify({...archived,activeRun:api.snapshotSession(removed.session)},null,2),vault=raw,writes=0;
const key=api.STORAGE_KEY,results=[],handlers=new Set();
globalThis.window=globalThis;globalThis.top=globalThis;globalThis.location={origin:'http://127.0.0.1:4321',pathname:'/__bts_custody_transaction__/home'};
globalThis.document={querySelectorAll:()=>[],querySelector:()=>({content:'isolated-loopback-test-only'})};
globalThis.isSecureContext=true;globalThis.qaOwnerDoc='node-mock-scope';globalThis.qaFixtureIntent=null;
globalThis.addEventListener=(type,cb)=>{assert.equal(type,'pagehide');handlers.add(cb);};
globalThis.removeEventListener=(type,cb)=>{assert.equal(type,'pagehide');handlers.delete(cb);};
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(k){assert.equal(k,key);return vault;},
 setItem(k,v){assert.equal(k,key);assert.equal(qaFixtureIntent,'fixture-transaction-write');writes++;vault=v;}}});
const req=(s,action,actor)=>({action,actor,expectedRaw:s.raw,expectedRawSha256:s.rawSha256,expectedSequence:s.sequence,expectedOwner:s.owner,
 sampleId:s.source.source.sampleId,sourceRevision:s.source.source.revision,sourceRawSha256:s.source.sourceRawSha256,geometrySha256:s.source.geometrySha256,sourceModelSha256:source.SOURCE_MODEL_SHA256});
let initialized=null;
for(const actions of [[['dispatch','08-02'],['seat','12-01'],['inspect','12-01'],['unseat','12-01'],['return','08-02']],[['dispatch','08-02'],['return','08-02']]]){
 vault=raw;const path=[];
 for(const [action,actor] of actions){
  const q=m.openDisposableBrowserFixture(actor),h=q.owner,r=await h.ready;
  assert.equal(r.status,'ready');assert.equal((await navigator.locks.query()).held.length,1);
  initialized??=r.current;
  const p=await h.prepare(req(r.current,action,actor));assert.equal(p.ok,true);
  const start=q.providerEvents().length,before=vault,count=writes,done=h.commit(p.ticket);
  assert.equal(done.ok,true);assert.equal(done.sceneApplied,false);assert.equal(vault,done.state.raw);assert.equal(writes,count+1);
  await h.settled;assert.equal((await navigator.locks.query()).held.length,0);assert.equal(h.commit(p.ticket).ok,false);
  path.push({before,after:done.state,events:q.providerEvents().slice(start)});
 }
 results.push(path);
}
const faults=[];
for(const fault of ['quota-injected','read-before-write','close-before-read','readback-fault','close-after-write','throw-after-write','nested-before-read']){
 vault=raw;const q=m.openDisposableBrowserFixture('08-02'),h=q.owner,r=await h.ready;
 assert.equal(r.status,'ready');const p=await h.prepare(req(r.current,'dispatch','08-02'));assert.equal(p.ok,true);
 let other=null;if(fault==='nested-before-read'){const n=await h.prepare(req(r.current,'dispatch','08-02'));assert.equal(n.ok,true);other=n.ticket;}
 const start=q.providerEvents().length,before=writes;q.injectFault(fault,other);const done=h.commit(p.ticket);await h.settled;
 const committed=['readback-fault','close-after-write','throw-after-write','nested-before-read'].includes(fault);assert.equal(writes-before,committed?1:0);
 assert.equal(vault===raw,!committed);assert.equal(h.report().sceneApplied,false);assert.equal((await navigator.locks.query()).held.length,0);
 faults.push({fault,code:done.code,events:q.providerEvents().slice(start).map(e=>({kind:e.kind,nativeInvoked:e.nativeInvoked??null,success:e.success??null}))});
}
assert.equal(handlers.size,0);
console.log(JSON.stringify({initialized,raw,results,faults,writes}));
"""
    args={'module':module_url,'session':(ROOT/'public'/DIR.lstrip('/')/'session.mjs').as_uri(),
      'source':(ROOT/'public'/DIR.lstrip('/')/'coupon-inspection-handoff.mjs').as_uri(),'fixture':str(ROOT/'tests/fixtures/equipment-08-02-stereo-source-envelope.json')}
    tested=subprocess.run(['node','--input-type=module','-e',node,json.dumps(args)],check=True,capture_output=True)
    sample=json.loads(tested.stdout);raw=sample['raw']
    assert utf16_length(raw)==37701 and utf16_sha(raw)==SOURCE_SHA and sha(raw.encode())==SOURCE_UTF8
    assert record_ok(sample['initialized'],raw,raw,0,'08-02:home-tray',False)
    assert sample['writes']==11 and len(sample['faults'])==7
    for rows,seats in zip(sample['results'],[['12-01:transfer-tray','img-12-01','img-12-01','12-01:transfer-tray','08-02:home-tray'],['12-01:transfer-tray','08-02:home-tray']],strict=True):
        assert len(rows)==len(seats)
        for i,(r,seat) in enumerate(zip(rows,seats,strict=True),1):
            actual=r['after'];assert record_ok(actual,actual['raw'],raw,i,seat,i==len(seats))
            assert provider_ok(r['events'],r['before'],actual['raw'])
            for path,value in [('sequence',True),('sourceMutationAdmitted',True),('seat','invalid')]:
                bad=deepcopy(actual);bad[path]=value;assert not record_ok(bad,actual['raw'],raw,i,seat,i==len(seats))
            bad=deepcopy(actual);bad['data']['custody']['events'][0]['actor']='12-01';bad['raw']=json.dumps(bad['data'],separators=(',',':'));bad['rawSha256']=utf16_sha(bad['raw'])
            assert not record_ok(bad,bad['raw'],raw,i,seat,i==len(seats))
    print('Exact reversible private source projection / JS syntax / strict authority / lexical entry executed with actual Node Locks and mock browser storage / 5+2 paths and seven fault cases / strict evidence predicates PASS. No actual Chrome claim.')

def run(base,out):
    from playwright.sync_api import sync_playwright
    assert base==ORIGIN
    out.mkdir(parents=True,exist_ok=True)
    mounted=(ROOT/'tests/fixtures/equipment-08-02-stereo-source-envelope.json').read_bytes()
    assert sha(mounted)==FIXTURE_SHA and sha(HERE.with_name('test-station-custody-opener-browser.py').read_bytes())==PRIOR_SHA
    source_bytes=(ROOT/'public'/CORE.lstrip('/')).read_bytes()
    actual_dist=(ROOT/'dist'/CORE.lstrip('/')).read_bytes()
    assert source_bytes==actual_dist and sha((ROOT/'dist'/CODEC.lstrip('/')).read_bytes())==CODEC_SHA
    assert not (ROOT/'dist'/PATH.strip('/')).exists() and not (ROOT/'public'/PATH.strip('/')).exists()
    body,manifest=projected_core(actual_dist)
    (out/'generated-fixture-module.mjs').write_text(body,encoding='utf-8')
    (out/'fixture-transform.json').write_text(json.dumps(manifest,indent=2))
    result={'verified':False,'scope':'Actual disposable loopback Chrome named-lock and Storage transaction fixture only; exact private algorithm projection, no live source/receiver/scene/user-input or production write authority.',
        'fixtureSha256':FIXTURE_SHA,'generatedModule':manifest,'sourceRawSha256UTF16LE':SOURCE_SHA,'actions':[],'states':{},'receipts':{},'events':[],
        'expectedWrites':[],'requests':[],'responses':[],'errors':[],'warnings':[],
        'faultScope':'Explicit QA provider injections (not naturally occurring browser faults or real storage quota); actual native setItem/readback otherwise. No noncooperating CAS/steal timing claim.',
        'timingScope':'30s measured completed action/observation threshold, not hard synchronous evaluate timeout; CI outer process cap, no retries or deadline reset.',
        'bfcache':{'verified':False,'status':'not-observed'},'productionMutationAvailable':False,'sceneApplied':False}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2,ensure_ascii=True))
    save()
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    replay=None;contexts=[];source_raw=None
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage'],ignore_default_args=['--disable-back-forward-cache'])
        def clean():assert not result['errors'] and not result['warnings'],(result['errors'],result['warnings'])
        def act(name,fn):
            begin=time.monotonic();row={'action':name,'beganMonotonic':begin,'budgetSeconds':BUDGET,'completed':False};result['actions'].append(row);save()
            value=fn();row['returnedMonotonic']=time.monotonic();row['seconds']=row['returnedMonotonic']-begin;save()
            assert row['seconds']<=BUDGET,row;row['completed']=True;save();clean();return value
        def context(label):
            c=browser.new_context(viewport={'width':1100,'height':800},service_workers='block')
            contexts.append(c);c.add_init_script(PRIOR['OBS'])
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
                if r.status!=200:result['errors'].append({'kind':'response',**row});save()
            c.on('response',response)
            def route(r):
                req=r.request;u=req.url;headers=req.all_headers();p=urlsplit(u)
                row={'context':label,'url':u,'method':req.method,'resource':req.resource_type,'cookie':bool(headers.get('cookie')),'authorization':bool(headers.get('authorization'))}
                result['requests'].append(row)
                local=u.startswith(ORIGIN+'/') and p.scheme=='http' and p.netloc=='127.0.0.1:4321' and not p.query and req.method=='GET' and not row['cookie'] and not row['authorization']
                if local and p.path in (PATH+'home',PATH+'away') and req.is_navigation_request():
                    r.fulfill(status=200,content_type='text/html',body='<!doctype html><meta name="bts-disposable-transaction" content="isolated-loopback-test-only"><title>'+TITLE+'</title><link rel="icon" href="data:,"><p>Disposable transaction fixture only. No laboratory client.</p>');return
                if local and p.path==MODULE and req.resource_type=='script':
                    r.fulfill(status=200,content_type='text/javascript',body=body);return
                if local and p.path.startswith(DIR) and p.path.endswith('.mjs') and '/' not in p.path[len(DIR):] and (ROOT/'dist'/p.path.lstrip('/')).is_file():
                    r.continue_();return
                result['errors'].append({'kind':'unexpected-network',**row});save();r.abort('blockedbyclient')
            c.route('**/*',route);return c
        def retire_context(c):
            c.close();contexts.remove(c);clean()
        def page(c,label,which='home'):
            p=c.new_page();p.set_default_timeout(BUDGET*1000);act(label,lambda:p.goto(ORIGIN+PATH+which,wait_until='domcontentloaded',timeout=BUDGET*1000));assert p.title()==TITLE;return p
        def read(p):return p.evaluate(READ,{'key':KEY})
        def observe(label,p,predicate):
            # No reissue of actions; sample actual state under one deadline.
            start=time.monotonic();deadline=start+BUDGET;last=None
            while time.monotonic()<=deadline:
                last=read(p);now=time.monotonic();clean()
                if now<=deadline and predicate(last):
                    assert label not in result['states']
                    result['states'][label]={'observedMonotonic':now,'seconds':now-start,'state':last};save();return last
                if now>deadline:break
                p.wait_for_timeout(100)
            result['states'][label+'-timeout']={'observedMonotonic':time.monotonic(),'state':last};save()
            raise AssertionError('Actual state not observed: '+label)
        def wait_flag(label,p,expr):
            start=time.monotonic();deadline=start+BUDGET;last=None
            while time.monotonic()<=deadline:
                last=p.evaluate(expr);now=time.monotonic();clean()
                if now<=deadline and last is True:
                    result['states'][label]={'observedMonotonic':now,'seconds':now-start,'value':True};save();return
                if now>deadline:break
                p.wait_for_timeout(100)
            result['states'][label+'-timeout']={'value':last};save();raise AssertionError(label)
        def expected(label,intent,value,remove=False):
            result['expectedWrites'].append({'context':label,'kind':'storage-method','name':'removeItem' if remove else 'setItem','area':'localStorage','intent':intent,
                'key':KEY,'value':None if remove else value,'success':True,'error':None});save()
        def seed(p,ctx,value,intent):
            expected(ctx,intent,value);actual=act(ctx+':seed:'+intent,lambda:p.evaluate(PRIOR['SEED'],{'key':KEY,'raw':value,'intent':intent,'remove':False}));assert exact(actual,value)
        def launch(p,label,role,status='ready'):
            r=act(label+':open',lambda:p.evaluate(OPEN,{'path':MODULE,'role':role}));assert no_authority(r) and r['status']==status and r['role']==role
            assert r['nodeLeaseObservedActive'] is (status=='ready')
            result['receipts'][label+':open']=r;save();return r
        def settle(p,label):
            q=act(label+':settlement',lambda:p.evaluate('()=>qaTx.owner.settled'))
            assert no_authority(q) and q['nodeLockRequestSettled'] is True and q['nodeLeaseObservedActive'] is False
            result['receipts'][label+':settled']=q;save();return q
        def close(p,label):
            v=act(label+':close',lambda:p.evaluate('()=>qaTx.owner.close()'));assert type(v) is bool;settle(p,label)
        def prepare(p,label,action,role,ok=True,patch=None,reason=None):
            r=act(label+':prepare',lambda:p.evaluate(PREPARE,{'dir':DIR,'action':action,'actor':role,'label':label,'patch':patch or {}}))
            q=r['prepared'];assert result_scope(q) and q['ok'] is ok and q['storageWriteAttempts']==0
            if reason:assert q['code']==reason,q
            if ok:
                assert r['candidate']['ok'] is True
                state=r['candidate']['state'];assert state['rawSha256']==utf16_sha(state['raw']) and q['ticket']['rawSha256']==state['rawSha256'] and q['ticket']['sequence']==state['sequence']
            result['receipts'][label+':prepare']=r;save();return r
        def commit(p,ctx,label,prepared,before,*,fault=None,other=None,expect_ok=True,expect_code='FIXTURE_WRITE_CONFIRMED_SCENE_NOT_APPLIED',native_write=True):
            candidate=prepared['candidate']['state']['raw']
            if native_write:expected(ctx,'fixture-transaction-write',candidate)
            c=act(label+':commit',lambda:p.evaluate(COMMIT,{'label':label,'fault':fault,'other':other}));r=c['result'];assert result_scope(r) and r['ok'] is expect_ok and r['code']==expect_code,r
            result['receipts'][label+':commit']=c;save()
            if fault is None:
                assert r['fixtureWriteCommitted'] is True and r['exactReadback'] is True and r['writeReturned'] is True and r['storageWriteAttempts']==1 and r['requiresReconciliation'] is True
                assert provider_ok(c['provider'],before,candidate),c['provider']
                assert exact(r['state'],prepared['candidate']['state'])
                assert c['report']['reconciliationRequired'] is True and c['report']['writeOutcome']['outcome']=='confirmed-fixture-write'
            assert no_authority(c['report'])
            return c
        def reject_ticket(p,label,code):
            c=act(label+':reject',lambda:p.evaluate(COMMIT,{'label':label,'fault':None,'other':None}))
            assert result_scope(c['result']) and c['result']['ok'] is False and c['result']['code']==code and c['result']['storageWriteAttempts']==0
            result['receipts'][label+':reject']=c;save();return c
        def move(p,ctx,label,action,role,before,seq,seat,complete=False):
            opened=launch(p,label,role);assert record_ok(opened['current'],before,source_raw,seq-1,
                json.loads(before).get('custody',{}).get('seat','08-02:home-tray'),False)
            observe(label+':before',p,lambda q:state_ok(q,before,'ready',True,1))
            prepared=prepare(p,label,action,role)
            observe(label+':prepared',p,lambda q:state_ok(q,before,'ready',True,1))
            committed=commit(p,ctx,label,prepared,before);raw=committed['result']['state']['raw']
            assert record_ok(committed['result']['state'],raw,source_raw,seq,seat,complete)
            settle(p,label);observe(label+':after',p,lambda q:state_ok(q,raw,'committed-needs-reconciliation',False,0))
            reject_ticket(p,label,'UNTRUSTED_OR_CONSUMED_TICKET');return raw
        try:
            # Actual normal cooperating sequence; exact source seed only in
            # isolated consumer browser. No actual user bonder removal.
            ctx='normal';c=context(ctx);a=page(c,'normal:source');b=page(c,'normal:receiver')
            built=act('fixture:exact-source-setup',lambda:a.evaluate(MAKE_SOURCE,{'raw':mounted.decode('utf-8'),'dir':DIR}))
            source_raw=built['raw'];assert utf16_length(source_raw)==37701 and utf16_sha(source_raw)==built['sha']==SOURCE_SHA and sha(source_raw.encode())==SOURCE_UTF8
            assert exact(built['beforeReceipt'],built['afterReceipt']);assert json.loads(source_raw)['activeRun']['setup']['mounted'] is False
            result['sourceSetup']={'hypotheticalFixtureUnmountOnly':True,'sourceRaw':source_raw,'sourceSha256UTF16LE':SOURCE_SHA,'unchangedAssemblyReceipt':built['afterReceipt']};save()
            availability=act('actual-built-production-guard',lambda:a.evaluate("""async ({path,raw})=>{const m=await import(path);let denied=false;
                try{await m.createDisposableNodeCustodyFixture(raw);}catch(e){denied=String(e).includes('Node test runner');}
                return {exports:Object.keys(m).sort(),availability:m.liveCustodyTransactionAvailability(),browserDenied:denied};}""",{'path':CORE,'raw':source_raw}))
            assert availability['exports']==['createDisposableNodeCustodyFixture','liveCustodyTransactionAvailability'] and availability['browserDenied'] is True
            assert availability['availability']['productionMutationAvailable'] is False and availability['availability']['liveMutationAdmitted'] is False
            result['productionGuard']=availability;save()
            seed(a,ctx,source_raw,'exact-source-fixture')
            launch(a,'initial-owner','08-02');observe('initial-owner',a,lambda q:state_ok(q,source_raw,'ready',True,1))
            launch(b,'actual-competing-receiver','12-01','competing-owner');settle(b,'actual-competing-receiver')
            observe('actual-competitor',b,lambda q:state_ok(q,source_raw,'competing-owner',False,1))
            close(a,'initial-owner');observe('competing-no-promotion',b,lambda q:state_ok(q,source_raw,'competing-owner',False,0))
            raw=move(a,ctx,'dispatch','dispatch','08-02',source_raw,1,'12-01:transfer-tray')
            old=act('old-d302-reader-exact-live-v2-refusal',lambda:b.evaluate(PRIOR['OLD_READER'],{'key':KEY,'path':DIR}))
            assert old['leaseHeld'] is True and old['recoveryBlocked'] is True and old['programUnavailable'] is True and old['raw']==raw and old['bankRefused'] is True
            assert all(old[k] is False for k in ('writable','writeOk','replaceOk','ordinaryOk'));result['oldReader']=old;save()
            observe('old-d302-lease-released',b,lambda q:state_ok(q,raw,'competing-owner',False,0))
            readiness=act('actual-readonly-opener-live-v2-refusal',lambda:b.evaluate(PRIOR['OPEN'],{'modulePath':DIR+'station-custody-opener.mjs','role':'08-02','reuse':False,'rapid':False}))
            assert readiness['status']=='retained-unsupported-custody' and readiness['commitAuthority'] is False and readiness['mutationAdmitted'] is False
            retained=act('readonly-retained-raw',lambda:b.evaluate('()=>qaOwnerHandle.rawSnapshot()'));assert retained['raw']==raw and retained['commitAuthority'] is False
            result['oldReadOnlyOpener']={'report':readiness,'raw':retained};save();observe('old-readers-released',b,lambda q:state_ok(q,raw,'competing-owner',False,0))
            # Source may return at the tray, but cannot impersonate receiver.
            launch(a,'source-at-tray','08-02');prepare(a,'source-wrong-role','seat','12-01',False,reason='ROLE_REFUSED');close(a,'source-at-tray')
            raw=move(b,ctx,'seat','seat','12-01',raw,2,'img-12-01')
            launch(a,'source-at-receiver','08-02','role-read-only');settle(a,'source-at-receiver')
            raw=move(b,ctx,'inspect','inspect','12-01',raw,3,'img-12-01')
            reference=json.loads(raw)['custody']['events'][-1]['geometryReference'];assert reference['geometricReferenceOnly'] is True and reference['opticalImage'] is None and reference['measuredContinuity'] is None
            raw=move(b,ctx,'unseat','unseat','12-01',raw,4,'12-01:transfer-tray')
            launch(b,'receiver-after-unseat','12-01','role-read-only');settle(b,'receiver-after-unseat')
            raw=move(a,ctx,'return','return','08-02',raw,5,'08-02:home-tray',True)
            launch(a,'returned-readonly','08-02','role-read-only');settle(a,'returned-readonly')
            result['normalCycle']={'raw':raw,'fixtureWrites':5,'sceneApplied':False,'returnedUnmounted':json.loads(raw)['activeRun']['setup']['mounted'] is False};save();retire_context(c)

            # Explicit safe abort, independent real browser partition. No
            # receiver stage or fake automatic transport.
            ctx='abort';c=context(ctx);a=page(c,'abort:source');b=page(c,'abort:receiver');seed(a,ctx,source_raw,'exact-source-abort-fixture')
            raw=move(a,ctx,'abort-dispatch','dispatch','08-02',source_raw,1,'12-01:transfer-tray')
            launch(b,'abort-receiver-cannot-return','12-01');prepare(b,'abort-wrong-actor','return','08-02',False,reason='ROLE_REFUSED');close(b,'abort-receiver-cannot-return')
            raw=move(a,ctx,'abort-return','return','08-02',raw,2,'08-02:home-tray',True)
            assert [x['action'] for x in json.loads(raw)['custody']['events']]==['dispatch','return']
            result['safeAbort']={'raw':raw,'fixtureWrites':2,'sceneApplied':False};save();retire_context(c)

            # Actual raw race during genuine asynchronous browser digest,
            # both opening and preparing; exact changed literal, no write.
            for mode in ('open','prepare'):
                ctx='stale-'+mode;c=context(ctx);a=page(c,ctx+':source');b=page(c,ctx+':peer');seed(a,ctx,source_raw,'exact-source-stale-fixture')
                if mode=='prepare':launch(a,ctx,'08-02')
                start=act(ctx+':start-genuine-deferred-digest',lambda:a.evaluate(DELAY,{'mode':mode,'path':MODULE,'dir':DIR}));assert start is True
                wait_flag(ctx+':digest-entered',a,'()=>qaTxDigestEntered===true')
                before=read(a);assert PRIOR['lock_count'](before,1)
                changed=source_raw+' ';seed(b,ctx,changed,'actual-peer-literal-change')
                # Independent actual trusted browser Storage event on source.
                wait_flag(ctx+':trusted-storage-event',a,"()=>qaOwnerEvents.some(e=>e.kind==='storage'&&e.trusted===true&&e.key==='bts.instrument.08-02.session.v2'&&e.oldValue!==e.newValue)")
                events=[e for e in read(a)['events'] if e['kind']=='storage' and e.get('key')==KEY and e.get('oldValue')==source_raw and e.get('newValue')==changed]
                assert len(events)==1 and events[0]['trusted'] is True and events[0]['area']=='localStorage'
                act(ctx+':release-real-digest',lambda:a.evaluate('()=>qaTxReleaseDigest()'))
                outcome=act(ctx+':late-result',lambda:a.evaluate('()=>qaTxDelayed'))
                if mode=='open':assert no_authority(outcome) and outcome['status']=='stale'
                else:assert result_scope(outcome) and outcome['ok'] is False and outcome['code']=='STALE_OR_RETIRED_PREPARATION'
                wait_flag(ctx+':original-digest-complete',a,'()=>qaTxDigestCompleted===true')
                settle(a,ctx);observe(ctx+':frozen',a,lambda q:state_ok(q,changed,'stale',False,0))
                result['receipts'][ctx+':actual-storage-event']=events[0];result['receipts'][ctx+':late-result']=outcome;save();retire_context(c)

            # A real same-origin external steal is observed after actual
            # request settlement; do not claim arbitrary-writer immunity.
            ctx='steal';c=context(ctx);a=page(c,'steal:source');b=page(c,'steal:peer');seed(a,ctx,source_raw,'exact-source-steal-fixture')
            launch(a,ctx,'08-02');prepare(a,'steal-ticket','dispatch','08-02')
            act('actual-external-steal-request',lambda:b.evaluate(STEAL,{'key':KEY}))
            wait_flag('actual-steal-entered',b,'()=>qaTxThiefEntered===true')
            settle(a,'actual-old-owner-loss');reject_ticket(a,'steal-ticket','OWNER_OR_ROLE_REFUSED')
            observe('old-owner-after-known-steal',a,lambda q:q['raw']==source_raw and no_authority(q['report']) and q['report']['nodeLeaseObservedActive'] is False and PRIOR['lock_count'](q,1))
            act('actual-external-steal-release',lambda:b.evaluate('()=>qaTxThiefRelease()'));act('actual-external-steal-settlement',lambda:b.evaluate('()=>qaTxThief'))
            observe('old-owner-no-rearm-after-steal',a,lambda q:q['raw']==source_raw and no_authority(q['report']) and q['report']['nodeLeaseObservedActive'] is False and PRIOR['lock_count'](q,0));retire_context(c)

            # Core final literal compare and one-use/reentrancy; explicit
            # provider faults never pretend the browser generated them.
            ctx='prewrite';c=context(ctx);a=page(c,'prewrite:source');seed(a,ctx,source_raw,'exact-source-prewrite-fixture')
            launch(a,'prewrite-stale','08-02');prepare(a,'stale-ticket','dispatch','08-02');changed=source_raw+' ';seed(a,ctx,changed,'same-document-literal-change')
            reject_ticket(a,'stale-ticket','OWNER_OR_RAW_REFUSED');settle(a,'prewrite-stale');observe('final-compare-stale',a,lambda q:state_ok(q,changed,'stale',False,0))
            for fault,code,status in [('quota-injected','WRITE_REFUSED','write-refused'),('read-before-write','OWNER_OR_RAW_REFUSED','read-unavailable'),('close-before-read','OWNER_OR_RAW_REFUSED','closed')]:
                label='fault-'+fault;launch(a,label,'08-02');p=prepare(a,label,'dispatch','08-02')
                q=commit(a,ctx,label,p,changed,fault=fault,expect_ok=False,expect_code=code,native_write=False)
                if fault=='quota-injected':
                    assert q['result']['priorLiteralRetained'] is True and q['result']['storageWriteAttempts']==1
                    assert any(x['kind']=='write-result' and x['nativeInvoked'] is False and x['success'] is False for x in q['provider'])
                else:assert q['result']['storageWriteAttempts']==0 and not any(x['kind']=='write-attempt' for x in q['provider'])
                settle(a,label);observe(label+':prior-raw',a,lambda s:state_ok(s,changed,status,False,0));reject_ticket(a,label,'UNTRUSTED_OR_CONSUMED_TICKET')
            launch(a,'reentrant','08-02');p=prepare(a,'outer-ticket','dispatch','08-02');prepare(a,'nested-ticket','dispatch','08-02')
            q=commit(a,ctx,'outer-ticket',p,changed,fault='nested-before-read',other='nested-ticket');assert q['nested']['code']=='REENTRANT_COMMIT'
            assert q['result']['fixtureWriteCommitted'] is True and q['result']['requiresReconciliation'] is True
            assert q['provider'][0]['kind']=='injected-nested-result' and provider_ok(q['provider'][1:],changed,q['result']['state']['raw'])
            settle(a,'reentrant');reject_ticket(a,'nested-ticket','UNTRUSTED_OR_CONSUMED_TICKET');retire_context(c)

            # Actual native writes followed by explicitly injected readback
            # or lifecycle failures; never claim successful scene or roll back.
            for fault in ('readback-fault','close-after-write','throw-after-write'):
                ctx='postwrite-'+fault;c=context(ctx);a=page(c,ctx+':source');seed(a,ctx,source_raw,'exact-source-postwrite-fixture')
                launch(a,ctx,'08-02');p=prepare(a,ctx,'dispatch','08-02')
                ok=fault=='close-after-write';code='FIXTURE_WRITE_CONFIRMED_SCENE_NOT_APPLIED' if ok else 'WRITE_RECONCILIATION_REQUIRED'
                r=commit(a,ctx,ctx,p,source_raw,fault=fault,expect_ok=ok,expect_code=code)
                assert r['result']['requiresReconciliation'] is True and r['report']['reconciliationRequired'] is True and r['result']['sceneApplied'] is False
                assert r['result']['fixtureWriteCommitted'] is (True if ok else None)
                if ok:assert r['result']['retiredDuringWrite'] is True
                candidate=p['candidate']['state']['raw']
                ev=r['provider'];assert ev[0]['kind']=='read' and ev[0]['nativeInvoked'] is True and ev[0]['value']==source_raw
                assert ev[1]['kind']=='write-attempt' and ev[1]['value']==candidate and ev[2]['kind']=='write-result' and ev[2]['nativeInvoked'] is True and ev[2]['success'] is True
                assert [x['kind'] for x in ev]==['read','write-attempt','write-result','injected-postwrite-read-fault' if fault=='readback-fault' else 'injected-close-after-write' if fault=='close-after-write' else 'injected-throw-after-write','read']
                if fault=='readback-fault':assert ev[-1]['nativeInvoked'] is False and r['result']['writeReturned'] is True and r['report']['writeOutcome']['exactCandidateReadback'] is False
                else:
                    assert ev[-1]['nativeInvoked'] is True and ev[-1]['value']==candidate and r['report']['writeOutcome']['exactCandidateReadback'] is True
                    assert r['result']['writeReturned'] is (fault=='close-after-write')
                settle(a,ctx)
                q=observe(ctx+':exact-postwrite-bytes',a,lambda q:q['raw']==candidate and exact(q['storage'],[[KEY,candidate]]) and no_authority(q['report']) and q['report']['nodeLeaseObservedActive'] is False and PRIOR['lock_count'](q,0))
                opened=launch(a,ctx+':fresh-structural-reopen','12-01')
                assert record_ok(opened['current'],candidate,source_raw,1,'12-01:transfer-tray',False)
                close(a,ctx+':fresh-structural-reopen');retire_context(c)

            # Actual same-document BFCache return. Exactly one initial
            # source seed; no transaction write before navigation/replay.
            ctx='primary';c=context(ctx);a=page(c,'bfcache:owner');b=page(c,'bfcache:peer');seed(a,ctx,source_raw,'bfcache-source-fixture')
            launch(a,'bfcache-owner','08-02');prepare(a,'bfcache-ticket','dispatch','08-02')
            before=observe('bfcache-before',a,lambda q:state_ok(q,source_raw,'ready',True,1));peer_before=read(b);assert state_ok(peer_before,source_raw,None,held=1)
            token=secrets.token_hex(16)
            peer=act('bfcache-peer-arm',lambda:b.evaluate('arg=>qaArmPagehidePeer(arg)',{'token':token,'doc':peer_before['doc'],'url':peer_before['url'],'ownerDoc':before['doc']}))
            owner_arm=act('bfcache-owner-arm',lambda:a.evaluate('arg=>qaArmOwnerPagehide(arg)',{'token':token,'doc':before['doc'],'url':before['url'],'peerDoc':peer_before['doc']}))
            assert peer['token']==owner_arm['token']==token and peer['doc']==owner_arm['peerDoc'] and peer['ownerDoc']==owner_arm['doc']
            result['bfcacheRelay']={'peer':peer,'owner':owner_arm,'verified':False,'samples':[]};save()
            act('ordinary-navigation-away',lambda:a.goto(ORIGIN+PATH+'away',wait_until='domcontentloaded',timeout=BUDGET*1000))
            start=time.monotonic();end=start+BUDGET;hidden=None;away=None
            while time.monotonic()<=end:
                q=read(b);now=time.monotonic();rows=[e for e in result['events'] if e.get('kind')=='pagehide' and e.get('relayToken')==token]
                event=PRIOR['pagehide_receipt'](owner_arm,peer,q['pagehidePeer'],rows)
                result['bfcacheRelay']['samples'].append({'observedMonotonic':now,'locks':q['locks'],'peerDoc':q['doc'],'relayExact':event is not None,'rawSha256':utf16_sha(q['raw'])});save();clean()
                if now<=end and event is not None and state_ok(q,source_raw,None,held=0):
                    away=read(a)
                    if state_ok(away,source_raw,None,held=0) and away['url']==ORIGIN+PATH+'away':hidden=event;break
                if now>end:break
                b.wait_for_timeout(100)
            assert hidden is not None and hidden['trusted'] is True and hidden['persisted'] is True and away['doc']!=before['doc']
            result['bfcacheRelay'].update(verified=True,event=hidden,peerReceipt=q['pagehidePeer'],awayDoc=away['doc']);save()
            assert act('bfcache-close-peer',lambda:b.evaluate('()=>qaClosePagehidePeer()')) is True
            act('ordinary-back',lambda:a.go_back(wait_until='commit',timeout=BUDGET*1000))
            back=observe('actual-bfcache-return',a,lambda q:returned_event(q,owner_arm,hidden,away['doc'],source_raw) is not None)
            shown=returned_event(back,owner_arm,hidden,away['doc'],source_raw);assert shown is not None
            rows=[e for e in result['events'] if e.get('kind')=='pageshow' and e.get('doc')==back['doc'] and e.get('browserTime')==shown['browserTime']]
            assert PRIOR['pageshow_console_matches'](shown,rows)
            # Old actual private pending ticket must now refuse, no Storage
            # call or rearm. Fresh explicit lock may be acquired only after.
            reject_ticket(a,'bfcache-ticket','OWNER_OR_ROLE_REFUSED')
            observe('bfcache-no-rearm',a,lambda q:state_ok(q,source_raw,'closed',False,0))
            logs=[[e for e in x['events'] if e.get('kind')=='storage-method'] for x in (before,back)]
            assert len(logs[0])==len(logs[1])==1 and exact(logs[0][0],logs[1][0]) and logs[0][0]['storageCallOrdinal']==1
            def action_start(name):
                actions=[x for x in result['actions'] if x['action']==name];assert len(actions)==1 and actions[0]['completed'] is True
                return actions[0]['beganMonotonic']
            replay={'context':'primary','doc':back['doc'],'timeOrigin':back['timeOrigin'],'ordinaryAwayStarted':action_start('ordinary-navigation-away'),
              'backStarted':action_start('ordinary-back'),'backObserved':result['states']['actual-bfcache-return']['observedMonotonic'],'originalLocalCall':logs[0][0]}
            result['bfcache']={'verified':True,'status':'actual-persisted-return','pagehide':hidden,'pageshow':shown,'replayWitness':replay,'rawSha256':SOURCE_SHA,'oldTicketRefused':True};save()
            launch(a,'bfcache-explicit-reopen','08-02');close(a,'bfcache-explicit-reopen');retire_context(c)
            # Strict canonical ordinal proof, real source Storage calls
            # compared to independently expected argument/result sequence.
            canonical,replayed=PRIOR['exact_storage_call_events'](result['events'],replay)
            assert exact(canonical,result['expectedWrites']),('Unintended/missing actual Storage calls',len(canonical),len(result['expectedWrites']))
            assert all(x['key']==KEY and x['area']=='localStorage' and x['intent'] is not None for x in canonical)
            commits=[x for x in canonical if x['intent']=='fixture-transaction-write']
            assert len(commits)==11 and all(x['success'] is True for x in commits)
            assert result['bfcache']['verified'] is True and result['normalCycle']['fixtureWrites']==5 and result['safeAbort']['fixtureWrites']==2
            assert len(result['requests'])==len(result['responses']) and all(x['status']==200 for x in result['responses'])
            assert all(x['method']=='GET' and urlsplit(x['url']).netloc=='127.0.0.1:4321' and not x['cookie'] and not x['authorization'] for x in result['requests'])
            assert not contexts
            browser.close();clean()
            canonical_after,replayed_after=PRIOR['exact_storage_call_events'](result['events'],replay)
            assert exact(canonical_after,canonical) and exact(replayed_after,replayed)
            assert len(result['requests'])==len(result['responses']) and all(x['status']==200 for x in result['responses'])
            result['writeWitness']={'verified':True,'consoleReports':sum(x['kind']=='storage-method' for x in result['events']),'canonicalCalls':len(canonical),
                'actualTransactionWrites':len(commits),'expectedWrites':len(result['expectedWrites']),'replayedReports':replayed,'sourceKey':KEY,
                'actualProductionWrites':0,'explicitInjectedQuotaOnly':True}
            result['verified']=True;save()
        except BaseException:
            result['failure']=traceback.format_exc();save();raise
        finally:
            for c in contexts:
                try:c.close()
                except Exception as e:result['errors'].append({'kind':'context-close','error':str(e)})
            try:
                if browser.is_connected():browser.close()
            except Exception as e:result['errors'].append({'kind':'browser-close','error':str(e)})
            if result['errors'] or result['warnings']:result['verified']=False
            save()
    assert result['verified'], 'Actual transaction fixture did not verify'

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--pure',action='store_true');parser.add_argument('--base');parser.add_argument('--artifacts',type=Path)
    args=parser.parse_args()
    if args.pure:pure()
    else:
        assert args.base and args.artifacts
        run(args.base,args.artifacts)
