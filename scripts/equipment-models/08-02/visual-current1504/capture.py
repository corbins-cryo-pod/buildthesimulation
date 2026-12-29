"""Local-only exact1504 disposable visual harness draft; no actual browser run claimed.
Two reversible module projections at the loopback server, never written to dist.
Raw immutable Git public source ONLY; MIT-branded built artwork is intentionally
not interchangeable with the pinned raw source (no production build claim).
No native installed/legacy comparator qualification is provided here.
"""
import argparse, hashlib, http.server, io, json, math, os, pathlib, threading, time
from urllib.parse import urlsplit
ROOT = pathlib.Path(__file__).resolve().parent
SOURCE='public/equipment-prototypes/08-02/current/scene.mjs'
APP_SHA='a3c984db8276c5e14babd4ed251129fbb05b0b6835b641cf4a36d53e36ec340b'
SCENE_SHA='e18bc84eb57f1b1d952e9ac91c3cb0e1a89aa3f4715306d7598ba505f38c9cb6'
INDEX_SHA='6d85f3cbb9f804f5034bb67c03ee4f541c42673a196f8c52426b3e8167a9eed1'
ARCHIVE_SHA='0e4ad197ce8a6947157f2dee0d537376cdf7ceedd8522eafaa3ff1a966224316'
HEAD='1504fa7db7af490827f47ea210a6772406c8283f'
BASE='/equipment-prototypes/08-02/current/'
FLAG='visual1504QA=1'
KEY='bts.instrument.08-02.session.v2'
POSES=('front','rear','side','threeQuarter','operator','keypad','exposedTool')
def sha(b):return hashlib.sha256(b).hexdigest()
def project_app(source):
    if sha(source)!=APP_SHA:raise ValueError('exact original app hash mismatch')
    old=b"g=await buildScene($('scene'),()=>s,act,profile,freezeAfterGraphicsLoss,sourcePick,paintSource);"
    new=b"""g=await buildScene($('scene'),()=>s,act,profile,freezeAfterGraphicsLoss,sourcePick,paintSource,()=>{
      try{return {owner:g,session,state:s,raw:{raw:storage.getItem(STORAGE_KEY),phase:s.phase,revision:s.assembly.revision,events:session.events.length,lease:lease.held(),storageBlocked,graphicsLost,recoveryBlocked:journal.recoveryBlocked,current:journal.isCurrent(),pending:!!s.assembly.pending,accepted:s.assembly.bonds.length,resultOK:s.result?.ok??null,readyAt:Math.max(s.searchReadyAt,s.stageReadyAt,s.headReadyAt,s.manualReadyAt??0)}};}catch{return null;}
    });"""
    if source.count(old)!=1:raise ValueError('unique app owner seam missing')
    out=source.replace(old,new,1);assert out.replace(new,old,1)==source
    return out
