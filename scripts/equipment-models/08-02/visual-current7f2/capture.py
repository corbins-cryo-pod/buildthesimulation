"""Local-only exact 7f2 disposable visual harness; actual runs retain complete and partial evidence.
Two reversible module projections at the loopback server, never written to dist.
Raw immutable Git public source ONLY; MIT-branded built artwork is intentionally
not interchangeable with the pinned raw source (no production build claim).
No native installed/legacy comparator qualification is provided here.
"""
import argparse, hashlib, http.server, io, json, math, os, pathlib, threading, time
from urllib.parse import urlsplit
ROOT = pathlib.Path(__file__).resolve().parent
SOURCE='public/equipment-prototypes/08-02/current/scene.mjs'
APP_SHA='d982b59440d6afeb2d35194086204d9e700028cf0912a3fd1c1d568af9ec35a6'
SCENE_SHA='edd3dfbc09e4a6c9faf7affb0484cd5df1504acb4cbc75569145b2ee6a3d3834'
INDEX_SHA='6d85f3cbb9f804f5034bb67c03ee4f541c42673a196f8c52426b3e8167a9eed1'
ARCHIVE_SHA='0e4ad197ce8a6947157f2dee0d537376cdf7ceedd8522eafaa3ff1a966224316'
HEAD='7f2b0e034d6d07bc640d8a1397847e7ef7a4bb18'
BASE='/equipment-prototypes/08-02/current/'
FLAG='visual7f2QA=1'
KEY='bts.instrument.08-02.session.v2'
POSES=('front','rear','side','threeQuarter','operator','keypad','exposedTool')
def sha(b):return hashlib.sha256(b).hexdigest()
def project_app(source):
    if sha(source)!=APP_SHA:raise ValueError('exact original app hash mismatch')
    old=b"g=await buildScene($('scene'),()=>s,act,profile,freezeAfterGraphicsLoss,sourcePick,paintSource,directQA);"
    new=b"""g=await buildScene($('scene'),()=>s,act,profile,freezeAfterGraphicsLoss,sourcePick,paintSource,directQA,()=>{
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
  if(checkGraphicsAvailable()){gate.drawn(advanced,time,poseReady);return true;}
  return false;
 }"""
    new=b""" const visualReview=createVisualReview({T,renderer,scene,root:bts,host,getOwner:visualOwner,
  sceneState:()=>({physicalInput:seen!==null?'semi':drag?.kind??(manualInput?.kind==='pointer'?'manual':null)}),
  parked:()=>{const s=get();return !directQA&&!handQA&&!activeSession&&!xrRequestPending&&!renderer.xr.isPresenting&&!physicalHeld()&&!manualInput&&s.phase==='reset'&&!scopeActive&&!sourceActive()&&machine.cyclePoseReady(s)&&performance.now()>=Math.max(s.searchReadyAt,s.stageReadyAt,s.headReadyAt,s.manualReadyAt??0);},
  normalAllowed:()=>!directQA&&!handQA&&!activeSession&&!xrRequestPending&&!renderer.xr.isPresenting&&!scopeActive&&!sourceActive(),ready:()=>machine.cyclePoseReady(get())&&gate.audit(get(),machine.cyclePoseReady(get())).finalPainted,invalidate});
 if(visualReview){
  const api=Object.freeze({request:visualReview.request,read:visualReview.read,release:visualReview.release,state:visualReview.stateRead,normal:visualReview.normalRead});
  Object.defineProperty(window,'visual7f2Review',{value:api,configurable:true});
  life.defer(102,'isolated visual QA observation',()=>{visualReview.dispose();delete window.visual7f2Review;});
 }
 function drawActual(advanced,time,poseReady,activeCamera){
  if(!checkGraphicsAvailable())return;
  const reviewFrame=visualReview?.before(activeCamera);let complete=false;
  try{renderer.render(scene,reviewFrame?.camera??activeCamera);complete=true;}
  finally{visualReview?.after(reviewFrame,complete);}
  if(checkGraphicsAvailable()){gate.drawn(advanced,time,poseReady);visualReview?.normalReturned(activeCamera,reviewFrame?.camera??activeCamera,complete);return true;}
  return false;
 }"""
    if source.count(old)!=1:raise ValueError('unique original normal render seam missing')
    prefix=b"import {createVisualReview} from '/__qa_visual__/review.mjs';\n"
    sig=b'onSourceView=()=>{},directQA=null)'
    qsig=b'onSourceView=()=>{},directQA=null,visualOwner=()=>null)'
    if source.count(sig)!=1:raise ValueError('unique scene owner seam missing')
    out=prefix+source.replace(sig,qsig,1).replace(old,new,1)
    assert out[len(prefix):].replace(new,old,1).replace(qsig,sig,1)==source
    return out
