"""Headful evidence for the corrected built archival 08-02 web edition only.

Actual original standalone teaching controls, not current device, Palace,
physical Quest, source-media access, measured bond or publication acceptance.
No external links leave the disposable browser: exact armed source navigation
receives inert local fixture HTML. The source wrapper remains unchanged.
Action/observation thresholds require measured on-time completion; Playwright
commands have their own caps, synchronous evidence reads are also bounded by
the separate outer workflow process watchdog. No retries or fallback actions.
"""
import argparse
import hashlib
import http.client
from html.parser import HTMLParser
import io
import json
import math
import os
import re
from pathlib import Path
import shutil
import time
import traceback
from urllib.parse import urlsplit

DIRECTORY = '/equipment-prototypes/08-02/'
ALIAS = DIRECTORY + 'index.html'
PORTAL = 'https://www.kns.com/software/'
GALLERY = 'https://www.nanophys.kth.se/nanolab/bonder/bonder.html'
SOURCE = '0e4ad197ce8a6947157f2dee0d537376cdf7ceedd8522eafaa3ff1a966224316'
SOURCE_GIT = 'a2273421493e34ba4908aa6e127fc2ae82efc091'
PUBLISHED = 'f3abd9ea3dc398fdbee868c84f78e7a206911cee0240db92684f5a02b85c0517'
OTHER17 = '0a049be22b202a938db1242e8e8f2d2feedfb012272440c6f958bf41a902c8c7'
SCOPE = ('Actual corrected built archived teaching web edition and anonymous intercepted '
         'source navigation only. No real manual/photos, public deployment, native/physical '
         'device, Quest, or measured electrical continuity claim.')
RAW_KEY = 'bts.instrument.08-02.session.v2'

def sha(b):
    return hashlib.sha256(b).hexdigest()

def git_blob(b):
    return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()

def exact(a,b):
    return json.dumps(a,sort_keys=True,separators=(',',':')) == json.dumps(b,sort_keys=True,separators=(',',':'))

def compact(a):
    return json.dumps(a,separators=(',',':'),ensure_ascii=False).encode()

def local_origin(url):
    try:
        u=urlsplit(url)
        return (u.scheme=='http' and u.hostname=='127.0.0.1' and
                type(u.port) is int and 0<u.port<65536 and
                not any((u.username,u.password,u.path,u.query,u.fragment)) and
                url==f'http://127.0.0.1:{u.port}')
    except ValueError:
        return False

class Links(HTMLParser):
    def __init__(self):
        super().__init__();self.anchors=[];self.resources=[];self.note=[]
    def handle_starttag(self,tag,attrs):
        q=dict(attrs)
        if tag=='a':self.anchors.append(q)
        for k in ('src','href','srcset','poster'):
            if k in q:self.resources.append((tag,k,q[k]))
        if 'data-bts-archive-source-sha256' in q:self.note.append(q['data-bts-archive-source-sha256'])

def corrected_links(b):
    text=b.decode('utf-8');p=Links();p.feed(text)
    external=[q for q in p.anchors if (q.get('href') or '').startswith(('http:','https:','//'))]
    if sorted(q['href'] for q in external)!=sorted((PORTAL,GALLERY)):return False
    if any(q.get('target')!='_blank' or set((q.get('rel') or '').split())!={'noopener','noreferrer'} for q in external):return False
    if any(v.startswith(('http:','https:','//')) for tag,k,v in p.resources if v and (tag!='a' or k!='href')):return False
    if p.note!=[SOURCE] or not any(q.get('href')=='/technical-publication.json' for q in p.anchors):return False
    if any(t in text.lower() for t in ('apachepersonal.miun.se','/nikon-pics/dscn','device.report','94500-000d-000-01.pdf')):return False
    return all(t in text for t in ('Reference-link corrected web edition','not the byte-for-byte archive','Licensed manual reading copy unavailable',
                                    'specific manual availability unverified','Gallery citation only; facility photographs are not hosted here.',
                                    *('DSCN'+i for i in ('0775','0777','0783')),
                                    *('KTH '+i for i in ('0775','0777','0778','0780','0782','0783','0784','0785'))))

def full_build(repo,dist):
    release=json.loads((repo/'src/data/equipment-prototypes-2026-11-27.json').read_text())['devices']
    assert len(release)==18 and len({r['id'] for r in release})==18
    ledger=json.loads((dist/'technical-publication.json').read_text())
    rows={}
    for r in release:
        rel=r['href']+'index.html'
        assert r['href']==f"/equipment-prototypes/{r['id']}/"
        original=(repo/'public'/rel.lstrip('/')).read_bytes()
        published=(dist/rel.lstrip('/')).read_bytes()
        assert sha(original)==r['sha256'] and sha(published)==ledger[rel],r['id']
        rows[rel]={'original':sha(original),'published':sha(published),'bytes':len(published)}
        if rel==ALIAS:
            assert sha(original)==SOURCE and git_blob(original)==SOURCE_GIT and sha(published)==PUBLISHED
            assert corrected_links(published),'corrected built source links'
    other={k:v['published'] for k,v in sorted(rows.items()) if k!=ALIAS}
    assert len(other)==17 and sha(compact(other))==OTHER17
    return {'scope':'full built publication bytes, not live CDN','sourceGit':SOURCE_GIT,'original':SOURCE,
            'targetPublished':PUBLISHED,'other17PublishedDigest':OTHER17,'rows':rows}

