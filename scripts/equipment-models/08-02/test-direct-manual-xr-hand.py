"""Actual headed Chrome / pinned IWER XRHand, isolated standalone QA flag.
No physical Quest, force/skin/solid-occupancy, hardware or full Palace claim.
Input commands only documented public IWER pose/pinch/lifecycle methods.
Actual natural renderer frames, source geometry, and existing station reducer
must independently accept; no app actions injected, forced frames or retries.
"""
import argparse, hashlib, http.server, json, math, os, threading, time, traceback
from functools import partial
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

KEY='bts.instrument.08-02.session.v2'
STOCK_SHA='6980a113a09ac489fff21c029830b89cf50618dbbc303213d5bb9e63fe205347'
TRAVEL=.0028
# Same two bounded source-only orientations independently verified in Node.
QUATS={'right':[-.26539858441751135,-.778678551576848,-.5027791722939051,.2653985844175113],
       'left':[-.5448951067758185,-.16221167441072887,-.1083863756623696,.8154931568489171]}
NORMAL=[-.25845349051449906,.966023702214843,0]
OFFSET=[.16933027292146485-.1769999861717224,.1068629486197087-.0949999988079071,.22756779563263244-.21800000965595245]
JOINTS=['wrist']+[f'{finger}-{suffix}' for finger in ('thumb','index-finger','middle-finger','ring-finger','pinky-finger')
                   for suffix in (['metacarpal','phalanx-proximal','phalanx-distal','tip'] if finger=='thumb' else ['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'])]
# 45 s measured acceptance threshold per one command/sample; Playwright
# evaluation itself isn't hard-cancelled, outer process caps remain explicit.
BUDGET=45.0
TOL=1e-7 # Same source-patch witness tolerance, not a physical accuracy claim.
NEUTRAL_CAP_MAX=5e-9 # Strict half-budget of unchanged 10 nm sweep epsilon.

INIT=r'''
globalThis.qaDevice=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});
qaDevice.primaryInputMode='hand';
const side=globalThis.qaExpectedSide;
for(const hand of ['left','right']){const h=qaDevice.hands[hand];h.connected=hand===side;h.poseId='default';}
qaDevice.installRuntime({forceInstall:true});
const request=navigator.xr.requestSession.bind(navigator.xr);
const ids=new WeakMap();let next=0;
const id=o=>{if(!o)return null;if(!ids.has(o))ids.set(o,++next);return ids.get(o);};
globalThis.qaActual={sessions:[],raw:[],controls:[],renderer:[]};
navigator.xr.requestSession=async(...args)=>{
 const session=await request(...args);globalThis.qaActualSession=session;
 qaActual.sessions.push({requested:args[0],options:args[1],id:id(session),features:Array.from(session.enabledFeatures??[]),visibility:session.visibilityState});
 for(const name of ['selectstart','select','selectend','visibilitychange','inputsourceschange','end'])session.addEventListener(name,e=>{
  const source=e.inputSource,frame=e.frame;
  qaActual.raw.push({name,session:id(session),source:id(source),frame:id(frame),actualFrame:frame?.session===session,
   handedness:source?.handedness??null,hasHand:!!source?.hand,jointCount:source?.hand?.size??null,
   currentSource:source?Array.from(session.inputSources).includes(source):null,
   added:Array.from(e.added??[]).map(s=>({id:id(s),side:s.handedness,hand:!!s.hand})),
   removed:Array.from(e.removed??[]).map(s=>({id:id(s),side:s.handedness,hand:!!s.hand})),
   trusted:e.isTrusted,timeMs:performance.now(),visibility:session.visibilityState});
 });
 return session;
};
for(const type of ['pointerdown','keydown','click'])window.addEventListener(type,e=>qaActual.controls.push({type,target:e.target?.id??null,view:e.target?.dataset?.view??null,key:e.key??null,trusted:e.isTrusted,timeMs:performance.now()}),true);
'''
# Public emulator pose input only. Matrix math maps the intended local thumb
# point through the actual measured reference/rig/root into IWER GlobalSpace.
# Nothing is assigned to application scene, XRFrame, joints, reducer or journal.
PLAN_CODE=Path(__file__).with_name('direct-manual-hand-pose-plan.mjs').read_text()
assert PLAN_CODE.startswith('export function planDirectHandPose(')
POSE=r'''async q=>{
 const T=await import('/vendor/three/three.module.js'),s=globalThis.qaActualSession,h=qaDevice.hands[q.side];
 const live=Array.from(s?.inputSources??[]).filter(x=>x.handedness===q.side&&x.hand);
 if(s?.visibilityState!=='visible'||live.length!==1||live[0]!==h.inputSource||!h.connected||h.poseId!=='default')throw Error('Actual commanded hand unavailable');
 const f=q.frame; if(f.hand!==q.side||!f.targetRay||!f.machineWorld||!f.rigWorld)throw Error('Missing actual source-frame transform');
 const p=h.position,k=h.quaternion;
 const plan=(__EXACT_PURE_PLAN__)(T,{targetRay:f.targetRay,rigWorld:f.rigWorld,machineWorld:f.machineWorld,
  handPosition:[p.x,p.y,p.z],handQuaternion:[k.x,k.y,k.z,k.w],thumb:q.thumb,quat:q.quat,stockThumb:q.stockThumb,
  normal:q.normal,objective:q.objective});
 if(q.closing&&(localStorage.getItem('bts.instrument.08-02.session.v2')!==q.closing.raw||wedgeAudit()?.phase!==q.closing.phase||wedgeDirectHandQA()?.source!==f.source))throw Error('Fresh-pinch raw/phase/source changed before actual command');
 const receipt={issuedAt:performance.now(),timeOrigin:performance.timeOrigin,serial:wedgeDirectHandQA().serial,
  sourceFrame:f.frame,source:f.source,hand:q.side,target:q.thumb,pinch:q.pinch,plan,kind:'stock-pending-pinch'};
 h.quaternion.set(...plan.quaternion);h.position.set(...plan.position);
 h.updatePinchValue(q.pinch);
 receipt.returnedAt=performance.now();return receipt;
}'''.replace('__EXACT_PURE_PLAN__',PLAN_CODE.replace('export function','function',1))
OBSERVE=r'''since=>({app:window.wedgeAudit?.()??null,hand:window.wedgeDirectHandQA?.(since)??null,
 actual:window.qaActual??null,features:Array.from(window.qaActualSession?.enabledFeatures??[]),
 sessionVisible:window.qaActualSession?.visibilityState??null,primary:qaDevice.primaryInputMode,
 stereo:qaDevice.stereoEnabled,gl:{attached:!!window.qaCanvas?.isConnected,lost:window.qaGL?.isContextLost()??null,
 width:window.qaGL?.drawingBufferWidth??null,height:window.qaGL?.drawingBufferHeight??null},
 raw:localStorage.getItem('bts.instrument.08-02.session.v2')})'''
def save(out,name,value):
    (out/name).write_text(json.dumps(value,indent=2,allow_nan=False)+'\n')
def finite(v,n):return isinstance(v,list) and len(v)==n and all(type(x) in (int,float) and math.isfinite(x) for x in v)
def plus(a,b):return [x+y for x,y in zip(a,b)]
def scale(a,k):return [x*k for x in a]
def distance(a,b):return math.dist(a,b)
def rigid_affine(v):
    if not finite(v,16) or any(abs(v[i])>1e-6 for i in (3,7,11)) or abs(v[15]-1)>1e-6:return False
    c=[v[i:i+3] for i in (0,4,8)]
    dot=lambda a,b:sum(x*y for x,y in zip(a,b))
    cross=[c[0][1]*c[1][2]-c[0][2]*c[1][1],c[0][2]*c[1][0]-c[0][0]*c[1][2],c[0][0]*c[1][1]-c[0][1]*c[1][0]]
    return all(abs(dot(c[i],c[j])-(i==j))<=1e-6 for i in range(3) for j in range(3)) and dot(cross,c[2])>0.999999