def verify_base(public):
    paths={'app':public/BASE.strip('/')/'app.mjs','scene':public/BASE.strip('/')/'scene.mjs','index':public/BASE.strip('/')/'index.html','archive':public/'equipment-prototypes/08-02/index.html'}
    for k,p in paths.items():
        if sha(p.read_bytes())!={'app':APP_SHA,'scene':SCENE_SHA,'index':INDEX_SHA,'archive':ARCHIVE_SHA}[k]:raise ValueError('pinned '+k+' mismatch')
    return paths
MANIFEST_SHA='64bffc4bb351dacc8055f1a9acd8fb365cfe3887eafed61b4aeae07ee7a0b35e'
def manifest_bytes(raw):
    if sha(raw)!=MANIFEST_SHA:raise ValueError('exact raw dependency manifest mismatch')
    manifest=json.loads(raw)
    if len(manifest)!=54:raise ValueError('dependency count mismatch')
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
      'exposedTool':([-.20,.33,.38],[0,.2277,.0840],.28),
      'parkedContactNominal':([.015,.170,.190],[0,.155,.164],.004)}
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
                d['css']!=[100,100,1600,1200] or d['canvas']!=[1600,1200] or d['buffer']!=[1600,1200] or d['dpr']!=1 or raw['phase']!='reset'):return False
        elif c['type']!='PerspectiveCamera':return False
        return True
    except (KeyError,TypeError,ValueError,ZeroDivisionError):return False
def stable(a,b):
    # Natural further draws may increment the frame number, never change
    # source/current camera/context identity or raw state for this capture.
    keys=('name','serial','root','scene','frame','actualCamera','ordinaryCamera','dims','raw','visual')
    return all(a[k]==b[k] for k in keys) and b['rendererFrame']>=a['rendererFrame']
METRIC_RECT=[100,100,1600,1200]
VIEWPORT=[2200,1600]
def metric_layout_ok(d):
    return (d.get('host')==METRIC_RECT and d.get('canvas')==METRIC_RECT and
       d.get('bitmap')==[1600,1200] and d.get('viewport')==VIEWPORT and d.get('dpr')==1 and
       d.get('isolated') is True and d.get('sampleCount',0)>=441 and d.get('overlapCount',-1)==len(d.get('overlaps',[])) and
       not d.get('ancestorBlockers') and not d.get('topLayer') and not d.get('wrongHits') and not d.get('overlapBlockers'))
def ordinary_canvas_region(box,viewport):
    # Original pixels entirely inside measured CSS canvas at DPR1; no resampling.
    assert isinstance(box,dict) and set(box)=={'x','y','width','height'}
    assert all(number(v) for v in box.values()) and box['x']>=0 and box['y']>=0 and box['width']>0 and box['height']>0
    w,h=viewport
    assert box['x']+box['width']<=w and box['y']+box['height']<=h
    x0,y0,x1,y1=math.ceil(box['x']),math.ceil(box['y']),math.floor(box['x']+box['width']),math.floor(box['y']+box['height'])
    assert 0<=x0<x1<=w and 0<=y0<y1<=h and x1-x0>=32 and y1-y0>=24
    return [x0,y0,x1,y1]
def ordinary_witness_ok(a,b,raw,box,viewport):
    return (a==b and a.get('box')==box and a.get('viewport')==[*viewport,1] and
       a.get('hit') is True and a.get('raw')==raw and
       vector(a.get('scroll'),2) and a.get('canvasCount')==1)
def crop_pixels_equal(raw,cropped,rect):
    from PIL import Image
    x,y,w,h=rect
    with Image.open(io.BytesIO(cropped)) as saved,Image.open(io.BytesIO(raw)) as original:
        return saved.size==(w,h) and saved.convert('RGB').tobytes()==original.convert('RGB').crop((x,y,x+w,y+h)).tobytes()
def metric_crop(raw,layout,attempt,out,label):
    from PIL import Image
    assert metric_layout_ok(layout),'technical canvas isolation or geometry refused'
    assert png_dims(raw)==tuple(VIEWPORT),'full viewport dimensions refused'
    with Image.open(io.BytesIO(raw)) as decoded:
        assert decoded.size==tuple(VIEWPORT)
        x,y,w,h=layout['canvas']; assert all(type(v) is int for v in (x,y,w,h)), 'integer pixel rectangle required'
        pic=decoded.convert('RGB');crop=pic.crop((x,y,x+w,y+h)); b=io.BytesIO();crop.save(b,format='PNG');data=b.getvalue()
    # Retain the exact attempted crop before any downstream receipt gate.
    (out/(label+'.png')).write_bytes(data)
    attempt['crop']={'sha256':sha(data),'dims':list(png_dims(data)),'origin':[x,y],'method':'decoded RGB exact indexed crop; no resize/resampling'}
    assert crop_pixels_equal(raw,data,(x,y,w,h)),'crop pixels mismatch'
    assert png_dims(data)==(1600,1200)
    return data
