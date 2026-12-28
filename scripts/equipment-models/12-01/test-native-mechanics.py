"""Actual headed isolated 12-01 mechanical source QA, no live Palace/custody.
A successful run is actual browser source controls in this fixture only.
"""
import argparse
import hashlib
import http.server
import importlib.util
import json
import math
import os
from pathlib import Path
import subprocess
import threading
import time
import traceback
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[3]
KEY='bts.instrument.08-02.session.v2'
OWNER='src/lib/crystal-palace/approved-furniture-layout.json'
OWNER_SHA='f1877e63f1a70bdbaf241285235a7978be0319eddbef0847d476b94884932593'
QA='/__qa-v12__/'
FIXTURE='tests/browser-fixtures/12-01/'
PATH=QA+FIXTURE+'native-mechanics.html'
REVISED='/equipment-revised/12-01/ZEISS-Discovery-V12-Interactive.html'
WORKING='/simulations/crystal-palace/working-models/12-01.glb.gz'
SOURCE='/equipment-prototypes/08-02/current/'
MODULES=('accessories','coupon-inspection-handoff','device','engine','fixture-clearance','pivot-clearance',
         'program-controls','program','session','stereo-receiver-fit','stereo-receiver-rig','stereo-receiver-source')
SOURCE_HASHES={
 'stereo-receiver-source':'e89f181b022e233cceee744e4fc8eb45e93a129dd64ce5059291b654accff38d',
 'stereo-receiver-rig':'36aa6f17b29136fa71669f85ebdee6467d79c4c529fa2ff22ee00c8d19125469',
 'stereo-receiver-fit':'3f56b496be380d90e5f945e10fed05b796501dd6383a7254fa075f240039d3fa',
 'coupon-inspection-handoff':'8b766f9f13d4782bdab3ae685083d4b396be14ec3bd0cf4b30ac07197583d3ce'}
SOURCE_FILES=(
 'table-layout.js','table-model.js','table-profiles.js','table-surfaces.js','palace-navigation.js','palace-finishes.js',
 'coffee-cup.js','palace-loose-items.js','foundry/layout.js','pilot/layout.js','approved-furniture-layout.json','control-viewpoints.json')
DEPS={
 'loaders/GLTFLoader.js':'a2d45c28c56774cc789b99154e914c34db3197f9ea2b89fee27600cc2509b14f',
 'utils/BufferGeometryUtils.js':'fda7e946b8e0b5ab39b779206589e7a1079a22eb24efb89d7223e03fdfb1f751',
 'geometries/RoundedBoxGeometry.js':'c1b7c9bd2cddff2e3f3a0723f618a3d364a47450e3d25771d21faed88410bec8'}
# Exact unmodified stock npm/checkout vendor bytes. The ordinary site build
# separately inserts its viewer-theme constructor hook into the served
# vendor module; this isolated stock fixture does not claim site theming.
THREE_BUILD={
 'three.module.js':'d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f',
 'three.core.js':'283be43b2229e15f46dac84cd19354ede5f06cac7ffb185e765cfcfb2c1eec90'}
DIST_ASSETS=(
 REVISED,WORKING,
 '/models/crystal-palace-vr/navigation.json','/models/crystal-palace-vr/equipment-footprints.json','/models/crystal-palace-vr/machines-grab.glb',
 *tuple(SOURCE+n+'.mjs' for n in MODULES))
ASSET_PINS={
 WORKING:'30325c06e9ab44ef868d1bc4667421ef641675831f5703a8e676f0d8efdc8563',
 '/models/crystal-palace-vr/navigation.json':'bb4db0487276f3a75f5d3b52a217882e56281215276378731f511eefb4b18f50',
 '/models/crystal-palace-vr/equipment-footprints.json':'16de469fd652825a6f064ff61668de963f5c8f600383ba0c56363fb8d5e9504c',
 '/models/crystal-palace-vr/machines-grab.glb':'4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90',
 **{SOURCE+n+'.mjs':h for n,h in SOURCE_HASHES.items()}}
def digest(b):return hashlib.sha256(b).hexdigest()
def finite(v):return type(v) in (int,float) and math.isfinite(v)
def near(a,b,t=2e-8):return finite(a) and finite(b) and abs(a-b)<=t
def vec(a,b,t=2e-8):return isinstance(a,list) and len(a)==len(b) and all(near(x,y,t) for x,y in zip(a,b))
def save_json(path,data):path.write_text(json.dumps(data,indent=2,ensure_ascii=False,allow_nan=False))
# Serialize an exact CSS attribute string, not an unquoted identifier or a
# substring selector. Dot-bearing virtual action names are literal values.
# Refuse unrepresentable characters; quote/backslash and control escapes
# follow CSS string syntax (a trailing space terminates each hex escape).
def exact_data_selector(name,value):
    if name not in ('view','panel','transfer') or type(value) is not str or not value:
        raise ValueError('Expected an exact fixture data attribute and nonempty string')
    pieces=[]
    for ch in value:
        code=ord(ch)
        if code==0 or 0xd800<=code<=0xdfff:
            raise ValueError('Unrepresentable CSS attribute value')
        if code<32 or code==127:pieces.append(f'\\{code:x} ')
        elif ch in ('"','\\'):pieces.append('\\'+ch)
        else:pieces.append(ch)
    return f'[data-{name}="{"".join(pieces)}"]'

def selector_self_test():
    # The exact actual failed action and every ordinary fixture action family.
    assert exact_data_selector('panel','stage.right')=='[data-panel="stage.right"]'
    assert exact_data_selector('panel','stage.origin')=='[data-panel="stage.origin"]'
    assert exact_data_selector('view','spot-barrel')=='[data-view="spot-barrel"]'
    assert exact_data_selector('transfer','park')=='[data-transfer="park"]'
    # No injected selector, escaping ambiguity or CSS control character.
    assert exact_data_selector('panel','a"\\b] #other')==r'[data-panel="a\"\\b] #other"]'
    assert exact_data_selector('panel','line\nfeed\r\f\x7f')==r'[data-panel="line\a feed\d \c \7f "]'
    assert exact_data_selector('panel','µ 1')=='[data-panel="µ 1"]'
    for name,value in (('bad','stage.right'),('panel',None),('panel',''),('panel','\x00'),('panel','\ud800')):
        try:exact_data_selector(name,value)
        except ValueError:pass
        else:raise AssertionError('Unsupported exact CSS selector admitted')
    print('Exact CSS data-selector pure regression PASS (not actual browser)')
