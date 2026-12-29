"""Prospective exact 7f2 actual native-owner metric comparator.
No physical/Quest/acceptance claim. One natural run; preserve every partial.
"""
import argparse, base64, hashlib, importlib.util, io, json, math, os, re, time, traceback
from urllib.request import urlopen
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

POSES={'front':([0,.265,2],[0,.265,0]),'rear':([0,.265,-2],[0,.265,0]),'side':([2,.265,0],[0,.265,0]),'threeQuarter':([1.4,.95,1.4],[0,.265,0])}
ROW=[9.26,2.0217,.34,.35,-0.11920999999999982,1.4300000000000002,.9]
SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
KEY='bts.instrument.08-02.session.v2';BENCH='palace.foundry.1'
RECT=[100,100,1600,1200];VIEW=[2200,1600]
SOURCE_MATRIX=[0.9929023852438993, 0, 0.1189323406362693, 0, 0, 1, 0, 0, -0.1189323406362693, 0, 0.9929023852438993, 0, 9.260004373968329, 0.9000000175928438, 2.0216993045829197, 1]
SOURCE_GRAM=[1.0000000482722462, 1, 1.0000000482722462, 0, 0, 0, 1.0000000482722462]
def sha(x):return hashlib.sha256(x).hexdigest()
def gitblob(d):return hashlib.sha1(b'blob '+str(len(d)).encode()+b'\0'+d).hexdigest()
def req(v,label):
 if not v:raise AssertionError(label)
