"""Isolated actual headful IWER 2.9 virtual read-only source XR evidence.
No actual run until separately authorized. No headset, hand, complete scene or
physical clearance claim. Only real emulator source/pose/button public API.
"""
import argparse,copy,hashlib,importlib.util,io,json,math,os,time,traceback,threading,tempfile
from collections import Counter
from functools import partial
from http.client import HTTPConnection
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import sync_playwright
spec=importlib.util.spec_from_file_location('desktop_reference',Path(__file__).with_name('test-palace-virtual-reference.py'))
desktop=importlib.util.module_from_spec(spec);spec.loader.exec_module(desktop)
KEY=desktop.KEY;BENCH=desktop.BENCH;ROW=desktop.ROW;SOURCE=desktop.SOURCE
BASE=desktop.BASE;QUERY='?route=bond&stop=4&graphics=fast&wedgePlacement=installed&wedgeQA=1&wedgeXRQA=1&wedgeVirtualReferenceXRQA=1'
VIEW={'width':1600,'height':1200};BUFFER=[1600,1200];VPS=[[0,0,800,1200],[800,0,800,1200]]
TAG_SHA='97b4b015dd628b1bec547273a6460a790f7d1474c027949ea91b4c37e48bb573'
TAG_REL=(-.12700000405311584,.3569999933242798,-.10700000077486038)
PROFILE='meta-quest-touch-plus';EDGE_SECONDS=30.;SETTLE_MS=250
INIT=desktop.INIT.replace('[data-wedge-virtual-reference-audit]','[data-wedge-virtual-reference-xr-audit]').replace('wedgeVirtualReferenceAudit','wedgeVirtualReferenceXrAudit')
# One actual browser round trip per current XR observation. The existing
# genuine Web Locks query resolves, then the existing passive raw/frame
# observer reads in the same continuation. This is not a storage transaction
# or proof of ownership after the sample; no event, rendering or lock change.
XR_READ="""async ([full,k])=>{const started=performance.now(),origin=performance.timeOrigin;
 const queried=await navigator.locks.query(),queryReturned=performance.now();
 const actualLease=queried.held.filter(x=>x.name===k),sample=qaVirtualXRRead(full),sampleReturned=performance.now();
 return {...sample,actualLease,leaseObservation:{started,queryReturned,sampleReturned,timeOrigin:origin}};}"""

def finite(x):return type(x) in (int,float) and math.isfinite(x)
def arr(x,n):return isinstance(x,list) and len(x)==n and all(finite(v) for v in x)
def near(a,b,t=1e-5):return isinstance(b,list) and arr(a,len(b)) and all(finite(y) and abs(x-y)<=t for x,y in zip(a,b))
def same(a,b):
    if type(a) is not type(b):return False
    if isinstance(a,dict):return a.keys()==b.keys() and all(same(a[k],b[k]) for k in a)
    if isinstance(a,list):return len(a)==len(b) and all(same(x,y) for x,y in zip(a,b))
    return a==b
def literal(raw):
    def pairs(items):
      out={}
      for k,v in items:
        if k in out:raise ValueError('duplicate raw JSON key')
        out[k]=v
      return out
    return json.loads(raw,object_pairs_hook=pairs,parse_constant=lambda x:(_ for _ in ()).throw(ValueError(x)))
def mul(a,b):return [sum(a[4*k+i]*b[4*j+k] for k in range(4)) for j in range(4) for i in range(4)]
def apply(a,p):return [sum(a[4*k+i]*p[k] for k in range(4)) for i in range(4)]
def invert(m):
    v=[[m[4*j+i] for j in range(4)]+[float(i==j) for j in range(4)] for i in range(4)]
    for i in range(4):
      j=max(range(i,4),key=lambda j:abs(v[j][i]));v[i],v[j]=v[j],v[i];p=v[i][i]
      if not finite(p) or abs(p)<1e-12:raise ValueError('singular')
      v[i]=[a/p for a in v[i]]
      for j in range(4):
        if j!=i:
          p=v[j][i];v[j]=[a-p*b for a,b in zip(v[j],v[i])]
    return [v[i][j+4] for j in range(4) for i in range(4)]
def normalize(v):
    length=math.hypot(*v)
    if not .0<length:raise ValueError('zero ray')
    return [x/length for x in v]
def tag_model():
    x,z,_,_,yaw,_,floor=ROW;c,s=math.cos(yaw),math.sin(yaw);a,b,d=TAG_REL
    return [c,0,-s,0,0,1,0,0,s,0,c,0,x+c*a+s*d,floor+b,z-s*a+c*d,1]