def local_get(base,path):
    assert local_origin(base) and path in (DIRECTORY,ALIAS,'/technical-publication.json')
    conn=http.client.HTTPConnection('127.0.0.1',urlsplit(base).port,timeout=30)
    try:
        conn.request('GET',path,headers={'Accept':'*/*'})
        r=conn.getresponse();b=r.read()
        assert r.status==200 and not r.getheader('Set-Cookie') and not r.getheader('Location')
        return {'path':path,'status':r.status,'sha256':sha(b),'bytes':len(b)},b
    finally:conn.close()

# Pass-through observer for actual source-created WebGL context, no new context,
# readPixels, render, source method/controls override or synthesized action.
INIT=r"""
(() => {
 const contexts=new WeakMap(),ids=new WeakMap(),loss=[],events=[],errors=[];let nextId=0;
 const original=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(...a){
   const value=original.apply(this,a);
   if(value&&(a[0]==='webgl2'||a[0]==='webgl'||a[0]==='experimental-webgl')&&!contexts.has(this)){
     contexts.set(this,value);ids.set(this,++nextId);ids.set(value,++nextId);
     const c=this;
     for(const type of ['webglcontextlost','webglcontextrestored'])
       c.addEventListener(type,e=>loss.push({type,trusted:e.isTrusted,canvas:c.id||c.getAttribute('aria-label'),rawLost:value.isContextLost(),time:performance.now()}));
   }
   return value;
 };
 for(const type of ['click','change','keydown'])document.addEventListener(type,e=>{
   const n=e.target?.closest?.('button,a,input,select,summary');if(!n)return;
   events.push({type,trusted:e.isTrusted,id:n.id,view:n.dataset.view??null,href:n.tagName==='A'?n.getAttribute('href'):null,
     theme:n.hasAttribute('data-theme-toggle'),tag:n.tagName,value:n.value??null,time:performance.now(),active:navigator.userActivation.isActive,code:e.code??null,button:e.button??null});
 },true);
 const rectangle=n=>{const r=n?.getBoundingClientRect();return r?[r.x,r.y,r.width,r.height]:null;};
 globalThis.archivePublicationQA=()=>{
   const c=document.querySelector('#scene canvas'),gl=c?contexts.get(c):null,a=globalThis.wedgeAudit?.();
   const note=document.querySelector('[data-bts-archive-source-sha256]');
   return {url:location.href,title:document.title,ready:document.readyState,audit:a??null,
     loading:document.querySelector('#loading')?.textContent??null,canvas:{connected:c?.isConnected===true,rect:rectangle(c),tagged:c?.hasAttribute('data-bts-3d')===true,
       width:c?.width??null,height:c?.height??null,canvasId:c?ids.get(c)??null:null,contextId:gl?ids.get(gl)??null:null,context:!!gl,healthy:gl?.isContextLost()===false,buffer:gl?[gl.drawingBufferWidth,gl.drawingBufferHeight]:null},
     losses:loss.slice(),events:events.slice(),errors:errors.slice(),theme:document.documentElement.dataset.theme??null,
     palette:getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim(),
     viewerHook:typeof globalThis.BTSViewer?.color==='function',raw:localStorage.getItem('bts.instrument.08-02.session.v2'),
     sourceNote:note?.getAttribute('data-bts-archive-source-sha256')??null,noteText:note?.textContent??null,
     power:document.querySelector('#power')?.getAttribute('aria-pressed'),mounted:document.querySelector('#mount')?.getAttribute('aria-pressed'),
     status:document.querySelector('#status')?.textContent,result:document.querySelector('#result')?.textContent,
     sample:document.querySelector('#sample')?.textContent,apex:document.querySelector('#apex')?.value,
     exportDisabled:document.querySelector('#export')?.disabled,view:[innerWidth,innerHeight],
     scroll:[scrollX,scrollY],pageWidth:document.documentElement.scrollWidth};
 };
})();
"""

def number(v):
    return type(v) in (int,float) and math.isfinite(v)