def transform(m,p):return [sum(m[4*j+i]*p[j] for j in range(3))+m[12+i] for i in range(3)]
def inverse_rigid(m,p):return [sum(m[4*j+i]*(p[i]-m[12+i]) for i in range(3)) for j in range(3)]
def local_joint(f,name):
    r=next(row for row in f['joints'] if row[0]==name)
    return inverse_rigid(f['machineWorld'],transform(f['rigWorld'],r[2][12:15]))
def observed_frame(f,side):
    if not isinstance(f,dict) or f.get('hand')!=side or type(f.get('serial')) is not int or f['serial']<=0:return False
    if not all(type(f.get(k)) is int and f[k]>0 for k in ['source','frame','reference','session','owner']):return False
    if not all(f.get(k) is True for k in ['drawn','graphicsHealthy','active','leaseObserved','journalCurrent','capSourceVerified','paintedSameCurrent']):return False
    phases={'reset','loop','manualApproach1','manualApproach2','manualContact1','manualContact2'}
    if f.get('phaseAfter') not in phases or type(f.get('revisionAfter')) is not int or f['revisionAfter']<0 or type(f.get('demandAfter')) not in (int,float) or not 0<=f['demandAfter']<=1:return False
    if not all(type(f.get(k)) is int and f[k]>=0 for k in ('eventsBefore','eventsAfter','revisionBefore')) or f['eventsAfter']<f['eventsBefore']:return False
    if type(f.get('t')) not in (int,float) or not math.isfinite(f['t']) or type(f.get('headM')) not in (int,float) or not math.isfinite(f['headM']):return False
    if not all(f.get('painted'+a)==f.get(b) and type(f.get('painted'+a)) is type(f.get(b)) for a,b in [('Phase','phaseAfter'),('Revision','revisionAfter'),('Demand','demandAfter')]):return False
    if not all(rigid_affine(f.get(k)) for k in ('machineWorld','rigWorld','targetRay')):return False
    if not finite(f.get('capLocal'),3) or not finite(f.get('cap'),3) or not finite(f.get('tip'),3) or distance(transform(f['machineWorld'],f['capLocal']),f['cap'])>TOL:return False
    rows=f.get('joints')
    if not isinstance(rows,list) or len(rows)!=25 or any(not isinstance(r,list) or len(r)!=4 for r in rows):return False
    if [r[0] for r in rows]!=JOINTS or any(type(r[1]) is not int or r[1]<=0 or not rigid_affine(r[2]) or type(r[3]) not in (int,float) or not 0<r[3]<=.05 for r in rows):return False
    return len(set(r[1] for r in rows))==25 and f['source'] in f.get('inputSources',[])
def same_frame_owner(a,b):
    return all(a[k]==b[k] for k in ['source','hand','session','reference','owner']) and all(x[0]==y[0] and x[1]==y[1] and abs(x[3]-y[3])<=1e-8 for x,y in zip(a['joints'],b['joints']))
def health(q):
    a=q.get('app') or {};h=q.get('hand') or {};g=q.get('gl') or {}
    return a.get('leaseOwner') is True and a.get('storageBlocked') is False and a.get('graphicsLost') is False and not a.get('startupFailure') and h.get('active') is True and h.get('overflow') is False and h.get('owned') is True and q.get('sessionVisible')=='visible' and q.get('primary')=='hand' and q.get('stereo') is True and 'hand-tracking' in q.get('features',[]) and g.get('attached') is True and g.get('lost') is False and all(type(g.get(k)) is int and g[k]>0 for k in ('width','height'))
def run_of(raw):
    assert isinstance(raw,str) and raw
    v=json.loads(raw)
    if v.get('schema')=='bts.ks4523d.station.v1':
        r,b=v['activeRun'],v['programBank']
        assert r['schema']=='bts.ks4523d-session.v2' and r['stationId']=='08-02'
        assert b['schema']=='bts.ks4523d.program-bank.v1'
        return r,b
    # Direct v2 legacy current run has an unchanged, unsaved empty bank.
    assert v['schema']=='bts.ks4523d-session.v2' and v['stationId']=='08-02',v.keys()
    return v,None
def event_suffix(a,b):
    aa,ab=run_of(a);bb,cb=run_of(b)
    assert bb['events'][:len(aa['events'])]==aa['events'] and ab==cb
    return bb['events'][len(aa['events']):]
def close_raw_ok(raw,phase,expected,expected_phase,final=False):
    # Actual current literal remains unchanged through open/closing samples.
    # Only the existing same-phase manualStart suffix may advance a fresh
    # fully closed pinch. Unexpected loop cancellation must not reacquire r0.
    try:
        if raw==expected:return phase==expected_phase
        if not final:return False
        suffix=event_suffix(expected,raw);run,_=run_of(raw)
        wanted='manualApproach2' if expected_phase=='loop' else 'manualApproach1'
        return phase==wanted and run['setup']['phase']==wanted and len(suffix)==1 and suffix[0]['action']=='manualStart' and suffix[0]['ok'] is True and suffix[0]['phaseBefore']==expected_phase and suffix[0]['phaseAfter']==wanted and suffix[0]['revisionBefore']==suffix[0]['revisionAfter']
    except (AssertionError,KeyError,TypeError,ValueError):return False
def neutral_open_frame(f,side,phase,event_count,serial):
    return observed_frame(f,side) and f['serial']==serial and f['phaseBefore']==f['phaseAfter']==phase and f['eventsBefore']==f['eventsAfter']==event_count and f['demandAfter']==0 and f['held'] is False and f.get('neutralCapReady') is True and all(type(f.get(k)) in (int,float) and math.isfinite(f[k]) and 0<=f[k]<=NEUTRAL_CAP_MAX for k in ('neutralCapResidualM','neutralCapResidualAfterM')) and (f.get('gate') or {}).get('state')=='open'
def approved_second_aim(q,prior):
    # One genuine keyboard aim; unchanged loop can still be waiting. A
    # foreign suffix, cancellation or phase change fails immediately.
    if q['raw']==prior:
        assert q['app']['phase']=='loop','loop canceled before exact aim'
        return False
    suffix=event_suffix(prior,q['raw']);run,_=run_of(q['raw'])
    assert len(suffix)==1 and suffix[0]['action']=='aim' and suffix[0]['ok'] is True and type(suffix[0]['payload']['index']) is int and suffix[0]['payload']['index']==1 and suffix[0]['phaseBefore']==suffix[0]['phaseAfter']=='loop' and suffix[0]['revisionBefore']==suffix[0]['revisionAfter'] and run['setup']['phase']==q['app']['phase']=='loop','unexpected raw phase/cancel after second-pad aim'
    return q['app']['scene']['cyclePoseReady'] and q['app']['now']>=q['app']['readyAt']
def poll(page,fn,deadline,description,since=None):
    last=None
    while time.monotonic()<deadline:
        last=page.evaluate(OBSERVE,since)
        if time.monotonic()>=deadline:break
        r=fn(last)
        if r:return r,last
        page.wait_for_timeout(100)
    raise AssertionError(f'{description}: measured deadline exceeded; last phase={((last or {}).get("app") or {}).get("phase")}, last hand={((last or {}).get("hand") or {}).get("steps")}')
def wait_frame(page,side,predicate=lambda f:True,seconds=180):
    return poll(page,lambda q:next((f for f in reversed((q.get('hand') or {}).get('frames',[])) if health(q) and observed_frame(f,side) and predicate(f)),None),time.monotonic()+seconds,'actual natural hand frame')[0]
def click(page,selector):page.locator(selector).click(timeout=30000)
def desktop_ready(page):
    deadline=time.monotonic()+180
    while time.monotonic()<deadline:
        a=page.evaluate('()=>window.wedgeAudit?.()??null')
        if a and a['scene'] and a['scene']['cyclePoseReady'] and a['scene']['render']['finalPainted'] and a['now']>=a['readyAt']:
            assert a['leaseOwner'] and not a['storageBlocked'] and not a['graphicsLost'] and not a['startupFailure'];return a
        page.wait_for_timeout(100)
    raise AssertionError('actual desktop source/setup did not settle')