# This DOM witness does not claim to detect pointer-events:none painted overlays.
# High-z fixed isolation, strict ancestor/top-layer checks and the retained actual
# uncropped viewport are additional independently inspectable evidence.
LAYOUT_JS=r"""()=>{
 const h=document.querySelector('#scene'),c=document.querySelector('#scene canvas');
 if(!h||!c)return {isolated:false,reason:'scene absent'};
 const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
 const same=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
 const id=n=>n?`${n.tagName}${n.id?'#'+n.id:''}${typeof n.className==='string'&&n.className?'.'+n.className.replace(/\s+/g,'.'):''}`:null;
 const a=rect(h),b=rect(c),v=[innerWidth,innerHeight],ancestorBlockers=[],topLayer=[],overlaps=[],wrongHits=[],overlapBlockers=[];
 const hs=getComputedStyle(h),vis=(n,s,r)=>s.display!=='none'&&s.visibility==='visible'&&r[2]>0&&r[3]>0&&s.opacity!=='0';
 for(let n=h.parentElement;n&&n!==document.documentElement;n=n.parentElement){
   const s=getComputedStyle(n),z=s.zIndex,problems=[];
   if(s.transform!=='none'||s.perspective!=='none'||s.filter!=='none'||s.backdropFilter!=='none')problems.push('transform/filter');
   if(s.contain!=='none'||s.containerType!=='normal'||s.willChange!=='auto'||s.isolation!=='auto')problems.push('contain/isolation/will-change');
   if(s.opacity!=='1'||s.mixBlendMode!=='normal'||s.clipPath!=='none'||s.maskImage!=='none'||s.overflowX!=='visible'||s.overflowY!=='visible')problems.push('opacity/blend/clip/overflow');
   if(z!=='auto'||['fixed','sticky'].includes(s.position))problems.push('stacking-context');
   if(problems.length)ancestorBlockers.push({node:id(n),problems});
 }
 if(document.fullscreenElement)topLayer.push(id(document.fullscreenElement));
 for(const sel of [':modal',':popover-open'])for(const n of document.querySelectorAll(sel))if(vis(n,getComputedStyle(n),rect(n)))topLayer.push(id(n));
 let sampleCount=0;
 function hitAt(x,y,label){sampleCount++;const n=document.elementFromPoint(x,y);if(n!==c)wrongHits.push({x,y,label,hit:id(n)});return n===c;}
 // Cell centers avoid exact edge/clip semantics. 441 samples plus every
 // visible non-descendant intersection center in the actual viewport.
 for(let ix=0;ix<21;ix++)for(let iy=0;iy<21;iy++)hitAt(b[0]+(ix+.5)/21*b[2],b[1]+(iy+.5)/21*b[3],'grid');
 for(const n of document.querySelectorAll('*')){
   if(n===h||h.contains(n)||n.contains(h))continue;
   const s=getComputedStyle(n),r=rect(n);if(!vis(n,s,r))continue;
   const x1=Math.max(r[0],b[0],0),y1=Math.max(r[1],b[1],0),x2=Math.min(r[0]+r[2],b[0]+b[2],v[0]),y2=Math.min(r[1]+r[3],b[1]+b[3],v[1]);
   if(x2<=x1||y2<=y1)continue;
   const hit=hitAt((x1+x2)/2,(y1+y2)/2,'overlap '+id(n));
   const overlap={node:id(n),rect:r,intersection:[x1,y1,x2-x1,y2-y1],hitCanvas:hit,pointerEvents:s.pointerEvents,position:s.position,zIndex:s.zIndex};overlaps.push(overlap);
   // Equal or greater positive z-index is not proven behind the canvas,
   // even if hit-testing ignores a pointer-events:none overlay.
   if(Number(s.zIndex)>=2147483647)overlapBlockers.push(overlap);
 }
 const isolated=hs.position==='fixed'&&hs.zIndex==='2147483647'&&same(a,[100,100,1600,1200])&&same(b,a)&&c.parentElement===h&&ancestorBlockers.length===0&&topLayer.length===0&&wrongHits.length===0&&overlapBlockers.length===0;
 return {host:a,canvas:b,bitmap:[c.width,c.height],viewport:v,dpr:devicePixelRatio,isolated,sampleCount,overlapCount:overlaps.length,overlaps,wrongHits,ancestorBlockers,topLayer,overlapBlockers,hostStyle:{position:hs.position,zIndex:hs.zIndex},pointerEventsNonePaintNotProved:true};
}"""
def ordinary_unchanged(a,b,fence):
    return (b.get('contextHealthy') is True and b.get('inputAuthority') is False and b.get('sourceDrawsOnly') is False and
        b.get('physicalFitVerified') is False and b.get('installedVerified') is False and
        type(b.get('rendererFrame')) is int and b['rendererFrame']>fence and
        all(a[k]==b[k] for k in ('root','scene','frame','raw','visual','dims')) and
        camera_ok(b['actualCamera'],'PerspectiveCamera') and a['actualCamera']['uuid']==b['actualCamera']['uuid'] and
        close(a['actualCamera']['world'],b['actualCamera']['world']) and close(a['actualCamera']['projection'],b['actualCamera']['projection']))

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
    for dep in ('direct-manual-xr-qa.mjs','direct-manual-hand.mjs','workpiece-geometry.mjs'):
        bad=dict(manifest);del bad[BASE.lstrip('/')+dep]
        try:manifest_bytes(json.dumps(bad).encode());raise AssertionError('omitted 7f2 dependency admitted')
        except ValueError:pass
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
    base={'receipt':{'name':'front','root':'r','scene':'s','serial':1,'frame':frame,'actualCamera':{'type':'OrthographicCamera','uuid':'c','world':w,'projection':p,'position':w[12:15],'quaternion':[0,0,0,1],'perspective':None,'planes':planes,'near':.001,'far':12},'ordinaryCamera':{'type':'PerspectiveCamera','uuid':'normal','world':w,'projection':[1.5,0,0,0,0,2,0,0,0,0,-(12+.001)/(12-.001),-1,0,0,-2*12*.001/(12-.001),0],'position':w[12:15],'quaternion':[0,0,0,1],'planes':None,'perspective':{'aspect':4/3,'fov':math.degrees(2*math.atan(.5)),'zoom':1},'near':.001,'far':12},'visual':{'theme':'light','background':0xe8dfce},'dims':{'css':[100,100,1600,1200],'canvas':[1600,1200],'buffer':[1600,1200],'dpr':1},'raw':{'phase':'reset','lease':True,'events':0,'revision':0,'raw':None,'storageBlocked':False,'graphicsLost':False,'recoveryBlocked':False,'current':True,'pending':False,'accepted':0,'resultOK':None,'readyAt':0},'contextHealthy':True,'sourceDrawsOnly':True,'inputAuthority':False,'physicalFitVerified':False,'installedVerified':False,'draws':[{'name':'source','uuid':'m','geometry':'g','material':'a','indexCount':36,'group':None}],'rendererFrame':1,'calls':1,'triangles':1},'failed':None}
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
    for bad in (None,'0',float('nan'),0,100.25):
        b=copy.deepcopy(base);b['receipt']['dims']['css'][0]=bad;assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['draws'][0]['geometry']='m';assert not valid_receipt(b,'front',True)
    b=copy.deepcopy(base);b['receipt']['raw']['current']=False;assert not valid_receipt(b,'front',True)
    assert out.count(b'return true;')==source.count(b'return true;')
    assert out.count(b'handQA.afterDraw(frame,drawn,advanced)')==source.count(b'handQA.afterDraw(frame,drawn,advanced)')==1
    from PIL import Image
    import tempfile
    layout={'host':[100,100,1600,1200],'canvas':[100,100,1600,1200],'bitmap':[1600,1200],'viewport':[2200,1600],'dpr':1,'isolated':True,'sampleCount':442,'overlapCount':1,'overlaps':[{}],'ancestorBlockers':[],'topLayer':[],'wrongHits':[],'overlapBlockers':[]}
    # Pure pixel-coordinate test uses a constructed synthetic raster, never browser evidence.
    data=io.BytesIO();img=Image.new('RGB',(2200,1600),(11,20,30));img.putpixel((100,100),(45,99,140));img.putpixel((1699,1299),(99,45,1));img.save(data,format='PNG')
    with tempfile.TemporaryDirectory() as d:
        d=pathlib.Path(d);attempt={};crop=metric_crop(data.getvalue(),layout,attempt,d,'synthetic-test');assert attempt['crop']['origin']==[100,100]
        with Image.open(io.BytesIO(crop)) as im:assert im.getpixel((0,0))==(45,99,140) and im.getpixel((1599,1199))==(99,45,1)
        assert not crop_pixels_equal(data.getvalue(),crop,(99,100,1600,1200))
        z=io.BytesIO();Image.new('RGB',(1600,1200),(11,20,30)).save(z,format='PNG');assert not crop_pixels_equal(data.getvalue(),z.getvalue(),(100,100,1600,1200))
        for key,value in [('canvas',[100.1,100,1600,1200]),('host',[0,100,1600,1200]),('dpr',2),('viewport',[2199,1600]),('wrongHits',[{'hit':'DIV'}]),('ancestorBlockers',[{}]),('topLayer',[{}]),('overlapBlockers',[{}]),('isolated',False)]:
            bad={**layout,key:value};assert not metric_layout_ok(bad)
            try:metric_crop(data.getvalue(),bad,{},d,'refused');raise ValueError('bad crop admitted')
            except AssertionError:pass
        bad=io.BytesIO();Image.new('RGB',(1600,1200)).save(bad,format='PNG')
        try:metric_crop(bad.getvalue(),layout,{},d,'refused');raise ValueError('partial viewport admitted')
        except AssertionError:pass
    box={'x':364,'y':197,'width':909.046875,'height':680};full=[2200,1600];region=ordinary_canvas_region(box,full);assert region==[364,197,1273,877]
    raw={'physicalInput':'semi','raw':'x'}
    normal={'box':box,'viewport':[*full,1],'scroll':[0,38],'hit':True,'raw':raw,'canvasCount':1}
    assert ordinary_witness_ok(normal,normal,raw,box,full)
    for key,value in [('scroll',[0,39]),('viewport',[2200,1600,2]),('hit',False),('raw',{'physicalInput':None,'raw':'x'}),('box',{**box,'x':365}),('canvasCount',2)]:
        assert not ordinary_witness_ok(normal,{**normal,key:value},raw,box,full)
    for bad in ({**box,'x':-1},{**box,'width':3000},{**box,'height':1},{**box,'x':float('nan')}):
        try:ordinary_canvas_region(bad,full);raise ValueError('bad ordinary canvas admitted')
        except AssertionError:pass
    img=Image.new('RGB',tuple(full));outside=img.copy();outside.putpixel((0,0),(255,255,255))
    inside=img.copy();inside.putpixel((364,197),(255,255,255))
    from PIL import ImageChops
    assert ImageChops.difference(img.crop(tuple(region)),outside.crop(tuple(region))).getbbox() is None
    assert ImageChops.difference(img.crop(tuple(region)),inside.crop(tuple(region))).getbbox()==(0,0,1,1)
    print('Exact source reversible projection + scoped metric and ordinary pixel/witness pure negatives PASS; no browser')