def paths(dist):
    allowed={p:dist/p.lstrip('/') for p in DIST_ASSETS}
    allowed.update({QA+FIXTURE+n:ROOT/FIXTURE/n for n in ('native-mechanics.html','native-mechanics.mjs','placement.mjs')})
    allowed.update({QA+'src/lib/crystal-palace/'+n:ROOT/'src/lib/crystal-palace'/n for n in SOURCE_FILES})
    allowed.update({QA+'node_modules/three/examples/jsm/'+n:ROOT/'node_modules/three/examples/jsm'/n for n in DEPS})
    allowed.update({QA+'node_modules/three/build/'+n:ROOT/'node_modules/three/build'/n for n in THREE_BUILD})
    return allowed
def preflight(dist,out):
    allowed=paths(dist);manifest={}
    for route,file in allowed.items():
        assert file.is_file(),f'Missing actual fixture source: {file}'
        b=file.read_bytes();h=digest(b)
        if route in ASSET_PINS:assert h==ASSET_PINS[route],(route,h)
        if route.startswith(QA+'node_modules/three/examples/jsm/'):
            assert h==DEPS[route.removeprefix(QA+'node_modules/three/examples/jsm/')],(route,h)
        if route.startswith(QA+'node_modules/three/build/'):
            name=route.removeprefix(QA+'node_modules/three/build/')
            assert h==THREE_BUILD[name] and digest((ROOT/'public/vendor/three'/name).read_bytes())==h,(route,h)
        manifest[route]={'bytes':len(b),'sha256':h}
    assert digest((ROOT/OWNER).read_bytes())==OWNER_SHA
    assert json.loads((ROOT/'node_modules/three/package.json').read_text())['version']=='0.182.0'
    save_json(out/'actual-served-source-manifest.json',manifest)
    return allowed,manifest