def project(source):
    if sha(source)!=SCENE_SHA:raise ValueError('exact original scene hash mismatch')
    old=b""" function drawActual(advanced,time,poseReady,activeCamera){
  if(!checkGraphicsAvailable())return;
  renderer.render(scene,activeCamera);
  if(checkGraphicsAvailable())gate.drawn(advanced,time,poseReady);
 }"""
    new=b""" const visualReview=createVisualReview({T,renderer,scene,root:bts,host,getOwner:visualOwner,
  sceneState:()=>({physicalInput:seen!==null?'semi':drag?.kind??(manualInput?.kind==='pointer'?'manual':null)}),
  parked:()=>{const s=get();return !physicalHeld()&&!manualInput&&s.phase==='reset'&&!scopeActive&&!sourceActive()&&machine.cyclePoseReady(s)&&performance.now()>=Math.max(s.searchReadyAt,s.stageReadyAt,s.headReadyAt,s.manualReadyAt??0);},
  normalAllowed:()=>!scopeActive&&!sourceActive(),ready:()=>machine.cyclePoseReady(get())&&gate.audit(get(),machine.cyclePoseReady(get())).finalPainted,invalidate});
 if(visualReview){
  const api=Object.freeze({request:visualReview.request,read:visualReview.read,release:visualReview.release,state:visualReview.stateRead});
  Object.defineProperty(window,'visual1504Review',{value:api,configurable:true});
  life.defer(102,'isolated visual QA observation',()=>{visualReview.dispose();delete window.visual1504Review;});
 }
 function drawActual(advanced,time,poseReady,activeCamera){
  if(!checkGraphicsAvailable())return;
  const reviewFrame=visualReview?.before(activeCamera);let complete=false;
  try{renderer.render(scene,reviewFrame?.camera??activeCamera);complete=true;}
  finally{visualReview?.after(reviewFrame,complete);}
  if(checkGraphicsAvailable()){gate.drawn(advanced,time,poseReady);visualReview?.normalReturned(activeCamera,reviewFrame?.camera??activeCamera,complete);}
 }"""
    if source.count(old)!=1:raise ValueError('unique original normal render seam missing')
    prefix=b"import {createVisualReview} from '/__qa_visual__/review.mjs';\n"
    sig=b'onSourceView=()=>{})'
    qsig=b'onSourceView=()=>{},visualOwner=()=>null)'
    if source.count(sig)!=1:raise ValueError('unique scene owner seam missing')
    out=prefix+source.replace(sig,qsig,1).replace(old,new,1)
    assert out[len(prefix):].replace(new,old,1).replace(qsig,sig,1)==source
    return out
def verify_base(public):
    paths={'app':public/BASE.strip('/')/'app.mjs','scene':public/BASE.strip('/')/'scene.mjs','index':public/BASE.strip('/')/'index.html','archive':public/'equipment-prototypes/08-02/index.html'}
    for k,p in paths.items():
        if sha(p.read_bytes())!={'app':APP_SHA,'scene':SCENE_SHA,'index':INDEX_SHA,'archive':ARCHIVE_SHA}[k]:raise ValueError('pinned '+k+' mismatch')
    return paths
MANIFEST_SHA='751803b1e4b43bc5139bc71a0c1aa49756a10c219f849d9bf03f3677d890c5af'
def manifest_bytes(raw):
    if sha(raw)!=MANIFEST_SHA:raise ValueError('exact raw dependency manifest mismatch')
    manifest=json.loads(raw)
    if len(manifest)!=51:raise ValueError('dependency count mismatch')
    return manifest
def verify_runtime(public):
    manifest=manifest_bytes((ROOT/'source-git-pins.json').read_bytes())
    served={}
    for rel,git in manifest.items():
        b=(public/rel).read_bytes();actual=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
        if actual!=git:raise ValueError('runtime source pin mismatch '+rel)
        served[rel]={'git':git,'sha256':sha(b),'bytes':len(b)}
    return served
def pinned_path(path,runtime):
    # Exact stock directory URLs resolve to their separately pinned index.
    aliases={BASE:BASE.lstrip('/')+'index.html','/equipment-prototypes/08-02/':'equipment-prototypes/08-02/index.html'}
    rel=aliases.get(path,path[1:] if path.startswith('/') else None)
    return rel if rel in runtime and (path in aliases or path=='/'+rel) else None