def target(model,x,y):return apply(model,[(x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0,1])[:3]
def clip_inside(model,point,world,projection):
    c=apply(projection,apply(invert(world),apply(model,[*point,1])))
    return c[3]>0 and all(finite(v) and abs(v)<c[3] for v in c[:3])
def source_row(q,raw):
    try:
      d=q['custody'];v=q['pose'];r=literal(raw)
      return q['ready'] is True and v['visible'] is True and v['readonly'] is False and d['modelSha256']==SOURCE and d['mode']=='coupon' and d['placement']['mode']=='installed-owner' and d['placement']['tableId']=='custom:25' and d['placement']['row']==ROW and r['schema']=='bts.ks4523d.station.v1' and same(r['activeRun'],d['couponSession']) and type(r['activeRun']['revision']) is int and r['activeRun']['revision']==1 and len(r['activeRun']['operations'])==1 and type(r['programBank']['revision']) is int and r['programBank']['revision']==1 and type(d['program']['memory']['count']) is int and d['program']['memory']['count']==1
    except (KeyError,TypeError,ValueError):return False
def coherent_lease_observation(s):
    try:
      t=s['leaseObservation'];h=s['observationHost'];held=s['actualLease']
      return isinstance(held,list) and all(finite(x) for x in (h['issued'],h['returned'],t['started'],t['queryReturned'],t['sampleReturned'],t['timeOrigin'],s['browserNow'],s['timeOrigin'])) and h['issued']<=h['returned'] and t['started']<=t['queryReturned']<=s['browserNow']<=t['sampleReturned'] and t['timeOrigin']==s['timeOrigin']
    except (KeyError,TypeError,ValueError):return False
def xr_mirror_visible(s):
    # The existing Palace route intentionally hides the desktop strip in XR;
    # IWER reparents the real renderer out of the old desktop selector.
    # Geometric viewport inclusion only, not rendered or headset pixels.
    try:
      r=s['renderer']['mirrorRect'];v=s['view'];q=r['rect']
      if s['visible'] is not False or s['rect'] is not None or s['same'] is not False:return False
      if v!=BUFFER or r['display']=='none' or r['visibility']!='visible' or not arr(q,4) or q[2:]!=BUFFER:return False
      x,y,w,h=q;visibleW=max(0,min(v[0],x+w)-max(0,x));visibleH=max(0,min(v[1],y+h)-max(0,y))
      return visibleW*visibleH>=.99*w*h
    except (KeyError,TypeError,ValueError,IndexError):return False
def installed_source_audit(a,raw):
    return source_row(a,raw) and same(a['custody']['placement']['row'],ROW)
def xr_current_source_visible(s):
    # WedgeAudit is *desktop-only*, and stale throughout XR. The actual
    # current projected XR audit is wedgeXrAudit, sampled naturally.
    try:return xr_mirror_visible(s) and installed_source_audit(s['xrAudit'],s['raw'])
    except (KeyError,TypeError,ValueError):return False
def xr_scope_current(q):
    try:
      c=q['scope']
      return q['scopeReady'] is True and q['armObserved'] is True and q['sameRendererContext'] is True and c['phase']=='armed' and c['armed'] is True and c['rawSourceCurrent'] is True and c['stereoCurrent'] is True and all(x['nonphysical'] is True and all(x[k] is False for k in ('clearanceCurrent','completeScene','renderedVisibilityVerified','inputAuthority','operationQualified','physicalHeadsetVerified','handTrackingVerified')) for x in (q,c))
    except (KeyError,TypeError,ValueError):return False
def xr_active_plane(q):
    # Geometry/material/matrix fields are emitted by the actual private
    # presentation state only when fixedCurrent() verifies its live grant.
    # Texture version may legitimately change while content becomes ready.
    try:
      p=q['panelState'];o=q['observation']
      if not xr_scope_current(q) or q['privateEpochAvailable'] is not False or p['mode']!='virtual' or p['visible'] is not True or p['nonphysical'] is not True or not all(p[k] is False for k in ('clearanceCurrent','inputAuthority','operationQualified')) or not near(p['matrixWorld'],desktop.matrix(ROW,True),1e-9):return None
      if not all(type(p[k]) is int and p[k]>0 for k in ('nodeId','geometryId','materialId','textureId','textureVersion')):return None
      if o is None:
        # Immediately after actual successful source select; subsequent
        # content readiness and actual two-eye draws remain independent gates.
        if q['pane'] is not None or type(q['paneDraws']) is not int or q['paneDraws']!=0:return None
      elif o['kind']!='virtual-reference-presentation' or o['panelIdentityCurrent'] is not True or o['nonphysical'] is not True or not all(o[k] is False for k in ('geometryValid','clearanceCurrent','completeScene','renderedVisibilityVerified','inputAuthority','operationQualified')) or type(o['valid']) is not bool or o['contentReady'] is not o['valid'] or o['reason']!=('virtual-content-ready' if o['valid'] else 'virtual-content-pending'):return None
      return {k:p[k] for k in ('nodeId','geometryId','materialId','textureId','matrixWorld')}
    except (KeyError,TypeError,ValueError):return None
def xr_closed_plane(q,identity):
    try:
      p=q['closedPanel']
      return identity is not None and q['panelState'] is None and p['mode']=='static-closed' and p['visible'] is False and p['nonphysical'] is True and all(p[k] is False for k in ('clearanceCurrent','inputAuthority','operationQualified')) and all(type(p[k]) is int and p[k]==identity[k] for k in ('nodeId','textureId'))
    except (KeyError,TypeError,ValueError):return False
def xr_fresh_raw(previous,current):
    try:
      z,off=literal(previous),literal(current);a,b=z['activeRun'],off['activeRun']
      return z['schema']==off['schema']=='bts.ks4523d.station.v1' and same(off['programBank'],z['programBank']) and all(same(b[k],a[k]) for k in ('padMap','operations','orientationWitnesses','programWitnesses')) and b['setup']['power'] is False and a['setup']['power'] is True and b['sampleId']==a['sampleId'] and type(b['revision']) is int and b['revision']==1 and same(b['events'][:-1],a['events']) and b['events'][-1]['action']=='power'
    except (KeyError,TypeError,ValueError,IndexError):return False
def xr_phase_status(s,prior,held,last,identity):
    # A phase change can precede the *next* existing 1s XR audit publication.
    # Only a proven preceding typed literal/phase may wait; never treat the
    # desktop audit or a previous phase's audit as a positive current result.
    try:
      lease=prior['lease']
      if not isinstance(lease,list) or len(lease)!=1 or lease[0]['name']!=KEY or lease[0]['mode']!='exclusive' or not isinstance(lease[0]['clientId'],str) or not lease[0]['clientId']:return 'invalid',identity
      if not xr_mirror_visible(s) or not installed_source_audit(prior['audit'],prior['raw']) or not same(held,lease):return 'invalid',identity
      q=s['qa'];phase=q['phase'];a=s['xrAudit'];raw=s['raw'];before=last['phase'];previous=last['raw'];seed=prior['raw']
      if phase not in {None:('setup',),'setup':('setup','armed'),'armed':('armed','active'),'active':('active','closed'),'closed':('closed','complete'),'complete':('complete',)}.get(before,()):return 'invalid',identity
      if phase in ('setup','armed'):
        if phase=='armed' and not xr_scope_current(q):return 'invalid',identity
        return ('ready' if raw==seed and installed_source_audit(a,raw) else 'invalid'),identity
      if phase=='active':
        current=xr_active_plane(q)
        if raw!=seed or previous!=seed or not current or identity is not None and not same(identity,current):return 'invalid',identity
        if a is None:return 'ready',current
        if before=='armed' and installed_source_audit(a,seed):return 'pending',current
        return 'invalid',identity
      if phase=='closed':
        if raw!=seed or previous!=seed or not xr_scope_current(q) or q['privateEpochAvailable'] is not True or not xr_closed_plane(q,identity):return 'invalid',identity
        if installed_source_audit(a,raw):return 'ready',identity
        if before=='active' and a is None:return 'pending',identity
        return 'invalid',identity
      if phase=='complete':
        e=q['edges'][-1]
        if q['sameRendererContext'] is not True or q['privateEpochAvailable'] is not False or not xr_closed_plane(q,identity) or e['kind']!='fresh-power' or e['phase']!='select' or e['dispatcherHandled'] is not True or not xr_fresh_raw(seed,raw):return 'invalid',identity
        if before=='complete' and raw!=previous:return 'invalid',identity
        if installed_source_audit(a,raw):return 'ready',identity
        if before=='closed' and previous==seed and installed_source_audit(a,seed):return 'pending',identity
      return 'invalid',identity
    except (KeyError,TypeError,ValueError,IndexError):return 'invalid',identity
def stereo_frame(f,raw,url):
    try:
      return type(f['serial']) is int and f['serial']>0 and finite(f['time']) and f['framebuffer']==f['drawingBuffer']==f['framebufferAfter']==BUFFER and f['viewChanged'] is False and f['sameCanvasContext'] is True and f['originalStageSelectorAbsent'] is True and f['stereo'] is True and f['sessionVisible'] is True and f['contextLost'] is False and f['raw']==raw and f['url']==url and arr(f['viewer'],16) and len(f['views'])==2 and all(v['eye']==name and v['viewport']==vp and all(type(x) is int for x in v['viewport']) and arr(v['projection'],16) and arr(v['transform'],16) for v,name,vp in zip(f['views'],('left','right'),VPS)) and f['views'][0]['transform']!=f['views'][1]['transform'] and arr(f['app']['rigWorld'],16)
    except (KeyError,TypeError,ValueError):return False
def actual_draw_frame(f,kind,raw,url):
    """Independently associate both actual GL draws with the same natural
    XRFrame, actual source texture and app's nonauthorizing receipt."""
    try:
      if kind not in ('tag','pane') or not stereo_frame(f,raw,url):return None
      app=f['app'];d=app[kind]
      if not isinstance(d,dict) or d['naturalTime']!=f['time'] or d['buffer']!=BUFFER or d['sourceDrawObserved'] is not True or d['stereoOnly'] is not True or d['nonphysical'] is not True or not all(d[k] is False for k in ('clearanceCurrent','completeScene','renderedVisibilityVerified','inputAuthority','operationQualified','physicalHeadsetVerified','handTrackingVerified')):return None
      if not all(type(d[k]) is int and d[k]>0 for k in ('frameId','nodeId','geometryId','materialId','textureId','textureVersion')) or len(d['eyes'])!=2:return None
      model=tag_model() if kind=='tag' else desktop.matrix(ROW,True)
      if not near(d['matrixWorld'],model,1e-5 if kind=='tag' else 1e-9):return None
      if kind=='tag':
        if app['phase']!='armed' or d['texturePixels']!=[1024,324] or not source_row(f['audit'],raw):return None
        if d['printUV']!=[.3,.6] or not arr(d['sourceEnclosureMatrixWorld'],16):return None
        point=apply(d['sourceEnclosureMatrixWorld'],[.149+(.261-.149)*.3,.031+(.061-.031)*.6,.35,1])[:3]
        mesh_point=apply(d['matrixWorld'],[.149+(.261-.149)*.3-TAG_REL[0],.031+(.061-.031)*.6-TAG_REL[1],.35-TAG_REL[2],1])[:3]
        if not near(mesh_point,point,1e-9) or not near(d['aimPointWorldM'],point,1e-9) or not near(d['aimPointRef'],apply(invert(app['rigWorld']),[*point,1])[:3],1e-9):return None
      else:
        if app['phase']!='active' or d['texturePixels']!=[1800,1240] or app['panelState']['mode']!='virtual' or app['panelState']['visible'] is not True or not near(app['panelState']['matrixWorld'],model,1e-9) or not all(type(app['panelState'].get(k)) is int and app['panelState'][k]==d[k] for k in ('nodeId','geometryId','materialId','textureId','textureVersion')):return None
        if not near(d['closePointRef'],apply(invert(app['rigWorld']),[*target(model,1450,1000),1])[:3],1e-9) or not near(d['nonClosePointRef'],apply(invert(app['rigWorld']),[*target(model,200,375),1])[:3],1e-9):return None
      actual=[r for r in f['draws'] if r.get('kind')==kind]
      if len(actual)!=2:return None
      witnesses=[];ids=[]
      for i,(e,v) in enumerate(zip(d['eyes'],f['views'])):
        name=('left','right')[i];eye_world=mul(app['rigWorld'],v['transform'])
        if e['eye']!=name or type(e['layerMask']) is not int or e['layerMask']!=[3,5][i] or e['viewport']!=VPS[i] or not near(e['cameraWorld'],eye_world,1e-9) or not near(e['cameraProjection'],v['projection'],0):return None
        matches=[x for x in actual if x.get('eye')==name]
        if len(matches)!=1:return None
        a=matches[0];ids.append(a['textureId'])
        if type(a['textureId']) is not int or a['textureId']<1 or type(a['count']) is not int or a['count']!=6 or a['type']!=5123 or a['viewport']!=VPS[i] or a['actualLayerFramebuffer'] is not True or not near(a['projection'],v['projection'],1e-6) or not near(a['modelView'],mul(invert(eye_world),d['matrixWorld']),1e-5):return None
        if a['model'] is not None and not near(a['model'],d['matrixWorld'],1e-5):return None
        if kind=='tag':
          if a['offset']!=1248 or a['sha256']!=TAG_SHA or a['fnv32']!='0ad36731' or [a['width'],a['height']]!=[1024,324] or a['model'] is None:return None
          if not all(clip_inside(d['sourceEnclosureMatrixWorld'],[x,y,.35],eye_world,v['projection']) for x in (.149,.261) for y in (.031,.061)):return None
          witnesses.append({'eye':name,'actualSixIndexSourceGroup':True})
        else:
          if a['offset']!=0 or [a['width'],a['height']]!=[1800,1240] or type(a['canvasId']) is not int or len(a['rows'])!=8:return None
          for paint,t in zip(a['rows'],d['typography']['lines']):
            if paint['text']!=t['text'] or [paint['x'],paint['y']]!=t['baseline'] or paint['max']!=t['maxWidth'] or paint['font']!=t['font'] or paint['colour']!=t['colour']:return None
          if not all(clip_inside(d['matrixWorld'],[x,y,0],eye_world,v['projection']) for x in (-2.05/2,2.05/2) for y in (-2.05*1240/1800/2,2.05*1240/1800/2)):return None
          x,y,w,h=VPS[i];m={**d,'cameraWorld':eye_world,'cameraProjection':v['projection'],'cssRect':[x,BUFFER[1]-y-h,w,h]}
          glyphs=desktop.typography_boxes(m);close=desktop.close_box(m)
          if not glyphs or not close or min(g['minHeightCSS'] for g in glyphs)<12 or close['width']<44 or close['height']<44:return None
          witnesses.append({'eye':name,'framebufferGlyphs':glyphs,'closeFramebuffer':close,'actualCanvasId':a['canvasId']})
      if ids[0]!=ids[1] or kind=='pane' and witnesses[0]['actualCanvasId']!=witnesses[1]['actualCanvasId']:return None
      return {'serial':f['serial'],'frameId':d['frameId'],'actualDrawTextureId':ids[0],'eyes':witnesses,'app':d}
    except (KeyError,TypeError,ValueError,IndexError,ZeroDivisionError):return None
def ray_pose(m,r):
    return arr(m,16) and near(m[12:15],r['origin'],1e-5) and near([-m[8],-m[9],-m[10]],r['direction'],1e-5)
def edge_match(cmd,sample,expected,ray,viewer,issued,returned,received,deadline):
    try:
      if not all(finite(x) for x in (issued,returned,received,deadline)) or not issued<=returned<=received<=deadline or deadline!=issued+EDGE_SECONDS:return 'late'
      if not all(finite(cmd[k]) for k in ('issued','returned','timeOrigin')) or cmd['issued']>cmd['returned'] or type(cmd['source']) is not int or cmd['source']<=0 or not finite(sample['now']) or cmd['returned']>sample['now'] or sample['now']-cmd['issued']>EDGE_SECONDS*1000 or cmd['timeOrigin']!=sample['timeOrigin']:return 'late'
      if sample['healthy'] is not True or sample['visible'] is not True or type(sample['source']) is not int or sample['source']!=cmd['source']:return 'invalid'
      events=sample['events']
      if not isinstance(events,list) or len(events)>len(expected):return 'invalid'
      for kind,r in zip(expected,events):
        if r['type']!=kind or r['hand']!=cmd['hand'] or type(r['source']) is not int or r['source']!=cmd['source'] or r['profile']!=PROFILE or not all(r[k] is True for k in ('frameCurrent','targetCurrent','sourceCurrent')) or not finite(r['time']) or not cmd['issued']<=r['time']<=sample['now'] or r['timeOrigin']!=cmd['timeOrigin'] or not ray_pose(r['ray'],ray) or not near(r['viewer'],viewer,1e-6):return 'invalid'
      if any(a['time']>b['time'] for a,b in zip(events,events[1:])):return 'invalid'
      if cmd['button']=='thumbrest':
        f=sample.get('thumbFrame')
        if not f:return 'waiting'
        if type(f['serial']) is not int or f['serial']<=cmd['serial'] or not finite(f['returnedAt']) or not cmd['issued']<=f['returnedAt']<=sample['now'] or type(f['source']) is not int or f['source']!=cmd['source'] or not finite(f['value']) or f['pressed'] is not bool(cmd['value']) or f['value']!=cmd['value']:return 'invalid'
      return 'complete' if len(events)==len(expected) else 'waiting'
    except (KeyError,TypeError,ValueError):return 'invalid'
def head_quaternion(direction):
    d=normalize(direction);yaw=math.atan2(-d[0],-d[2]);pitch=math.asin(d[1]);a,b=yaw/2,pitch/2
    return [math.cos(a)*math.sin(b),math.sin(a)*math.cos(b),-math.sin(a)*math.sin(b),math.cos(a)*math.cos(b)]
def quaternion_forward(q):
    x,y,z,w=q;return [-2*(x*z+w*y),-2*(y*z-w*x),-(1-2*(x*x+y*y))]
def credential_flags(headers):
    # Presence, including an empty header, is a refusal. Do not save values.
    names={str(k).lower() for k in headers.keys()}
    return {'cookie':'cookie' in names,'auth':bool(names & {'authorization','proxy-authorization'})}

class OwnedLoopback:
    """Exact ordinary static dist serving; no product route or service calls.
    The owned socket, server thread and non-daemon request workers are closed
    before a positive artifact. The browser's intercepted visitor/peer do
    not reach this server. Actual incoming static requests are audited too.
    """
    def __init__(self,host,port,public,out,result):
        if host!='127.0.0.1' or not Path(public).is_dir():raise ValueError('Expected isolated loopback and built public directory')
        self.result=result;self.log=(out/'server.log').open('w',encoding='utf-8');self.thread=None;self.server=None
        owner=self
        class Handler(SimpleHTTPRequestHandler):
            def parse_request(self):
                ok=super().parse_request()
                if not ok:return False
                flags=credential_flags(self.headers)
                row={'path':self.path,'method':self.command,**flags}
                result['serverRequests'].append(row)
                if self.command!='GET' or flags['cookie'] or flags['auth']:
                    result['errors'].append({'serverRefused':row});self.send_error(403,'Anonymous GET only');return False
                return True
            def log_message(self,fmt,*args):
                print(self.log_date_time_string(),fmt%args,file=owner.log,flush=True)
            def log_request(self,code='-',size='-'):
                super().log_request(code,size)
                result['serverResponses'].append({'path':self.path,'status':int(code)})
                if int(code)>=400:result['errors'].append({'serverHTTP':self.path,'status':int(code)})
        class Server(ThreadingHTTPServer):
            daemon_threads=False
            block_on_close=True
            def handle_error(self,request,address):
                result['errors'].append({'serverWorker':traceback.format_exc()})
                print(traceback.format_exc(),file=owner.log,flush=True)
        try:self.server=Server((host,port),partial(Handler,directory=str(Path(public).resolve())))
        except BaseException:self.log.close();raise
    def start(self):
        def serving():
            try:self.server.serve_forever()
            except BaseException:self.result['errors'].append({'serverThread':traceback.format_exc()})
        self.thread=threading.Thread(target=serving,name='virtual-reference-xr-loopback',daemon=False);self.thread.start()
    def readiness(self,path):
        connection=HTTPConnection(*self.server.server_address,timeout=30)
        try:
            connection.request('GET',path);response=connection.getresponse();response.read();return response.status
        finally:connection.close()
    def close(self):
        details={'shutdown':False,'socketClosed':False,'threadJoined':False,'logClosed':False};errors=[]
        def attempt(name,fn):
            try:fn();details[name]=True
            except BaseException:errors.append({'cleanup':'server '+name,'error':traceback.format_exc()})
        if self.thread is not None and self.thread.is_alive():attempt('shutdown',self.server.shutdown)
        def close_socket():
            self.server.server_close()
            if self.server.socket.fileno()!=-1:raise RuntimeError('Owned server socket still open')
        attempt('socketClosed',close_socket)
        def join():
            if self.thread is None:raise RuntimeError('Owned server thread did not start')
            self.thread.join()
            if self.thread.is_alive():raise RuntimeError('Owned server thread still alive')
        attempt('threadJoined',join);attempt('logClosed',self.log.close)
        self.result['errors'].extend(errors)
        return details

def late_custody_ok(state,expected,held):
    try:
        # The final raw bytes/bench and actual owner lease are sampled before
        # closing the real document. Late CDP mutation events separately
        # witness changes through closure, not identical setItem calls.
        tail=[w for w in state['writes'][expected['mark']:] if w['key'] in (KEY,None)]
        return state['raw']==expected['raw'] and state['bench']==expected['bench'] and state['routeChanges']==[] and same(tail,expected['sourceWrites']) and same(held,expected['lease'])
    except (KeyError,TypeError,ValueError):return False

def late_storage(event,origin):
    sd=event.get('storageId',{})
    if not isinstance(sd,dict) or type(sd.get('isLocalStorage')) is not bool:return True
    if sd['isLocalStorage'] is False:return False
    if sd.get('securityOrigin')!=origin and sd.get('storageKey') not in (origin,origin+'/'):return True
    return event.get('kind')=='domStorageItemsCleared' or event.get('key') in (KEY,BENCH)

def acceptance(result,candidate,origin):
    """Only evaluated after all owned resources really closed. No filtered
    late error, warning, request failure, popup or credentialed GET.
    """
    try:
        expected_pages=2 if result['mode']=='loss' else 1
        closure=result['cleanup']
        required=('context','browser','playwright','server')
        context,browser,stop,server=closure
        if tuple(x['name'] for x in closure)!=required or not all(x['ok'] is True for x in closure):return False
        if not(context['closedEvent'] is True and context['closedPages']==expected_pages and context['allPagesClosed'] is True and browser['disconnectedEvent'] is True and browser['connected'] is False and stop['stopReturned'] is True and all(server[k] is True for k in ('shutdown','socketClosed','threadJoined','logClosed'))):return False
        traces=result['gatedRequests']
        if not traces or Counter((x['url'],x['method']) for x in result['requests'])!=Counter((x['url'],x['method']) for x in traces):return False
        if not all(x['url'].startswith(origin+'/') and x['method']=='GET' and x['cookie'] is False and x['auth'] is False for x in traces):return False
        if not result['serverRequests'] or not all(x['method']=='GET' and x['cookie'] is False and x['auth'] is False for x in result['serverRequests']):return False
        if not result['serverResponses'] or any(x['status']>=400 for x in result['serverResponses']) or Counter(x['path'] for x in result['serverRequests'])!=Counter(x['path'] for x in result['serverResponses']):return False
        boundary=result['storageBoundary'];events=result['storageEvents'];raw=result['terminalCustody']['expected']['raw']
        # Prove this real passive CDP observer actually saw an exact source
        # literal before interpreting the absence of later mutations.
        if type(boundary) is not int or not 0<boundary<=len(events) or not any(late_storage(e,origin) and e.get('storageId',{}).get('isLocalStorage') is True and (e['storageId'].get('securityOrigin')==origin or e['storageId'].get('storageKey') in (origin,origin+'/')) and e.get('key')==KEY and e.get('kind') in ('domStorageItemAdded','domStorageItemUpdated') and e.get('newValue')==raw for e in events[:boundary]):return False
        return bool(candidate is True and not result.get('failure') and not result['errors'] and not result['warnings'] and not result['popups'] and result['pagesOpened']==expected_pages and result['lateCustody']['verified'] is True and not any(late_storage(e,origin) for e in events[boundary:]))
    except (KeyError,TypeError,ValueError,IndexError):return False

def pure():
    # Pure strict matcher, actual source placement/model constants and
    # mathematically modeled current stereo shape; no actual browser.
    rig=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];m=desktop.matrix(ROW,True)
    # Camera aligned with plane normal at distance 1 m, actual fixed scale.
    a=ROW[4]+.5;c,s=math.cos(a),math.sin(a)
    w=[c,0,-s,0,0,1,0,0,s,0,c,0,m[12]+s,m[13],m[14]+c,1]
    projection=[1.5,0,0,0,0,1,0,0,0,0,-1.0002143383026123,-1,0,0,-.09,0]
    d={'frameId':2,'nodeId':3,'geometryId':4,'materialId':5,'textureId':6,'textureVersion':3,'texturePixels':[1800,1240],
       'matrixWorld':m,'naturalTime':123.0,'buffer':BUFFER,'sourceDrawObserved':True,'stereoOnly':True,'nonphysical':True,
       'clearanceCurrent':False,'completeScene':False,'renderedVisibilityVerified':False,'inputAuthority':False,'operationQualified':False,'physicalHeadsetVerified':False,'handTrackingVerified':False,
       'typography':{'contentSerial':2,'textureVersion':3,'lines':[{'text':label,'baseline':[x,y],'maxWidth':maxw,'font':str(weight)+' '+str(size)+'px system-ui, sans-serif','colour':colour,'width':min(1500,maxw-10),'left':-5,'right':min(1500,maxw-10),'ascent':size*.74,'descent':2} for label,x,y,size,weight,maxw,colour in desktop.TYPO_LINES]},
       'closePointRef':target(m,1450,1000),'nonClosePointRef':target(m,200,375),'eyes':[]}
    f={'serial':1,'time':123.0,'viewChanged':False,'framebuffer':BUFFER,'drawingBuffer':BUFFER,'framebufferAfter':BUFFER,'sameCanvasContext':True,'originalStageSelectorAbsent':True,'stereo':True,'sessionVisible':True,'contextLost':False,'raw':'exact','url':'loopback','viewer':w,'views':[],'draws':[],
       'app':{'rigWorld':rig,'phase':'active','pane':d,'panelState':{'mode':'virtual','visible':True,'matrixWorld':m,**{k:d[k] for k in ('nodeId','geometryId','materialId','textureId','textureVersion')}}}}
    rows=[{'text':r['text'],'x':r['baseline'][0],'y':r['baseline'][1],'max':r['maxWidth'],'font':r['font'],'colour':r['colour']} for r in d['typography']['lines']]
    for i,name in enumerate(('left','right')):
      eye=w.copy();eye[12]+=(i-.5)*.063*c;eye[14]-=(i-.5)*.063*s
      v={'eye':name,'viewport':VPS[i],'projection':projection,'transform':eye};f['views'].append(v)
      d['eyes'].append({'eye':name,'layerMask':[3,5][i],'viewport':VPS[i],'cameraWorld':eye,'cameraProjection':projection})
      f['draws'].append({'eye':name,'kind':'pane','textureId':9,'canvasId':7,'count':6,'type':5123,'offset':0,'viewport':VPS[i],'actualLayerFramebuffer':True,'projection':projection,'model':m,'modelView':mul(invert(eye),m),'width':1800,'height':1240,'rows':rows})
    assert actual_draw_frame(f,'pane','exact','loopback')
    mutations=[lambda x:x['draws'].pop(),lambda x:x['views'][1].update(viewport=[800,0,0,1200]),lambda x:x['draws'][1].update(textureId=10),lambda x:x['draws'][0].update(actualLayerFramebuffer=False),lambda x:x['draws'][1].update(modelView=[0]*16),lambda x:x['app']['pane'].update(naturalTime=122.0),lambda x:x['app']['pane'].update(geometryId=True),lambda x:x['app']['pane']['eyes'][1].update(layerMask=3),lambda x:x['app']['pane']['typography']['lines'][0].update(ascent=1),lambda x:x.update(framebufferAfter=[1600,1199]),lambda x:x.update(contextLost=True),lambda x:x['app']['pane'].update(clearanceCurrent=True),lambda x:x['app']['pane'].update(closePointRef=[0,0,0]),lambda x:x['app']['panelState'].update(textureVersion=4)]
    for i,mut in enumerate(mutations):
      bad=copy.deepcopy(f);mut(bad);assert actual_draw_frame(bad,'pane','exact','loopback') is None,i
    assert actual_draw_frame(f,'pane','different','loopback') is None
    # Exact original GLB source mesh translation and indexed face bounds.
    # Synthetic frame/GL callback shape only, no actual runtime.
    tag=tag_model();tr=rig.copy();tr[12:15]=list(TAG_REL);enclosure=mul(tag,invert(tr))
    point=apply(enclosure,[.149+(.261-.149)*.3,.031+(.061-.031)*.6,.35,1])[:3]
    zraw=json.dumps({'schema':'bts.ks4523d.station.v1','activeRun':{'revision':1,'operations':[{}]},'programBank':{'revision':1}})
    fakeaudit={'ready':True,'pose':{'visible':True,'readonly':False},'custody':{'modelSha256':SOURCE,'mode':'coupon','placement':{'mode':'installed-owner','tableId':'custom:25','row':ROW},'couponSession':literal(zraw)['activeRun'],'program':{'memory':{'count':1}}}}
    # Both exact failed c1f50 artifacts observed this real mirror rectangle
    # and hidden desktop fields; only the embedded raw/audit below are the
    # existing synthetic pure typed-source fixture, not actual browser data.
    visibility={'audit':fakeaudit,'xrAudit':fakeaudit,'raw':zraw,'visible':False,'rect':None,'same':False,'view':BUFFER,
      'renderer':{'mirrorRect':{'rect':[-7.5,0,1600,1200],'display':'block','visibility':'visible'}}}
    assert xr_current_source_visible(visibility)
    for mutation in (lambda r:r.update(visible=True),lambda r:r.update(rect=[0,0,1600,1200]),lambda r:r.update(same=True),
      lambda r:r['xrAudit']['pose'].update(visible=False),lambda r:r['xrAudit']['pose'].update(readonly=True),
      lambda r:r['xrAudit']['custody']['placement'].update(row=[0]*7),lambda r:r['xrAudit']['custody']['placement'].update(mode='temporary'),
      lambda r:r['xrAudit']['custody'].update(modelSha256='other'),lambda r:r.update(raw='{}'),lambda r:r.update(view=[1600,1199]),
      lambda r:r['renderer']['mirrorRect'].update(display='none'),lambda r:r['renderer']['mirrorRect'].update(visibility='hidden'),
      lambda r:r['renderer']['mirrorRect'].update(rect=[-1600,0,1600,1200]),lambda r:r['renderer']['mirrorRect'].update(rect=[-17,0,1600,1200]),
      lambda r:r['renderer']['mirrorRect'].update(rect=[0,0,1,1200]),lambda r:r['renderer']['mirrorRect'].update(rect=[0,0,1600,float('nan')])):
        bad=copy.deepcopy(visibility);mutation(bad);assert not xr_current_source_visible(bad)

    td={k:copy.deepcopy(v) for k,v in d.items() if k not in ('typography','closePointRef','nonClosePointRef')}
    td.update(matrixWorld=tag,texturePixels=[1024,324],sourceEnclosureMatrixWorld=enclosure,aimPointWorldM=point,aimPointRef=point,printUV=[.3,.6],eyes=[])
    # Pure current/private phase shape: source/retained raw and closure
    # matchers are real functions; XR plane/phase observations are synthetic.
    zr=literal(zraw);zrun=zr['activeRun'];zrun.update(setup={'power':True},sampleId='unit-r1',padMap={},orientationWitnesses=[],programWitnesses=[],events=[{'action':'accept'}])
    seed=json.dumps(zr);pa=copy.deepcopy(fakeaudit);pa['custody']['couponSession']=zrun
    lease=[{'name':KEY,'mode':'exclusive','clientId':'unit-owner'}]
    prior={'raw':seed,'audit':pa,'lease':lease}
    limits={'nonphysical':True,**{k:False for k in ('clearanceCurrent','completeScene','renderedVisibilityVerified','inputAuthority','operationQualified','physicalHeadsetVerified','handTrackingVerified')}}
    qa={**limits,'phase':'armed','scopeReady':True,'armObserved':True,'sameRendererContext':True,'privateEpochAvailable':False,'scope':{**limits,'phase':'armed','armed':True,'rawSourceCurrent':True,'stereoCurrent':True}}
    state={**visibility,'raw':seed,'xrAudit':pa,'audit':{'stale':'desktop deliberately ignored'},'qa':qa}
    last={'phase':'setup','raw':seed}
    assert xr_phase_status(state,prior,lease,last,None)==('ready',None)
    plane={'mode':'virtual','visible':True,'nodeId':3,'geometryId':4,'materialId':5,'textureId':6,'textureVersion':3,'matrixWorld':desktop.matrix(ROW,True),'nonphysical':True,'clearanceCurrent':False,'inputAuthority':False,'operationQualified':False}
    active={**state,'qa':{**qa,'phase':'active','panelState':plane,'observation':None,'pane':None,'paneDraws':0}}
    last={'phase':'armed','raw':seed}
    pending,identity=xr_phase_status(active,prior,lease,last,None);assert pending=='pending' and identity
    actual_active={**active,'xrAudit':None};assert xr_phase_status(actual_active,prior,lease,last,identity)==('ready',identity)
    last={'phase':'active','raw':seed}
    obs={'kind':'virtual-reference-presentation','valid':True,'contentReady':True,'panelIdentityCurrent':True,'geometryValid':False,'nonphysical':True,'clearanceCurrent':False,'completeScene':False,'renderedVisibilityVerified':False,'inputAuthority':False,'operationQualified':False,'reason':'virtual-content-ready'}
    ready={**actual_active,'qa':{**actual_active['qa'],'observation':obs,'paneDraws':1}}
    assert xr_phase_status(ready,prior,lease,last,identity)==('ready',identity)
    for mutation in (lambda r:r.update(raw=seed+' '),lambda r:r.update(xrAudit=pa),lambda r:r['qa']['scope'].update(rawSourceCurrent=False),
        lambda r:r['qa']['panelState'].update(nodeId=99),lambda r:r['qa']['panelState'].update(textureId=99),lambda r:r['qa']['panelState'].update(matrixWorld=[0]*16),
        lambda r:r['qa']['panelState'].update(visible=False),lambda r:r['qa'].update(observation=None),lambda r:r['qa']['observation'].update(geometryValid=True),
        lambda r:r['qa']['observation'].update(valid=False),lambda r:r.pop('xrAudit'),lambda r:r['qa'].update(privateEpochAvailable=True)):
      bad=copy.deepcopy(ready);mutation(bad);assert xr_phase_status(bad,prior,lease,last,identity)[0]=='invalid'
    assert xr_phase_status(ready,prior,[],last,identity)[0]=='invalid'
    assert xr_phase_status(ready,{**prior,'lease':[]},[],last,identity)[0]=='invalid'
    evidence={'actualLease':lease,'leaseObservation':{'started':12.,'queryReturned':13.,'sampleReturned':14.,'timeOrigin':100.},'browserNow':13.5,'timeOrigin':100.,'observationHost':{'issued':10.,'returned':20.}}
    assert coherent_lease_observation(evidence)
    for bad in ({**evidence,'actualLease':None},{**evidence,'browserNow':12.5},{**evidence,'browserNow':15.},{**evidence,'timeOrigin':101.},
      {**evidence,'leaseObservation':{'started':13.,'queryReturned':12.,'sampleReturned':14.,'timeOrigin':100.}},{**evidence,'observationHost':{'issued':20.,'returned':19.}}):
        assert not coherent_lease_observation(bad)

    closedPanel={'mode':'static-closed','visible':False,'nodeId':3,'textureId':6,'nonphysical':True,'clearanceCurrent':False,'inputAuthority':False,'operationQualified':False}
    closed={**ready,'qa':{**ready['qa'],'phase':'closed','panelState':None,'closedPanel':closedPanel,'privateEpochAvailable':True}}
    assert xr_phase_status(closed,prior,lease,last,identity)[0]=='pending'
    closed={**closed,'xrAudit':pa};assert xr_phase_status(closed,prior,lease,last,identity)[0]=='ready'
    last={'phase':'closed','raw':seed}
    assert xr_phase_status({**closed,'xrAudit':None},prior,lease,last,identity)[0]=='invalid'
    zoff=copy.deepcopy(zr);zoff['activeRun']['setup']['power']=False;zoff['activeRun']['events'].append({'action':'power'});off=json.dumps(zoff)
    offAudit=copy.deepcopy(pa);offAudit['custody']['couponSession']=zoff['activeRun']
    complete={**closed,'raw':off,'qa':{**closed['qa'],'phase':'complete','privateEpochAvailable':False,'edges':[{'kind':'fresh-power','phase':'select','dispatcherHandled':True}]}}
    assert xr_phase_status(complete,prior,lease,last,identity)[0]=='pending'
    assert xr_phase_status({**complete,'xrAudit':offAudit},prior,lease,last,identity)[0]=='ready'
    assert xr_phase_status({**complete,'raw':seed},prior,lease,last,identity)[0]=='invalid'
    assert xr_phase_status({**complete,'xrAudit':None},prior,lease,last,identity)[0]=='invalid'
    assert xr_phase_status({**complete,'xrAudit':pa},prior,lease,{'phase':'complete','raw':off},identity)[0]=='invalid'
    tf={**f,'raw':zraw,'audit':fakeaudit,'app':{'rigWorld':rig,'phase':'armed','tag':td},'views':[],'draws':[]}
    for i,name in enumerate(('left','right')):
      eye=tag.copy();eye[12:15]=[point[j]+.9*tag[8+j]+(i-.5)*.063*tag[j] for j in range(3)]
      tf['views'].append({'eye':name,'viewport':VPS[i],'projection':projection,'transform':eye})
      td['eyes'].append({'eye':name,'layerMask':[3,5][i],'viewport':VPS[i],'cameraWorld':eye,'cameraProjection':projection})
      tf['draws'].append({'eye':name,'kind':'tag','textureId':9,'count':6,'type':5123,'offset':1248,'viewport':VPS[i],'actualLayerFramebuffer':True,'projection':projection,'model':tag,'modelView':mul(invert(eye),tag),'width':1024,'height':324,'sha256':TAG_SHA,'fnv32':'0ad36731'})
    assert actual_draw_frame(tf,'tag',zraw,'loopback')
    for mutate in (lambda x:x['draws'][0].update(sha256='wrong'),lambda x:x['draws'][1].update(offset=0),lambda x:x['app']['tag'].update(sourceEnclosureMatrixWorld=rig),lambda x:x.update(viewChanged=True),lambda x:x['app']['tag'].update(aimPointWorldM=[0,0,0])):
      bad=copy.deepcopy(tf);mutate(bad);assert actual_draw_frame(bad,'tag',zraw,'loopback') is None
    q=head_quaternion([-.3,.15,-.7]);assert near(quaternion_forward(q),normalize([-.3,.15,-.7]),1e-12)
    cmd={'issued':10.,'returned':11.,'timeOrigin':100.,'source':1,'hand':'right','button':'trigger','serial':1,'value':1}
    ray={'origin':w[12:15],'direction':[-w[8],-w[9],-w[10]]}
    ev={'type':'selectstart','hand':'right','source':1,'profile':PROFILE,'frameCurrent':True,'targetCurrent':True,'sourceCurrent':True,'time':12.,'timeOrigin':100.,'ray':w,'viewer':w}
    sample={'now':13.,'timeOrigin':100.,'source':1,'healthy':True,'visible':True,'events':[ev]}
    assert edge_match(cmd,sample,['selectstart'],ray,w,1.,2.,3.,31.)=='complete'
    for k,v in [('source',True),('frameCurrent',False),('ray',[0]*16),('viewer',[0]*16),('time',9.),('targetCurrent',False),('type','selectend')]:
      assert edge_match(cmd,{**sample,'events':[{**ev,k:v}]},['selectstart'],ray,w,1.,2.,3.,31.)!='complete'
    assert edge_match(cmd,sample,['selectstart'],ray,w,1.,2.,31.1,31.)=='late'
    assert not same({'x':True},{'x':1})
    # Closure predicates; genuine future browser events must populate these.
    origin='http://127.0.0.1:4321';request={'url':origin+'/static.js','method':'GET'}
    static={**request,'cookie':False,'auth':False}
    record={'mode':'healthy','errors':[],'warnings':[],'popups':[],'pagesOpened':1,'requests':[request],'gatedRequests':[static],
      'serverRequests':[{'path':'/static.js','method':'GET','cookie':False,'auth':False}],'serverResponses':[{'path':'/static.js','status':200}],
      'lateCustody':{'verified':True},'terminalCustody':{'expected':{'raw':'exact'}},'storageBoundary':1,
      'storageEvents':[{'kind':'domStorageItemAdded','key':KEY,'newValue':'exact','storageId':{'securityOrigin':origin,'isLocalStorage':True}}],
      'cleanup':[{'name':'context','ok':True,'closedEvent':True,'closedPages':1,'allPagesClosed':True},
        {'name':'browser','ok':True,'disconnectedEvent':True,'connected':False},{'name':'playwright','ok':True,'stopReturned':True},
        {'name':'server','ok':True,'shutdown':True,'socketClosed':True,'threadJoined':True,'logClosed':True}]}
    assert acceptance(record,True,origin) and not acceptance(record,False,origin)
    for mutate in (lambda r:r['warnings'].append({'late':'warning'}),lambda r:r['errors'].append({'late':'error'}),
      lambda r:r['errors'].append({'failed':'late static'}),lambda r:r['popups'].append('late'),lambda r:r['cleanup'][0].update(closedEvent=False),
      lambda r:r['cleanup'][0].update(allPagesClosed=False),lambda r:r['cleanup'][1].update(connected=True),lambda r:r['cleanup'][1].update(disconnectedEvent=False),
      lambda r:r['cleanup'][2].update(stopReturned=False),lambda r:r['cleanup'][3].update(threadJoined=False),lambda r:r['cleanup'][3].update(socketClosed=False),
      lambda r:r['cleanup'].pop(),lambda r:r['lateCustody'].update(verified=False),lambda r:r['gatedRequests'][0].update(cookie=True),
      lambda r:r['gatedRequests'][0].update(auth=True),lambda r:r['requests'].append(request),lambda r:r['serverRequests'][0].update(cookie=True),
      lambda r:r['serverResponses'][0].update(status=403),lambda r:r['serverResponses'].clear(),lambda r:r['storageEvents'][0].update(newValue='wrong'),lambda r:r.update(storageBoundary=True),lambda r:r['storageEvents'].append({'kind':'domStorageItemUpdated','key':KEY,'storageId':{'securityOrigin':origin,'isLocalStorage':True}})):
        bad=copy.deepcopy(record);mutate(bad);assert not acceptance(bad,True,origin)
    assert credential_flags({'Cookie':'','Authorization':''})=={'cookie':True,'auth':True}
    assert credential_flags({'authorization':'x'})=={'cookie':False,'auth':True}
    assert credential_flags({'COOKIE':'x'})=={'cookie':True,'auth':False}
    assert credential_flags({'Accept':'*/*'})=={'cookie':False,'auth':False}
    expected={'mark':0,'sourceWrites':[],'raw':'same','bench':None,'lease':[]}
    state={'raw':'same','bench':None,'routeChanges':[],'writes':[]}
    assert late_custody_ok(state,expected,[])
    assert not late_custody_ok({**state,'raw':'same '},expected,[])
    assert not late_custody_ok({**state,'writes':[{'key':KEY}]},expected,[])
    assert not late_custody_ok(state,expected,[{'name':KEY}])
    print('Pure stereo current-frame/exact GL draw/glyph/UV/actual edge matcher positive and negative predicates passed (no browser).')
    # Actual loopback static server unit smoke, entirely disposable. No
    # site access, browser, credentials from this environment, or user data.
    with tempfile.TemporaryDirectory(prefix='bts-xr-anonymous-loopback-') as directory:
      folder=Path(directory);public=folder/'public';public.mkdir();(public/'static.txt').write_text('fixed inert text')
      local={'errors':[],'serverRequests':[],'serverResponses':[]}
      own=OwnedLoopback('127.0.0.1',0,public,folder,local);own.start()
      try:
        assert own.readiness('/static.txt')==200
        for header in ({'Cookie':''},{'Authorization':'unit-test-not-a-secret'}):
          conn=HTTPConnection(*own.server.server_address,timeout=5)
          try:
            conn.request('GET','/static.txt',headers=header);resp=conn.getresponse();resp.read();assert resp.status==403
          finally:conn.close()
      finally:details=own.close()
      assert all(v is True for v in details.values())
      assert local['serverRequests']==[{'path':'/static.txt','method':'GET','cookie':False,'auth':False},
        {'path':'/static.txt','method':'GET','cookie':True,'auth':False},{'path':'/static.txt','method':'GET','cookie':False,'auth':True}]
      assert [x['status'] for x in local['serverResponses']]==[200,403,403]
      assert len(local['errors'])==4 and not own.thread.is_alive() and own.server.socket.fileno()==-1 and own.log.closed
      assert 'unit-test-not-a-secret' not in json.dumps(local) and 'unit-test-not-a-secret' not in (folder/'server.log').read_text()
    print('Pure credential-free request/late custody/late diagnostics and actual closure-receipt refusal predicates passed; real disposable loopback GET/header refusal/socket/thread/log close passed (no browser).')