class Case:
    def __init__(self,page,out,side,stock):
        self.page=page;self.out=out;self.side=side;self.stock=stock;self.receipts=[];self.checkpoints=[];self.last=None;self.neutral_cap=None
    def snapshot(self,label):
        q=self.page.evaluate(OBSERVE,True);self.checkpoints.append({'label':label,'raw':q['raw'],'app':q['app'],'frameCount':(q['hand'] or {}).get('counts'),'actual':q['actual']})
        save(self.out,'actual-observation.json',q);save(self.out,'command-receipts.json',self.receipts);save(self.out,'checkpoints.json',self.checkpoints)
        return q
    def command(self,point,pinch,predicate,label,objective='nearest',closing=None):
        previous=self.last
        assert observed_frame(previous,self.side),previous
        row={'label':label,'hostIssued':time.monotonic(),'matched':False}
        self.receipts.append(row);deadline=row['hostIssued']+BUDGET
        q={'side':self.side,'frame':previous,'thumb':point,'pinch':pinch,'quat':QUATS[self.side],
           'stockThumb':self.stock['poses'][self.side][str(pinch).rstrip('0').rstrip('.') if pinch==1.0 else str(pinch)]['thumb-tip']['matrix'][12:15],'normal':NORMAL,'objective':objective,'closing':closing}
        try:
            row['command']=self.page.evaluate(POSE,q);row['hostReturned']=time.monotonic()
            assert row['hostReturned']<deadline,row
            c=row['command'];plan=c['plan']
            assert plan['examined']==125 and 0<plan['legal']<=125 and plan['objective']==objective and plan['inputAuthority'] is False and plan['physicalFitVerified'] is False
            assert finite(plan['predictedLocal'],3) and finite(plan['position'],3) and finite(plan['quaternion'],4)
            assert distance(plan['predictedLocal'],point)<=TOL
            if objective=='outward-tangent':assert 0<=plan['normalOffsetM']<=TOL
            if objective in ('full-travel','neutral'):assert abs(plan['difference'][0])<=1e-8
            def matches(obs):
                if not health(obs):raise AssertionError(f'actual graphics/source/lease lost during {label}')
                if closing is not None and not close_raw_ok(obs['raw'],obs['app']['phase'],closing['raw'],closing['phase'],pinch==1):
                    raise AssertionError(f'unexpected raw phase/cancel during {label}')
                for f in (obs['hand'] or {}).get('frames',[]):
                    if (observed_frame(f,self.side) and f['serial']>c['serial'] and f['t']>=c['issuedAt'] and
                        same_frame_owner(previous,f) and distance(local_joint(f,'thumb-tip'),point)<=TOL and predicate(f)):
                        return f
                return None
            f,obs=poll(self.page,matches,deadline,label,c['serial']+1)
            row['matched']=True;row['hostMatched']=time.monotonic();row['frame']=f
            row['rawObserved']=obs['raw'];row['actualRawEdges']=obs['actual']['raw'];row['graphics']=obs['gl']
            row['actualVsPurePredictionM']=distance(local_joint(f,'thumb-tip'),plan['predictedLocal'])
            assert row['hostMatched']<deadline and c['returnedAt']>=c['issuedAt'] and f['t']>=c['issuedAt']
            self.last=f;return f,obs
        finally:save(self.out,'command-receipts.json',self.receipts)
    def close(self,expected_phase='reset',expected_raw=None):
        start_raw=self.page.evaluate('k=>localStorage.getItem(k)',KEY)
        run,_=run_of(start_raw)
        assert run['setup']['phase']==expected_phase and (expected_raw is None or start_raw==expected_raw),'unexpected raw phase/cancel before fresh pinch'
        if expected_phase=='loop':
            assert expected_raw is not None and run['events'][-1]['action']=='aim' and run['events'][-1]['payload']['index']==1
        def settled(q):
            if not health(q):raise AssertionError('actual graphics/source/lease lost before fresh pinch')
            assert close_raw_ok(q['raw'],q['app']['phase'],start_raw,expected_phase),'unexpected raw phase/cancel while cap settles'
            frames=q['hand'].get('frames') or []
            if frames and q['app']['scene']['cyclePoseReady'] and q['app']['now']>=q['app']['readyAt'] and neutral_open_frame(frames[-1],self.side,expected_phase,len(run['events']),q['hand']['serial']):
                return frames[-1]
        self.last=poll(self.page,settled,time.monotonic()+180,'actual settled source before fresh pinch')[0]
        self.neutral_cap=self.last['capLocal'];point=plus(self.neutral_cap,OFFSET)
        for p,d in ((.7,.03),(.75,.025),(.8,.020),(.85,.015),(.9,.010),(.95,.005),(1,0)):
            expected='open' if p==.7 else 'acquired' if p==1 else 'closing'
            f,q=self.command(plus(point,scale(NORMAL,d)),p,lambda x:x.get('gate',{}).get('state')==expected and x['phaseAfter']==(('manualApproach2' if expected_phase=='loop' else 'manualApproach1') if p==1 else expected_phase),'close-'+str(p),'outward-tangent' if p==1 else 'nearest',closing={'raw':start_raw,'phase':expected_phase})
            assert f['demandAfter']==0 and f['revisionAfter']==f['revisionBefore']
            if p!=1:assert q['raw']==start_raw,'raw pinch/edge must not operate reducer before actual closed cap acquisition'
        assert self.last['phaseAfter'].startswith('manualApproach') and self.last['held']
        assert self.last['phaseAfter']==('manualApproach2' if expected_phase=='loop' else 'manualApproach1')
        return local_joint(self.last,'thumb-tip')
    def demand(self,start,v):
        point=plus(start,[TRAVEL*v,0,0])
        f,q=self.command(point,1,lambda f:f.get('confirm',{}).get('ok') is True and f['confirm'].get('actualCapConfirmed') is True and (f['demandAfter']==v if v in (0,1) else 0<f['demandAfter']<1),'cap-demand-'+str(v),'full-travel' if v==1 else 'neutral' if v==0 else 'nearest')
        assert abs((local_joint(f,'thumb-tip')[0]-start[0])-TRAVEL*f['demandAfter'])<=TOL
        assert distance(f['capLocal'],plus(self.neutral_cap,[TRAVEL*f['demandAfter'],0,0]))<=TOL
        return f,q
    def contact(self,start,index):
        self.demand(start,.5);self.demand(start,1)
        f,q=poll(self.page,lambda q:next((f for f in (q.get('hand') or {}).get('frames',[]) if health(q) and observed_frame(f,self.side) and same_frame_owner(self.last,f) and f.get('contactReobserved',{}).get('ok') is True and f['phaseAfter']=='manualContact'+str(index+1)),None),time.monotonic()+180,'actual naturally settled current source contact',self.last['serial'])
        assert f.get('contactSource') is True and abs(f['headBeforeContact'])<=.000003 and f['demandAfter']==1 and f['revisionAfter']==index
        assert len(f['tipBeforeContact'])==3 and distance(local_joint(f,'thumb-tip'),plus(start,[TRAVEL,0,0]))<=TOL
        assert distance(f['capLocal'],plus(self.neutral_cap,[TRAVEL,0,0]))<=TOL
        assert len([n for n in f['payload'] if n.startswith('Tentative first ribbon contact ')])==(0 if index else 1)
        assert len([n for n in f['payload'] if n.startswith('Accepted ribbon ')])==index
        self.last=f;self.snapshot('contact-'+str(index));return f
    def release(self,start,after):
        self.demand(start,.5);self.demand(start,0)
        raw=self.page.evaluate('k=>localStorage.getItem(k)',KEY)
        for p,d in ((.95,.005),(.9,.010),(.85,.015),(.8,.020),(.75,.025),(.7,.03)):
            expected='released' if p==.7 else 'opening-preview'
            f,q=self.command(plus(start,scale(NORMAL,d)),p,lambda f:f.get('gate',{}).get('state')==expected,'open-'+str(p))
            assert f['demandAfter']==0
            if p!=.7:assert q['raw']==raw
        assert self.last['phaseAfter']==after
        assert [e['action'] for e in event_suffix(raw,q['raw'])]==['manualRelease']
        return q
    def park(self):
        f,q=poll(self.page,lambda q:next((f for f in reversed((q.get('hand') or {}).get('frames',[])) if health(q) and q['app']['scene']['cyclePoseReady'] and q['app']['scene']['render']['finalPainted'] and q['app']['now']>=q['app']['readyAt'] and observed_frame(f,self.side) and f['phaseAfter']=='reset' and f['demandAfter']==0),None),time.monotonic()+180,'actual parked and painted')
        assert abs(f['headM']-.0066)<=.000012
        self.last=f;return self.snapshot('parked')