def png_dims(b):
    import struct
    if b[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError('not PNG')
    return struct.unpack('>II',b[16:24])
def vector(x,n):
    return type(x) is list and len(x)==n and all(type(v) in (int,float) and math.isfinite(v) for v in x)
def close(a,b,tol=1e-9):return vector(a,len(b)) and all(abs(x-y)<=tol for x,y in zip(a,b))
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def norm(a):
    d=math.sqrt(dot(a,a));return [x/d for x in a]
def point(m,p,w=1):return [sum(m[j*4+i]*p[j] for j in range(3))+w*m[12+i] for i in range(3)]
def rigid(m):
    if not vector(m,16) or not close([m[3],m[7],m[11],m[15]],[0,0,0,1]):return False
    a,b,c=[m[k:k+3] for k in (0,4,8)]
    return close([dot(a,a),dot(b,b),dot(c,c),dot(a,b),dot(a,c),dot(b,c),dot(cross(a,b),c)],[1,1,1,0,0,0,1])
def expected_camera(frame,name):
    specs={'front':([0,.265,2],[0,.265,0],1.2),'rear':([0,.265,-2],[0,.265,0],1.2),
      'side':([2,.265,0],[0,.265,0],1.2),'threeQuarter':([1.4,.95,1.4],[0,.265,0],1.2),
      'operator':([0,.55,.95],[0,.18,.10],.82),'keypad':([-.201,.335,.380],[-.201,.0774,.203],.23),
      'exposedTool':([-.20,.33,.38],[0,.2277,.0840],.28)}
    eye,target,width=specs[name];eye=point(frame,eye);target=point(frame,target);up=point(frame,[0,1,0],0)
    z=norm([a-b for a,b in zip(eye,target)]);x=norm(cross(up,z));y=cross(z,x)
    world=x+[0]+y+[0]+z+[0]+eye+[1]
    near,far=.001,12;h=width*3/4
    projection=[2/width,0,0,0,0,2/h,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1]
    return world,projection,[-width/2,width/2,h/2,-h/2]
def named(x):return type(x) is str and bool(x)
def number(x):return type(x) in (int,float) and math.isfinite(x)
def camera_ok(c,kind):
    if type(c) is not dict or c.get('type')!=kind or not named(c.get('uuid')):return False
    if not rigid(c.get('world')) or not vector(c.get('projection'),16) or not vector(c.get('position'),3) or not close(c['position'],c['world'][12:15]) or not vector(c.get('quaternion'),4):return False
    x,y,z,w=c['quaternion']
    if abs(dot(c['quaternion'],c['quaternion'])-1)>1e-9:return False
    r=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),0,2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),0,2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y),0]+c['position']+[1]
    if not close(c['world'],r) or not number(c.get('near')) or not number(c.get('far')) or not 0<c['near']<c['far']:return False
    if kind=='PerspectiveCamera':
        v=c.get('perspective')
        if type(v) is not dict or set(v)!={'fov','zoom','aspect'} or not all(number(k) for k in v.values()) or not (0<v['fov']<180 and v['zoom']>0 and v['aspect']>0) or c.get('planes') is not None:return False
        f=v['zoom']/math.tan(math.radians(v['fov'])/2);n,far=c['near'],c['far']
        return close(c['projection'],[f/v['aspect'],0,0,0,0,f,0,0,0,0,-(far+n)/(far-n),-1,0,0,-2*far*n/(far-n),0])
    return c.get('perspective') is None and vector(c.get('planes'),4)