def run(args):
    origin=args.base.rstrip('/');u=urlsplit(origin);assert u.scheme=='http' and u.hostname=='127.0.0.1' and u.port and not(u.path or u.query or u.fragment or u.username or u.password)
    url=origin+BASE+QUERY;world=origin+'/api/palace/world';peer_url=origin+'/__virtual_xr_lock_peer__.html'
    out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'mode':args.mode,'scope':'actual isolated software XR source/pane/controller on existing Fast installed coupon; known scoped geometry only; no physical headset/hand/clearance/complete scene','errors':[],'warnings':[],'world':[],'peer':[],'actions':[],'edges':[],'requests':[],'responses':[],'screenshots':[],'source':None,'cleanup':[],'pagesOpened':0,'popups':[],'gatedRequests':[],'serverRequests':[],'serverResponses':[],'storageEvents':[],'storageBoundary':None,'lateCustody':{'verified':False}}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2))
    save()
    def strict(s=None):
      assert not result['errors'] and not result['warnings'],(result['errors'],result['warnings'])
      if s is not None:assert s['observerErrors']==[] and s['browserErrors']==[],(s['observerErrors'],s['browserErrors'])
    server=manager=pw=b=c=p=None;candidate=False;expected=None;watched=[];closed_pages=[];context_closed=[];browser_disconnected=[]
    try:
      server=OwnedLoopback('127.0.0.1',u.port,args.public,out,result);server.start()
      assert server.readiness(BASE)==200
      manager=sync_playwright();pw=manager.start()
      assert os.environ.get('BTS_HEADFUL')=='1'
      bundle=Path(os.environ['IWER_BUNDLE']).read_text()
      observer=Path(__file__).with_name('virtual-reference-xr-observer.js').read_text()
      b=pw.chromium.launch(executable_path=os.environ['CHROME_BIN'],headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
      b.on('disconnected',lambda _:browser_disconnected.append(True))
      c=b.new_context(viewport=VIEW,device_scale_factor=1,reduced_motion='reduce',service_workers='block')
      c.on('close',lambda _:context_closed.append(True))
      def gate(route):
        req=route.request
        try:
          row={'url':req.url,'method':req.method,**credential_flags(req.all_headers())}
          result['gatedRequests'].append(row)
          if req.url in (world,peer_url):
            result['world' if req.url==world else 'peer'].append(row)
            if req.method=='GET' and not row['cookie'] and not row['auth']:
              if req.url==world:route.fulfill(status=200,content_type='application/json',body=json.dumps({'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':int(time.time()*1000)}));return
              if args.mode=='loss':route.fulfill(status=200,content_type='text/html',body='<!doctype html><title>Inert same-origin lock peer</title><link rel="icon" href="data:,"><p>Inert same-origin lock peer</p>');return
          elif req.url.startswith(origin+'/') and req.method=='GET' and not row['cookie'] and not row['auth'] and not urlsplit(req.url).path.startswith('/api/palace/'):route.continue_();return
          result['errors'].append({'blocked':req.url,'method':req.method,'cookie':row['cookie'],'auth':row['auth']});route.abort()
        except Exception as exc:
          result['errors'].append({'requestGate':req.url,'error':str(exc)});raise
      def watch(page):
        watched.append(page);page.on('close',lambda _:closed_pages.append(page))
        result['pagesOpened']+=1;page.on('popup',lambda popup:result['popups'].append(popup.url))
        page.on('pageerror',lambda e:result['errors'].append({'pageerror':str(e)}))
        page.on('console',lambda m:result['errors' if m.type=='error' else 'warnings'].append({'console':m.text}) if m.type in ('error','warning') else None)
      def finished(req):
        if req.url==origin+BASE+'equipment/08-02.json':
          try:r=req.response();result['source']={'status':r.status,'body':r.json(),'sha256':hashlib.sha256(r.body()).hexdigest()}
          except Exception as exc:result['errors'].append({'sourceResponse':str(exc)})
      c.route('**/*',gate);c.on('page',watch);c.add_init_script(INIT+'\n'+bundle+';\n'+observer);c.on('requestfinished',finished)
      c.on('request',lambda r:result['requests'].append({'url':r.url,'method':r.method}))
      c.on('response',lambda r:result['responses'].append({'url':r.url,'status':r.status}))
      c.on('response',lambda r:result['errors'].append({'http':r.url,'status':r.status}) if r.status>=400 else None)
      c.on('requestfailed',lambda r:result['errors'].append({'failed':r.url,'error':r.failure}))
      try:
        result['browserVersion']=b.version;assert b.version.split('.')[0]=='159'
        p=c.new_page();p.set_default_timeout(30000)
        # Read-only browser protocol observation, including late mutations
        # during teardown. Identical writes may not emit a CDP event.
        storage=c.new_cdp_session(p)
        for kind in ('domStorageItemAdded','domStorageItemUpdated','domStorageItemRemoved','domStorageItemsCleared'):
          storage.on('DOMStorage.'+kind,lambda row,k=kind:result['storageEvents'].append({'kind':k,**row}))
        storage.send('DOMStorage.enable')
        r=p.goto(url,wait_until='domcontentloaded',timeout=180000);assert r and r.status==200
        canvas=p.locator('.palace-stage > canvas')
        def read(full=False):return p.evaluate('full=>qaVirtualXRRead(full)',full)
        def read_xr(full=False):
          start=time.monotonic();state=p.evaluate(XR_READ,[full,KEY]);returned=time.monotonic()
          state['observationHost']={'issued':start,'returned':returned}
          return state

        def qa(s):return s.get('qa') or {}
        def audit(s):return s.get('audit') or {}
        def custody(s):return audit(s).get('custody') or {}
        def runstate(s):return custody(s).get('couponSession') or {}
        def program(s):return custody(s).get('program') or {}
        def common(s):
          strict(s);assert s['url']==url and not s['hidden'] and s['dpr']==1 and s['view']==BUFFER and s['guest']=='Guest visit · Your changes stay in this visit.' and s['draft']==[] and s['popups']==0 and s['stereoConfig']=={'requested':True,'beforeInstall':True,'afterInstall':True}
          return s
        def desktop_healthy(s):
          common(s);assert s['loss']==[] and s['lost'] is False and s['same'] and s['visible'] and 'INSTALLED owner 4523D' in s['title'];return s
        phaseWitness={'phase':None,'raw':None};presentationIdentity=None
        def xr_health(s,allow_pending=False):
          nonlocal presentationIdentity
          common(s);a=s['renderer'];assert s['sessionVisible'] is True and s['stereo'] is True and a['retained'] is True and a['connected'] is True and a['same'] is True and a['baseLayerSame'] is True and a['contextLost'] is False and a['buffer']==BUFFER and s['contextEvents']==[] and xr_mirror_visible(s) and 'INSTALLED owner 4523D' in s['title']
          # Actual immutable prior literal/owner observed at seed, real lock
          # query for each current observation, not inferred from UI flags.
          assert coherent_lease_observation(s)
          held=s['actualLease'];prior={'raw':raw,'audit':audit(seeded),'lease':lease}
          status,identity=xr_phase_status(s,prior,held,phaseWitness,presentationIdentity)
          result.setdefault('xrPhaseObservations',[]).append({'phase':qa(s).get('phase'),'previousPhase':phaseWitness['phase'],'status':status,
            'currentAuditNull':s.get('xrAudit') is None,'actualLease':held,'leaseObservation':s['leaseObservation'],'observationHost':s['observationHost'],'presentationIdentity':identity,'rawSha256Utf16LE':hashlib.sha256(s['raw'].encode('utf-16le')).hexdigest() if isinstance(s.get('raw'),str) else None})
          assert status=='ready' or allow_pending and status=='pending',status
          if identity is not None:presentationIdentity=identity
          if status=='ready':phaseWitness.update(phase=qa(s)['phase'],raw=s['raw'])
          return s,status
        def xr_healthy(s):
          return xr_health(s)[0]
        def wait(label,pred,seconds=180,vr=False,loss=False):
          end=time.monotonic()+seconds;last=None
          while time.monotonic()<end:
            last=read_xr() if vr and not loss else read()
            strict(last)
            if not loss and (last['renderer']['contextLost'] is True or last['contextEvents']):raise AssertionError(('graphics interrupted',label))
            if pred(last) and time.monotonic()<=end:
              if loss:return last
              if not vr:return desktop_healthy(last)
              checked,status=xr_health(last,allow_pending=True)
              if status=='ready' and time.monotonic()<=end:return checked
            p.wait_for_timeout(150)
          result['last']=last;save();raise AssertionError('timed out '+label)
        def ready(s):
          q=audit(s);d=custody(s);v=q.get('pose') or {};r=s.get('render') or {}
          return q.get('ready') is True and v.get('visible') is True and v.get('readonly') is False and d.get('modelSha256')==SOURCE and d.get('mode')=='coupon' and d.get('placement',{}).get('mode')=='installed-owner' and d['placement'].get('tableId')=='custom:25' and d['placement']['row']==ROW and r.get('profile')=='fast' and r.get('scenery')=='deferred' and (r.get('native') or {}).get('custody')==d
        initial=wait('actual installed source coupon ready',ready);assert initial['raw'] is None;canvas.scroll_into_view_if_needed()
        def pose(s,phase,flag='cycleReady',holding=None):
          v=audit(s).get('pose') or {};return runstate(s).get('setup',{}).get('phase')==phase and v.get('phase')==phase and v.get(flag) is True and 'holding' in v and v['holding']==holding
        def trusted_canvas(events,kind,point):
          hits=[e for e in events if e.get('type')==kind and e.get('trusted') is True and e.get('canvas') is True and e.get('button')==0]
          return len(hits)==1 and all(finite(hits[0][k]) and abs(hits[0][k]-v)<=2 for k,v in zip(('x','y'),point))
        def trusted_button(events,route=None,label=None):
          return len([e for e in events if e.get('type')=='click' and e.get('trusted') is True and (e.get('route')==route if route else e.get('label')==label)])==1
        def act(name,fn,expected):
          before=desktop_healthy(read());start=time.monotonic();fn();after=desktop_healthy(read());ev=after['events'][len(before['events']):]
          result['actions'].append({'name':name,'elapsed':time.monotonic()-start,'events':ev});save()
          assert time.monotonic()-start<=30 and expected(ev),name
        def xy(k):
          s=wait('actual source ray '+k,lambda s:bool(audit(s).get('controls',{}).get(k)));x,y=audit(s)['controls'][k];r=s['rect'];return r[0]+x*r[2],r[1]+y*r[3]
        def physical(k):
          point=xy(k);act('physical '+k,lambda:p.mouse.click(*point),lambda e:trusted_canvas(e,'pointerdown',point) and trusted_canvas(e,'pointerup',point))
        def setup(name):
          act('open setup',lambda:p.locator('.culture-strip [data-route="controls"]').click(),lambda e:trusted_button(e,route='controls'))
          act(name,lambda:p.get_by_role('button',name=name,exact=True).click(),lambda e:trusted_button(e,label=name))
          act('close setup',lambda:p.get_by_role('button',name='Close instrument controls',exact=True).click(),lambda e:trusted_button(e,label='Close instrument controls'))
        physical('power');wait('power',lambda s:runstate(s).get('setup',{}).get('power') is True)
        setup('Seat inert coupon');wait('seat',lambda s:runstate(s).get('setup',{}).get('mounted') is True and pose(s,'reset'))
        setup('Align first coupon pad');wait('aim1',lambda s:pose(s,'reset'))
        point=xy('semi');act('first actual press',lambda:(p.mouse.move(*point),p.mouse.down()),lambda e:trusted_canvas(e,'pointerdown',point));wait('search1',lambda s:pose(s,'search1','releaseReady','mouse'));act('first actual release',p.mouse.up,lambda e:trusted_canvas(e,'pointerup',point));wait('loop',lambda s:pose(s,'loop','headReady'))
        setup('Align second coupon pad');wait('aim2',lambda s:pose(s,'loop'));point=xy('semi');act('second actual press',lambda:(p.mouse.move(*point),p.mouse.down()),lambda e:trusted_canvas(e,'pointerdown',point));wait('search2',lambda s:pose(s,'search2','releaseReady','mouse'));act('second actual release',p.mouse.up,lambda e:trusted_canvas(e,'pointerup',point));wait('accepted r1',lambda s:runstate(s).get('revision')==1 and pose(s,'reset'))
        physical('keySave');wait('SAVE actual prompt',lambda s:program(s).get('screen',{}).get('dialog')=='save');physical('enter')
        seeded=wait('actual bank r1',lambda s:runstate(s).get('revision')==1 and program(s).get('memory',{}).get('revision')==1 and pose(s,'reset'))
        raw=seeded['raw'];z=literal(raw);assert source_row(audit(seeded),raw);assert z['activeRun']['setup']['power'] is True
        assert p.evaluate('qaVirtualXRRetain()') is True;result['seeded']={'raw':raw,'sha256Utf16LE':hashlib.sha256(raw.encode('utf-16le')).hexdigest(),'audit':audit(seeded)}
        def locks(page=p):
          return page.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",KEY)
        lease=locks();assert len(lease)==1 and lease[0]['mode']=='exclusive';result['lease']=lease
        # Actual trusted desktop Enter VR (not an app/session injection).
        ev_start=len(seeded['events']);start=time.monotonic();p.get_by_role('button',name='Enter VR',exact=True).click();assert time.monotonic()-start<=30
        initialXR=wait('actual stereo current owned r1 source and scope setup',lambda s:qa(s).get('scopeReady') is True and qa(s).get('phase')=='setup' and any(stereo_frame(f,raw,url) and source_row(f['audit'],raw) for f in s['frames']),vr=True)
        assert trusted_button(initialXR['events'][ev_start:],label='Enter VR')
        assert initialXR['raw']==raw and locks()==lease and not initialXR['routeChanges']
        mark=len(initialXR['writes']);bench=initialXR['bench'];power=qa(initialXR)['powerRay'];assert arr(power['origin'],3) and arr(power['direction'],3)
        def unchanged(s):
          assert s['raw']==raw and s['bench']==bench and not [x for x in s['writes'][mark:] if x['key'] in (KEY,BENCH,None)] and not s['routeChanges'] and locks()==lease
        def newest(s):
          frames=[f for f in s['frames'] if stereo_frame(f,s['raw'],url)]
          assert frames;return frames[-1]
        def actual_source(f,hand):
          rows=[s for s in f['thumb'] if s['hand']==hand and s['handTracking'] is False]
          assert len(rows)==1 and rows[0]['profile']==PROFILE and rows[0]['mapping']=='xr-standard' and len(rows[0]['buttons'])==7 and rows[0]['axes']==[None,None,0,0];return rows[0]
        def aim(hand,ray):
          assert arr(ray['origin'],3) and arr(ray['direction'],3) and abs(math.hypot(*ray['direction'])-1)<1e-6
          pre=xr_healthy(read_xr());serial=newest(pre)['serial'];unchanged(pre) if qa(pre)['phase']!='complete' else None
          # One deliberate public IWER controller aim, not an app event or
          # private source action; prove its real subsequent frame pose.
          p.evaluate("""([hand,r])=>{const c=questEmu.controllers[hand],d=r.direction,x=d[1],y=-d[0],w=1-d[2],n=Math.hypot(x,y,w);
            if(n<1e-8)c.quaternion.set(0,1,0,0);else c.quaternion.set(x/n,y/n,0,w/n);c.position.set(...r.origin);}""",[hand,ray])
          a=wait('actual current controller aim '+hand,lambda s:any(f['serial']>serial and stereo_frame(f,raw,url) and ray_pose(actual_source(f,hand)['ray'],ray) for f in s['frames']),30,vr=True)
          result['actions'].append({'name':'actual public controller aim '+hand,'ray':ray,'frame':newest(a)['serial']});save();return a
        def edge(hand,value,expected,ray,viewer,button='trigger',cancel=False):
          rec={'hand':hand,'button':button,'value':value,'expected':expected,'cancel':cancel,'verified':False,'samples':[]};result['edges'].append(rec);save()
          issued=time.monotonic();deadline=issued+EDGE_SECONDS
          try:
            cmd=p.evaluate('a=>qaVirtualXREdge(a)',[hand,button,value,cancel]);returned=time.monotonic();rec.update(command=cmd,issued=issued,returned=returned,deadline=deadline);save();assert cmd and returned<=deadline
            def observe():
              s,phase_status=xr_health(read_xr(),allow_pending=True);received=time.monotonic()
              current={'now':s['browserNow'],'timeOrigin':s['timeOrigin']}
              candidates=[x for x in s['buttons'] if x['hand']==hand and x['handTracking'] is False]
              assert len(candidates)==1 and candidates[0]['profile']==PROFILE
              source=candidates[0];thumb_frame=None
              if button=='thumbrest':
                candidates=[(g,actual_source(g,hand)) for g in s['frames'] if g['serial']>cmd['serial'] and stereo_frame(g,raw,url)]
                for g,x in candidates:
                  if x['buttons'][6]['pressed'] is bool(value) and x['buttons'][6]['value']==value:thumb_frame={'serial':g['serial'],'returnedAt':g['returnedAt'],'source':x['id'],'pressed':x['buttons'][6]['pressed'],'value':x['buttons'][6]['value']}
              sample={**current,'healthy':s['renderer']['contextLost'] is False,'visible':s['sessionVisible'],'source':source['id'],'events':s['rawEvents'][cmd['rawStart']:],'thumbFrame':thumb_frame}
              raw_status=edge_match(cmd,sample,expected,ray,viewer,issued,returned,received,deadline)
              # Preserve actual raw observations even during an explicitly
              # recognized previous-phase audit publication lag. Completion
              # still requires the current audit within the same deadline.
              status='waiting' if raw_status=='complete' and phase_status=='pending' else raw_status
              rec['samples'].append({'received':received,'status':status,'rawStatus':raw_status,'phaseAuditStatus':phase_status,'observationHost':s['observationHost'],'leaseObservation':s['leaseObservation'],'actualLease':s['actualLease'],'sample':sample});save();assert status in ('waiting','complete'),status
              return status,s, sample
            while True:
              status,s,samp=observe()
              if status=='complete':break
              assert time.monotonic()<deadline;p.wait_for_timeout(min(150,max(1,(deadline-time.monotonic())*1000)))
            first=samp;assert deadline-time.monotonic()>=SETTLE_MS/1000;p.wait_for_timeout(SETTLE_MS)
            status,s,samp=observe();assert status=='complete' and same(first['events'],samp['events'])
            rec['verified']=True;save();return s
          except BaseException:
            rec['failure']=traceback.format_exc();save();raise
        def pair(hand,ray,viewer,cancel=False):
          edge(hand,1,['selectstart'],ray,viewer);return edge(hand,0,['selectend'] if cancel else ['select','selectend'],ray,viewer,cancel=cancel)
        def phase(s,name):return qa(s).get('phase')==name
        # Independent actual natural-frame source/neutral witness and one
        # binary thumbrest press/release. No raw select, no auto-open.
        f=newest(initialXR);right=actual_source(f,'right');assert right['buttons'][6]=={'value':0,'pressed':False} and right['ray']
        old_events=len(initialXR['rawEvents']);vray={'origin':right['ray'][12:15],'direction':[-right['ray'][8],-right['ray'][9],-right['ray'][10]]}
        held=edge('right',1,[],vray,f['viewer'],button='thumbrest');assert phase(held,'setup');unchanged(held)
        armed=edge('right',0,[],vray,f['viewer'],button='thumbrest');assert phase(armed,'armed') and qa(armed)['armObserved'] is True and qa(armed)['edges']==[] and qa(armed)['panelState'] is None and len(armed['rawEvents'])==old_events;unchanged(armed)
        def verified_frame(kind,seconds=90):
          witness={}
          def pred(s):
            if not s['frames']:return False
            f=s['frames'][-1];q=actual_draw_frame(f,kind,raw,url)
            current=qa(s).get(kind)
            if q and isinstance(current,dict) and current.get('frameId')==q['frameId'] and current.get('naturalTime')==f['time'] and f['app']['phase']==qa(s)['phase']:
              witness.update(frame=f,match=q);return True
            return False
          s=wait('current actual same natural stereo '+kind+' source/plane draw',pred,seconds,vr=True);unchanged(s)
          result.setdefault('actualDrawWitnesses',[]).append({'kind':kind,**witness});save();return s,witness['frame'],witness['match']
        ss,tag_frame,tag_match=verified_frame('tag');assert phase(ss,'armed')
        tag_d=tag_match['app'];tag_ray={'origin':tag_frame['viewer'][12:15],'direction':normalize([a-b for a,b in zip(tag_d['aimPointRef'],tag_frame['viewer'][12:15])])}
        # Wrong physical source while armed may not fall through.
        aim('right',power);miss=pair('right',power,tag_frame['viewer']);unchanged(miss);assert phase(miss,'armed') and all(x['accepted'] is False for x in qa(miss)['edges'][-2:])
        # Actual canceled end-only tag cannot open a panel.
        aim('right',tag_ray);cancelled=pair('right',tag_ray,tag_frame['viewer'],cancel=True);unchanged(cancelled);assert phase(cancelled,'armed') and qa(cancelled)['panelState'] is None and qa(cancelled)['edges'][-1]['accepted'] is True
        # Same actual controller and stationary source on a new real trigger.
        opened=pair('right',tag_ray,tag_frame['viewer']);unchanged(opened);assert phase(opened,'active');e=qa(opened)['edges'][-2:]
        assert [x['phase'] for x in e]==['selectstart','select'] and all(x['kind']=='nameplate' and x['accepted'] is True and type(x['face']) is int for x in e) and e[0]['face']==e[1]['face']==209 and near(e[0]['point'],e[1]['point'],1e-9) and near(e[0]['point'],tag_d['aimPointWorldM'],1e-5)
        active=wait('actual current virtual content in fixed world plane',lambda s:phase(s,'active') and (qa(s).get('observation') or {}).get('valid') is True and (qa(s).get('panelState') or {}).get('visible') is True,90,vr=True);unchanged(active)
        o=qa(active)['observation'];assert o['panelIdentityCurrent'] is True and o['nonphysical'] is True and o['clearanceCurrent'] is False and o['completeScene'] is False and o['geometryValid'] is False and o['inputAuthority'] is False
        # Actual deliberate public emulator head orientation. Same head
        # position/raw/source plane; no app camera, forced renderer, resize
        # or pending input. Independent current view after natural frames.
        prior=newest(active);model=qa(active)['panelState']['matrixWorld'];assert near(model,desktop.matrix(ROW,True),1e-9)
        point=apply(invert(prior['app']['rigWorld']),[model[12],model[13],model[14],1])[:3]
        q=head_quaternion([a-b for a,b in zip(point,prior['viewer'][12:15])]);old_device=active['device']
        assert all(not b['pressed'] for x in active['buttons'] for b in x['buttons'])
        p.evaluate('q=>questEmu.quaternion.set(...q)',q)
        looked=wait('actual ordinary emulated head look, same position',lambda s:phase(s,'active') and any(f['serial']>prior['serial'] and stereo_frame(f,raw,url) and near(f['viewer'][12:15],prior['viewer'][12:15],1e-9) and near([-f['viewer'][8],-f['viewer'][9],-f['viewer'][10]],quaternion_forward(q),1e-6) for f in s['frames']),30,vr=True)
        assert near(looked['device']['position'],old_device['position'],0) and near(looked['device']['quaternion'],q,1e-6);unchanged(looked)
        result['headLook']={'before':prior,'requestedQuaternion':q,'actualDevice':looked['device'],'actualAfter':newest(looked)};save()
        active,pane_frame,pane_match=verified_frame('pane')
        # A second genuinely submitted same-stereo pane frame, not a
        # duplicated receipt. Each must independently meet both eye gates.
        next_frame=wait('second actual valid pane draw',lambda s:any(f['serial']>pane_frame['serial'] and actual_draw_frame(f,'pane',raw,url) for f in s['frames']),90,vr=True);unchanged(next_frame)
        f2=next(f for f in reversed(next_frame['frames']) if f['serial']>pane_frame['serial'] and actual_draw_frame(f,'pane',raw,url));m2=actual_draw_frame(f2,'pane',raw,url)
        assert m2['frameId']>pane_match['frameId'] and m2['app']['nodeId']==pane_match['app']['nodeId'] and m2['app']['textureId']==pane_match['app']['textureId'] and m2['actualDrawTextureId']==pane_match['actualDrawTextureId']
        result['secondPane']={'frame':f2,'match':m2};save()
        def capture(name,vr=True):
          before=xr_healthy(read_xr()) if vr else desktop_healthy(read());t=time.monotonic()
          png=p.screenshot(path=str(out/(name+'.png')),timeout=60000);elapsed=time.monotonic()-t
          after=xr_healthy(read_xr()) if vr else desktop_healthy(read());assert elapsed<=60 and before['raw']==after['raw'] and before['renderer']['same'] and after['renderer']['same']
          im=Image.open(io.BytesIO(png)).convert('RGB');colors=im.getcolors(im.width*im.height)
          assert list(im.size)==BUFFER and colors and len(colors)>=16
          if vr:
            actual=[]
            for state in (before,after):
              mr=state['renderer']['mirrorRect'];assert mr and mr['display']!='none' and mr['visibility']=='visible' and arr(mr['rect'],4) and mr['rect'][2]>0 and mr['rect'][3]>0
              assert phase(state,'active') and state['frames']
              match=actual_draw_frame(state['frames'][-1],'pane',raw,url);assert match and qa(state)['pane']['frameId']==match['frameId']
              actual.append(match)
            assert before['renderer']['mirrorRect']==after['renderer']['mirrorRect'] and all(actual[0]['app'][k]==actual[1]['app'][k] for k in ('nodeId','geometryId','materialId','textureId','textureVersion','matrixWorld'))
          result['screenshots'].append({'name':name,'sha256':hashlib.sha256(png).hexdigest(),'elapsed':elapsed,'scope':'actual software mirror viewport; no HMD pixels','before':before,'after':after});save();return after
        captured=capture('actual-stereo-virtual-reference');unchanged(captured)
        current,pane_frame,pane_match=verified_frame('pane')
        d=pane_match['app'];viewer=pane_frame['viewer']
        def from_point(point):return {'origin':viewer[12:15],'direction':normalize([a-b for a,b in zip(point,viewer[12:15])])}
        close_ray=from_point(d['closePointRef']);non_close=from_point(d['nonClosePointRef'])
        if args.mode=='loss':
          aim('right',close_ray);started=edge('right',1,['selectstart'],close_ray,viewer);assert phase(started,'active') and qa(started)['edges'][-1]['accepted'] is True;unchanged(started)
          loss=p.evaluate('qaVirtualXRLose()');result['deliberateLoss']=loss;save();assert loss and loss['lost'] is True and loss['clearBefore'] is True and loss['clearDuring'] is False and loss['releaseRequested'] is True and loss['raw']==raw
          lost=wait('actual trusted renderer loss and sticky virtual refusal',lambda s:s['renderer']['contextLost'] is True and any(x['type']=='webglcontextlost' and x['trusted'] is True and x['exact'] is True for x in s['contextEvents']) and phase(s,'failed'),90,loss=True)
          assert lost['raw']==raw and not [x for x in lost['writes'][mark:] if x['key'] in (KEY,None)] and qa(lost)['privateEpochAvailable'] is False and qa(lost)['panelState'] is None
          result['actualLoss']=lost;save();assert p.evaluate('qaVirtualXRRestore()') is True
          restored=wait('actual trusted context restoration (document stays retired)',lambda s:s['renderer']['contextLost'] is False and any(x['type']=='webglcontextrestored' and x['trusted'] is True and x['exact'] is True for x in s['contextEvents']),90,loss=True)
          clear=p.evaluate('qaVirtualXRRestoreClear()');assert clear=={'restored':True,'contextLost':False}
          assert restored['raw']==raw and phase(restored,'failed') and qa(restored)['privateEpochAvailable'] is False and not [x for x in restored['writes'][mark:] if x['key'] in (KEY,None)]
          assert [(x['type'],x['trusted'],x['exact'],x['lost']) for x in restored['contextEvents']]==[('webglcontextlost',True,True,True),('webglcontextrestored',True,True,False)]
          assert not [e for e in qa(restored)['edges'][len(qa(started)['edges']):] if e.get('accepted') is True or e.get('dispatcherHandled') is True]
          result['actualRestored']=restored;result['lossClearRestored']=clear;save()
          if not restored['sessionEnded']:p.evaluate('qaVirtualXREnd()')
          peer=c.new_page();resp=peer.goto(peer_url,wait_until='domcontentloaded',timeout=30000);assert resp and resp.status==200
          proof=peer.evaluate("async k=>({raw:localStorage.getItem(k),acquired:await navigator.locks.request(k,{ifAvailable:true},lock=>!!lock)})",KEY)
          assert proof=={'raw':raw,'acquired':True};result['peerProof']=proof;peer.close()
        else:
          aim('right',power);blocked=pair('right',power,viewer);assert phase(blocked,'active') and all(x['accepted'] is False for x in qa(blocked)['edges'][-2:]);unchanged(blocked)
          aim('right',non_close);denied=pair('right',non_close,viewer);assert phase(denied,'active') and all(x['accepted'] is False for x in qa(denied)['edges'][-2:]);unchanged(denied)
          aim('right',close_ray);a=edge('right',1,['selectstart'],close_ray,viewer);assert qa(a)['edges'][-1]['accepted'] is True;unchanged(a)
          aim('right',non_close);stale=edge('right',0,['select','selectend'],non_close,viewer);assert phase(stale,'active') and qa(stale)['privateEpochAvailable'] is False;unchanged(stale)
          # Actual foreign left held across right Close cannot become fresh.
          aim('left',close_ray);foreign=edge('left',1,['selectstart'],close_ray,viewer);assert phase(foreign,'active') and qa(foreign)['raw'][-1]['visited'] is False;unchanged(foreign)
          aim('right',close_ray);closed=pair('right',close_ray,viewer);assert phase(closed,'closed') and qa(closed)['privateEpochAvailable'] is True and qa(closed)['closedPanel']['visible'] is False;unchanged(closed)
          stale_foreign=edge('left',0,['select','selectend'],close_ray,viewer);assert phase(stale_foreign,'closed') and qa(stale_foreign)['raw'][-1]['visited'] is False;unchanged(stale_foreign)
          result['closed']=stale_foreign;save()
          aim('right',power);fresh_down=edge('right',1,['selectstart'],power,viewer);assert phase(fresh_down,'closed') and qa(fresh_down)['edges'][-1]['dispatcherHandled'] is True;unchanged(fresh_down)
          complete=edge('right',0,['select','selectend'],power,viewer);assert phase(complete,'complete') and qa(complete)['privateEpochAvailable'] is False and qa(complete)['edges'][-1]['dispatcherHandled'] is True and locks()==lease
          off=literal(complete['raw']);assert off['schema']==z['schema'] and same(off['programBank'],z['programBank']) and all(same(off['activeRun'][k],z['activeRun'][k]) for k in ('padMap','operations','orientationWitnesses','programWitnesses')) and off['activeRun']['setup']['power'] is False and off['activeRun']['sampleId']==z['activeRun']['sampleId'] and type(off['activeRun']['revision']) is int and off['activeRun']['revision']==1 and same(off['activeRun']['events'][:-1],z['activeRun']['events']) and off['activeRun']['events'][-1]['action']=='power'
          assert len([w for w in complete['writes'][mark:] if w['key']==KEY])==1 and complete['bench']==bench and not complete['routeChanges']
          result['freshOrdinary']={'raw':complete['raw'],'sha256Utf16LE':hashlib.sha256(complete['raw'].encode('utf-16le')).hexdigest(),'state':complete};save()
          p.evaluate('qaVirtualXREnd()')
          after=wait('actual ordinary desktop restored after actual XR end',lambda s:s['sessionEnded'] is True and not s['sessionVisible'] and s['same'] and s['renderer']['same'] and s['renderer']['connected'] and s['raw']==complete['raw'] and any(e['type']=='end' for e in s['sessionEvents']))
          assert after['contextEvents']==[] and after['raw']==complete['raw'];result['desktopAfter']=after;capture('actual-desktop-after-xr',vr=False)
        sr=result['source'];assert sr and sr['status']==200;body=sr['body'];assert body['id']=='08-02' and body['media']==[] and [r['url'] for r in body['handbooks']]==[desktop.OEM] and [r['url'] for r in body['photos']]==[desktop.KTH] and 'Licensed reading copy unavailable' in body['handbooks'][0]['rights']
        assert result['world']==[{'url':world,'method':'GET','cookie':False,'auth':False}]
        assert result['peer']==([{ 'url':peer_url,'method':'GET','cookie':False,'auth':False}] if args.mode=='loss' else [])
        result['storageBoundary']=len(result['storageEvents'])
        final=read(True);strict(final);result['final']=final
        expected={'raw':raw if args.mode=='loss' else complete['raw'],'bench':bench,'mark':mark,
          'sourceWrites':[] if args.mode=='loss' else [w for w in complete['writes'][mark:] if w['key'] in (KEY,None)],
          'lease':[] if args.mode=='loss' else lease}
        if args.mode=='healthy':
          assert len(expected['sourceWrites'])==1 and expected['sourceWrites'][0]['key']==KEY and expected['sourceWrites'][0]['kind']=='setItem'
        held=locks();assert late_custody_ok(final,expected,held)
        result['terminalCustody']={'expected':expected,'actualLease':held};save();candidate=True
      except BaseException:
        result['failure']=traceback.format_exc();save();raise
    except BaseException:
      if 'failure' not in result:result['failure']=traceback.format_exc()
      save();raise
    finally:
      if p is not None:
        try:
          last=read(True);result['partialFinal']=last;strict(last)
          if candidate:
            held=locks();ok=late_custody_ok(last,expected,held) and last['sessionEnded'] is True and last['device']['frameClearEnabled'] is True
            result['lateCustody']={'verified':ok,'actualLease':held}
            if not ok:raise AssertionError('late exact raw/bench/source-write/lease mismatch')
        except Exception as exc:result['errors'].append({'finalObservation':str(exc)})
        # If deliberate loss interrupted a partial run, end the real
        # session before restoring the documented emulator clear option.
        try:
          if args.mode=='loss' and p.evaluate('questEmu.frameClearEnabled') is False:
            if p.evaluate('qaVirtualXRRead().sessionVisible'):p.evaluate('qaVirtualXREnd()')
            result['cleanupLossFlag']=p.evaluate('qaVirtualXRRestoreClear()')
            if candidate:raise AssertionError('late emulator clear flag changed after successful loss recovery')
        except Exception as exc:result['errors'].append({'lossCleanup':str(exc)})
        if not candidate:
          try:p.screenshot(path=str(out/'final-or-failed.png'),timeout=20000)
          except Exception as exc:result['failureScreenshot']=str(exc)
      # Actual observed lifecycle, not merely close() returning. Each step
      # is independent so a failed earlier cleanup still attempts the rest.
      for name,obj in (('context',c),('browser',b),('playwright',pw),('server',server)):
        receipt={'name':name,'ok':False}
        try:
          if obj is None:
            if name=='playwright' and manager is not None:
              # Failed start can still own a partially created driver; try
              # the public context-manager exit, without claiming success.
              manager.__exit__(None,None,None)
            raise RuntimeError(name+' was not created')
          if name=='context':
            obj.close();receipt.update(closedEvent=context_closed==[True],closedPages=len(closed_pages),
              allPagesClosed=len(watched)==len(closed_pages) and all(x.is_closed() and closed_pages.count(x)==1 for x in watched) and not obj.pages)
            receipt['ok']=receipt['closedEvent'] and receipt['allPagesClosed']
          elif name=='browser':
            obj.close();receipt.update(disconnectedEvent=browser_disconnected==[True],connected=obj.is_connected())
            receipt['ok']=receipt['disconnectedEvent'] and receipt['connected'] is False
          elif name=='playwright':
            obj.stop();receipt.update(stopReturned=True,ok=True)
          else:
            receipt.update(obj.close());receipt['ok']=all(receipt[k] is True for k in ('shutdown','socketClosed','threadJoined','logClosed'))
          if not receipt['ok']:raise RuntimeError(name+' lifecycle not conclusively closed')
        except BaseException as exc:result['errors'].append({'cleanup':name,'error':str(exc)});receipt.update(ok=False,error=str(exc))
        result['cleanup'].append(receipt);save()
      # All late event callbacks above remain unfiltered; no verification
      # before Playwright, server socket, request workers and thread retire.
      result['verified']=acceptance(result,candidate,origin);save()
    assert result['verified'],(result['errors'],result['warnings'])
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--artifacts');p.add_argument('--public');p.add_argument('--mode',choices=('healthy','loss'),default='healthy');p.add_argument('--pure',action='store_true');args=p.parse_args()
    if args.pure:pure()
    else:
      assert args.artifacts
      assert args.public
      run(args)