def screenshot(page,out,name):
    p=out/(name+'.png');page.screenshot(path=p,timeout=60000)
    data=p.read_bytes()
    assert data.startswith(b'\x89PNG\r\n\x1a\n') and len(data)>10000
    return {'name':p.name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),
            'scope':'actual viewport screenshot; not visible hand mesh, per-pixel source, or physical fit proof'}
def peer_lock(peer):
    return peer.evaluate("""async k=>({raw:localStorage.getItem(k),available:await navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},lock=>!!lock)})""",KEY)
def wait_app(page,predicate,limit=180):
    return poll(page,lambda q:q if q.get('app') and predicate(q) else None,time.monotonic()+limit,'actual station lifecycle')[0]
def cancel_check(case,before,q,label):
    assert q['app']['phase']=='reset' and q['app']['revision']==0 and not q['app']['pending']
    events=event_suffix(before,q['raw'])
    assert len(events)==1 and events[0]['action']=='cancel' and events[0]['ok'] is True and events[0]['revisionBefore']==events[0]['revisionAfter']==0,(label,events)
    case.snapshot(label)
def record_console(kind,text,url,errors,warnings):
    row={'url':url,'type':kind,'text':text}
    if kind=='error':errors.append(row)
    elif kind in ('warning','warn'):warnings.append(row)
CLOSURE_KEYS=('primaryPage','peerLeaseObservation','peerPage','context','browser','playwright','serverShutdown','serverClose','serverJoin')
def close_step(result,name,operation):
    # Never let a late close exception erase actual prior observations or
    # bypass the final no-warning/no-error gate.
    try:
        assert operation() is True,f'Actual {name} closure witness missing'
        result['closed'][name]=True
    except BaseException:
        result['closed'][name]=False
        result[name+'CleanupError']=traceback.format_exc()
def persist_diagnostics(out,result,shots,page_errors,console_errors,console_warnings,requests,network,outside,failures,writer=save):
    writer(out,'screenshots.json',shots)
    writer(out,'page-errors.json',page_errors)
    writer(out,'console-errors.json',console_errors)
    writer(out,'console-warnings.json',console_warnings)
    writer(out,'network.json',{'requests':requests,'responses':network,'outside':outside,'failures':failures})
    writer(out,'result.json',result)
HAND_RETIRED_KEYS=('active','held','rawReleasePending')
def actual_hand_retired(q):
    # No absent adapter, missing field, None or numerical zero may count
    # as a retired actual source after session end or graphics interruption.
    h=q.get('hand') if isinstance(q,dict) else None
    return isinstance(h,dict) and all(h.get(k) is False for k in HAND_RETIRED_KEYS)
def require_clean_final(result,page_errors,console_errors,console_warnings,requests,network,outside,failures,origin):
    assert result['completed'] and not any(k.endswith('CleanupError') for k in result)
    assert result['completed'] is True and result['accepted'] is False and 'failure' not in result and 'finalGateFailure' not in result
    assert set(result['closed'])==set(CLOSURE_KEYS) and all(result['closed'][k] is True for k in CLOSURE_KEYS),result['closed']
    e=result['closureEvents'];assert len(e['createdPages'])==2 and sorted(e['closedPages'])==sorted(e['createdPages']) and len(set(e['createdPages']))==2
    assert all(type(v) is int and v>0 for v in e['createdPages']+e['closedPages'])
    assert e['contextClosed']==1 and e['browserDisconnected']==1
    assert type(e['contextClosed']) is int and type(e['browserDisconnected']) is int
    assert result['cleanup']['available'] is True
    assert isinstance(result.get('finalRaw'),str) and result['cleanup']['raw']==result['finalRaw']
    assert actual_hand_retired({'hand':result.get('finalHandAdapter')})
    assert result['lateLockQuery'] is not None and not any(x['name']==KEY for x in result['lateLockQuery']['held'])
    server=result['server'];assert server['address']==['127.0.0.1',4321] and server['started'] is True and server['stopped'] is True and server['socketClosed'] is True and server['threadJoined'] is True and not server['errors']
    assert server['errors']==[]
    assert not page_errors and not console_errors and not outside and not failures,(page_errors,console_errors,outside,failures)
    assert not console_warnings,console_warnings
    assert requests and all(r['method']=='GET' and not r['cookie'] and not r['authorization'] for r in requests)
    assert all(r['status'] in (200,304) and r['method']=='GET' and r['url'].startswith(origin+'/') for r in network)
class EvidenceHTTPServer(http.server.ThreadingHTTPServer):
    # server_close must join all actual request threads rather than leave
    # daemon handlers running after the reported evidence result.
    daemon_threads=False
    block_on_close=True
def start_evidence_server(public,out,state):
    public=Path(public).resolve()
    assert (public/'equipment-prototypes/08-02/current/index.html').is_file() and (public/'equipment-prototypes/08-02/index.html').is_file(),public
    log=out/'server.log';write_lock=threading.Lock()
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self,fmt,*args):
            with write_lock,log.open('a') as fh:fh.write('%s - %s\n'%(self.address_string(),fmt%args))
    server=EvidenceHTTPServer(('127.0.0.1',4321),partial(Handler,directory=str(public)))
    state['address']=list(server.server_address)
    started=threading.Event();stopped=threading.Event()
    def serve():
        state['started']=True;started.set()
        try:server.serve_forever()
        except BaseException:state['errors'].append(traceback.format_exc())
        finally:state['stopped']=True;stopped.set()
    thread=threading.Thread(target=serve,name='direct-manual-hand-loopback',daemon=False)
    try:
        thread.start()
        assert started.wait(5) and thread.is_alive(),'Actual owned loopback server did not start'
    except BaseException:
        # This process owns the server; do not leave it open on failed setup.
        try:
            if thread.is_alive():server.shutdown()
        finally:
            server.server_close()
            if thread.is_alive():thread.join(30)
        raise
    return server,thread,stopped