def state_ok(q,url):
    if not isinstance(q,dict) or q.get('url')!=url or q.get('title')!='K&S 4523D · Wedge bonder' or q.get('ready') not in ('interactive','complete'):return False
    c=q.get('canvas');a=q.get('audit')
    if not isinstance(c,dict) or not isinstance(a,dict) or q.get('loading','bad') is not None or q.get('raw','bad') is not None or q.get('sourceNote')!=SOURCE:return False
    if q.get('losses')!=[] or q.get('errors')!=[] or q.get('theme') not in ('light','dark') or not isinstance(q.get('palette'),str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',q['palette']) or q.get('viewerHook') is not True:return False
    if not isinstance(q.get('noteText'),str) or 'Reference-link corrected web edition.' not in q['noteText'] or SOURCE not in q['noteText'] or 'not the byte-for-byte archive' not in q['noteText']:return False
    if not all(c.get(k) is True for k in ('connected','tagged','context','healthy')) or not all(type(c.get(k)) is int and c[k]>0 for k in ('width','height','canvasId','contextId')) or c['canvasId']==c['contextId'] or not isinstance(c.get('buffer'),list) or not all(type(v) is int for v in c['buffer']) or c['buffer']!=[c['width'],c['height']]:return False
    rect=c.get('rect')
    if not isinstance(rect,list) or len(rect)!=4 or not all(number(x) for x in rect) or min(rect[2:])<=0:return False
    s=a.get('scene')
    return (isinstance(s,dict) and s.get('immersive') is False and isinstance(s.get('stage'),list) and len(s['stage'])==3 and
            all(number(x) for x in s['stage']) and number(s.get('tipLiftM')) and
            all(type(a.get(k)) is int and a[k]>=0 for k in ('revision','accepted')) and type(a.get('pending')) is bool and
            a.get('phase') in ('reset','search1','loop','search2') and number(a.get('now')) and number(a.get('readyAt')))

def matches(q,phase,rev,pending,accepted):
    a=q['audit']
    return a['phase']==phase and a['revision']==rev and a['pending'] is pending and a['accepted']==accepted

def settled(q,stage=None,tip=None):
    a=q['audit'];s=a['scene']
    return (a['now']>=a['readyAt'] and
            (stage is None or math.dist([s['stage'][0],s['stage'][2]],stage)<12e-6) and
            (tip is None or abs(s['tipLiftM']-tip)<110e-6))

def gap_ok(q,apex,ok):
    r=q['audit'].get('result')
    return (q.get('apex')==str(apex) and isinstance(r,dict) and r.get('ok') is ok and number(r.get('gapUm')) and
            abs(r['gapUm']-(26.10 if ok else -12.30))<0.011)

def local_crop_signature(record):
    # Actual screenshot coordinates are viewport-relative, whereas the
    # rendered canvas crop is source-relative. No scaling, rounding of
    # source-relative differences, interpolation or tolerance.
    if not isinstance(record,dict):return None
    r=record.get('canvas');b=record.get('crop');v=record.get('viewport')
    if not isinstance(r,list) or len(r)!=4 or not all(number(x) for x in r) or min(r[2:])<=0:return None
    if not isinstance(b,list) or len(b)!=4 or not all(type(x) is int for x in b):return None
    if not isinstance(v,list) or len(v)!=2 or not all(type(x) is int and x>0 for x in v):return None
    x,y,w,h=r
    expected=[max(0,math.ceil(x)),max(0,math.ceil(y)),min(v[0],math.floor(x+w)),min(v[1],math.floor(y+h))]
    if b!=expected or b[2]<=b[0] or b[3]<=b[1] or (b[2]-b[0])*(b[3]-b[1])<.85*w*h:return None
    return [w,h,b[0]-x,b[1]-y,b[2]-x,b[3]-y,b[2]-b[0],b[3]-b[1]]

def parked_world(q):
    if not (matches(q,'reset',0,False,0) and q.get('power')=='false' and q.get('mounted')=='false' and
            q.get('exportDisabled') is True and settled(q,tip=.0066)):return None
    a=q['audit'];s=a['scene']
    if a.get('result','missing') is not None or not number(a.get('feedErrorDeg')) or not number(a.get('readyAt')):return None
    fields=('semiWorld','rig','stage','mouse','tip')
    if any(not isinstance(s.get(k),list) or len(s[k])!=3 or not all(number(x) for x in s[k]) for k in fields):return None
    if not isinstance(s.get('buttons'),list) or len(s['buttons'])!=8 or any(not isinstance(v,list) or len(v)!=3 or not all(number(x) for x in v) for v in s['buttons']):return None
    if not number(s.get('jawX')) or not number(s.get('tipLiftM')) or s.get('immersive') is not False:return None
    if any(not isinstance(q.get(k),str) for k in ('sample','status','apex')):return None
    # Screen-projected control coordinates and observation clock intentionally
    # excluded: exact physical source world geometry and parked state stay.
    return {**{k:s[k] for k in (*fields,'buttons','jawX','tipLiftM','immersive')},
            'feedErrorDeg':a['feedErrorDeg'],'readyAt':a['readyAt'],
            'sample':q['sample'],'status':q['status'],'apex':q['apex']}

def same_canvas_local_capture(light,dark,lq,dq,light_size,dark_size):
    if not isinstance(lq,dict) or not isinstance(dq,dict) or not state_ok(lq,lq.get('url')) or not state_ok(dq,lq.get('url')):return False
    a=local_crop_signature(light);b=local_crop_signature(dark)
    if a is None or b is None or not exact(a,b) or list(light_size)!=a[-2:] or list(dark_size)!=b[-2:]:return False
    for record,q,scheme in ((light,lq,'light'),(dark,dq,'dark')):
        if not exact(record['canvas'],q['canvas']['rect']) or not exact(record['viewport'],q.get('view')) or record.get('theme')!=scheme or q['theme']!=scheme or record.get('palette')!=q['palette']:return False
        after=record.get('stateAfter')
        if not exact(record.get('stateBefore'),q) or not state_ok(after,q['url']) or not exact(q['canvas'],after['canvas']) or after['theme']!=scheme or after['palette']!=q['palette']:return False
        parked=parked_world(q)
        if parked is None or not exact(parked,parked_world(after)):return False
    if lq['palette']==dq['palette'] or lq['noteText']!=dq['noteText'] or lq['sourceNote']!=dq['sourceNote']:return False
    if any(not exact(lq['canvas'][k],dq['canvas'][k]) for k in ('canvasId','contextId','buffer','width','height')):return False
    a=parked_world(lq);b=parked_world(dq)
    return a is not None and b is not None and exact(a,b)

def secure_external(req,expected):
    return (expected in (PORTAL,GALLERY) and req.get('url')==expected and req.get('method')=='GET' and
            req.get('navigation') is True and req.get('resource')=='document' and
            isinstance(req.get('headers'),dict) and not any(k in req['headers'] for k in ('cookie','authorization','proxy-authorization','referer')))

def actual_context_page_ok(created,tab,start,deadline,observed):
    return (isinstance(created,list) and len(created)==1 and isinstance(created[0],tuple) and len(created[0])==2 and
            created[0][0] is tab and all(number(x) for x in (start,deadline,observed,created[0][1])) and
            abs(deadline-start-30)<=1e-7 and start<=created[0][1]<=observed<=deadline)

def pure():
    assert local_origin('http://127.0.0.1:4321')
    for x in ('https://127.0.0.1:4321','http://localhost:4321','http://127.0.0.1:4321/','http://x@127.0.0.1:4321','http://127.0.0.1:4321?q=1','http://127.0.0.1:0'):assert not local_origin(x)
    q={'url':PORTAL,'method':'GET','navigation':True,'resource':'document','headers':{}}
    assert secure_external(q,PORTAL)
    for k,v in [('url',PORTAL+'?x'),('url',GALLERY),('method','POST'),('navigation',False),('resource','image'),('headers',{'referer':'local'}),('headers',{'cookie':'x'}),('headers',{'authorization':'x'})]:assert not secure_external({**q,k:v},PORTAL)
    assert not secure_external(q,None)
    x={'audit':{'now':2,'readyAt':1,'scene':{'stage':[0,0,0],'tipLiftM':90e-6},'result':{'ok':False,'gapUm':-12.30},'phase':'reset','revision':0,'pending':False,'accepted':0},'apex':'120'}
    assert settled(x,[0,0],90e-6) and gap_ok(x,120,False) and matches(x,'reset',0,False,0)
    assert not settled(x,[.1,0],90e-6) and not settled(x,[0,0],.01) and not gap_ok(x,160,True) and not matches(x,'reset',1,False,1)
    q={'url':'http://127.0.0.1:4321'+DIRECTORY,'title':'K&S 4523D · Wedge bonder','ready':'complete','audit':{**x['audit'],'scene':{**x['audit']['scene'],'immersive':False}},'loading':None,'raw':None,'sourceNote':SOURCE,'noteText':'Reference-link corrected web edition. '+SOURCE+' not the byte-for-byte archive','losses':[],'errors':[],'theme':'light','palette':'#e8dfce','viewerHook':True,'canvas':{'connected':True,'tagged':True,'context':True,'healthy':True,'width':100,'height':50,'canvasId':1,'contextId':2,'buffer':[100,50],'rect':[0,0,100,50]}}
    assert state_ok(q,q['url'])
    for k,v in [('raw','{}'),('loading','loading'),('sourceNote','wrong'),('noteText',''),('losses',[{}]),('theme','unknown'),('palette',''),('viewerHook',False),('title','wrong')]:assert not state_ok({**q,k:v},q['url'])
    for k,v in [('healthy',False),('context',False),('canvasId',2),('contextId',True),('buffer',[True,50]),('rect',[0,0,0,50]),('width',False)]:assert not state_ok({**q,'canvas':{**q['canvas'],k:v}},q['url'])
    # Exact archived 43aac screenshots: scroll Y differs by 261 CSS px,
    # but the two source-relative crops are byte-coordinate identical.
    from copy import deepcopy
    l={'canvas':[26,-.40625,815.796875,640],'crop':[26,0,841,639],'viewport':[1440,1000],'theme':'light','palette':'#e8dfce'}
    d={'canvas':[26,260.59375,815.796875,640],'crop':[26,261,841,900],'viewport':[1440,1000],'theme':'dark','palette':'#302f2d'}
    assert local_crop_signature(l)==local_crop_signature(d)==[815.796875,640,0,.40625,815,639.40625,815,639]
    # Hypothetical complete state shape around the exact archived crop geometry.
    # The actual archived screenshots and source states were independently checked.
    for scheme,record in [('light',l),('dark',d)]:
        shape=deepcopy(q);shape.update(theme=scheme,palette=record['palette'],view=record['viewport'],power='false',mounted='false',exportDisabled=True,sample='sample',status='parked',apex='160')
        shape['canvas'].update(rect=record['canvas'],width=815,height=640,buffer=[815,640])
        shape['audit'].update(feedErrorDeg=0.,result=None)
        shape['audit']['scene'].update(semiWorld=[0,0,0],buttons=[[0,0,0] for _ in range(8)],rig=[0,0,0],mouse=[0,0,0],tip=[0,0,0],tipLiftM=.0066,jawX=0.)
        if scheme=='light':lq=shape
        else:dq=shape
    def witnessed(record,state):
        return {**record,'stateBefore':deepcopy(state),'stateAfter':deepcopy(state)}
    l=witnessed(l,lq);d=witnessed(d,dq)
    assert same_canvas_local_capture(l,d,lq,dq,(815,639),(815,639))
    # Actual 1e34 failure was the unsaved in-memory crop tuple, not a
    # geometric, theme, source or state difference. Match the exact runtime
    # shape before JSON serialization; capture stores list(box) explicitly.
    live_l={**l,'crop':tuple(l['crop'])};live_d={**d,'crop':tuple(d['crop'])}
    assert local_crop_signature(live_l) is None and local_crop_signature(live_d) is None
    assert not same_canvas_local_capture(live_l,live_d,lq,dq,(815,639),(815,639))
    live_l['crop']=list(live_l['crop']);live_d['crop']=list(live_d['crop'])
    assert exact(live_l,l) and exact(live_d,d)
    assert same_canvas_local_capture(live_l,live_d,lq,dq,(815,639),(815,639))
    for k,v in [('crop',[26,262,841,900]),('canvas',[26,260.5,815.796875,640]),('viewport',[1439,1000])]:
        bad={**d,k:v};assert not same_canvas_local_capture(l,bad,lq,dq,(815,639),(815,639))
    for k,v in [('canvasId',8),('contextId',9),('buffer',[816,640]),('width',816),('rect',[26,260.59375,815.7,640])]:
        bad=deepcopy(dq);bad['canvas'][k]=v;assert not same_canvas_local_capture(l,witnessed(d,bad),lq,bad,(815,639),(815,639))
    for k,v in [('phase','loop'),('revision',1),('pending',True),('accepted',1),('feedErrorDeg',2.)]:
        bad=deepcopy(dq);bad['audit'][k]=v;assert not same_canvas_local_capture(l,witnessed(d,bad),lq,bad,(815,639),(815,639))
    bad=deepcopy(dq);bad['audit']['scene']['stage'][0]=.01;assert not same_canvas_local_capture(l,witnessed(d,bad),lq,bad,(815,639),(815,639))
    bad=deepcopy(dq);bad['audit']['scene']['tipLiftM']=.006601;assert not same_canvas_local_capture(l,witnessed(d,bad),lq,bad,(815,639),(815,639))
    bad=deepcopy(dq);bad['power']='true';assert not same_canvas_local_capture(l,witnessed(d,bad),lq,bad,(815,639),(815,639))
    bad=deepcopy(d);bad['stateAfter']['audit']['scene']['stage'][0]=.001;assert not same_canvas_local_capture(l,bad,lq,dq,(815,639),(815,639))
    bad=deepcopy(d);bad['stateAfter']['losses']=[{}];assert not same_canvas_local_capture(l,bad,lq,dq,(815,639),(815,639))
    assert not same_canvas_local_capture(l,d,lq,dq,(815,638),(815,639))
    tab=object();other=object();assert actual_context_page_ok([(tab,2.)],tab,1.,31.,3.)
    for created,obs in [([],3.), ([(other,2.)],3.), ([(tab,2.),(other,2.1)],3.), ([(tab,.9)],3.), ([(tab,31.1)],31.2), ([(tab,False)],3.), ([(tab,4.)],3.), ([(tab,2.)],31.1)]:assert not actual_context_page_ok(created,tab,1.,31.,obs)
    assert not actual_context_page_ok([(tab,2.)],tab,1.,32.,3.)
    print('Pure loopback, exact external-navigation, current context, and legacy teaching geometry predicates passed.')

def run(a):
    from playwright.sync_api import sync_playwright
    from PIL import Image,ImageChops
    assert local_origin(a.base)
    out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'scope':SCOPE,'build':None,'http':[],'actions':[],'observations':[],
            'screenshots':[],'requests':[],'responses':[],'external':[],'errors':[],'warnings':[],'cleanup':[]}
    def save(): (out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    save()
    result['build']=full_build(Path(a.repo),Path(a.dist))
    for path in (DIRECTORY,ALIAS,'/technical-publication.json'):
        q,b=local_get(a.base,path)
        assert sha(b)==(PUBLISHED if path!= '/technical-publication.json' else sha((Path(a.dist)/'technical-publication.json').read_bytes()))
        if path in (DIRECTORY,ALIAS):assert corrected_links(b)
        result['http'].append(q);save()
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        try:
            assert b.version.split('.')[0]=='159';result['browserVersion']=b.version;save()
            for mode,path,size in [('desktop',DIRECTORY,{'width':1440,'height':1000}),('narrow',ALIAS,{'width':390,'height':844})]:
                arm={'url':None,'used':False,'deadline':None,'requestTime':None};bound=None;created=[]
                c=b.new_context(viewport=size,device_scale_factor=1,color_scheme='light',accept_downloads=True,service_workers='block')
                p=None;url=a.base+path
                def watch(page):
                    created.append((page,time.monotonic()))
                    page.on('pageerror',lambda e:result['errors'].append({'kind':'pageerror','message':str(e)}))
                    page.on('console',lambda m:result['errors' if m.type=='error' else 'warnings'].append({'kind':'console','message':m.text}) if m.type in ('error','warning') else None)
                c.on('page',watch)
                c.on('requestfailed',lambda r:result['errors'].append({'kind':'requestfailed','url':r.url,'failure':r.failure}))
                c.on('response',lambda r:result['responses'].append({'url':r.url,'status':r.status}))
                def route(r):
                    q=r.request;headers=q.all_headers();rec={'url':q.url,'method':q.method,'navigation':q.is_navigation_request(),'resource':q.resource_type,'headers':{k:v for k,v in headers.items() if k in ('cookie','authorization','proxy-authorization','referer')}}
                    result['requests'].append(rec)
                    u=urlsplit(q.url)
                    if f'{u.scheme}://{u.netloc}'==a.base and not u.username and not u.password and q.method=='GET' and not any(k in headers for k in ('cookie','authorization','proxy-authorization')):
                        r.continue_();return
                    now=time.monotonic()
                    if not arm['used'] and secure_external(rec,arm['url']) and number(arm['deadline']) and now<=arm['deadline']:
                        arm['used']=True;arm['requestTime']=now;result['external'].append({**rec,'intercepted':True,'realNetwork':False,'atMonotonic':now,'deadlineMonotonic':arm['deadline']})
                        r.fulfill(status=200,content_type='text/html',body='<!doctype html><html><head><title>Intercepted source link only</title></head><body>Inert link evidence. No real source media or access.</body></html>');return
                    result['errors'].append({'kind':'blocked-request','url':q.url,'method':q.method});r.abort()
                c.route('**/*',route);c.add_init_script(INIT)
                def read():
                    return p.evaluate('archivePublicationQA()')
                def clean(q):
                    assert state_ok(q,url),'actual original archive model/context/route missing or interrupted'
                    assert bound is None or bound==[q['canvas']['canvasId'],q['canvas']['contextId']], 'source canvas/context identity changed'
                    assert not result['errors'] and not result['warnings'],(len(result['errors']),len(result['warnings']))
                    return q
                def wait(name,predicate,sec=60):
                    deadline=time.monotonic()+sec;last=None
                    while time.monotonic()<deadline:
                        last=read()
                        if last.get('losses') or result['errors'] or result['warnings']:raise AssertionError(f'{name}: browser error or actual context interruption')
                        if state_ok(last,url) and predicate(last) and time.monotonic()<=deadline:
                            clean(last)
                            result['observations'].append({'mode':mode,'step':name,'state':last});save();return last
                        time.sleep(.12)
                    result['lastState']=last;save();raise AssertionError(f'{name}: actual observation deadline {sec}s exceeded')
                def act(sel,tag,action='click',expect=None):
                    start=clean(read());cursor=len(start['events']);clock=time.monotonic()
                    element=p.locator(sel);assert element.count()==1
                    if action=='click':element.click(timeout=30000)
                    else:raise AssertionError('unrecognized action')
                    end=clean(read());events=end['events'][cursor:];elapsed=time.monotonic()-clock
                    hits=[e for e in events if e['type']=='click' and e['trusted'] is True and tag(e)]
                    rec={'mode':mode,'selector':sel,'action':action,'elapsed':elapsed,'events':events};result['actions'].append(rec);save()
                    assert elapsed<=30 and len(hits)==1 and (expect is None or expect(end)),rec
                    return end
                def click(i,expect=None):
                    return act('#'+i,lambda e:e['id']==i,expect=expect)
                def height(v):
                    before=clean(read());cursor=len(before['events']);start=time.monotonic();loc=p.locator('#apex')
                    loc.scroll_into_view_if_needed(timeout=30000);loc.fill(str(v),timeout=30000);loc.press('Tab',timeout=30000)
                    q=clean(read());elapsed=time.monotonic()-start;events=q['events'][cursor:]
                    result['actions'].append({'mode':mode,'selector':'#apex','action':'actual fill and Tab change','elapsed':elapsed,'events':events});save()
                    assert elapsed<=30 and q['apex']==str(v) and len([e for e in events if e['type']=='change' and e['id']=='apex' and e['trusted'] is True and e['value']==str(v)])==1
                def capture(name):
                    p.locator('#scene canvas').scroll_into_view_if_needed(timeout=30000)
                    q=clean(read());rect=q['canvas']['rect'];x,y,w,h=rect
                    box=(max(0,math.ceil(x)),max(0,math.ceil(y)),min(size['width'],math.floor(x+w)),min(size['height'],math.floor(y+h)))
                    assert box[2]>box[0] and box[3]>box[1] and (box[2]-box[0])*(box[3]-box[1])>=.85*w*h
                    t=time.monotonic();png=p.screenshot(path=str(out/(name+'.png')),timeout=60000);elapsed=time.monotonic()-t
                    after=clean(read());assert elapsed<=60 and exact(q['canvas'],after['canvas']) and q['theme']==after['theme']
                    image=Image.open(io.BytesIO(png));assert image.size==(size['width'],size['height'])
                    crop=image.convert('RGB').crop(box);counts=crop.getcolors(crop.width*crop.height)
                    assert counts and len(counts)>=16 and max(n for n,_ in counts)<.97*crop.width*crop.height
                    result['screenshots'].append({'mode':mode,'file':name+'.png','sha256':sha(png),'elapsed':elapsed,'viewport':list(image.size),'canvas':rect,'crop':list(box),'uniqueColors':len(counts),'theme':q['theme'],'palette':q['palette'],'stateBefore':q,'stateAfter':after,'scope':'actual visible canvas crop only, no dimensional/pixel accuracy claim'});save()
                    return crop,q
                def note_shot(note):
                    note.scroll_into_view_if_needed(timeout=30000);before=clean(read());r=note.bounding_box();assert r and r['width']>0 and r['height']>0 and r['y']>=0 and r['y']+r['height']<=size['height'] and r['x']>=0 and r['x']+r['width']<=size['width']
                    t=time.monotonic();png=p.screenshot(path=str(out/(mode+'-edition-note.png')),timeout=60000);elapsed=time.monotonic()-t
                    after=clean(read());assert elapsed<=60 and exact(r,note.bounding_box()) and before['noteText']==after['noteText']
                    im=Image.open(io.BytesIO(png));assert im.size==(size['width'],size['height'])
                    result['screenshots'].append({'mode':mode,'file':mode+'-edition-note.png','sha256':sha(png),'elapsed':elapsed,'viewport':list(im.size),'noteBounds':r,'scope':'actual visible corrected-edition explanation'});save()
                def download(sel,filename):
                    start=clean(read());cursor=len(start['events']);t=time.monotonic()
                    with p.expect_download(timeout=30000) as event:p.locator(sel).click(timeout=30000)
                    d=event.value;dest=out/(mode+'-'+filename);d.save_as(dest)
                    q=clean(read());elapsed=time.monotonic()-t;events=q['events'][cursor:]
                    result['actions'].append({'mode':mode,'selector':sel,'action':'actual download','elapsed':elapsed,'events':events,'sha256':sha(dest.read_bytes())});save()
                    assert elapsed<=30 and d.suggested_filename==filename and d.failure() is None and len([e for e in events if e['trusted'] is True and e['type']=='click' and e['id']==sel[1:]])==1
                    return json.loads(dest.read_text())
                def popup(href,keyboard=False):
                    element=p.locator('a[href="'+href+'"]');assert element.count()==1 and element.get_attribute('target')=='_blank' and set(element.get_attribute('rel').split())=={'noopener','noreferrer'}
                    element.scroll_into_view_if_needed(timeout=30000)
                    if keyboard:element.focus(timeout=30000);assert element.evaluate('n=>document.activeElement===n')
                    before=clean(read());cursor=len(before['events']);assert not arm['url'];assert c.pages==[p]
                    count=len(created);external_count=len(result['external']);t=time.monotonic();arm.update(url=href,used=False,deadline=t+30,requestTime=None)
                    receipt={'mode':mode,'action':'actual source-link Enter' if keyboard else 'actual source-link pointer','href':href,'start':t,'deadline':arm['deadline'],'verified':False}
                    result['actions'].append(receipt);save()
                    with c.expect_page(timeout=30000) as ev:
                        if keyboard:element.press('Enter',timeout=30000)
                        else:element.click(timeout=30000)
                    tab=ev.value;observed=time.monotonic();elapsed=observed-t
                    actual_created=created[count:]
                    receipt.update(elapsed=elapsed,popupObserved=observed,requestObserved=arm['requestTime'],createdCount=len(actual_created),pageCreated=[when for page,when in actual_created]);save()
                    assert actual_context_page_ok(actual_created,tab,t,arm['deadline'],observed) and len(c.pages)==2 and p in c.pages and tab in c.pages and tab is not p
                    assert elapsed<=30 and number(arm['requestTime']) and t<=arm['requestTime']<=arm['deadline']
                    tab.wait_for_url(href,wait_until='domcontentloaded',timeout=30000)
                    assert tab.url==href and tab.title()=='Intercepted source link only' and tab.evaluate('window.opener===null') and arm['used']
                    assert len(created)==count+1 and len(c.pages)==2 and p in c.pages and tab in c.pages and tab is not p and len(result['external'])==external_count+1 and result['external'][-1]['url']==href
                    receipt.update(actualTab=tab.url,openerNull=True,intercepted=True);save()
                    tab.close();assert c.pages==[p];arm.update(url=None,used=False,deadline=None,requestTime=None)
                    after=clean(read());events=after['events'][cursor:];receipt['events']=events;save()
                    hits=[e for e in events if e['type']=='click' and e['trusted'] is True and e['active'] is True and e['href']==href and e['time']>=before['audit']['now']]
                    assert len(hits)==1
                    if keyboard:assert len([e for e in events if e['type']=='keydown' and e['trusted'] is True and e['code']=='Enter' and e['href']==href])==1
                    else:assert hits[0]['button']==0
                    assert p.url==url and exact(before['audit']['scene']['stage'],after['audit']['scene']['stage']) and matches(after,'reset',1,False,1)
                    receipt['verified']=True;save()
                try:
                    p=c.new_page();nav=p.goto(url,wait_until='domcontentloaded',timeout=60000)
                    assert nav and nav.status==200 and nav.url==url and sha(nav.body())==PUBLISHED
                    first=wait('actual-model-loaded',lambda q:matches(q,'reset',0,False,0) and q['power']=='false' and q['mounted']=='false' and q['exportDisabled'] is True and q['theme']=='light')
                    bound=[first['canvas']['canvasId'],first['canvas']['contextId']]
                    note=p.locator('[data-bts-archive-source-sha256="'+SOURCE+'"]');assert note.count()==1 and note.is_visible()
                    assert p.locator('a[href="'+PORTAL+'"]').count()==1 and p.locator('a[href="'+GALLERY+'"]').count()==1
                    assert not p.locator('a[href*="apachepersonal.miun.se"],a[href*="/nikon-pics/DSCN"],a[href*="94500-000D-000-01.pdf"]').count()
                    note_shot(note);light,lq=capture(mode+'-light-front');light_record=result['screenshots'][-1]
                    if mode=='desktop':
                        act('[data-theme-toggle]',lambda e:e['theme'] is True)
                        wait('actual-dark-theme',lambda q:q['theme']=='dark' and q['palette']!=lq['palette'] and matches(q,'reset',0,False,0))
                        dark,dq=capture('desktop-dark-front');dark_record=result['screenshots'][-1]
                        assert light.size==dark.size and same_canvas_local_capture(light_record,dark_record,lq,dq,light.size,dark.size)
                        result['themeCanvasLocalCrop']=local_crop_signature(light_record);save()
                        diff=ImageChops.difference(light,dark).convert('RGB');different=sum(n for n,color in diff.getcolors(diff.width*diff.height) if color!=(0,0,0))
                        assert different>.01*diff.width*diff.height
                        result['themeCanvasChangedPixels']=different
                        for view in ('work','micro','rear','front'):
                            act('[data-view="'+view+'"]',lambda e,v=view:e['view']==v)
                            assert matches(clean(read()),'reset',0,False,0)
                        example=download('#example-link','example-pad-map.json')
                        assert example['schema']=='bts.wedge-pad-map.v1' and example['sampleId']=='package-fanout-01' and example['revision']==0 and [p['id'] for p in example['pads']]==['PAD-A','PAD-B']
                    click('power',lambda q:q['power']=='true');click('mount',lambda q:q['mounted']=='true')
                    origin_stage=first['audit']['scene']['stage'];stage_a=[origin_stage[0],origin_stage[2]-250e-6];stage_b=[origin_stage[0],origin_stage[2]+250e-6]
                    for apex in ((120,160) if mode=='desktop' else (120,)):
                        height(apex);click('trial')
                        wait('actual-trial-'+str(apex),lambda q:matches(q,'reset',0,False,0) and gap_ok(q,apex,apex==160) and q['exportDisabled'] is True)
                        if mode=='narrow':continue
                        click('aim-a');wait('first-pad-settled-'+str(apex),lambda q:matches(q,'reset',0,False,0) and settled(q,stage_a))
                        click('semi');wait('first-search-settled-'+str(apex),lambda q:matches(q,'search1',0,False,0) and settled(q,stage_a,90e-6))
                        click('semi');wait('first-contact-pending-'+str(apex),lambda q:matches(q,'loop',0,True,0) and settled(q,stage_a,.00065))
                        click('aim-b');wait('second-pad-settled-'+str(apex),lambda q:matches(q,'loop',0,True,0) and settled(q,stage_b,.00065))
                        click('semi');wait('second-search-settled-'+str(apex),lambda q:matches(q,'search2',0,True,0) and settled(q,stage_b,90e-6))
                        click('semi');r=1 if apex==160 else 0
                        wait('actual-completed-cycle-'+str(apex),lambda q:matches(q,'reset',r,False,r) and settled(q,stage_b,.0066) and gap_ok(q,apex,apex==160) and q['exportDisabled'] is (r==0))
                    if mode=='desktop':
                        export=download('#export','08-02-wedge-assembly.json')
                        assert export['schema']=='bts.wedge-assembly.v1' and export['kind']=='simulated' and export['deviceId']=='08-02' and export['sampleId']=='package-fanout-01' and export['revision']==1
                        assert exact(export['sourcePadMap'],example) and len(export['bonds'])==1 and export['connectivity']['kind']=='predicted-topology-only' and export['connectivity']['measuredElectricalContinuity'] is False
                        witness=export['orientationWitnesses'];assert len(witness)==1 and witness[0]['contactIds']==['PAD-A','PAD-B'] and witness[0]['holderAngleDeg']==90 and number(witness[0]['feedErrorDeg']) and abs(witness[0]['feedErrorDeg'])<1e-7
                        edge=export['connectivity']['edges'];assert len(edge)==1 and edge[0]['fromPadId']=='PAD-A' and edge[0]['toPadId']=='PAD-B' and edge[0]['netId']=='SENSE-1'
                        result['legacyExport']={'sha256':sha((out/'desktop-08-02-wedge-assembly.json').read_bytes()),'revision':1,'predictedEdges':len(edge),'measuredContinuity':False}
                        act('[data-view="micro"]',lambda e:e['view']=='micro');capture('desktop-legacy-accepted')
                        act('details > summary',lambda e:e['tag']=='SUMMARY')
                        assert p.locator('details').evaluate('n=>n.open') is True
                        popup(GALLERY);popup(PORTAL,keyboard=True)
                    else:
                        assert matches(clean(read()),'reset',0,False,0)
                        result['narrow']={'controlsReachable':True,'canvasUsable':True,'width':size['width'],'pageWidth':clean(read())['pageWidth'],'scope':'actual narrow legacy power, seat and rejected trial; no full narrow workflow'}
                    final=clean(read());assert final['raw'] is None and not arm['url'] and len(result['external'])==2
                    result['observations'].append({'mode':mode,'step':'final','state':final});save()
                except BaseException:
                    try:result['lastState']=read() if p else None;save()
                    except Exception:pass
                    raise
                finally:
                    c.close();result['cleanup'].append(mode+' context closed');save()
        finally:
            b.close();result['cleanup'].append('browser closed');save()
    assert result['cleanup']==['desktop context closed','narrow context closed','browser closed']
    assert len(result['external'])==2 and [q['url'] for q in result['external']]==[GALLERY,PORTAL]
    assert all(q['intercepted'] and q['realNetwork'] is False for q in result['external']) and not result['errors'] and not result['warnings'] and all(r['status']==200 for r in result['responses'])
    result['verified']=True;save()

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--pure',action='store_true');p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--repo',default='.');p.add_argument('--dist',default='dist');p.add_argument('--artifacts');a=p.parse_args()
    if a.pure:pure()
    else:
        assert a.artifacts
        try:run(a)
        except BaseException:
            path=Path(a.artifacts)/'result.json'
            if path.exists():
                q=json.loads(path.read_text());q['verified']=False;q['failure']=traceback.format_exc();path.write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n')
            raise