def valid_receipt(q,name,metric):
    if not isinstance(q,dict) or q.get('failed') is not None:return False
    r=q.get('receipt')
    if not isinstance(r,dict) or r.get('name')!=name:return False
    try:
        c=r['actualCamera'];ordinary=r['ordinaryCamera'];d=r['dims'];raw=r['raw'];draws=r['draws'];visual=r['visual']
        if (r['contextHealthy'] is not True or r['sourceDrawsOnly'] is not True or r['inputAuthority'] is not False or
            r['physicalFitVerified'] is not False or r['installedVerified'] is not False or raw['lease'] is not True or
            any(raw[k] is not False for k in ('storageBlocked','graphicsLost','recoveryBlocked')) or raw['current'] is not True or
            type(raw['pending']) is not bool or type(raw['accepted']) is not int or raw['accepted']<0 or not number(raw['readyAt']) or
            (raw['resultOK'] is not None and type(raw['resultOK']) is not bool) or
            not vector(d['css'],4) or any(x<0 for x in d['css'][:2]) or any(x<=0 for x in d['css'][2:]) or
            any(type(d[k]) is not list or len(d[k])!=2 or any(type(v) is not int or v<=0 for v in d[k]) for k in ('canvas','buffer')) or not number(d['dpr']) or d['dpr']<=0 or
            d['canvas']!=d['buffer'] or visual not in ({'theme':'light','background':0xe8dfce},{'theme':'dark','background':0x302f2d}) or
            not camera_ok(ordinary,'PerspectiveCamera') or not camera_ok(c,'OrthographicCamera' if metric else 'PerspectiveCamera') or
            (metric and c['uuid']==ordinary['uuid']) or (not metric and c!=ordinary) or
            not named(r['root']) or not named(r['scene']) or r['root']==r['scene'] or not rigid(r['frame']) or
            not named(c['uuid']) or not rigid(c['world']) or not vector(c['projection'],16) or not vector(c['position'],3) or
            not close(c['position'],c['world'][12:15]) or not vector(c['quaternion'],4) or abs(dot(c['quaternion'],c['quaternion'])-1)>1e-9 or
            type(r['serial']) is not int or r['serial']<1 or type(r['rendererFrame']) is not int or r['rendererFrame']<1 or
            type(r['calls']) is not int or r['calls']<=0 or type(r['triangles']) is not int or r['triangles']<=0 or
            type(raw['events']) is not int or raw['events']<0 or type(raw['revision']) is not int or raw['revision']<0 or
            (raw['raw'] is not None and type(raw['raw']) is not str) or
            type(draws) is not list or not draws):return False
        for row in draws:
            if type(row) is not dict or set(row)!={'name','uuid','geometry','material','indexCount','group'} or not all(named(row[k]) for k in ['name','uuid','geometry','material']):return False
            if row['indexCount'] is not None and (type(row['indexCount']) is not int or row['indexCount']<=0):return False
            if row['group'] is not None and (type(row['group']) is not dict or set(row['group'])!={'start','count','materialIndex'} or any(type(v) is not int or v<0 for v in row['group'].values()) or row['group']['count']==0):return False
        meshes={row['uuid'] for row in draws};geos={row['geometry'] for row in draws};materials={row['material'] for row in draws}
        if meshes&geos or meshes&materials or geos&materials or ({r['root'],r['scene'],c['uuid'],ordinary['uuid']} & (meshes|geos|materials)) or c['uuid'] in (r['root'],r['scene']) or ordinary['uuid'] in (r['root'],r['scene']):return False
        if metric:
            world,projection,planes=expected_camera(r['frame'],name)
            if (c['type']!='OrthographicCamera' or not close(c['planes'],planes) or not close(c['world'],world) or not close(c['projection'],projection) or c['near']!=.001 or c['far']!=12 or
                d['css'][2:]!=[1600,1200] or d['canvas']!=[1600,1200] or d['buffer']!=[1600,1200] or d['dpr']!=1 or raw['phase']!='reset'):return False
        elif c['type']!='PerspectiveCamera':return False
        return True
    except (KeyError,TypeError,ValueError,ZeroDivisionError):return False
def stable(a,b):
    # Natural further draws may increment the frame number, never change
    # source/current camera/context identity or raw state for this capture.
    keys=('name','serial','root','scene','frame','actualCamera','ordinaryCamera','dims','raw','visual')
    return all(a[k]==b[k] for k in keys) and b['rendererFrame']>=a['rendererFrame']