def pure():
    eye=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
    f={'hand':'right','serial':1,'source':5,'frame':2,'reference':3,'session':4,'owner':6,'inputSources':[5],
       'drawn':True,'graphicsHealthy':True,'active':True,'leaseObserved':True,'journalCurrent':True,'capSourceVerified':True,'paintedSameCurrent':True,'paintedPhase':'reset','phaseAfter':'reset','paintedRevision':0,'revisionAfter':0,'paintedDemand':0,'demandAfter':0,'eventsBefore':0,'eventsAfter':0,'revisionBefore':0,'t':1,'headM':.0066,
       'machineWorld':eye,'rigWorld':eye,'targetRay':eye,'capLocal':[0,0,0],'cap':[0,0,0],'tip':[0,0,0],
       'joints':[[name,i+100,[*eye[:12],.01*i,0,0,1],.005] for i,name in enumerate(JOINTS)]}
    assert observed_frame(f,'right') and local_joint(f,'thumb-tip')==[.04,0,0]
    import copy
    rest={**f,'phaseBefore':'reset','held':False,'neutralCapReady':True,'neutralCapResidualM':3.192905606574925e-9,'neutralCapResidualAfterM':2.532017595591185e-9,'gate':{'state':'open'}}
    assert neutral_open_frame(rest,'right','reset',0,1)
    for k,v in [('neutralCapReady',False),('neutralCapResidualM',22.997820314785145e-9),('neutralCapResidualM',True),('neutralCapResidualAfterM',float('nan')),('held',True),('serial',2),('phaseBefore','loop'),('eventsAfter',1)]:
        assert not neutral_open_frame({**rest,k:v},'right','reset',0,1),k
    raw=lambda phase,events:json.dumps({'schema':'bts.ks4523d-session.v2','stationId':'08-02','setup':{'phase':phase},'events':events})
    first=raw('loop',[{'action':'manualRelease','ok':True}])
    aim={'action':'aim','ok':True,'payload':{'index':1},'phaseBefore':'loop','phaseAfter':'loop','revisionBefore':0,'revisionAfter':0}
    aimed=raw('loop',[*run_of(first)[0]['events'],aim])
    begin={'action':'manualStart','ok':True,'phaseBefore':'loop','phaseAfter':'manualApproach2','revisionBefore':0,'revisionAfter':0}
    after=raw('manualApproach2',[*run_of(aimed)[0]['events'],begin])
    cancelled=raw('reset',[*run_of(aimed)[0]['events'],{'action':'cancel','ok':True}])
    assert close_raw_ok(aimed,'loop',aimed,'loop') and close_raw_ok(after,'manualApproach2',aimed,'loop',True)
    assert not close_raw_ok(cancelled,'reset',aimed,'loop',True) and not close_raw_ok(aimed,'reset',aimed,'loop') and not close_raw_ok(after,'manualApproach2',aimed,'loop')
    assert approved_second_aim({'raw':aimed,'app':{'phase':'loop','scene':{'cyclePoseReady':True},'now':1,'readyAt':1}},first)
    try:approved_second_aim({'raw':cancelled,'app':{'phase':'reset'}},first)
    except AssertionError:pass
    else:raise AssertionError('unexpected post-aim cancellation accepted')
    for key,val in [('source',0),('drawn',False),('graphicsHealthy',False),('leaseObserved',False),('journalCurrent',False),('capSourceVerified',False),('paintedSameCurrent',False),('paintedRevision',2),('paintedRevision',False),('phaseAfter','unknown'),('revisionAfter',False),('t',float('nan')),('headM',float('inf')),('eventsAfter',-1),('targetRay',None),('machineWorld',[0]*16),('capLocal',[0,0,float('nan')]),('cap',[1,0,0]),('inputSources',[99]),('hand','left')]:
        q=copy.deepcopy(f);q[key]=val;assert not observed_frame(q,'right'),key
    for field,val in [(0,'other'),(1,100),(2,None),(3,0),(3,float('nan'))]:
        q=copy.deepcopy(f);q['joints'][1][field]=val;assert not observed_frame(q,'right'),field
    q=copy.deepcopy(f);q['source']=7;q['inputSources']=[7];assert observed_frame(q,'right') and not same_frame_owner(f,q)
    q=copy.deepcopy(f);q['joints'][0][1]=400;assert observed_frame(q,'right') and not same_frame_owner(f,q)
    q=copy.deepcopy(f);q['joints'][0][3]+=.0001;assert observed_frame(q,'right') and not same_frame_owner(f,q)
    assert not rigid_affine([*eye[:12],0,0,0,0])
    clean={'completed':True,'accepted':False,'closed':{k:True for k in CLOSURE_KEYS},'closureEvents':{'createdPages':[1,2],'closedPages':[1,2],'contextClosed':1,'browserDisconnected':1},
           'cleanup':{'raw':'fixture-raw','available':True},'finalRaw':'fixture-raw','lateLockQuery':{'held':[]},
           'finalHandAdapter':{k:False for k in HAND_RETIRED_KEYS},
           'server':{'address':['127.0.0.1',4321],'started':True,'stopped':True,'socketClosed':True,'threadJoined':True,'errors':[]}}
    origin='http://127.0.0.1:4321';req=[{'method':'GET','cookie':False,'authorization':False}];net=[{'status':200,'method':'GET','url':origin+'/test'}]
    require_clean_final(clean,[],[],[],req,net,[],[],origin)
    def must_refuse(r,pe=[],ce=[],cw=[],outside=[],fails=[]):
        try:require_clean_final(r,pe,ce,cw,req,net,outside,fails,origin)
        except AssertionError:return
        raise AssertionError('Malformed or late-error final evidence was accepted')
    for missing in CLOSURE_KEYS:
        q=copy.deepcopy(clean);q['closed'][missing]=False;must_refuse(q)
    errors=[];warnings=[]
    record_console('warning','actual arbitrary late warning',origin,errors,warnings)
    record_console('warn','second warning no filter',origin,errors,warnings)
    record_console('error','actual late console error',origin,errors,warnings)
    record_console('log','ordinary informational message',origin,errors,warnings)
    assert len(warnings)==2 and len(errors)==1 and warnings[0]['text']=='actual arbitrary late warning'
    must_refuse(clean,cw=warnings)
    must_refuse(clean,ce=errors)
    must_refuse(clean,pe=[{'error':'actual late page error'}])
    must_refuse(clean,outside=[{'url':'https://unexpected.test/'}]);must_refuse(clean,fails=[{'failure':'aborted'}])
    for field,value in [('raw','changed'),('available',False)]:
        q=copy.deepcopy(clean);q['cleanup'][field]=value;must_refuse(q)
    for field,value in [('socketClosed',False),('threadJoined',False),('errors',['server loop failure'])]:
        q=copy.deepcopy(clean);q['server'][field]=value;must_refuse(q)
    q=copy.deepcopy(clean);q['closureEvents']['browserDisconnected']=0;must_refuse(q)
    q=copy.deepcopy(clean);q['closureEvents']['contextClosed']=True;must_refuse(q)
    q=copy.deepcopy(clean);q['closureEvents']['closedPages']=[1,1];must_refuse(q)
    assert actual_hand_retired({'hand':{k:False for k in HAND_RETIRED_KEYS}})
    for adapter in (None,{},False,{'active':False,'held':False}):
        assert not actual_hand_retired({'hand':adapter})
        q=copy.deepcopy(clean);q['finalHandAdapter']=adapter;must_refuse(q)
    for key in HAND_RETIRED_KEYS:
        for value in (True,None,0,'false'):
            adapter={k:False for k in HAND_RETIRED_KEYS};adapter[key]=value
            assert not actual_hand_retired({'hand':adapter})
            q=copy.deepcopy(clean);q['finalHandAdapter']=adapter;must_refuse(q)
    assert not actual_hand_retired({}) and not actual_hand_retired(None)
    q=copy.deepcopy(clean);q['accepted']=True;must_refuse(q)
    q=copy.deepcopy(clean);q['failure']='prior failure';must_refuse(q)
    q=copy.deepcopy(clean)
    def fail_close():raise RuntimeError('actual modeled browser.close failure')
    close_step(q,'browser',fail_close);must_refuse(q)
    writes={}
    persist_diagnostics(None,q,[],[],[],[{'type':'warning','text':'late warning'}],req,net,[],[],
                        writer=lambda _out,name,value:writes.__setitem__(name,copy.deepcopy(value)))
    assert writes['result.json']['accepted'] is False and 'browserCleanupError' in writes['result.json']
    assert writes['console-warnings.json'][0]['text']=='late warning' and writes['network.json']['responses']==net
    print('pure actual-frame matcher and strict warning/late closure regressions PASS; no browser/physical claim')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--base',default='http://127.0.0.1:4321')
    parser.add_argument('--artifacts')
    parser.add_argument('--public',default='dist')
    parser.add_argument('--mode',choices=['right','left','backoff','foreign-end','source-loss','visibility','reference','graphics-loss'],default='right')
    parser.add_argument('--pure',action='store_true')
    a=parser.parse_args()
    if a.pure:pure();return
    assert a.artifacts
    out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    origin=a.base.rstrip('/');parsed=urlsplit(origin)
    assert parsed.scheme=='http' and parsed.hostname in ('127.0.0.1','localhost','::1') and not(parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment)
    assert origin=='http://127.0.0.1:4321','Owned evidence server uses exactly the existing CI loopback origin'
    url=origin+'/equipment-prototypes/08-02/current/?directManualHandQA=1'
    peerurl=origin+'/__direct_manual_hand_lock_peer__.html'
    stock_file=Path(__file__).resolve().parents[3]/'tests/fixtures/4523d-iwer-stock-hand-pose.json'
    data=stock_file.read_bytes();assert hashlib.sha256(data).hexdigest()==STOCK_SHA
    stock=json.loads(data)
    bundle=Path(os.environ['IWER_BUNDLE']).read_bytes()
    assert hashlib.sha256(bundle).hexdigest()=='47bbda94175f349b93453777358001a2355da98e6d2eaa37ee5b109b2246c5c0','exact historical IWER bundle changed'
    side='left' if a.mode=='left' else 'right'
    page_errors=[];console_errors=[];console_warnings=[];network=[];requests=[];outside=[];failures=[];shots=[];case=None
    page=peer=context=browser=pw=w=server=server_thread=server_stopped=None
    failure=None;playwright_started=False
    result={'mode':a.mode,'scope':'Independent actual headful Chromium software IWER2.9 XRHand / original standalone source model, no physical hand skin/force or full scene/Palace authority',
            'accepted':False,'completed':False,'modeEvidence':None,'cleanup':None,'finalRaw':None,'lateLockQuery':None,
            'closed':{k:False for k in CLOSURE_KEYS},'closureEvents':{'createdPages':[],'closedPages':[],'contextClosed':0,'browserDisconnected':0},
            'server':{'address':None,'started':False,'stopped':False,'socketClosed':False,'threadJoined':False,'errors':[]}}
    save(out,'result.json',result)
    try:
        server,server_thread,server_stopped=start_evidence_server(a.public,out,result['server'])
        pw=sync_playwright();w=pw.start();playwright_started=True
        browser=w.chromium.launch(executable_path=os.environ['CHROME_BIN'],headless=False,args=['--no-sandbox','--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        def disconnected(_browser):result['closureEvents']['browserDisconnected']+=1
        browser.on('disconnected',disconnected)
        try:
            context=browser.new_context(viewport={'width':1100,'height':800},device_scale_factor=1,accept_downloads=True)
            def context_closed(_context):result['closureEvents']['contextClosed']+=1
            context.on('close',context_closed)
            def watch(p):
                pid=id(p);result['closureEvents']['createdPages'].append(pid)
                p.on('close',lambda _page:result['closureEvents']['closedPages'].append(pid))
                p.on('pageerror',lambda e:page_errors.append({'url':p.url,'error':str(e)}))
                p.on('console',lambda e:record_console(e.type,e.text,p.url,console_errors,console_warnings))
            context.on('page',watch)
            def route(r):
                req=r.request;u=urlsplit(req.url)
                if u.scheme in ('http','https'):
                    h=req.all_headers();row={'url':req.url,'method':req.method,'cookie':bool(h.get('cookie')),'authorization':bool(h.get('authorization'))};requests.append(row)
                    if u.scheme+'://'+u.netloc!=origin or req.method!='GET' or row['cookie'] or row['authorization']:
                        outside.append(row);r.abort();return
                    if req.url==peerurl:
                        r.fulfill(status=200,content_type='text/html; charset=utf-8',body='<!doctype html><title>Inert same-origin Web Lock observer</title><link rel="icon" href="data:,"><p>No station or transfer code.</p>');return
                r.continue_()
            context.route('**/*',route)
            context.on('response',lambda r:network.append({'url':r.url,'status':r.status,'method':r.request.method}))
            context.on('requestfailed',lambda r:failures.append({'url':r.url,'failure':r.failure}))
            page=context.new_page()
            page.add_init_script('globalThis.qaExpectedSide='+json.dumps(side)+';\n'+bundle.decode()+';\n'+INIT)
            page.goto(url,wait_until='domcontentloaded',timeout=30000)
            assert page.url==url and 'K&S 4523D' in page.title()
            assert desktop_ready(page)['revision']==0
            assert page.evaluate("""()=>{const c=document.querySelector('#scene canvas');if(!c)return false;const g=c.getContext('webgl2');if(!g||g.isContextLost())return false;
              window.qaCanvas=c;window.qaGL=g;for(const n of ['webglcontextlost','webglcontextrestored'])c.addEventListener(n,e=>qaActual.renderer.push({type:n,trusted:e.isTrusted,lost:g.isContextLost(),timeMs:performance.now()}));return true;}""")
            click(page,'#power');assert desktop_ready(page)['revision']==0
            click(page,'#mount');desktop_ready(page)
            # Existing genuinely visible source keypad mode, not an injected reducer action.
            click(page,'[data-view="controls"]');desktop_ready(page)
            page.locator('#scene canvas').scroll_into_view_if_needed(timeout=30000)
            pt=page.evaluate("()=>wedgeControlPoint('mode')");assert pt
            assert page.evaluate("p=>document.elementFromPoint(p.x,p.y)===qaCanvas",pt)
            page.mouse.click(pt['x'],pt['y']);assert desktop_ready(page)['panel']['mode']=='manual'
            click(page,'#aim-a');desktop_ready(page)
            initial_raw=page.evaluate('k=>localStorage.getItem(k)',KEY)
            before_run,initial_bank=run_of(initial_raw);assert before_run['revision']==0 and before_run['setup']['mounted'] and before_run['setup']['power']
            peer=context.new_page();peer.goto(peerurl,wait_until='domcontentloaded',timeout=30000)
            assert peer_lock(peer)=={'raw':initial_raw,'available':False}
            page.bring_to_front();click(page,'#vr')
            case=Case(page,out,side,stock);case.last=wait_frame(page,side)
            initial=case.snapshot('actual-XR-initial')
            assert initial['actual']['sessions'][0]['requested']=='immersive-vr'
            assert 'hand-tracking' in initial['actual']['sessions'][0]['options']['requiredFeatures']
            assert initial['raw']==initial_raw and initial['app']['scene']['handSources']==1
            assert initial['actual']['controls'] and all(x['trusted'] for x in initial['actual']['controls'])
            if a.mode in ('left','right'):
                contact_frames=[]
                for index in (0,1):
                    expected_raw=None
                    if index:
                        wait_app(page,lambda q:q['app']['phase']=='loop' and q['app']['scene']['cyclePoseReady'] and q['app']['now']>=q['app']['readyAt'])
                        # IWER moves the real renderer canvas into a full
                        # viewport overlay. Existing accessible aim remains
                        # a genuine keyboard action, not a forced DOM click.
                        prior=page.evaluate('k=>localStorage.getItem(k)',KEY)
                        assert run_of(prior)[0]['setup']['phase']=='loop'
                        page.locator('#aim-b').focus()
                        assert page.evaluate("()=>document.activeElement?.id==='aim-b'")
                        page.keyboard.press('Enter')
                        aimed=wait_app(page,lambda q:approved_second_aim(q,prior))
                        expected_raw=aimed['raw']
                    start=case.close('loop' if index else 'reset',expected_raw);contact_frames.append(case.contact(start,index));shots.append(screenshot(page,out,'actual-contact-'+str(index+1)))
                    case.release(start,'loop' if index==0 else 'reset')
                final=case.park();run,bank=run_of(final['raw'])
                assert run['revision']==1 and len(run['operations'])==1 and bank==initial_bank
                assert run['setup']['phase']=='reset' and run['setup']['manualDemand']==0
                actions=event_suffix(initial_raw,final['raw'])
                assert [x['action'] for x in actions if x['action']!='manualMove']==['manualStart','manualContact','manualRelease','aim','manualStart','manualContact','manualRelease']
                assert all(x['ok'] for x in actions)
                contacts=[e for e in actions if e['action']=='manualContact']
                assert [(e['revisionBefore'],e['revisionAfter']) for e in contacts]==[(0,0),(0,1)]
                assert all(e['payload']['poseReady'] is True and e['payload']['recordProgram'] is True for e in contacts)
                assert len(run['programWitnesses'])==1
                def expected_channel(channel):
                    return {'schema':'bts.ks4523d.program.v1','channel':channel,'mode':'standard','timeMode':None,'tailMode':None,
                            'sourceSlot':None,'searchUm':90,'powerHundredth':None,'timeTenth':None,'forceTenth':None,
                            'loopUm':160,'tailTenth':None,'tearTenth':None,'calibrated':False}
                assert run['programWitnesses']==[{'bondId':'08-02:r1','first':expected_channel(1),'second':expected_channel(2)}]
                assert final['app']['accepted']==1 and final['app']['revision']==1
                assert same_frame_owner(contact_frames[0],contact_frames[1])
                full=final['hand'];edges=full['edges'];assert [e['type'] for e in edges]==['selectstart','select','selectend']*2
                assert all(e['accepted'] and e['hand']==side for e in edges) and len({e['source'] for e in edges})==1
                assert [e['state'] for e in edges]==['armed-only','release-pending-joints','paired-release-edge-only']*2
                actual_edges=[e for e in final['actual']['raw'] if e['name'].startswith('select')]
                assert [e['name'] for e in actual_edges]==['selectstart','select','selectend']*2 and all(e['actualFrame'] and e['hasHand'] and e['jointCount']==25 and e['currentSource'] and e['handedness']==side for e in actual_edges)
                assert len({e['source'] for e in actual_edges})==1
                assert all(e['frame']==f['frame'] for e,f in zip(edges[1::3],edges[2::3])) # actual paired raw frame
                actual_frames={f['frame']:f for f in full['frames']}
                for start_edge,release_edge,end_edge in zip(edges[0::3],edges[1::3],edges[2::3]):
                    assert actual_frames[start_edge['frame']]['gate']['state']=='closing'
                    assert actual_frames[start_edge['frame']]['eventsBefore']==actual_frames[start_edge['frame']]['eventsAfter']
                    assert actual_frames[release_edge['frame']]['gate']['state']=='released'
                    assert actual_frames[end_edge['frame']]['source']==end_edge['source']
                assert all(e['frame']==f['frame'] for e,f in zip(actual_edges[1::3],actual_edges[2::3]))
                assert any(e['type']=='keydown' and e['target']=='aim-b' and e['key']=='Enter' and e['trusted'] for e in final['actual']['controls'])
                assert any(e['type']=='click' and e['target']=='aim-b' and e['trusted'] for e in final['actual']['controls'])
                assert sum(f.get('contactReobserved',{}).get('ok') is True for f in full['frames'])==2
                assert all(f.get('gate',{}).get('state')!='opening-preview' or f['eventsAfter']==f['eventsBefore'] for f in full['frames'])
                assert len([f for f in full['frames'] if f.get('gate',{}).get('state')=='opening-preview'])>=10
                assert peer_lock(peer)=={'raw':final['raw'],'available':False}
                result['modeEvidence']={'contacts':contacts,'run':run,'sameSource':contact_frames[0]['source'],'bankUnchanged':True}
            else:
                start=case.close();case.demand(start,.5);before=case.snapshot('actual-held-partial')['raw']
                assert run_of(before)[0]['revision']==0 and peer_lock(peer)=={'raw':before,'available':False}
                if a.mode=='backoff':
                    q=case.release(start,'reset')
                    assert run_of(q['raw'])[0]['revision']==0 and not q['app']['pending']
                    events=event_suffix(before,q['raw'])
                    assert [e['action'] for e in events]==['manualMove','manualRelease']
                    assert not any(e['action']=='manualContact' for e in run_of(q['raw'])[0]['events'])
                    result['modeEvidence']={'actualBackoff':True,'events':events}
                elif a.mode=='foreign-end':
                    other='left' if side=='right' else 'right'
                    page.evaluate("s=>{qaDevice.hands[s].connected=true;}",other)
                    q=wait_app(page,lambda q:any(any(x['side']==other and x['hand'] for x in e['added']) for e in q['actual']['raw']))
                    assert q['raw']==before and q['hand']['held']
                    page.evaluate("s=>qaDevice.hands[s].updatePinchValue(1)",other)
                    q=wait_app(page,lambda q:any(e['hand']==other and e['type']=='selectstart' for e in q['hand']['edges']))
                    assert q['raw']==before and q['hand']['held'] and any(e['hand']==other and e['type']=='selectstart' and not e['accepted'] for e in q['hand']['edges'])
                    page.evaluate("s=>qaDevice.hands[s].updatePinchValue(.7)",other)
                    q=wait_app(page,lambda q:any(e['hand']==other and e['type']=='selectend' for e in q['hand']['edges']))
                    assert q['raw']==before and q['hand']['held']
                    assert [e['type'] for e in q['hand']['edges'] if e['hand']==other]==['selectstart','select','selectend']
                    foreign=[e for e in q['actual']['raw'] if e['handedness']==other and e['name'].startswith('select')]
                    assert [e['name'] for e in foreign]==['selectstart','select','selectend'] and len({e['source'] for e in foreign})==1
                    assert all(e['actualFrame'] and e['hasHand'] and e['jointCount']==25 and e['currentSource'] for e in foreign)
                    assert all(not e['accepted'] for e in q['hand']['edges'] if e['hand']==other)
                    page.evaluate("s=>qaDevice.hands[s].connected=false",other)
                    page.evaluate("s=>qaDevice.hands[s].setPinchValueImmediate(.7)",side)
                    q=wait_app(page,lambda q:q['app']['phase']=='reset' and not q['hand']['held'])
                    assert [e['type'] for e in q['hand']['edges'] if e['hand']==side]==['selectstart','selectend']
                    cancel_check(case,before,q,'foreign-and-end-only')
                    result['modeEvidence']={'foreignRawRefused':True,'endOnlyCancellation':True}
                elif a.mode in ('source-loss','visibility','reference'):
                    if a.mode=='source-loss':page.evaluate("s=>qaDevice.hands[s].connected=false",side)
                    elif a.mode=='visibility':page.evaluate("()=>qaDevice.updateVisibilityState('hidden')")
                    else:page.evaluate("()=>qaDevice.recenter()") # documented actual reference-space reset, not a synthetic event
                    q=wait_app(page,lambda q:q['app']['phase']=='reset' and not q['hand']['held'] and
                        (a.mode!='source-loss' or any(any(x['side']==side and x['hand'] for x in e['removed']) for e in q['actual']['raw'])) and
                        (a.mode!='visibility' or q['sessionVisible']=='hidden'))
                    if a.mode=='source-loss':assert any(any(x['side']==side and x['hand'] for x in e['removed']) for e in q['actual']['raw'])
                    elif a.mode=='visibility':assert q['sessionVisible']=='hidden' and any(e['name']=='visibilitychange' and e['visibility']=='hidden' for e in q['actual']['raw'])
                    else:
                        q=page.evaluate(OBSERVE,True)
                        assert any(e['type']=='retired' and e.get('reason')=='actual-XR-lifecycle-reset' for e in q['hand']['steps'])
                    cancel_check(case,before,q,a.mode)
                    result['modeEvidence']={'actualLifecycle':a.mode,'noPendingOrAccepted':True}
                else:
                    # Pinned IWER 2.9 compositor has a documented default
                    # clear path that reads COLOR_CLEAR_VALUE on a lost GL.
                    # Disable only after synchronous true loss; restore its
                    # original option after actual healthy restoration.
                    loss=page.evaluate("""()=>{const gl=qaGL,ext=gl.getExtension('WEBGL_lose_context');if(!ext||gl.isContextLost()||qaDevice.frameClearEnabled!==true)throw Error('actual healthy loss fixture unavailable');
                       window.qaLossExtension=ext;const before=qaDevice.frameClearEnabled;ext.loseContext();if(!gl.isContextLost())throw Error('no actual loss');qaDevice.frameClearEnabled=false;
                       return {before,during:qaDevice.frameClearEnabled,lost:gl.isContextLost()};}""")
                    assert loss=={'before':True,'during':False,'lost':True}
                    q=wait_app(page,lambda q:q['app']['graphicsLost'] and not q['app']['leaseOwner'] and q['app']['phase']=='reset' and q['gl']['lost'] and any(e['type']=='webglcontextlost' and e['trusted'] for e in q['actual']['renderer']) and any(e['name']=='end' for e in q['actual']['raw']))
                    assert actual_hand_retired(q),'actual graphics loss must retire the ephemeral hand owner and pending raw release'
                    cancel_check(case,before,q,'actual-graphics-loss')
                    assert peer_lock(peer)=={'raw':q['raw'],'available':True}
                    page.evaluate("()=>qaLossExtension.restoreContext()")
                    restored=wait_app(page,lambda q:q['gl']['lost'] is False and any(e['type']=='webglcontextrestored' and e['trusted'] for e in q['actual']['renderer']))
                    assert restored['raw']==q['raw'] and restored['app']['graphicsLost'] and not restored['app']['leaseOwner']
                    assert actual_hand_retired(restored),'actual trusted restoration must not re-arm the old hand source'
                    assert page.evaluate("()=>{qaDevice.frameClearEnabled=true;return qaDevice.frameClearEnabled===true&&!qaGL.isContextLost();}")
                    result['modeEvidence']={'actualLoss':loss,'actualTrustedRestore':True,'stickyNoAutoRearm':True,'successorLeaseAvailable':True}
            if a.mode!='graphics-loss':
                # Genuine existing session end; app parks and exits the
                # same renderer. Retained raw from completed/canceled phase.
                pre=case.snapshot('before-real-session-end')['raw']
                page.evaluate("()=>qaActualSession.end()")
                q=wait_app(page,lambda q:not q['app']['scene']['immersive'] and any(e['name']=='end' for e in q['actual']['raw']))
                assert q['raw']==pre and q['app']['revision']==(1 if a.mode in ('left','right') else 0)
                assert peer_lock(peer)=={'raw':pre,'available':False}
            final=case.snapshot('final-actual')
            assert not final['hand']['overflow'] and not final['app']['pending']
            assert actual_hand_retired(final),'actual completed session must have no active/held/pending-release adapter'
            result['finalHandAdapter']={k:final['hand'][k] for k in HAND_RETIRED_KEYS}
            if a.mode in ('left','right'):
                save(out,'actual-completed-xr.json',final)
                accepted_raw=final['raw']
                with page.expect_download(timeout=30000) as packet:click(page,'#export')
                exported=Path(packet.value.path()).read_bytes();(out/'actual-assembly-export.json').write_bytes(exported)
                assembly=json.loads(exported)
                assert assembly['revision']==1 and len(assembly['connectivity']['edges'])==1 and assembly['connectivity']['measuredElectricalContinuity'] is False
                assert assembly['programWitnesses']==run_of(accepted_raw)[0]['programWitnesses'] and page.evaluate('k=>localStorage.getItem(k)',KEY)==accepted_raw
                page.reload(wait_until='domcontentloaded',timeout=30000)
                restored=desktop_ready(page)
                restored_raw=page.evaluate('k=>localStorage.getItem(k)',KEY)
                assert restored_raw==accepted_raw and restored['revision']==1 and restored['accepted']==1 and restored['phase']=='reset' and restored['scene']['render']['finalPainted']
                assert peer_lock(peer)=={'raw':accepted_raw,'available':False}
                reloaded_hand=page.evaluate("()=>window.wedgeDirectHandQA?.()??null")
                assert actual_hand_retired({'hand':reloaded_hand}),'actual parked reload must not auto-rearm hand input'
                save(out,'actual-parked-reload.json',{'raw':restored_raw,'app':restored,'hand':reloaded_hand,'scope':'one deliberate parked reload after full verified XR sequence; no fallback or retry'})
            result['finalRaw']=final['raw'];result['completed']=True
        except BaseException as exc:
            failure=exc;result['failure']=traceback.format_exc()
            if case:
                try:case.snapshot('failure-partial')
                except Exception as e:result['partialFailure']=str(e)
            elif page:
                try:save(out,'startup-partial.json',page.evaluate(OBSERVE,True))
                except Exception as e:result['partialFailure']=str(e)
        finally:
            if page:
                if a.mode=='graphics-loss' and not page.is_closed():
                    try:page.evaluate("()=>{if(window.qaDevice)qaDevice.frameClearEnabled=true;}")
                    except BaseException:result['iwerFlagCleanupError']=traceback.format_exc()
                def close_primary():
                    if not page.is_closed():page.close()
                    return page.is_closed() and result['closureEvents']['closedPages'].count(id(page))==1
                close_step(result,'primaryPage',close_primary)
            if peer:
                def observe_late_lease():
                    # Actual asynchronous lock release; exactly one
                    # independent nonblocking request, no storage writes.
                    deadline=time.monotonic()+30;locks=None
                    while time.monotonic()<deadline:
                        locks=peer.evaluate("()=>navigator.locks.query()")
                        if not any(x['name']==KEY for x in locks['held']):break
                        peer.wait_for_timeout(100)
                    result['lateLockQuery']=locks
                    assert time.monotonic()<deadline and not any(x['name']==KEY for x in locks['held'])
                    result['cleanup']=peer_lock(peer)
                    return result['cleanup']['available'] is True
                close_step(result,'peerLeaseObservation',observe_late_lease)
                def close_peer():
                    if not peer.is_closed():peer.close()
                    return peer.is_closed() and result['closureEvents']['closedPages'].count(id(peer))==1
                close_step(result,'peerPage',close_peer)
            if context:
                def close_context():
                    context.close()
                    return result['closureEvents']['contextClosed']==1
                close_step(result,'context',close_context)
            if browser:
                def close_browser():
                    browser.close()
                    return not browser.is_connected() and result['closureEvents']['browserDisconnected']==1
                close_step(result,'browser',close_browser)
    except BaseException as exc:
        if failure is None:failure=exc;result['failure']=traceback.format_exc()
        else:result['outerCleanupError']=traceback.format_exc()
    finally:
        if playwright_started:
            def stop_playwright():
                w.stop();return True
            close_step(result,'playwright',stop_playwright)
        if server:
            def shutdown_server():
                if not server_thread.is_alive():return False
                server.shutdown()
                return server_stopped.is_set() and result['server']['stopped'] is True
            close_step(result,'serverShutdown',shutdown_server)
            def close_server():
                server.server_close();result['server']['socketClosed']=server.socket.fileno()==-1
                return result['server']['socketClosed']
            close_step(result,'serverClose',close_server)
            def join_server():
                server_thread.join(30)
                result['server']['threadJoined']=not server_thread.is_alive()
                return result['server']['threadJoined']
            close_step(result,'serverJoin',join_server)
        # Even a late browser.close, Playwright stop, server shutdown/close
        # exception or warning must retain all actual earlier diagnostics.
        persist_diagnostics(out,result,shots,page_errors,console_errors,console_warnings,requests,network,outside,failures)
    if failure is not None:raise failure
    try:
        require_clean_final(result,page_errors,console_errors,console_warnings,requests,network,outside,failures,origin)
        result['accepted']=True
    except BaseException:
        result['finalGateFailure']=traceback.format_exc();raise
    finally:
        persist_diagnostics(out,result,shots,page_errors,console_errors,console_warnings,requests,network,outside,failures)
    print(json.dumps(result,indent=2))
if __name__=='__main__':main()