def run(public,out,chrome,headless_preview=False):
    from playwright.sync_api import sync_playwright
    from PIL import Image
    paths=verify_base(public);runtime=verify_runtime(public);projected=project(paths['scene'].read_bytes());projected_app=project_app(paths['app'].read_bytes());review=(ROOT/'review.mjs').read_bytes()
    out.mkdir(parents=True,exist_ok=False)
    result={'scope':'disposable isolated standalone technical source camera and ordinary interaction only','head':HEAD,'verified':False,'installedComparison':{'verified':False,'reason':'actual Palace installed private root/render observation not supplied by this standalone fixture'},'legacyComparison':{'verified':False,'reason':'legacy author datum and exact decoded asset not qualified'},'captures':{},'attempts':{},'previewHeadless':headless_preview,'parkedContactMetricScope':'fixed nominal source datum at parked reset, not actual held-contact metric','errors':[],'warnings':[],'requests':[],'events':[],'closure':{}}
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
        browser=pw.chromium.launch(executable_path=chrome,headless=headless_preview,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(viewport={'width':2200,'height':1600},device_scale_factor=1,color_scheme='light')
        context.on('page',lambda p:(p.on('pageerror',lambda e:result['errors'].append(str(e))),p.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else result['warnings'].append(m.text) if m.type=='warning' else None)))
        context.on('requestfailed',lambda q:result['errors'].append(q.url+': '+str(q.failure)))
        context.on('response',lambda q:(result['requests'].append({'url':q.url,'status':q.status}),result['errors'].append('HTTP '+str(q.status)+' '+q.url) if q.status>=400 else None))
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') and r.request.method=='GET' else (result['errors'].append('blocked '+r.request.method+' '+r.request.url),r.abort()))
        try:
          isolated=None;baseline=None
          page=context.new_page()
          page.add_init_script("""(()=>{const rows=[];Object.defineProperty(window,'visualTrustedEvents',{value:rows});for(const k of ['pointerdown','pointerup','lostpointercapture','keydown'])window.addEventListener(k,e=>rows.push({type:e.type,trusted:e.isTrusted,id:e.pointerId??null,code:e.code??null}),true);})()""")
          page.goto(origin+BASE+'?'+FLAG,wait_until='domcontentloaded',timeout=120000)
          def ready(phase=None):
              page.wait_for_function("ph=>{const s=window.visual7f2Review?.state();return !!s&&s.ready&&!s.interlock.painted&&!s.interlock.returning&&(!ph||s.phase===ph)}",arg=phase,timeout=45000)
          def audit():return page.evaluate('visual7f2Review.state()')
          def click(id,phase=None):page.locator('#'+id).click(timeout=30000);ready(phase)
          def attempt_flush():
              (out/'attempts.json').write_text(json.dumps(result['attempts'],indent=2,allow_nan=False))
          def observer(name,metric):
              assert page.evaluate('n=>visual7f2Review.request(n)',name)
              try:page.wait_for_function('n=>visual7f2Review.read().receipt?.name===n',arg=name,timeout=45000)
              except Exception:
                  result.setdefault('observerTimeouts',[]).append({'name':name,'read':page.evaluate('visual7f2Review.read()'),'state':audit(),'normal':page.evaluate('visual7f2Review.normal()')});raise
              val=page.evaluate('visual7f2Review.read()');assert valid_receipt(val,name,metric)
              page.evaluate('visual7f2Review.release()');ready();return val['receipt']
          def capture(label,name,metric):
              ordinaryViewport=not metric
              heldViewport=label=='operation-held' and name=='ordinary' and ordinaryViewport
              attempt={'stage':'request','name':name,'metric':metric,'ordinaryFullViewport':ordinaryViewport,'ordinaryHeldFullViewport':heldViewport};result['attempts'][label]=attempt;attempt_flush()
              assert page.evaluate('n=>visual7f2Review.request(n)',name)
              page.wait_for_function('n=>visual7f2Review.read().receipt?.name===n',arg=name,timeout=45000)
              a=page.evaluate('visual7f2Review.read()');loc=page.locator('#scene canvas');box=loc.bounding_box();vp=page.viewport_size
              attempt.update(stage='before',before=a,box=box,playwrightViewport=vp,canvasCount=loc.count());attempt_flush()
              if metric:attempt['layoutBefore']=page.evaluate(LAYOUT_JS);attempt_flush()
              def live_ordinary():
                  return page.evaluate("""()=>{
                      const canvas=document.querySelector('#scene canvas'),box=canvas.getBoundingClientRect();
                      const current=visual7f2Review.state(),{ready,interlock,...raw}=current;
                      return {box:{x:box.x,y:box.y,width:box.width,height:box.height},viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY],canvasCount:document.querySelectorAll('#scene canvas').length,raw,
                       hit:[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>document.elementFromPoint(box.x+x*box.width,box.y+y*box.height)===canvas))};
                  }""")
              if ordinaryViewport:attempt['ordinaryBefore']=live_ordinary();attempt_flush()
              # Actual uncropped viewport retained BEFORE any dimension, receipt,
              # layout or pixel gate. No locator screenshot auto-scroll/stability:
              # actual v3 held and v4 parked failures. Ordinary views are not metric.
              t=time.monotonic();shot=page.screenshot(timeout=60000);elapsed=time.monotonic()-t
              (out/(label+('-viewport.png' if metric else '.png'))).write_bytes(shot)
              attempt.update(stage='actual_png_retained',actualPng={'sha256':sha(shot),'bytes':len(shot),'seconds':elapsed});attempt_flush()
              b=page.evaluate('visual7f2Review.read()');attempt['after']=b
              if metric:attempt['layoutAfter']=page.evaluate(LAYOUT_JS)
              if ordinaryViewport:attempt['ordinaryAfter']=live_ordinary();attempt_flush()
              attempt['actualPng']['dims']=list(png_dims(shot));attempt_flush()
              if metric:
                  data=metric_crop(shot,attempt['layoutBefore'],attempt,out,label);attempt_flush()
                  assert metric_layout_ok(attempt['layoutAfter']) and attempt['layoutAfter']==attempt['layoutBefore'],'post-capture isolation changed'
                  assert vp=={'width':2200,'height':1600} and box==dict(zip(('x','y','width','height'),METRIC_RECT))
                  assert a['receipt']['dims']['css']==METRIC_RECT and b['receipt']['dims']['css']==METRIC_RECT
              else:data=shot
              assert valid_receipt(a,name,metric),str(a)[:600]
              assert valid_receipt(b,name,metric) and stable(a['receipt'],b['receipt'])
              if ordinaryViewport:
                  full=[vp['width'],vp['height']];region=ordinary_canvas_region(box,full)
                  attempt['ordinaryIntegerCanvasRegion']=region;attempt_flush()
                  assert png_dims(data)==tuple(full) and a['receipt']['dims']['dpr']==1
                  assert a['receipt']['dims']['css']==[box[k] for k in ('x','y','width','height')]
                  assert ordinary_witness_ok(attempt['ordinaryBefore'],attempt['ordinaryAfter'],a['receipt']['raw'],box,full),'ordinary viewport/scroll/hit/live raw changed'
                  assert vp==({'width':390,'height':844} if label=='ordinary-mobile' else {'width':2200,'height':1600})
              if heldViewport:
                  assert a['receipt']['raw']['phase']=='search1' and a['receipt']['raw']['physicalInput']=='semi' and a['receipt']['raw']['revision']==0
              elif ordinaryViewport:
                  assert a['receipt']['raw']['phase']=='reset' and a['receipt']['raw']['physicalInput'] is None
              if result['captures']:
                  prior=next(iter(result['captures'].values()))['before'];assert a['receipt']['root']==prior['root'] and a['receipt']['scene']==prior['scene']
                  if metric:assert a['receipt']['raw']==baseline['raw']
              assert loc.count()==1 and box and box['x']>=0 and box['y']>=0
              assert box['x']+box['width']<=vp['width'] and box['y']+box['height']<=vp['height']
              if not metric:assert page.evaluate("""b=>[.1,.5,.9].every(x=>[.1,.5,.9].every(y=>document.elementFromPoint(b.x+x*b.width,b.y+y*b.height)===document.querySelector('#scene canvas')))""",box)
              dims=png_dims(data);assert not metric or dims==(1600,1200)
              pic=Image.open(io.BytesIO(data)).convert('RGB')
              if ordinaryViewport:
                  # Original interior coordinates only. Save unchanged full viewport,
                  # not a derived crop, interpolation or metric/held-contact evidence.
                  x0,y0,x1,y1=region
                  pixels=[pic.getpixel((int(x0+(i+.5)*(x1-x0)/32),int(y0+(j+.5)*(y1-y0)/24))) for i in range(32) for j in range(24)]
              else:pixels=pic.resize((32,24)).getdata()
              assert len(set(pixels))>=4
              if label=='ordinary-dark':assert a['receipt']['visual']=={'theme':'dark','background':0x302f2d}
              if label=='ordinary-light':assert a['receipt']['visual']=={'theme':'light','background':0xe8dfce}
              if label=='ordinary-mobile':assert vp=={'width':390,'height':844} and dims[0]<=390 and a['receipt']['visual']['theme']=='dark'
              if label=='ordinary-dark':
                  prev=result['captures']['ordinary-light'];assert prev['dimensions']==dims and prev['before']['raw']==a['receipt']['raw']
                  assert prev['before']['actualCamera']==a['receipt']['actualCamera'] and prev['before']['dims']==a['receipt']['dims']
                  assert prev['ordinaryIntegerCanvasRegion']==region
                  old=Image.open(out/'ordinary-light.png').convert('RGB');assert old.size==pic.size
                  from PIL import ImageChops
                  # Exact interior region in memory; outside-page changes cannot pass.
                  oldCanvas=old.crop(tuple(region));newCanvas=pic.crop(tuple(region));difference=ImageChops.difference(oldCanvas,newCanvas)
                  changed=difference.getbbox();assert changed is not None
                  attempt['ordinaryThemeComparison']={'region':region,'method':'identical original integer canvas pixels from retained full PNGs; no resampling','lightRGBSHA256':sha(oldCanvas.tobytes()),'darkRGBSHA256':sha(newCanvas.tobytes()),'changedBoundsRelativeToRegion':list(changed)};attempt_flush()
              result['captures'][label]={'before':a['receipt'],'after':b['receipt'],'pngSha256':sha(data),'dimensions':dims,'screenshotSeconds':elapsed,'sampledColors':len(set(pixels)),'ordinaryFullViewport':ordinaryViewport,'ordinaryHeldFullViewport':heldViewport,'ordinaryIntegerCanvasRegion':region if ordinaryViewport else None}
              page.evaluate('visual7f2Review.release()');ready()
              attempt['stage']='accepted_after_release';attempt_flush()
          def isolate():
              nonlocal isolated,baseline
              assert isolated is None
              page.locator('#scene canvas').scroll_into_view_if_needed();ready('reset')
              baseline=observer('ordinary',False)
              isolated=page.evaluate("""()=>{const n=document.querySelector('#scene'),c=n.querySelector('canvas');
                const old={style:n.getAttribute('style'),metric:n.getAttribute('data-visual7f2-metric'),scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]};
                n.setAttribute('data-visual7f2-metric','');
                for(const [key,val] of Object.entries({position:'fixed',left:'100px',top:'100px',right:'auto',bottom:'auto',width:'1600px',height:'1200px','min-width':'1600px','max-width':'1600px','min-height':'1200px','max-height':'1200px',margin:'0',padding:'0',border:'0','box-sizing':'border-box','z-index':'2147483647'}))n.style.setProperty(key,val,'important');return old;}""")
              result.setdefault('isolation',[]).append({'before':isolated,'normalBefore':baseline});ready('reset')
              # Verify actual existing renderer resized through its own observer.
              # Do not take an initial raster or alter projection manually.
              page.wait_for_function("()=>{const n=document.querySelector('#scene canvas');return n?.width===1600&&n.height===1200}",timeout=45000)
              ready('reset');actual=page.evaluate(LAYOUT_JS);result['isolation'][-1]['layout']=actual
              assert metric_layout_ok(actual)
          def restore_isolation(check=True):
              nonlocal isolated,baseline
              if isolated is None:return
              fence=None
              try:
                  page.evaluate('visual7f2Review.release()');ready('reset')
                  previous=page.evaluate('visual7f2Review.normal()');result['isolation'][-1]['normalFence']=previous
                  assert previous['witness'] is not None and previous['witness']['rendererFrame']==previous['frame'],'fresh ordinary draw before restoration required'
                  fence=previous['frame']
              finally:
                  # Chromium's lazy CSSOM synchronization can recreate style="" when a
                  # dirty inline declaration is removed before reading its serialized value.
                  # Read the active attribute before changing it; keep absent distinct from empty.
                  restored=page.evaluate("""old=>{const n=document.querySelector('#scene');const preRestoreStyle=n.getAttribute('style');for(const [k,v] of [['style',old.style],['data-visual7f2-metric',old.metric]])if(v===null)n.removeAttribute(k);else n.setAttribute(k,v);scrollTo(...old.scroll);return {state:{style:n.getAttribute('style'),metric:n.getAttribute('data-visual7f2-metric'),scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]},preRestoreStyle};}""",isolated)
                  result['isolation'][-1]['activeStyleBeforeRestore']=restored['preRestoreStyle'];restored=restored['state'];result['isolation'][-1]['restored']=restored
                  old=isolated;isolated=None
              if not check:return
              # Wait for a natural post-resize draw already owned by the scene.
              # No request(), invalidate(), renderer access, or extra render here.
              assert fence is not None
              priorDims=baseline['dims']
              try:
                  page.wait_for_function('q=>{const x=visual7f2Review.normal();return x.witness!==null&&x.frame>q.fence&&JSON.stringify(x.witness.dims)===JSON.stringify(q.dims)}',arg={'fence':fence,'dims':priorDims},timeout=45000)
              except Exception:
                  result['isolation'][-1]['normalReturnFailure']={'read':page.evaluate('visual7f2Review.normal()'),'state':audit()};raise
              now=page.evaluate('visual7f2Review.normal()')['witness'];result['isolation'][-1]['normalAfter']=now
              afterDOM=page.evaluate("""()=>{const n=document.querySelector('#scene');return {style:n.getAttribute('style'),metric:n.getAttribute('data-visual7f2-metric'),scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]};}""");result['isolation'][-1]['normalAfterDom']=afterDOM
              assert restored==old==afterDOM and ordinary_unchanged(baseline,now,fence),'original style/viewport/normal camera or raw failed restoration'
          ready('reset')
          isolate()
          for name in POSES:capture(name,name,True)
          # Existing ordinary ray location measured on enlarged normal pixels.
          pt=page.evaluate("wedgeControlPoint('gesture')");assert pt and page.evaluate("q=>document.elementFromPoint(q.x,q.y)===document.querySelector('#scene canvas')",pt)
          page.mouse.move(pt['x'],pt['y']);ready('reset');prior=audit()
          assert page.evaluate("visual7f2Review.request('front')")
          page.wait_for_function("visual7f2Review.read().receipt?.name==='front'",timeout=45000)
          page.mouse.down();page.mouse.up();ready('reset');now=audit()
          assert now['interlock']['suppressed']>prior['interlock']['suppressed'] and now['interlock']['paired']==0
          for key in ('raw','events','revision','phase','lease','pending','accepted','physicalInput'):assert now[key]==prior[key]
          result['technicalInputSuppression']={'before':prior,'after':now,'actualOrdinaryRay':pt}
          restore_isolation()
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
          # Fixed source-datum metric, only after accepted parked reset. Actual held and blocked remain their separate ordinary captures.
          isolate();capture('parked-contact-nominal','parkedContactNominal',True);restore_isolation()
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
          if page and isolated is not None:
            try:restore_isolation(check=False)
            except Exception as cleanup:result['isolationCleanupFailure']=repr(cleanup)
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
      result['actualHeldContactMetricVerified']=False
      (out/'result.json').write_text(json.dumps(result,indent=2,allow_nan=False))
    if not result['verified']:raise AssertionError('scoped standalone observation not verified')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--public',type=pathlib.Path,required=True);p.add_argument('--pure',action='store_true');p.add_argument('--out',type=pathlib.Path);p.add_argument('--chrome');p.add_argument('--headless-preview',action='store_true',help='actual local preview only; not headful workflow evidence')
    a=p.parse_args()
    if a.pure:pure(a.public)
    else:
        if not a.out or not a.chrome:raise SystemExit('explicit --out and --chrome required')
        run(a.public,a.out,a.chrome,a.headless_preview)