def near(a,b,t=1e-8):return len(a)==len(b) and all(type(x) in (int,float) and math.isfinite(x) and abs(x-y)<=t for x,y in zip(a,b))
def source_near(a,b):return len(a)==len(b) and all(type(x) in (int,float) and math.isfinite(x) and abs(x-y)<1e-9 for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def unit(a):
 n=math.sqrt(dot(a,a));req(n>0,'degenerate vector');return [x/n for x in a]
def trans(m,p,w=1):return [sum(m[j*4+i]*p[j] for j in range(3))+m[12+i]*w for i in range(3)]
def metric(r,name):
 o=r['owner'];m=o['matrix'];a,b,c=m[:3],m[4:7],m[8:11]
 req(source_near(m,SOURCE_MATRIX) and source_near([m[3],m[7],m[11],m[15]],[0,0,0,1]) and source_near([dot(a,a),dot(b,b),dot(c,c),dot(a,b),dot(a,c),dot(b,c),dot(cross(a,b),c)],SOURCE_GRAM),'exact source-derived owner matrix and Gram')
 eye,target=POSES[name];e,t=trans(m,eye),trans(m,target);z=unit([x-y for x,y in zip(e,t)]);x=unit(cross(trans(m,[0,1,0],0),z));y=cross(z,x)
 expected=x+[0]+y+[0]+z+[0]+e+[1]
 q=r['camera']
 req(r['pose']==name and r['localEye']==eye and r['localTarget']==target and near(q['world'],expected) and near(q['position'],e),'actual metric camera world')
 req(near(q['projection'],[2/1.2,0,0,0,0,2/.9,0,0,0,0,-2/(12-.001),0,0,0,-(12+.001)/(12-.001),1]),'fixed metric projection, no fit')
 req(o['source']==SOURCE and o['placement']=={'mode':'installed-owner','row':ROW,'tableId':'custom:25'} and o['revision']==1 and o['accepted']==1 and o['bankRevision']==1,'genuine installed owner')
 u=r['layout'];req(u['rect']==RECT and u['view']==VIEW and u['css']==u['bitmap']==u['buffer']==[1600,1200] and u['dpr']==1 and all(u['hits']),'strict measured canvas')
 req(r['draws'] and all(d['uuid'] and d['geometry'] for d in r['draws']),'real source submissions')
# Read-only DOM diagnostics taken in the same browser task as the actual observer read.
ALIGN_READ="""e=>{
 const observer=e.nativeMetricQA.read();
 let freshOuter,deepTrace;
 try{freshOuter=e.wedgeReferenceFixtureQA.status();}catch(x){freshOuter={error:String(x)};}
 try{deepTrace=e.nativeMetricQA.traceRead();}catch(x){deepTrace={error:String(x)};}
 let dom;
 try{
  const c=document.querySelector('.palace-stage > canvas'),r=c.getBoundingClientRect(),s=getComputedStyle(c);
  const describe=n=>n?{tag:n.tagName,id:n.id||null,className:typeof n.className==='string'?n.className:n.className?.baseVal??null,
    rect:n.getBoundingClientRect().toJSON(),css:{position:getComputedStyle(n).position,zIndex:getComputedStyle(n).zIndex,pointerEvents:getComputedStyle(n).pointerEvents,display:getComputedStyle(n).display,visibility:getComputedStyle(n).visibility}}:null;
  const hits=[.05,.5,.95].flatMap(x=>[.05,.5,.95].map(y=>{
   const a=r.x+x*r.width,b=r.y+y*r.height,n=document.elementFromPoint(a,b);
   return {x:a,y:b,isCanvas:n===c,target:describe(n)};
  }));
  dom={rect:r.toJSON(),client:[c.clientWidth,c.clientHeight],bitmap:[c.width,c.height],view:[innerWidth,innerHeight],
       dpr:devicePixelRatio,css:{width:s.width,height:s.height,position:s.position,zIndex:s.zIndex,display:s.display,visibility:s.visibility,pointerEvents:s.pointerEvents,transform:s.transform},
       scroll:[scrollX,scrollY],hidden:document.hidden,visibilityState:document.visibilityState,hits,time:performance.now()};
 }catch(x){dom={error:String(x)};}
 return {observer,dom,freshOuter,deepTrace};
}"""
def alignment_conjuncts(q):
 o=q.get('ordinary');l=(o or {}).get('layout') or {}
 # None means no corresponding actual sample, not a favorable result.
 return {'idle':q.get('status')=='idle','ordinary':bool(o),
         'rect':l.get('rect')==RECT if l else None,
         'cssBitmapBuffer':l.get('css')==l.get('bitmap')==l.get('buffer')==[1600,1200] if l else None,
         'view':l.get('view')==VIEW if l else None,
         'hits':all(l['hits']) if 'hits' in l else None}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--base',required=True);ap.add_argument('--artifacts',required=True);ap.add_argument('--original-harness',required=True);ap.add_argument('--stock-donor',required=True);ap.add_argument('--source-frame-proof',required=True);args=ap.parse_args()
 origin=args.base.rstrip('/');u=urlsplit(origin);req(u.scheme=='http' and u.hostname=='127.0.0.1' and u.port and not any((u.path,u.query,u.fragment,u.username,u.password)),'loopback only')
 out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
 hpath=Path(args.original_harness);req(gitblob(hpath.read_bytes())=='acaf36b0ffb73a4426be4cce647d6a9986eb1792','exact prior actual harness')
 spec=importlib.util.spec_from_file_location('prior',hpath);old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
 url=origin+old.BASE+old.QUERY;world=origin+'/api/palace/world'
 source_proof=json.loads(Path(args.source_frame_proof).read_bytes());req(source_proof['matrix']==SOURCE_MATRIX and source_proof['gram']==SOURCE_GRAM and source_proof['source']==SOURCE and source_proof['placement']=={'mode':'installed-owner','row':ROW,'tableId':'custom:25'},'exact independent frozen source receipt')
 result={'sourceFrameProof':source_proof,'verified':False,'scope':'actual current installed-owner metric only; no headset/physical/acceptance','errors':[],'warnings':[],'requests':[],'responses':[],'world':[],'actions':[],'views':[],'cleanup':[]}
 def save():(out/'evidence.json').write_text(json.dumps(result,indent=2))
 def note(k,v):result[k]=v;save()
 def valid():return not result['errors'] and not result['warnings']
 with sync_playwright() as pw:
  req(os.environ.get('BTS_HEADFUL')=='1','headful required')
  b=pw.chromium.launch(executable_path=os.environ['CHROME_BIN'],headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  c=b.new_context(viewport={'width':1100,'height':800},device_scale_factor=1,reduced_motion='reduce',service_workers='block')
  p=None;passed=False
  def route(rr):
   r=rr.request;headers=r.all_headers()
   if r.url==world:
    row={'url':r.url,'method':r.method,'cookie':bool(headers.get('cookie')),'auth':bool(headers.get('authorization'))};result['world'].append(row)
    if row['method']=='GET' and not row['cookie'] and not row['auth']:
     rr.fulfill(status=200,content_type='application/json',body=json.dumps({'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':int(time.time()*1000)}));return
   elif r.url.startswith(origin+'/') and r.method=='GET' and not urlsplit(r.url).path.startswith('/api/palace/'):rr.continue_();return
   result['errors'].append({'blocked':r.url,'method':r.method});rr.abort()
  def watch(page):
   page.on('pageerror',lambda e:result['errors'].append({'pageerror':str(e)}))
   page.on('console',lambda m:result['errors' if m.type=='error' else 'warnings'].append({'console':m.text,'location':m.location}) if m.type in ('error','warning') else None)
  def finished(r):
   if urlsplit(r.url).path!='/equipment-prototypes/08-02/':return
   try:
    res=r.response();d=res.body();f=out/('actual-donor-response-'+str(len(result.get('donorResponses',[])))+'.html');f.write_bytes(d)
    m=re.search(rb'globalThis\.BTS_MODEL="data:model/gltf-binary;base64,([A-Za-z0-9+/=]+)"',d);req(m is not None,'embedded source response missing')
    g=base64.b64decode(m.group(1),validate=True);req(len(g)==2761576 and sha(g)==SOURCE,'actual browser source GLB mismatch')
    independent=urlopen(r.url,timeout=30).read();req(independent==d,'independent exact response mismatch')
    stock=Path(args.stock_donor).read_bytes();req(stock==d,'QA projected built original wrapper differs from stock build')
    result.setdefault('donorResponses',[]).append({'url':r.url,'status':res.status,'htmlBytes':len(d),'htmlSHA':sha(d),'glbBytes':len(g),'glbSHA':sha(g),'independentSHA':sha(independent),'stockSHA':sha(stock)});save()
   except Exception as e:result['errors'].append({'actualDonor':str(e)});save()
  def response(r):
   result['responses'].append({'url':r.url,'status':r.status})
   if r.status>=400:result['errors'].append({'http':r.url,'status':r.status})
  c.route('**/*',route);c.on('page',watch);c.add_init_script(old.INIT)
  c.on('request',lambda r:result['requests'].append({'url':r.url,'method':r.method}))
  c.on('requestfinished',finished);c.on('response',response);c.on('requestfailed',lambda r:result['errors'].append({'failed':r.url,'error':r.failure}))
  try:
   p=c.new_page();p.set_default_timeout(30000);note('browserVersion',b.version)
   req(b.version=='159.0.8154.58','exact prior actual Chrome version 159.0.8154.58')
   note('browserExecutable',os.path.realpath(os.environ['CHROME_BIN']))
   cdp=b.new_browser_cdp_session()
   try:
    version=cdp.send('Browser.getVersion');note('cdpBrowserVersion',version)
    req(version.get('product')=='Chrome/159.0.8154.58','actual CDP exact Chrome product version')
    command=cdp.send('Browser.getBrowserCommandLine');note('cdpBrowserCommandLine',command)
    req(all(flag in command.get('arguments',[]) for flag in ('--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage')),'actual original Chrome launch flags')
    system=cdp.send('SystemInfo.getInfo');note('cdpBrowserGPU',system.get('gpu'));note('cdpBrowserHost',{'modelName':system.get('modelName'),'modelVersion':system.get('modelVersion')})
    req(isinstance(system.get('gpu'),dict),'actual CDP GPU metadata')
   finally:cdp.detach()
   req(p.goto(url,wait_until='domcontentloaded',timeout=180000).status==200,'actual entry')
   root=p.locator('[data-wedge-reference-audit]');canvas=p.locator('.palace-stage > canvas')
   def read():return p.evaluate('activeReferenceEvidenceRead()')
   def obs():return root.evaluate('e=>e.nativeMetricQA.read()')
   def locks():return p.evaluate("async()=>{const q=await navigator.locks.query();return q.held.filter(x=>x.name==='bts.instrument.08-02.session.v2');}")
   def healthy(s):return s['url']==url and not s['hidden'] and s['loss']==[] and s['lost'] is False and s['same'] and s['dpr']==1 and s['iframes']==0 and s['visible'] and 'INSTALLED owner 4523D' in s['title'] and s['guest']=='Guest visit · Your changes stay in this visit.' and s['draft']==[] and valid()
   def wait(label,predicate,seconds=180):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
     s=read()
     if s['loss'] or s['lost'] is True or not valid():note('last',s);raise AssertionError(label+' graphics/console fault')
     if predicate(s):req(healthy(s),label+' unhealthy');return s
     p.wait_for_timeout(250)
    note('last',s);raise AssertionError(label+' timeout')
   def audit(s):return s.get('audit') or {}
   def custody(s):return audit(s).get('custody') or {}
   def runstate(s):return custody(s).get('couponSession') or {}
   def program(s):return custody(s).get('program') or {}
   def ready(s):
    q=audit(s);d=custody(s);v=q.get('pose') or {};r=s.get('render') or {}
    return q.get('ready') is True and v.get('visible') is True and v.get('readonly') is False and d.get('modelSha256')==SOURCE and d.get('mode')=='coupon' and d.get('placement',{}).get('mode')=='installed-owner' and d['placement'].get('tableId')=='custom:25' and d['placement']['row']==ROW and r.get('profile')=='fast' and r.get('scenery')=='deferred' and (r.get('native') or {}).get('custody')==d
   def pose(s,phase,flag='cycleReady',holding=None):
    q=audit(s).get('pose') or {};return runstate(s).get('setup',{}).get('phase')==phase and q.get('phase')==phase and q.get(flag) is True and 'holding' in q and q['holding']==holding
   def trusted(ev,kind,point):return len([e for e in ev if e.get('type')==kind and e.get('trusted') is True and e.get('canvas') is True and e.get('button')==0 and near([e['x'],e['y']],point,2)])==1
   def action(name,fn,verify):
    a=read();req(healthy(a),name+' pre');fn();z=read();req(healthy(z),name+' post');ev=z['events'][len(a['events']):];result['actions'].append({'name':name,'events':ev});save();req(verify(ev),name+' trusted events')
   def xy(k):
    s=wait('source ray '+k,lambda s:bool(audit(s).get('controls',{}).get(k)));x,y=audit(s)['controls'][k];r=s['rect'];return [r[0]+x*r[2],r[1]+y*r[3]]
   def physical(k):
    q=xy(k);action('source '+k,lambda:p.mouse.click(*q),lambda e:trusted(e,'pointerdown',q) and trusted(e,'pointerup',q))
   def setup(name):
    action('open setup',lambda:p.locator('.culture-strip [data-route="controls"]').click(),lambda e:len([x for x in e if x.get('trusted') and x.get('type')=='click' and x.get('route')=='controls'])==1)
    for title in [name,'Close instrument controls']:
     action(title,lambda title=title:p.get_by_role('button',name=title,exact=True).click(),lambda e,title=title:len([x for x in e if x.get('trusted') and x.get('type')=='click' and x.get('label')==title])==1)
   initial=wait('actual installed coupon ready',ready);req(initial['raw'] is None,'fresh initial raw absent');canvas.scroll_into_view_if_needed()
   physical('power');wait('power',lambda s:runstate(s).get('setup',{}).get('power') is True)
   setup('Seat inert coupon');wait('seat',lambda s:runstate(s).get('setup',{}).get('mounted') is True and pose(s,'reset'))
   setup('Align first coupon pad');wait('align1',lambda s:pose(s,'reset'))
   q=xy('semi');action('first press',lambda:(p.mouse.move(*q),p.mouse.down()),lambda e:trusted(e,'pointerdown',q));wait('search1',lambda s:pose(s,'search1','releaseReady','mouse'));action('first release',p.mouse.up,lambda e:trusted(e,'pointerup',q));wait('loop',lambda s:pose(s,'loop','headReady'))
   setup('Align second coupon pad');wait('align2',lambda s:pose(s,'loop'));q=xy('semi');action('second press',lambda:(p.mouse.move(*q),p.mouse.down()),lambda e:trusted(e,'pointerdown',q));wait('search2',lambda s:pose(s,'search2','releaseReady','mouse'));action('second release',p.mouse.up,lambda e:trusted(e,'pointerup',q));wait('accepted r1',lambda s:runstate(s).get('revision')==1 and pose(s,'reset'))
   physical('keySave');wait('SAVE',lambda s:program(s).get('screen',{}).get('dialog')=='save');physical('enter')
   seed=wait('actual parked r1 bank r1',lambda s:ready(s) and runstate(s).get('revision')==1 and program(s).get('memory',{}).get('revision')==1 and pose(s,'reset'));z=json.loads(seed['raw'])
   req(z['schema']=='bts.ks4523d.station.v1' and z['activeRun']==runstate(seed) and z['programBank']['revision']==1 and len(z['activeRun']['operations'])==1,'exact current owner raw')
   lease=locks();req(len(lease)==1 and lease[0]['mode']=='exclusive','exclusive actual native lease');note('initialExclusiveLease',lease)
   (out/'parked-raw.json').write_bytes(seed['raw'].encode());note('seed',seed)
   def unchanged(s):req(healthy(s) and s['raw']==seed['raw'] and s['bench']==seed['bench'] and not [w for w in s['writes'][len(seed['writes']):] if w['key'] in (KEY,BENCH,None)] and locks()==lease,'raw/bench/writes/lease changed')
   info=p.evaluate("""()=>{const c=document.querySelector('.palace-stage > canvas'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):null,version:g.getParameter(g.VERSION),lost:g.isContextLost()}}""");note('gl',info);req(info['renderer'] and 'SwiftShader' in info['renderer'] and 'WebGL 2' in info['version'] and not info['lost'],'actual software renderer identity')
   # Store first, last, and at most 12 changed actual outcomes. Exclude time/frame
   # counters from the change signature but retain every saved row's full values.
   # No additional draw, tick, pointer/key event or eligibility modification.
   alignment={'scope':'passive diagnostics only; original predicate and 45s/250ms wait unchanged','polls':0,'changes':[],'droppedChanges':0,'initialLease':lease}
   signature=None
   def retain_alignment(s,sample,kind):
    nonlocal signature
    q=sample['observer'];o=q.get('ordinary');dom=sample['dom'];parts=alignment_conjuncts(q)
    row={'kind':kind,'observer':q,'conjuncts':parts,'dom':dom,'freshOuter':sample.get('freshOuter'),'deepTrace':sample.get('deepTrace'),
         'legacy':{k:s.get(k) for k in ('qa','rect','buffer','view','dpr','hidden','visible','lost','loss','same','raw','bench','writes','render')},
         'source':{'ready':audit(s).get('ready'),'pose':audit(s).get('pose'),'custody':custody(s)},
         'errors':result['errors'][:],'warnings':result['warnings'][:]}
    if kind=='poll':
     alignment['polls']+=1
     if 'first' not in alignment:alignment['first']=row
     alignment['last']=row
     sig=json.dumps([parts,(sample.get('freshOuter') or {}).get('outerEligible'),((sample.get('deepTrace') or {}).get('latest') or {}).get('steps'),q.get('status'),q.get('error'),q.get('blocked'),(o or {}).get('owner'),(o or {}).get('layout'),{k:v for k,v in dom.items() if k!='time'},s.get('lost'),s.get('loss'),s.get('same'),s.get('raw'),s.get('bench'),s.get('writes'),audit(s).get('pose'),result['errors'],result['warnings']],sort_keys=True)
     if sig!=signature:
      if len(alignment['changes'])<12:alignment['changes'].append(row)
      else:alignment['droppedChanges']+=1
      signature=sig
    else:alignment[kind]=row
    (out/'alignment-diagnostics.json').write_text(json.dumps(alignment,indent=2))
   def aligned(s):
    sample=root.evaluate(ALIGN_READ);q=sample['observer']
    try:retain_alignment(s,sample,'poll')
    except Exception as e:note('alignmentDiagnosticWriteError',str(e))
    return q['status']=='idle' and q['ordinary'] and q['ordinary']['layout']['rect']==RECT and q['ordinary']['layout']['css']==q['ordinary']['layout']['bitmap']==q['ordinary']['layout']['buffer']==[1600,1200] and q['ordinary']['layout']['view']==VIEW and all(q['ordinary']['layout']['hits'])
   try:retain_alignment(seed,root.evaluate(ALIGN_READ,timeout=5000),'preResize')
   except Exception as e:
    alignment['preResizeDiagnosticError']=str(e)
    (out/'alignment-diagnostics.json').write_text(json.dumps(alignment,indent=2))
   # QA-only DOM arrangement. Never alter scene geometry, hide scene objects,
   # remove source controls, rescale pixels, or change renderer by hand.
   layout=p.evaluate("""()=>{const s=document.querySelector('.palace-stage');const list=[s,...s.children].filter(x=>x.tagName!=='CANVAS');window.__qaNativeLayout=list.map(x=>[x,x.getAttribute('style')]);window.__qaNativeScroll=[scrollX,scrollY];const describe=()=>list.map(x=>({tag:x.tagName,cls:x.className,rect:x.getBoundingClientRect().toJSON(),display:getComputedStyle(x).display}));const before=describe();Object.assign(s.style,{position:'fixed',left:'100px',top:'100px',right:'auto',bottom:'auto',width:'1600px',height:'1200px',minWidth:'1600px',maxWidth:'1600px',minHeight:'1200px',maxHeight:'1200px',boxSizing:'border-box',margin:'0',padding:'0',border:'0',overflow:'visible',zIndex:'100000'});let y=100;for(const e of s.children){if(e.tagName==='CANVAS'||e.hidden||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility==='hidden')continue;const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;if(e.matches('.culture-strip,.palace-hologram-open,.palace-touch')){Object.assign(e.style,{position:'fixed',left:'1750px',right:'auto',top:y+'px',bottom:'auto',width:'350px',maxWidth:'350px',margin:'0',transform:'none'});y+=e.getBoundingClientRect().height+15;}}return {before,after:describe()}}""")
   note('layoutBeforeResize',layout);p.set_viewport_size({'width':2200,'height':1600})
   wait('actual source-owned integer aligned resize',aligned,45);unchanged(read());baseline=obs()['ordinary'];note('ordinaryMetricBaseline',baseline)
   pq=None
   for name in POSES:
    req(root.evaluate('(e,n)=>e.nativeMetricQA.request(n)',name),'metric request refused '+name)
    wait('actual source metric paint '+name,lambda s:obs()['status']=='active' and obs()['last'] is not None,30)
    before=obs();unchanged(read());r=before['last'];metric(r,name);req(r['raw']==[seed['raw'],seed['bench']] and r['owner']==baseline['owner'],'same owner/raw')
    if pq is not None:req(r['camera']['projection']==pq,'projection changed by angle')
    pq=r['camera']['projection']
    full=p.screenshot(path=str(out/(name+'-full.png')),timeout=30000)
    # Retain full native bytes immediately even if exact crop or state fails.
    after=obs();row={'pose':name,'fullSHA':sha(full),'fullBytes':len(full),'before':before,'after':after};result['views'].append(row);save()
    im=Image.open(io.BytesIO(full));req(im.size==tuple(VIEW),'unexpected full viewport pixels')
    crop=im.crop((100,100,1700,1300));destination=out/(name+'-metric.png');crop.save(destination)
    row['metricSHA']=sha(destination.read_bytes());row['metricBytes']=destination.stat().st_size;save()
    req(crop.size==(1600,1200) and ImageChops.difference(crop.convert('RGB'),Image.open(destination).convert('RGB')).getbbox() is None,'lossless exact indexed crop')
    req(after['status']=='active' and after['last']['id']==r['id'] and after['last']['frame']>=r['frame'] and after['last']['camera']==r['camera'] and after['last']['owner']==r['owner'] and after['last']['raw']==r['raw'] and not after['blocked'],'same actual draw evidence')
    metric(after['last'],name);unchanged(read())
    req(root.evaluate('e=>e.nativeMetricQA.release()'),'release refused')
    wait('ordinary natural paint restored '+name,lambda s:obs()['status']=='idle' and obs()['ordinary']['frame']>after['last']['frame'],30)
    ordinary=obs()['ordinary'];row['restored']=ordinary;save();req(ordinary['owner']==baseline['owner'] and ordinary['raw']==baseline['raw'] and near(ordinary['camera']['world'],baseline['camera']['world']) and near(ordinary['camera']['projection'],baseline['camera']['projection']) and not obs()['blocked'],'ordinary camera/owner/raw restoration');unchanged(read())
   p.set_viewport_size({'width':1100,'height':800})
   p.evaluate("""()=>{for(const [e,s] of window.__qaNativeLayout){if(s===null)e.removeAttribute('style');else e.setAttribute('style',s);}scrollTo(...window.__qaNativeScroll);delete window.__qaNativeLayout;delete window.__qaNativeScroll;}""")
   wait('ordinary original layout restored',lambda s:s['rect']==seed['rect'] and s['buffer']==seed['buffer'],45);unchanged(read());note('restored',read())
   # Full screenshot at normal layout; keep operation/custody unchanged.
   p.screenshot(path=str(out/'ordinary-restored.png'),timeout=30000);unchanged(read())
   req(len(result['views'])==4 and result.get('donorResponses') and all(x['status']==200 for x in result['donorResponses']) and result['world']==[{'url':world,'method':'GET','cookie':False,'auth':False}] and valid(),'final exact scope')
   passed=True
  except Exception:
   note('failure',traceback.format_exc())
   if p and not p.is_closed():
    try:note('last',p.evaluate('activeReferenceEvidenceRead()'))
    except Exception as e:note('lastError',str(e))
    if 'alignment' in locals():
     try:
      terminal=root.evaluate(ALIGN_READ,timeout=5000)
      retain_alignment(result.get('last') or {},terminal,'terminal')
     except Exception as e:
      alignment['terminalDiagnosticError']=str(e)
      (out/'alignment-diagnostics.json').write_text(json.dumps(alignment,indent=2))
      note('alignmentTerminalDiagnosticError',str(e))
     try:alignment['terminalLease']=locks()
     except Exception as e:alignment['terminalLeaseError']=str(e)
     (out/'alignment-diagnostics.json').write_text(json.dumps(alignment,indent=2))
    try:p.screenshot(path=str(out/'failure.png'),timeout=15000)
    except Exception as e:note('screenshotError',str(e))
   raise
  finally:
   for name,obj in [('context',c),('browser',b)]:
    try:obj.close();result['cleanup'].append({'name':name,'ok':True})
    except Exception as e:result['cleanup'].append({'name':name,'ok':False,'error':str(e)})
   result['verified']=passed and valid() and all(x['ok'] for x in result['cleanup']);save()
 req(result['verified'],'final cleanup')
if __name__=='__main__':main()