def local_server(allowed,observed):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self,path):
            return str(allowed[path])
        def do_GET(self):
            self._read('GET')
        def do_HEAD(self):
            self._read('HEAD')
        def _read(self,method):
            path=self.path
            if path not in allowed:
                observed.append({'method':method,'path':path,'allowed':False})
                self.send_error(404,'Unexpected QA path');return
            observed.append({'method':method,'path':path,'allowed':True})
            if method=='GET':super().do_GET()
            else:super().do_HEAD()
        def do_POST(self):
            observed.append({'method':'POST','path':self.path,'allowed':False});self.send_error(405)
        def do_PUT(self):
            observed.append({'method':'PUT','path':self.path,'allowed':False});self.send_error(405)
        def do_DELETE(self):
            observed.append({'method':'DELETE','path':self.path,'allowed':False});self.send_error(405)
        def do_PATCH(self):
            observed.append({'method':'PATCH','path':self.path,'allowed':False});self.send_error(405)
        def end_headers(self):
            self.send_header('Cache-Control','no-store')
            if self.path==PATH:self.send_header('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; frame-src 'none'; object-src 'none'")
            super().end_headers()
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
    server.qa_thread=threading.Thread(target=server.serve_forever,daemon=True)
    server.qa_thread.start()
    return server
# Unmodified existing strict real PNG parser; no image library/install,
# screenshot fallback, fake sample or renderer readPixels.
def capture_functions():
    path=ROOT/'scripts/equipment-models/08-02/test-palace-balanced.py'
    spec=importlib.util.spec_from_file_location('existing_balanced_png',path)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    return mod.capture_pixels,mod.nonblank,mod.capture_geometry
def check_state(a):
    q=a['state'];assert isinstance(q,dict) and set(q)=={'focusMm','zoom','stageXmm','stageYmm','ipdMm','aperture','light','reticle','revision'}
    assert type(q['revision']) is int and q['revision']>=0 and all(finite(q[k]) for k in ('focusMm','zoom','stageXmm','stageYmm','ipdMm'))
    assert -4<=q['focusMm']<=24 and q['zoom'] in (.8,1.6,3.2,6.4,10) and abs(q['stageXmm'])<=7 and abs(q['stageYmm'])<=7 and q['ipdMm'] in (51,63,75)
    assert q['aperture'] in ('open','stopped') and q['light'] in ('bright','dim','off') and q['reticle'] in ('mounted','moving','parked')
    assert a['ready'] is True and a['fatal'] is None and a['inert'] is False and a['sourceCurrent'] is True and a['sourceClaimed'] is True
    assert a['sourceGeometry']['oneStockDonor'] is True and a['sourceGeometry']['meshCount']==170 and a['sourceGeometry']['reticleCount']==33
    assert a['sourceGeometry']['renderedFlattenedWorkingModel'] is False and a['identities']['sameMeshes'] is True and a['identities']['reticleSame'] is True and a['identities']['reticleVisible'] is True
    assert a['identities']['sourceMeshIds']==a['sourceGeometry']['meshIds'] and a['identities']['reticleMeshIds']==a['sourceGeometry']['reticleIds']
    assert len(set(a['sourceGeometry']['meshIds']))==170 and len(set(a['sourceGeometry']['reticleIds']))==33 and set(a['sourceGeometry']['reticleIds'])<=set(a['sourceGeometry']['meshIds'])
    assert all(type(v) is str and v for v in a['sourceGeometry']['meshIds'])
    assert a['contextLost'] is False and a['sameCanvas'] is True and a['sameContext'] is True and a['visible'] is True and a['canvasCount']==1 and a['iframeCount']==0 and a['sceneRootCount']==5 and a['sourceNamedMeshesOutsideRoot']==[]
    assert a['losses']==[] and a['sourceRootCount']==1 and a['raw'] is None and a['storageKeys']==[] and a['sessionKeys']==[]
    assert a['rootOwnerLayoutChanged'] is False and a['sourceRigReportedWrites']==0 and a['physicalHandReachVerified'] is False and a['operationQualified'] is False
    assert a['actualOpticalImage'] is None and a['actualContinuity'] is None and a['fullSceneClearanceVerified'] is False
    frame=a['lastFrame'];assert frame and type(frame['serial']) is int and frame['serial']==a['serial'] and frame['serial']>=2 and frame['state']==q
    assert finite(frame['rafTime']) and frame['rafTime']==a['frameTime'] and type(frame['totalCalls']) is int and frame['totalCalls']>0 and type(frame['totalTriangles']) is int and frame['totalTriangles']>0
    sig=frame['signature'];assert sig['view']==a['view'] and sig['epoch']==a['epoch'] and vec(sig['rootMatrix'],a['placement']['frameM'])
    assert all(isinstance(sig[k],list) and len(sig[k])==16 and all(finite(v) for v in sig[k]) for k in ('cameraMatrix','projection','rootMatrix'))
    draws=frame['sourceDraws'];assert draws and len({d['uuid'] for d in draws})==len(draws)
    assert all(d['uuid'] in a['sourceGeometry']['meshIds'] and all(type(d[k]) is int and d[k]>0 for k in ('draws','calls','triangles')) and
               all(type(n) is int and n>0 for n in d['indexCounts']) for d in draws)
    assert frame['signature']['drawingBuffer']==a['canvas'] and frame['signature']['rect']==a['captureBounds']['canvas']
    return q
def check_initial(a,manifest):
    q=check_state(a);assert q=={'focusMm':3,'zoom':.8,'stageXmm':0,'stageYmm':0,'ipdMm':63,'aperture':'open','light':'bright','reticle':'mounted','revision':0}
    s=a['source'];assert s['programExecuted'] is False and s['exactRevisedProgramVerified'] is True and s['externalAssetsFetched'] is False
    assert s['parseCount']==1 and s['geometry']=={'meshes':170,'vertices':20440,'triangles':18708}
    assert s['wrapperSha256']==manifest[REVISED]['sha256'] and s['wrapperByteLength']==manifest[REVISED]['bytes']
    assert s['revisedScriptSha256']=='aa659c8f08a399f2eef6d757878459ff209053a314f469231119acaf19a97851'
    assert s['donorSha256']=='f523e79c6684b3ec8d826a0022e4ea9f98b6fb834fc98d7cf1f24b54ab7d7471' and s['workingGzipSha256']==ASSET_PINS[WORKING]
    p=a['placement'];assert p['ownerFileSha256']==OWNER_SHA and p['originalRefused'] is True and p['otherRowsChanged']==0 and p['savedLayoutChanged'] is False
    assert vec(p['candidateRowM'],[-9.8428,8.6414,.2245,.173,2.32338,1.434,.9])
    assert near(p['originalGapM'],.063,3e-8) and p['originalReach']['distanceM']>.6 and p['candidateReach']['distanceM']<=.6
    assert p['audit']['totalStations']==199 and p['audit']['tables']==14 and p['audit']['supportStands']==3 and p['audit']['lamps']==23
    assert p['base']['supported'] is True and p['padded']['supported'] is True and len(p['feet'])==4 and all(f['supported'] is True for f in p['feet'])
    assert p['capVertices']==44 and len(p['actualFootCapHits'])==20 and p['actualTable']['meshObjects']==13 and p['actualTable']['intersections']==0
    assert p['aisle']['samples']==1369 and p['aisle']['widthM']==.9 and p['aisle']['depthM']==.9 and p['physicalSupportVerified'] is False
def strict_crop(a,capture_geometry):
    # Existing full-viewport exact clipping geometry and true element hit
    # samples, from the current same actual renderer canvas audit.
    b=capture_geometry(a);assert b is not None,('Actual visible canvas bounds refused',a.get('captureBounds'))
    return b
def same_capture(a,b):
    return (a['state']==b['state'] and a['sourceGeometry']==b['sourceGeometry'] and a['identities']==b['identities'] and
      a['captureBounds']==b['captureBounds'] and a['lastFrame']['signature']==b['lastFrame']['signature'] and
      b['serial']>a['serial'] and b['lastFrame']['rafTime']>a['lastFrame']['rafTime'] and b['sameCanvas'] and b['sameContext'] and b['contextLost'] is False)
def pure_source_check(html,working,out):
    # Actual local/CI stock donor, signed source and exact real source
    # geometry projections; no WebGL or browser behavior claims. The
    # document stub supplies only table canvas texture construction.
    script=r"""
import assert from 'node:assert/strict';
import {readFileSync as fs} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {verifyStereoExhibit,loadVerifiedStereoDonor} from './public/equipment-prototypes/08-02/current/stereo-receiver-source.mjs';
import {createStereoReceiverRig} from './public/equipment-prototypes/08-02/current/stereo-receiver-rig.mjs';
import {createPlacement,readExactInputs} from './tests/browser-fixtures/12-01/placement.mjs';
import {makeCamera,currentSourceRay,projectedSourcePoint,hiddenIrisPoint} from './tests/browser-fixtures/12-01/native-mechanics.mjs';
const noop=()=>{},ctx=new Proxy({},{get:(_,p)=>p==='createLinearGradient'?()=>({addColorStop:noop}):p==='measureText'?s=>({width:s.length*10}):noop});
globalThis.document={createElement:()=>({getContext:()=>ctx,remove:noop})};
const source=await verifyStereoExhibit(fs(process.argv[2],'utf8'),new Uint8Array(fs(process.argv[3])));
let parses=0;const loader=new GLTFLoader();
const handle=await loadVerifiedStereoDonor(T,{parseAsync(...args){parses++;return loader.parseAsync(...args);} },source,{disposeModel:noop}),root=handle.root;
assert.equal(parses,1);assert.deepEqual(handle.geometry,{meshes:170,vertices:20440,triangles:18708});
assert.equal(source.programExecuted,false);
await assert.rejects(readExactInputs(path=>{const b=new Uint8Array(fs(path));if(path.endsWith('approved-furniture-layout.json'))b[0]^=1;return b;}),/Exact placement input changed/);
const sourceGeometry=new Set(),sourceMaterials=new Set(),disposal=new Map();
const track=x=>{if(!disposal.has(x)){disposal.set(x,0);x.addEventListener('dispose',()=>disposal.set(x,disposal.get(x)+1));}};
root.traverse(n=>{if(n.isMesh){sourceGeometry.add(n.geometry);sourceMaterials.add(n.material);track(n.geometry);track(n.material);}});
const placement=await createPlacement(f=>fs(f),root,source.proof),rig=createStereoReceiverRig(T,handle),scene=new T.Scene(),a=new T.Group();
root.traverse(n=>{if(n.isMesh)track(n.material);});
assert.equal(sourceGeometry.size,170);assert.equal(sourceMaterials.size,13);assert.equal(disposal.size,184);
a.matrixAutoUpdate=false;a.matrix.copy(placement.frame);a.add(root);scene.add(a,placement.tableModel.group);scene.updateMatrixWorld(true);
const owner=Symbol();assert(rig.acquire(owner).ok);
// The exact authenticated donor node has parent-local z=.043..., while
// its parent translates z by -.024999883... into the donor-root frame.
// Keep these distinct in the Node and browser position witnesses.
const reticle=root.getObjectByName('V12_TeachingCoupon');assert(reticle&&reticle.parent.name===T.PropertyBinding.sanitizeNodeName('12-01 · 1:1 placement'));
const originalParentLocal=[0,.0729999989271164,.0430000014603138],parentTranslation=[0,0,-.02499988302588463];
const mountedRootLocal=[0,.0729999989271164,.01800011843442917],parkedParentLocal=[-.04,.06920000235550117,.0430000014603138],parkedRootLocal=[-.04,.06920000235550117,.01800011843442917];
const equalMetric=(actual,expected)=>actual.length===3&&expected.length===3&&actual.every((v,i)=>Number.isFinite(v)&&Math.abs(v-expected[i])<=2e-8);
function reticlePose(){assert.equal(root.getObjectByName('V12_TeachingCoupon'),reticle);assert.deepEqual(reticle.parent.position.toArray(),parentTranslation);
 return {parentLocal:reticle.position.toArray(),rootLocal:reticle.getWorldPosition(new T.Vector3()).applyMatrix4(root.matrixWorld.clone().invert()).toArray()};}
const originalReticlePose=reticlePose();assert.deepEqual(originalReticlePose.parentLocal,originalParentLocal);assert(equalMetric(originalReticlePose.rootLocal,mountedRootLocal));
const c=placement.receipt;
assert.equal(c.audit.totalStations,199);assert.equal(c.audit.lamps,23);assert.equal(c.actualFootCapHits.length,20);assert(c.originalReach.distanceM>.6&&c.candidateReach.distanceM<=.6);
const controls=['coarse','fine','zoom','hip','lamp','spot-face','spot-barrel','eye-left','eye-right','marker'],projections=[];
function frame(w,h,key){return {placement,root,rig,owner,camera:makeCamera(placement,root,key,w,h),rect:[0,0,w,h]};}
function sample(stage){
 for(const [w,h] of [[700,550],[374,360]]){
  const observed={};
  for(const key of controls){
   const q=projectedSourcePoint(frame(w,h,key),key);
   if(stage==='parked'&&key==='marker'){assert.equal(q,null);continue;}
   assert(q&&q.horizontalM<=.6,key);observed[key]=q;
  }
  const iris=hiddenIrisPoint(frame(w,h,'iris'));assert(iris?.actualHiddenIris&&iris.irisDistanceM>iris.foregroundDistanceM+.000001&&Number.isInteger(iris.irisFace)&&Number.isInteger(iris.foregroundFace));
  assert.equal(projectedSourcePoint(frame(w,h,'iris'),'iris'),null);
  assert.equal(currentSourceRay(frame(w,h,'coarse'),-1,-1),null);
  projections.push({stage,width:w,height:h,sourceControls:Object.keys(observed).length,iris,observed});
 }
}
function settle(){for(let i=0;i<120&&!rig.report().settled;i++)assert(rig.advance(owner,.1).ok);assert(rig.report().settled);}
function operate(key,action,reverse=false){
 const f=frame(374,360,key),q=projectedSourcePoint(f,key);assert(q,key);
 const hit=currentSourceRay(f,q.x,q.y,reverse);assert.equal(hit.receipt.action,action);
 const r=rig.operate(owner,hit.receipt);assert(r.ok,r.reason);settle();
}
sample('default');
operate('coarse','coarse.up',true);operate('coarse','coarse.down');
operate('fine','fine.up',true);operate('fine','fine.down');
operate('zoom','zoom.next');operate('hip','zoom.next');operate('hip','zoom.prev',true);operate('zoom','zoom.prev',true);
operate('lamp','light');operate('spot-face','light');operate('spot-barrel','light');
operate('eye-left','ipd');operate('eye-right','ipd');operate('eye-left','ipd');
operate('marker','stage.marker');assert.equal(rig.report().state.stageXmm,-2);
assert(rig.panelCommand(owner,'stage.origin').ok);settle();
assert(!rig.transfer(owner,'park').ok);
for(let i=0;i<3;i++)operate('coarse','coarse.up',true);
assert(rig.transfer(owner,'park').ok);settle();
const parkedReticlePose=reticlePose();assert(equalMetric(parkedReticlePose.parentLocal,parkedParentLocal));assert(equalMetric(parkedReticlePose.rootLocal,parkedRootLocal));sample('parked');
assert(!rig.panelCommand(owner,'stage.right').ok);assert(rig.transfer(owner,'restore').ok);settle();
const restoredReticlePose=reticlePose();assert.deepEqual(restoredReticlePose.parentLocal,originalParentLocal);assert(equalMetric(restoredReticlePose.rootLocal,mountedRootLocal));
assert.equal(rig.report().state.reticle,'mounted');assert(rig.panelCommand(owner,'iris').ok);
assert.equal(rig.report().state.aperture,'stopped');
rig.dispose();placement.tableModel.dispose();root.removeFromParent();
for(const v of [...sourceGeometry,...sourceMaterials])v.dispose();
assert([...disposal.values()].every(n=>n===1));
console.log(JSON.stringify({pureStockSource:true,actualBrowserVerified:false,actualWebGLVerified:false,sourceGeometry:handle.geometry,
 placement:c,projections,reticlePoseEvidence:{original:originalReticlePose,parked:parkedReticlePose,restored:restoredReticlePose,parentTranslation},sourceGeometryDisposed:sourceGeometry.size,sourceMaterialsDisposed:sourceMaterials.size,spotCloneDisposed:1,everyOwnedResourceOnce:true,
 operationQualified:false,storageWrites:0}));
"""
    out.mkdir(parents=True,exist_ok=True)
    r=subprocess.run(['node','--input-type=module','-',str(html),str(working)],cwd=ROOT,input=script,text=True,capture_output=True,timeout=120)
    (out/'pure-stock-source.log').write_text(r.stdout+r.stderr)
    assert r.returncode==0,r.stderr
    report=json.loads(r.stdout.strip().splitlines()[-1]);assert report['pureStockSource'] is True and report['actualBrowserVerified'] is False
    save_json(out/'pure-stock-source.json',report)

CLOSURE_KEYS=('contextClosed','contextCloseObserved','browserClosed','browserDisconnectObserved','playwrightExited',
              'serverShutdown','serverSocketClosed','serverThreadStopped')
def diagnostics_clean(d):
    return (all(not d[k] for k in ('page','console','warnings','failed','blocked','storage')) and
            all(not r['credentialsPresent'] for r in d['requests']) and
            all(type(r['status']) is int and r['status']==200 for r in d['responses']) and
            all(r['allowed'] is True for r in d['server']))
def final_admission(exercised,failed,closure,cleanup_errors,diagnostics):
    return (exercised is True and failed is False and not cleanup_errors and set(closure)==set(CLOSURE_KEYS) and
            all(closure[k] is True for k in CLOSURE_KEYS) and diagnostics_clean(diagnostics))
def attempt_close(label,operation,closure,cleanup_errors):
    try:
        operation()
        closure[label]=True
    except BaseException as e:
        closure[label]=False
        cleanup_errors.append({'phase':label,'message':str(e),'traceback':traceback.format_exc()})
def final_self_test():
    d={k:[] for k in ('page','console','warnings','failed','blocked','storage','requests','responses','server')}
    closed={k:True for k in CLOSURE_KEYS}
    assert final_admission(True,False,closed,[],d)
    # Any actual late warning/error/write/server/network diagnostic fails,
    # even after the positive fixture close and an earlier clean receipt.
    for k in ('page','console','warnings','failed','blocked','storage'):
        late={**d,k:[{'late':True}]};assert not diagnostics_clean(late) and not final_admission(True,False,closed,[],late)
    for late in ({**d,'requests':[{'credentialsPresent':True}]},{**d,'responses':[{'status':404}]},{**d,'server':[{'allowed':False}]}):
        assert not final_admission(True,False,closed,[],late)
    for k in CLOSURE_KEYS:
        assert not final_admission(True,False,{**closed,k:False},[],d)
        assert not final_admission(True,False,{k2:v for k2,v in closed.items() if k2!=k},[],d)
    assert not final_admission(False,False,closed,[],d)
    assert not final_admission(True,True,closed,[],d)
    actual={};failures=[];seen=[]
    def fail():
        seen.append('failed');raise RuntimeError('induced close failure')
    attempt_close('contextClosed',fail,actual,failures)
    attempt_close('browserClosed',lambda:seen.append('still closed'),actual,failures)
    assert actual=={'contextClosed':False,'browserClosed':True} and seen==['failed','still closed'] and len(failures)==1
    assert not final_admission(True,False,closed,failures,d)
    print('Strict final diagnostics/cleanup pure regression PASS (not actual browser)')
def test_browser(args):
    out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
    records={'mode':args.mode,'origin':None,'verified':False,'capture':[],'actions':[]}
    errors=[];console_errors=[];console_warnings=[];requests=[];responses=[];failed_requests=[];blocked=[];actual_storage_events=[];server_rows=[]
    closure={k:False for k in CLOSURE_KEYS};cleanup_errors=[];exercised=False;failure=None
    server=None;browser=None;context=None;started=time.monotonic();deadline=started+args.stage_seconds
    viewport={'width':390,'height':844} if args.mode=='narrow' else {'width':1100,'height':800}
    def diagnostics():
        return {'page':errors,'console':console_errors,'warnings':console_warnings,'failed':failed_requests,'blocked':blocked,'storage':actual_storage_events,
                'requests':requests,'responses':responses,'server':server_rows}
    def remaining():return max(0,int((deadline-time.monotonic())*1000))
    def check_deadline():assert remaining()>0,'Bounded actual source fixture deadline'
    def save():
        records['elapsedSeconds']=time.monotonic()-started
        records['closure']=dict(closure);records['cleanupErrors']=cleanup_errors
        records['exercisedAllFixtureChecks']=exercised;records['diagnosticsClean']=diagnostics_clean(diagnostics())
        save_json(out/'result.json',records);save_json(out/'network.json',{'requests':requests,'responses':responses,'server':server_rows,'blocked':blocked,'failed':failed_requests})
        save_json(out/'errors.json',{'page':errors,'console':console_errors,'warnings':console_warnings,'actualStorageEvents':actual_storage_events,'cleanupErrors':cleanup_errors})
    save()
    try:
        from playwright.sync_api import sync_playwright
        dist=Path(args.dist);allowed,manifest=preflight(dist,out);records['sourceManifest']=manifest;save()
        pure_source_check(allowed[REVISED],allowed[WORKING],out)
        server=local_server(allowed,server_rows);origin=f'http://127.0.0.1:{server.server_port}';records['origin']=origin;url=origin+PATH
        cap,nonblank,capture_geometry=capture_functions();deadline=time.monotonic()+args.stage_seconds
        with sync_playwright() as p:
            try:
                browser=p.chromium.launch(executable_path=os.environ['CHROME_BIN'],headless=False,
                  args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size='+str(viewport['width'])+','+str(viewport['height'])])
                browser.on('disconnected',lambda _:closure.__setitem__('browserDisconnectObserved',True))
                context=browser.new_context(viewport=viewport,device_scale_factor=1,service_workers='block')
                context.on('close',lambda _:closure.__setitem__('contextCloseObserved',True))
                page=context.new_page();page.set_default_timeout(30000)
                cdp=context.new_cdp_session(page);cdp.send('DOMStorage.enable')
                for event in ('domStorageItemAdded','domStorageItemUpdated','domStorageItemRemoved','domStorageItemsCleared'):
                    cdp.on('DOMStorage.'+event,lambda e,n=event:actual_storage_events.append({'name':n,'event':e}))
                page.on('pageerror',lambda e:errors.append(str(e)))
                def console(m):
                    if m.type=='error':console_errors.append({'text':m.text,'location':m.location})
                    if m.type=='warning':console_warnings.append({'text':m.text,'location':m.location})
                page.on('console',console)
                page.on('request',lambda r:requests.append({'url':r.url,'method':r.method,'credentialsPresent':any(k.lower() in ('cookie','authorization') for k in r.headers)}))
                page.on('response',lambda r:responses.append({'url':r.url,'status':r.status}))
                page.on('requestfailed',lambda r:failed_requests.append({'url':r.url,'failure':r.failure}))
                def route(r):
                    q=r.request;t=urlsplit(q.url)
                    if q.method!='GET' or f'{t.scheme}://{t.netloc}'!=origin or t.path not in allowed or t.query or t.fragment:
                        blocked.append({'url':q.url,'method':q.method});r.abort();return
                    r.continue_()
                page.route('**/*',route)
                # Pass-through observation, no replacement fake Storage behavior.
                page.add_init_script("""(()=>{const calls=[];Object.defineProperty(window,'qaStorageCalls',{value:()=>calls.slice()});for(const name of ['setItem','removeItem','clear']){const stock=Storage.prototype[name];Object.defineProperty(Storage.prototype,name,{configurable:true,writable:true,value:function(...args){calls.push({name,key:typeof args[0]==='string'?args[0]:null});return Reflect.apply(stock,this,args);}});}})();""")
                def audit():return page.evaluate('()=>window.v12QA?.audit()??null')
                def clean(allow_loss=False):
                    check_deadline()
                    assert diagnostics_clean(diagnostics()),diagnostics()
                    assert context.cookies()==[]
                    a=audit();assert a is not None and a['raw'] is None and a['storageKeys']==[] and a['sessionKeys']==[]
                    assert page.evaluate('qaStorageCalls()')==[]
                    locked=page.evaluate('async()=>await navigator.locks.query()');assert locked['held']==[] and locked['pending']==[]
                    assert page.evaluate('async()=>await indexedDB.databases()')==[]
                    assert allow_loss or (a['fatal'] is None and not a['losses'] and a['contextLost'] is False),a
                    return a
                def wait_current(after=0,revision=None,settled=True):
                    cap_time=min(deadline,time.monotonic()+60)
                    while time.monotonic()<cap_time:
                        check_deadline()
                        a=page.evaluate("""()=>{const q=window.v12QA?.audit();if(!q)return null;return {fatal:q.fatal,inert:q.inert,ready:q.ready,sourceCurrent:q.sourceCurrent,settled:q.settled,state:q.state,serial:q.serial,lastFrame:q.lastFrame&&{state:q.lastFrame.state,serial:q.lastFrame.serial,signature:q.lastFrame.signature,sourceCount:q.lastFrame.sourceDraws.length},rect:q.captureBounds?.canvas,contextLost:q.contextLost};}""")
                        if a:
                            assert not a['fatal'] and not a['inert'] and not a['contextLost'],a
                            f=a['lastFrame']
                            if a['ready'] and a['sourceCurrent'] and f and f['sourceCount']>0 and a['serial']>=after+2 and (not settled or a['settled']) and (revision is None or a['state']['revision']==revision) and f['state']==a['state'] and f['signature']['rect']==a['rect']:
                                q=clean();check_state(q);return q
                        time.sleep(.075)
                    raise AssertionError('No current actual rendered source frame: '+str(a))
                def scroll_canvas():
                    before=audit()['serial'];page.locator('#stage canvas').scroll_into_view_if_needed(timeout=min(15000,remaining()))
                    return wait_current(before)
                def view(key):
                    prior=audit()['serial'];page.locator(exact_data_selector('view',key)).click(timeout=min(20000,remaining()))
                    a=scroll_canvas();assert a['view']==key and a['serial']>=prior+2
                    return a
                def capture(label):
                    a=scroll_canvas();b=strict_crop(a,capture_geometry)
                    start=time.monotonic();data=page.screenshot(path=str(out/(label+'.png')),timeout=min(30000,remaining()))
                    current=wait_current(a['serial'],a['state']['revision']);b2=strict_crop(current,capture_geometry)
                    assert same_capture(a,current) and b==b2
                    pixels=cap(data,a['viewport'],b['points']);assert nonblank(pixels),pixels
                    records['capture'].append({'label':label,'pngSha256':digest(data),'seconds':time.monotonic()-start,'pixelEvidence':pixels,
                     'before':{'serial':a['serial'],'signature':a['lastFrame']['signature'],'state':a['state']},'afterSerial':current['serial'],
                     'sourceDraws':a['lastFrame']['sourceDraws']})
                    save();return a
                def last_event(a,kind):
                    xs=[q for q in a['events'] if q['kind']==kind];assert xs,kind
                    return xs[-1]
                def physical(key,action,changed,value,reverse=False,shot=None):
                    a=view(key);q=page.evaluate('key=>v12QA.project(key)',key);assert q and q['horizontalM']<=.6,q
                    assert page.evaluate('p=>document.elementFromPoint(p.x,p.y)===document.querySelector("#stage canvas")',q)
                    before=a['state']['revision']
                    if reverse:page.keyboard.down('Shift')
                    try:page.mouse.click(q['x'],q['y'])
                    finally:
                        if reverse:page.keyboard.up('Shift')
                    b=wait_current(a['serial'],before+1);ev=last_event(b,'physical')
                    assert ev['trusted'] is True and ev['before']==before and ev['after']==before+1 and ev['action']==action and ev['result']['ok'] is True
                    assert ev['result']['source']=='actual-scoped-source-ray' and ev['control']==q['control'] and ev['mesh']==q['mesh'] and ev['face']==q['face'] and ev['horizontalM']<=.6
                    assert b['lastFrame']['rafTime']>a['lastFrame']['rafTime']
                    assert b['state'][changed]==value and a['state'][changed]!=value,(key,a['state'],b['state'])
                    # Actual before/after original landmark transforms and source
                    # mesh draw witness, not only label or synthetic value.
                    if changed=='focusMm':assert near(b['parts']['V12_FocusCarriage']['position'][1]-a['parts']['V12_FocusCarriage']['position'][1],(value-a['state'][changed])/1000)
                    if changed=='zoom':assert b['parts']['V12_ZoomWheel']['quaternion']!=a['parts']['V12_ZoomWheel']['quaternion']
                    if changed=='light':assert b['parts']['V12_VirtualSpotFace']['emissiveIntensity']!=a['parts']['V12_VirtualSpotFace']['emissiveIntensity']
                    if changed=='ipdMm':assert near(abs(b['parts']['V12_Eyepiece_L']['position'][0]),value/2000)
                    if changed=='stageXmm':
                        assert near(b['parts']['V12_TeachingCoupon']['position'][0]-a['parts']['V12_TeachingCoupon']['position'][0],(value-a['state'][changed])/1000)
                    assert any(d['mesh']==ev['mesh'] for d in a['lastFrame']['sourceDraws'])
                    assert any(d['mesh']==ev['mesh'] for d in b['lastFrame']['sourceDraws'])
                    records['actions'].append({'kind':'actual-source-pointer','event':ev,'before':a['state'],'after':b['state'],'beforeParts':a['parts'],'afterParts':b['parts']})
                    if shot:capture(shot)
                    return b
                def panel(action,field=None,value=None,ok=True,reason=None,keyboard=False,kind='panel'):
                    button=page.locator(exact_data_selector('transfer' if kind=='reticle-transfer' else 'panel',action))
                    if keyboard:
                        button.evaluate('(e)=>e.focus({preventScroll:true})');assert button.evaluate('e=>document.activeElement===e')
                    else:button.scroll_into_view_if_needed(timeout=min(15000,remaining()))
                    a=wait_current(audit()['serial']);before=a['state']['revision']
                    if keyboard:
                        assert button.evaluate('e=>document.activeElement===e')
                        page.keyboard.press('Enter')
                    else:button.click(timeout=min(20000,remaining()))
                    b=wait_current(a['serial'],before+int(ok));ev=last_event(b,kind)
                    assert ev['trusted'] is True and ev['action']==action and ev['before']==before and ev['result']['ok'] is ok
                    if reason:assert ev['result']['reason']==reason,(ev,reason)
                    if field is not None:assert b['state'][field]==value,(field,b['state'],value)
                    if not ok:assert b['state']==a['state']
                    records['actions'].append({'kind':kind,'event':ev,'before':a['state'],'after':b['state'],'beforeParts':a['parts'],'afterParts':b['parts']})
                    return a,b
                try:
                    page.goto(url,wait_until='domcontentloaded',timeout=min(60000,remaining()))
                    a=wait_current();check_initial(a,manifest);records['initial']=a
                    capture('01-source-default')
                    if args.mode=='loss':
                        a=view('coarse');q=page.evaluate('v12QA.project("coarse")');assert q
                        page.mouse.move(q['x'],q['y']);page.mouse.down()
                        held=audit();assert held['pending']['control']=='V12_CoarseFocus'
                        actual=page.evaluate("""()=>{const c=document.querySelector('#stage canvas'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');if(!ext)return {available:false};ext.loseContext();return {available:true,actualLost:gl.isContextLost()};}""")
                        assert actual=={'available':True,'actualLost':True},actual
                        # Actual real browser pointerup, not an injected source event.
                        page.mouse.up()
                        until=min(deadline,time.monotonic()+30)
                        while time.monotonic()<until:
                            a=audit()
                            if a['losses'] and a['inert']:break
                            time.sleep(.075)
                        assert len(a['losses'])==1 and a['losses'][0]['trusted'] is True and a['losses'][0]['actualLost'] is True and a['contextLost'] is True and a['inert'] is True
                        assert a['state']==held['state'] and a['pending'] is None and not any(e['kind']=='physical' for e in a['events'])
                        assert a['sourceClaimed'] is False and a['canvasCount']==1
                        records['loss']=a;clean(allow_loss=True)
                    else:
                        panel('park',ok=False,reason='requires-settled-service-focus-and-grid-origin',kind='reticle-transfer')
                        physical('coarse','coarse.up','focusMm',5,True,'02-coarse-real')
                        physical('coarse','coarse.down','focusMm',3)
                        physical('fine','fine.up','focusMm',3.5,True)
                        physical('fine','fine.down','focusMm',3)
                        physical('zoom','zoom.next','zoom',1.6,shot='03-zoom-real')
                        physical('hip','zoom.next','zoom',3.2)
                        physical('hip','zoom.prev','zoom',1.6,True)
                        physical('zoom','zoom.prev','zoom',.8,True)
                        physical('lamp','light','light','dim')
                        physical('spot-face','light','light','off')
                        physical('spot-barrel','light','light','bright')
                        physical('eye-left','ipd','ipdMm',75)
                        physical('eye-right','ipd','ipdMm',51)
                        physical('eye-left','ipd','ipdMm',63)
                        physical('marker','stage.marker','stageXmm',-2,shot='04-grid-real')
                        assert audit()['state']['stageYmm']==1.5
                        panel('stage.right','stageXmm',-1);panel('stage.left','stageXmm',-2)
                        a,b=panel('stage.away','stageYmm',2.5)
                        assert near(b['parts']['V12_TeachingCoupon']['position'][2]-a['parts']['V12_TeachingCoupon']['position'][2],-.001)
                        panel('stage.near','stageYmm',1.5);panel('stage.origin','stageXmm',0)
                        assert audit()['state']['stageYmm']==0
                        # Actual original hidden iris projection and real primary
                        # click on its foreground obstruction; no fabricated grip.
                        a=view('iris');hidden=page.evaluate('v12QA.hiddenIris()');assert hidden and hidden['actualHiddenIris'] is True
                        assert hidden['irisMesh'].startswith('V12_Iris') and type(hidden['irisFace']) is int and type(hidden['foregroundFace']) is int
                        assert hidden['irisDistanceM']>hidden['foregroundDistanceM']+.000001
                        assert page.evaluate('v12QA.project("iris")') is None
                        page.mouse.click(hidden['x'],hidden['y']);b=wait_current(a['serial'],a['state']['revision'])
                        assert b['state']==a['state'] and last_event(b,'pointer-refused')['reason']=='no-current-visible-source-control'
                        records['hiddenIris']=hidden
                        a,b=panel('iris','aperture','stopped',keyboard=True)
                        assert a['parts']['V12_IrisWheel']['quaternion']!=b['parts']['V12_IrisWheel']['quaternion']
                        panel('iris','aperture','open',keyboard=True)
                        for v in (5,7,9):physical('coarse','coarse.up','focusMm',v,True)
                        panel('stage.right','stageXmm',1)
                        panel('park',ok=False,reason='requires-settled-service-focus-and-grid-origin',kind='reticle-transfer')
                        panel('stage.origin','stageXmm',0)
                        view('marker');before=capture('05-service-mounted')
                        # Actual trusted keyboard activation with the existing
                        # visible control focused without moving the current viewport.
                        # The browser action is real; focus placement itself is explicit.
                        a,b=panel('park','reticle','parked',keyboard=True,kind='reticle-transfer')
                        motion=[x for x in b['motions'] if x['state']['revision']==b['state']['revision'] and x['state']['reticle']=='moving']
                        assert len(motion)>=2 and all(0<x['dt']<=.25 and x['sourceReticleDraws']>0 for x in motion) and all(b['rafTime']>a['rafTime'] and b['serial']>a['serial'] for a,b in zip(motion,motion[1:]))
                        assert any(x['canvasVisibleFraction']>=.99 and x['canvasCenterHit'] is True and
                                   abs(x['reticleLocal'][0]-a['parts']['V12_TeachingCoupon']['position'][0])>1e-5 and
                                   abs(x['reticleLocal'][0]-b['parts']['V12_TeachingCoupon']['position'][0])>1e-5 for x in motion)
                        # Object3D.position is parent-local, not donor-root-local.
                        assert vec(b['parts']['V12_TeachingCoupon']['position'],[-.04,.06920000235550117,.0430000014603138])
                        parked_capture=capture('06-original-reticle-parked')
                        assert parked_capture['lastFrame']['signature']['cameraMatrix']==before['lastFrame']['signature']['cameraMatrix']
                        assert parked_capture['lastFrame']['signature']['projection']==before['lastFrame']['signature']['projection']
                        panel('stage.right',ok=False,reason='original-grid-not-on-stage')
                        parked_view=scroll_canvas();assert parked_view['view']=='marker' and page.evaluate('v12QA.project("marker")') is None
                        a,b=panel('restore','reticle','mounted',keyboard=True,kind='reticle-transfer')
                        assert vec(b['parts']['V12_TeachingCoupon']['position'],before['parts']['V12_TeachingCoupon']['position'])
                        restore_motion=[x for x in b['motions'] if x['state']['revision']==b['state']['revision'] and x['state']['reticle']=='moving']
                        assert len(restore_motion)>=2 and all(b['rafTime']>a['rafTime'] and b['serial']>a['serial'] for a,b in zip(restore_motion,restore_motion[1:])) and any(x['canvasVisibleFraction']>=.99 and x['canvasCenterHit'] is True and x['sourceReticleDraws']>0 for x in restore_motion)
                        restored_capture=capture('07-original-reticle-restored')
                        assert restored_capture['lastFrame']['signature']['cameraMatrix']==before['lastFrame']['signature']['cameraMatrix']
                        assert restored_capture['lastFrame']['signature']['projection']==before['lastFrame']['signature']['projection']
                        for i in range(1,8):panel('stage.right','stageXmm',i)
                        panel('stage.right',ok=False,reason='source-travel-limit');panel('stage.origin','stageXmm',0)
                        # A genuine captured driver press, then actual trusted
                        # keyboard view activation. Stale release must not act.
                        a=view('coarse');q=page.evaluate('v12QA.project("coarse")');assert q
                        page.mouse.move(q['x'],q['y']);page.mouse.down()
                        assert audit()['pending']['control']=='V12_CoarseFocus'
                        page.locator('[data-view=zoom]').focus();page.keyboard.press('Enter')
                        page.mouse.up();b=wait_current(a['serial'],a['state']['revision'])
                        assert b['state']==a['state'] and b['pending'] is None and b['view']=='zoom'
                        assert last_event(b,'pointer-cancel')['reason']=='view-change' or last_event(b,'pointer-cancel')['reason'] in ('window-blur','lost-capture','canvas-resize')
                        record=last_event(b,'pointer-cancel');records['stalePointer']=record
                        view('overview');capture('08-source-final')
                        final=clean();records['final']=final
                        assert final['state']['reticle']=='mounted' and final['state']['stageXmm']==0 and final['state']['stageYmm']==0
                        assert final['identities']['sameMeshes'] and final['identities']['reticleSame']
                        if args.mode=='narrow':
                            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    assert digest((ROOT/OWNER).read_bytes())==OWNER_SHA
                    page.locator('[data-close]').click(timeout=min(15000,remaining()))
                    closed=clean(allow_loss=args.mode=='loss');receipt=closed['cleanup']
                    assert closed['disposed'] is True and closed['inert'] is True and closed['sourceRootCount']==0 and closed['canvasCount']==0
                    assert receipt['trusted'] is True and receipt['rootDetached'] is True and receipt['canvasDetached'] is True and receipt['sourceClaimed'] is False and receipt['errors']==[]
                    resources=receipt['resources'];assert len({q['uuid'] for q in resources})==len(resources) and all(q['count']==1 for q in resources)
                    assert sum(q['kind']=='source-geometry' for q in resources)==170 and sum(q['kind']=='source-material' for q in resources)==13 and sum(q['kind']=='owned-spot-clone' for q in resources)==1
                    records['cleanup']=receipt;exercised=True
                except Exception:
                    records['failure']=traceback.format_exc()
                    try:records['failureAudit']=audit()
                    except Exception as e:records['failureAuditError']=str(e)
                    # Partial failure capture, never a successful fixture receipt.
                    try:page.screenshot(path=str(out/'failure.png'),timeout=10000)
                    except Exception as e:records['failureScreenshotError']=str(e)
                    raise
            finally:
                # Every independent closure attempted even after a prior
                # test/setup/cleanup failure. Keep actual listeners active
                # until these methods complete; no successful flag yet.
                if context is not None:attempt_close('contextClosed',context.close,closure,cleanup_errors)
                if browser is not None:
                    def close_browser():
                        browser.close()
                        assert not browser.is_connected(),'Browser remained connected after actual close'
                    attempt_close('browserClosed',close_browser,closure,cleanup_errors)
                save()
        closure['playwrightExited']=True
    except BaseException as e:
        failure=e;records.setdefault('failure',traceback.format_exc())
    finally:
        if server is not None:
            attempt_close('serverShutdown',server.shutdown,closure,cleanup_errors)
            attempt_close('serverSocketClosed',server.server_close,closure,cleanup_errors)
            def stop_thread():
                server.qa_thread.join(timeout=5)
                assert not server.qa_thread.is_alive(),'Loopback server thread still active'
            attempt_close('serverThreadStopped',stop_thread,closure,cleanup_errors)
        # Final actual late diagnostics AFTER context/browser/Playwright
        # and server closure, not before. No warnings/errors filtered.
        records['verified']=final_admission(exercised,failure is not None,closure,cleanup_errors,diagnostics())
        if not records['verified'] and failure is None:
            records['failure']='Actual late diagnostics or clean closure refused terminal verification.'
        save()
    if failure is not None:raise failure
    assert records['verified'] is True,(records['failure'],closure,cleanup_errors,diagnostics())
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--dist',default=str(ROOT/'dist'))
    p.add_argument('--artifacts')
    p.add_argument('--self-test',action='store_true')
    p.add_argument('--mode',choices=('desktop','narrow','loss'))
    p.add_argument('--pure-source',nargs=2,metavar=('HTML','GZIP'))
    p.add_argument('--stage-seconds',type=int,choices=(300,),default=300)
    args=p.parse_args()
    if args.self_test:
        final_self_test();selector_self_test()
    else:
        if not args.artifacts:p.error('--artifacts required')
        if args.pure_source:pure_source_check(*map(Path,args.pure_source),Path(args.artifacts))
        else:
            if not args.mode:p.error('--mode required for actual browser')
            test_browser(args)