def pure(public):
    paths=verify_base(public);source=paths['scene'].read_bytes();out=project(source);assert b'journal.isCurrent()' in project_app(paths['app'].read_bytes())
    assert out.count(b'renderer.render(scene,reviewFrame?.camera??activeCamera)')==1
    assert out.count(b'renderer.render(scene,activeCamera)')==0
    assert out.count(b"machine.cyclePoseReady(s)&&performance.now()>=Math.max(s.searchReadyAt,s.stageReadyAt,s.headReadyAt,s.manualReadyAt??0)")==1
    try:project(source+b' ');raise AssertionError('changed source admitted')
    except ValueError:pass
    try:project_app(paths['app'].read_bytes()+b' ');raise AssertionError('changed original app admitted')
    except ValueError:pass
    pins=(ROOT/'source-git-pins.json').read_bytes();manifest=manifest_bytes(pins)
    for name in ('64d-artwork','64d-die-artwork','64d-die-mesh','64d-pcb-artwork','64d-pcb-mesh','64d-pcb-plan','buffer'):
        bad=dict(manifest);del bad['simulations/foundry/cleanroom-'+name+'.js']
        try:manifest_bytes(json.dumps(bad).encode());raise AssertionError('omitted dependency admitted')
        except ValueError:pass
    for url,kind in ((BASE,'index'),('/equipment-prototypes/08-02/','archive')):
        rel=pinned_path(url,manifest);assert rel==str(paths[kind].relative_to(public))
        assert sha((public/rel).read_bytes())=={'index':INDEX_SHA,'archive':ARCHIVE_SHA}[kind]
        assert pinned_path('/'+rel,manifest)==rel
        assert pinned_path(url,{k:v for k,v in manifest.items() if k!=rel}) is None
    for url in ('/equipment-prototypes/','/equipment-prototypes/08-02','/equipment-prototypes/08-02/current','/equipment-prototypes/08-02/other','//equipment-prototypes/08-02/index.html','/equipment-prototypes/08-02/../08-02/index.html','/untrusted'):
        assert pinned_path(url,manifest) is None
    assert not valid_receipt({},'front',True)
    frame=[1,0,0,0,0,1,0,0,0,0,1,0,0,.9,0,1];w,p,planes=expected_camera(frame,'front')
    base={'receipt':{'name':'front','root':'r','scene':'s','serial':1,'frame':frame,'actualCamera':{'type':'OrthographicCamera','uuid':'c','world':w,'projection':p,'position':w[12:15],'quaternion':[0,0,0,1],'perspective':None,'planes':planes,'near':.001,'far':12},'ordinaryCamera':{'type':'PerspectiveCamera','uuid':'normal','world':w,'projection':[1.5,0,0,0,0,2,0,0,0,0,-(12+.001)/(12-.001),-1,0,0,-2*12*.001/(12-.001),0],'position':w[12:15],'quaternion':[0,0,0,1],'planes':None,'perspective':{'aspect':4/3,'fov':math.degrees(2*math.atan(.5)),'zoom':1},'near':.001,'far':12},'visual':{'theme':'light','background':0xe8dfce},'dims':{'css':[0,0,1600,1200],'canvas':[1600,1200],'buffer':[1600,1200],'dpr':1},'raw':{'phase':'reset','lease':True,'events':0,'revision':0,'raw':None,'storageBlocked':False,'graphicsLost':False,'recoveryBlocked':False,'current':True,'pending':False,'accepted':0,'resultOK':None,'readyAt':0},'contextHealthy':True,'sourceDrawsOnly':True,'inputAuthority':False,'physicalFitVerified':False,'installedVerified':False,'draws':[{'name':'source','uuid':'m','geometry':'g','material':'a','indexCount':36,'group':None}],'rendererFrame':1,'calls':1,'triangles':1},'failed':None}
    assert valid_receipt(base,'front',True)
    import copy
    for k,v in [('contextHealthy',False),('sourceDrawsOnly',False),('inputAuthority',True),('installedVerified',True),('draws',[])]:
        b=copy.deepcopy(base);b['receipt'][k]=v;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['dims']['buffer']=[800,600];assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['actualCamera']['planes'][1]=.7;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['raw']['lease']=False;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['actualCamera']['world'][12]+=.01;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['actualCamera']['projection'][0]*=2;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['frame'][0]=0;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['draws']=[{}];assert not valid_receipt(b,'front',True)
    for key,value in [('ordinaryCamera',{}),('visual',{'theme':'dark','background':0xe8dfce})]:
        b=copy.deepcopy(base);b['receipt'][key]=value;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['ordinaryCamera']['uuid']='c';assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['actualCamera']['quaternion']=[1,0,0,0];assert not valid_receipt(b,'front',True)
    for bad in (None,'0',float('nan')):
        b=copy.deepcopy(base);b['receipt']['dims']['css'][0]=bad;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['draws'][0]['geometry']='m';assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['raw']['current']=False;assert not valid_receipt(b,'front',True)
    print('Exact source reversible projection + scoped metric predicate pure negatives PASS; no browser')
def run(public,out,chrome):
    from playwright.sync_api import sync_playwright
    from PIL import Image
    paths=verify_base(public);runtime=verify_runtime(public);projected=project(paths['scene'].read_bytes());projected_app=project_app(paths['app'].read_bytes());review=(ROOT/'review.mjs').read_bytes()
    out.mkdir(parents=True,exist_ok=False)
    result={'scope':'disposable isolated standalone technical source camera and ordinary interaction only','head':HEAD,'verified':False,'installedComparison':{'verified':False,'reason':'actual Palace installed private root/render observation not supplied by this standalone fixture'},'legacyComparison':{'verified':False,'reason':'legacy author datum and exact decoded asset not qualified'},'captures':{},'errors':[],'warnings':[],'requests':[],'events':[],'closure':{}}
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=public,**kw)
        def log_message(self,*args):pass
        def do_GET(self):
            p=urlsplit(self.path).path
            if p in (BASE+'scene.mjs',BASE+'app.mjs','/__qa_visual__/review.mjs'):
                b=projected if p.endswith('scene.mjs') else projected_app if p.endswith('app.mjs') else review
                self.send_response(200);self.send_header('Content-Type','application/javascript');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
            rel=pinned_path(p,runtime)
            if rel is None:self.send_error(403,'unpinned QA dependency');return
            self.path='/'+rel
            super().do_GET()
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    origin=f'http://127.0.0.1:{server.server_port}';page=None
    result['origin']=origin;result['runtimeSourcePins']=runtime;result['pins']={'scene':SCENE_SHA,'projectedScene':sha(projected),'app':APP_SHA,'projectedApp':sha(projected_app),'review':sha(review),'index':INDEX_SHA,'archive':ARCHIVE_SHA}
    try:
      with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,headless=False,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(viewport={'width':2200,'height':1600},device_scale_factor=1,color_scheme='light')
        context.on('page',lambda p:(p.on('pageerror',lambda e:result['errors'].append(str(e))),p.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else result['warnings'].append(m.text) if m.type=='warning' else None)))
        context.on('requestfailed',lambda q:result['errors'].append(q.url+': '+str(q.failure)))
        context.on('response',lambda q:(result['requests'].append({'url':q.url,'status':q.status}),result['errors'].append('HTTP '+str(q.status)+' '+q.url) if q.status>=400 else None))
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') and r.request.method=='GET' else (result['errors'].append('blocked '+r.request.method+' '+r.request.url),r.abort()))
        try:
          page=context.new_page()
          page.add_init_script("""(()=>{const rows=[];Object.defineProperty(window,'visualTrustedEvents',{value:rows});for(const k of ['pointerdown','pointerup','lostpointercapture','keydown'])window.addEventListener(k,e=>rows.push({type:e.type,trusted:e.isTrusted,id:e.pointerId??null,code:e.code??null}),true);})()""")
          page.goto(origin+BASE+'?'+FLAG,wait_until='domcontentloaded',timeout=120000)
          def ready(phase=None):
              page.wait_for_function("ph=>{const s=window.visual1504Review?.state();return !!s&&s.ready&&!s.interlock.painted&&!s.interlock.returning&&(!ph||s.phase===ph)}",arg=phase,timeout=45000)
          def audit():return page.evaluate('visual1504Review.state()')
          def click(id,phase=None):page.locator('#'+id).click(timeout=30000);ready(phase)
          def capture(label,name,metric):
              assert page.evaluate('n=>visual1504Review.request(n)',name)
              page.wait_for_function('n=>visual1504Review.read().receipt?.name===n',arg=name,timeout=45000)
              a=page.evaluate('visual1504Review.read()');assert valid_receipt(a,name,metric),str(a)[:600]
              if result['captures']:
                  prior=next(iter(result['captures'].values()))['before'];assert a['receipt']['root']==prior['root'] and a['receipt']['scene']==prior['scene']
                  if metric:assert a['receipt']['raw']==prior['raw']
              loc=page.locator('#scene canvas');assert loc.count()==1
              box=loc.bounding_box();assert box and box['x']>=0 and box['y']>=0
              vp=page.viewport_size;assert box['x']+box['width']<=vp['width'] and box['y']+box['height']<=vp['height']
              assert page.evaluate("""b=>[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>document.elementFromPoint(b.x+x*b.width,b.y+y*b.height)===document.querySelector('#scene canvas')))""",box)
              t=time.monotonic();data=loc.screenshot(timeout=60000);elapsed=time.monotonic()-t
              b=page.evaluate('visual1504Review.read()');assert valid_receipt(b,name,metric) and stable(a['receipt'],b['receipt'])
              dims=png_dims(data);assert not metric or dims==(1600,1200)
              pic=Image.open(io.BytesIO(data)).convert('RGB');pixels=pic.resize((32,24)).getdata();assert len(set(pixels))>=4
              (out/(label+'.png')).write_bytes(data)
              if label=='ordinary-dark':assert a['receipt']['visual']=={'theme':'dark','background':0x302f2d}
              if label=='ordinary-light':assert a['receipt']['visual']=={'theme':'light','background':0xe8dfce}
              if label=='ordinary-mobile':assert vp=={'width':390,'height':844} and dims[0]<=390 and a['receipt']['visual']['theme']=='dark'
              if label=='ordinary-dark':
                  prev=result['captures']['ordinary-light'];assert prev['dimensions']==dims and prev['before']['raw']==a['receipt']['raw']
                  assert prev['before']['actualCamera']==a['receipt']['actualCamera']
                  old=Image.open(out/'ordinary-light.png').convert('RGB');assert old.size==pic.size
                  from PIL import ImageChops
                  assert ImageChops.difference(old,pic).getbbox() is not None
              result['captures'][label]={'before':a['receipt'],'after':b['receipt'],'pngSha256':sha(data),'dimensions':dims,'screenshotSeconds':elapsed,'sampledColors':len(set(pixels))}
              page.evaluate('visual1504Review.release()');ready()
          ready('reset')
          # Fixed QA canvas CSS size; original ResizeObserver owns renderer size.
          page.evaluate("""()=>{const n=document.querySelector('#scene');n.dataset.visual1504Metric='';n.style.width='1600px';n.style.height='1200px';n.style.minWidth='1600px';}""")
          page.locator('#scene canvas').scroll_into_view_if_needed();ready('reset')
          for name in POSES:capture(name,name,True)
          # Existing ordinary ray location measured only on restored normal pixels.
          pt=page.evaluate("wedgeControlPoint('gesture')");assert pt
          page.mouse.move(pt['x'],pt['y']);ready('reset');prior=audit()
          assert page.evaluate("visual1504Review.request('front')")
          page.wait_for_function("visual1504Review.read().receipt?.name==='front'",timeout=45000)
          page.mouse.down();page.mouse.up();ready('reset');now=audit()
          assert now['interlock']['suppressed']>prior['interlock']['suppressed'] and now['interlock']['paired']==0
          for key in ('raw','events','revision','phase','lease','pending','accepted','physicalInput'):assert now[key]==prior[key]
          result['technicalInputSuppression']={'before':prior,'after':now,'actualOrdinaryRay':pt}

          page.evaluate("""()=>{const n=document.querySelector('#scene');n.style.removeProperty('width');n.style.removeProperty('height');n.style.removeProperty('min-width');delete n.dataset.visual1504Metric;}""")
          ready('reset');page.locator('[data-view=threeQuarter]').click();ready('reset')
          # Actual ordinary trusted controls; no technical camera on any operation.
          click('power','reset');click('mount','reset')
          page.locator('#apex').fill('120');page.locator('#apex').press('Tab');ready('reset');click('aim-a','reset')
          page.locator('#scene canvas').scroll_into_view_if_needed();ready('reset')
          pt=page.evaluate("wedgeControlPoint('gesture')");assert pt and page.evaluate("q=>document.elementFromPoint(q.x,q.y)===document.querySelector('#scene canvas')",pt)
          page.mouse.move(pt['x'],pt['y']);page.mouse.down()
          try:
            ready('search1');assert audit()['physicalInput']=='semi' and audit()['revision']==0
            capture('operation-held','ordinary',False)
          finally:page.mouse.up()
          ready('loop');click('aim-b','loop');click('semi','search2');click('semi','reset')
          blocked=audit();assert blocked['revision']==0 and blocked['accepted']==0 and blocked['pending'] is False
          assert blocked['resultOK'] is False
          # Actual refused two-contact virtual cycle, not merely a preview.
          capture('operation-blocked','ordinary',False)
          page.locator('#apex').fill('160');page.locator('#apex').press('Tab');ready('reset')
          click('aim-a','reset');click('semi','search1');click('semi','loop');click('aim-b','loop');click('semi','search2');click('semi','reset')
          parked=audit();assert parked['revision']==1 and parked['accepted']==1 and parked['pending'] is False
          # Blocked cycle created no edge; explicit passing teaching cycle created one.
          page.locator('[data-view=contact]').click();ready('reset');capture('operation-parked','ordinary',False)
          result['events']=page.evaluate('visualTrustedEvents');assert any(e['type']=='pointerdown' and e['trusted'] is True for e in result['events'])
          page.locator('[data-view=threeQuarter]').click();ready('reset');page.locator('#scene canvas').scroll_into_view_if_needed();capture('ordinary-light','ordinary',False)
          page.locator('[data-theme-toggle]').click();ready('reset');capture('ordinary-dark','ordinary',False)
          page.set_viewport_size({'width':390,'height':844});ready('reset');page.locator('[data-view=front]').click();ready('reset');page.locator('#scene canvas').scroll_into_view_if_needed();capture('ordinary-mobile','ordinary',False)
          result['scopeVerified']=True
        except Exception as exc:
          result['failure']=repr(exc)
          if page:
            try:page.screenshot(path=out/'failure.png',timeout=15000)
            except Exception:pass
          raise
        finally:
          try:context.close();result['closure']['contextClosed']=True
          except Exception as exc:result['errors'].append('context close: '+repr(exc))
          finally:
            try:browser.close();result['closure']['browserClosed']=True
            except Exception as exc:result['errors'].append('browser close: '+repr(exc))
      result['closure']['playwrightExited']=True
    finally:
      server.shutdown();server.server_close();thread.join(10);result['closure']['serverStopped']=not thread.is_alive()
      result['verified']=result.get('scopeVerified') is True and not result['errors'] and not result['warnings'] and all(result['closure'].get(k) is True for k in ['contextClosed','browserClosed','playwrightExited','serverStopped'])
      # No formal eight-pose pass: installed comparison and visible named
      # exposed-surface proof remain separately unresolved.
      result['standardRenderSetVerified']=False
      (out/'result.json').write_text(json.dumps(result,indent=2,allow_nan=False))
    if not result['verified']:raise AssertionError('scoped standalone observation not verified')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--public',type=pathlib.Path,required=True);p.add_argument('--pure',action='store_true');p.add_argument('--out',type=pathlib.Path);p.add_argument('--chrome')
    a=p.parse_args()
    if a.pure:pure(a.public)
    else:
        if not a.out or not a.chrome:raise SystemExit('explicit --out and --chrome required')
        run(a.public,a.out,a.chrome)
