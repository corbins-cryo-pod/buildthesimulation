"""Prospective exact 7f2 native-held Manual Z one-frame metric comparator.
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
 url=origin+old.BASE+old.QUERY.replace('wedgeReferenceQA=1','wedgeHeldMacroQA=1');world=origin+'/api/palace/world'
 req('wedgeHeldMacroQA=1' in url and 'wedgeReferenceQA' not in url,'distinct exact held URL')
 source_proof=json.loads(Path(args.source_frame_proof).read_bytes());req(source_proof['matrix']==SOURCE_MATRIX and source_proof['gram']==SOURCE_GRAM and source_proof['source']==SOURCE and source_proof['placement']=={'mode':'installed-owner','row':ROW,'tableId':'custom:25'},'exact independent frozen source receipt')
 result={'sourceFrameProof':source_proof,'verified':False,'scope':'actual current installed-owner held Manual Z one-frame virtual metric only; no headset/physical/acceptance','errors':[],'warnings':[],'requests':[],'responses':[],'world':[],'actions':[],'views':[],'cleanup':[]}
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
  c.route('**/*',route);c.on('page',watch);c.add_init_script(old.INIT.replace('[data-wedge-reference-audit]','[data-held-macro-audit]'))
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
   root=p.locator('[data-held-macro-audit]');canvas=p.locator('.palace-stage > canvas')
   def read():return p.evaluate('activeReferenceEvidenceRead()')
   def obs():return root.evaluate('e=>e.nativeHeldMacroQA.read()')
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
   # Fresh separate lease and raw. No state from the prior parked browser.
   initial=wait('fresh actual installed coupon ready',ready);req(initial['raw'] is None,'fresh raw absent');canvas.scroll_into_view_if_needed()
   lease=locks();req(len(lease)==1 and lease[0]['mode']=='exclusive','actual exclusive lease');note('lease',lease)
   info=p.evaluate("""()=>{const c=document.querySelector('.palace-stage > canvas'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):null,version:g.getParameter(g.VERSION),lost:g.isContextLost()}}""");note('gl',info);req(info['renderer'] and 'SwiftShader' in info['renderer'] and 'WebGL 2' in info['version'] and not info['lost'],'actual software renderer')
   physical('power');wait('power',lambda s:runstate(s).get('setup',{}).get('power') is True)
   setup('Seat inert coupon');wait('seat',lambda s:runstate(s).get('setup',{}).get('mounted') is True and pose(s,'reset'))
   physical('mode');wait('actual MANUAL mode',lambda s:runstate(s).get('setup',{}).get('panel',{}).get('mode')=='manual' and pose(s,'reset'))
   def apex(s):return runstate(s).get('setup',{}).get('apex')
   def cursor(channel,field='powerHundredth'):return {'screen':'channel','wire':0,'channel':channel,'field':field}
   def raw_run(s):
    z=json.loads(s['raw'])
    if z['schema']=='bts.ks4523d.station.v1':run=z['activeRun']
    else:
     req(z['schema']=='bts.ks4523d-session.v2','exact standalone coupon envelope before SAVE');run=z
    req(run==runstate(s),'actual raw and live coupon custody exact');return z
   def program_key(key,k,delta,selected,loop,ok=True,notice=None):
    before=read();b=runstate(before);bp=program(before);br=raw_run(before)
    req(ready(before) and pose(before,'reset') and b['revision']==0 and not b['operations'] and locks()==lease,'parked exclusive source before programming')
    cfg=json.loads(json.dumps(bp['screen']['config']));req(len(cfg['wires'])==1 and len(cfg['wires'][0]['channels'])==2,'exact one two-contact wire')
    if ok and k=='loop':cfg['wires'][0]['loopUm']=loop
    surfaces={'loopMinus':'Key_LOOP_MINUS','loopPlus':'Key_LOOP_PLUS','keyDown':'Key_DOWN','keyUp':'Key_UP'}
    req(audit(before)['worldRays'][key]['surface']==surfaces[key],'named original first-hit physical programming control')
    physical(key)
    pointer=[e for e in result['actions'][-1]['events'] if e['type'] in ('pointerdown','pointerup')]
    req(len(pointer)==2 and all(e['trusted'] and e['canvas'] and e['primary'] for e in pointer) and pointer[0]['pointerId']==pointer[1]['pointerId'],'same trusted primary physical key pointer')
    after=wait('actual program journal '+key,lambda s:len(runstate(s).get('events',[]))>len(b['events']) and pose(s,'reset'))
    ar=raw_run(after);a=runstate(after);ap=program(after);ev=a['events'][-1]
    # Keep the actual before/after snapshot even if a later exact gate fails.
    result.setdefault('programNavigation',[]).append({'key':key,'expected':{'action':k,'delta':delta,'cursor':selected,'loopUm':loop,'ok':ok},'before':before,'after':after,'beforeRawSHA':sha(before['raw'].encode()),'afterRawSHA':sha(after['raw'].encode()),'journal':ev});save()
    req(a['events'][:-1]==b['events'] and len(a['events'])==len(b['events'])+1 and ev['index']==b['events'][-1]['index']+1 and ev['action']=='programKey' and ev['ok'] is ok and ev['payload']['key']==k and ev['payload'].get('delta')==delta and ev['phaseBefore']==ev['phaseAfter']=='reset' and ev['revisionBefore']==ev['revisionAfter']==0,'exact actual one program journal event')
    req(not notice or ev['notice']==notice,'actual source refusal notice')
    req(ap['screen']['cursor']==selected and ap['screen']['config']==cfg and apex(after)==loop and ap['memory']==bp['memory'] and ap['screen']['dialog'] is None,'actual selected cursor, full program config, apex and bank')
    req(all(a[x]==b[x] for x in ('revision','padMap','operations','orientationWitnesses','programWitnesses')) and after['bench']==before['bench'] and locks()==lease and ar.get('programBank')==br.get('programBank'),'unchanged assembly/witness/bench and exact bank custody')
    writes=after['writes'][len(before['writes']):]
    req(after['writes'][:len(before['writes'])]==before['writes'] and len(writes)==1 and writes[0]['kind']=='setItem' and writes[0]['key']==KEY,'one legitimate journal write, no unrelated state write')
    if not ok:req(a['setup']==b['setup'] and ap==bp,'refused action changes neither setup nor program; refusal journal only')
    return after
   fields=['powerHundredth','timeTenth','forceTenth']
   def cursor_to(channel):
    # The original physical UP/DOWN rows only. Stop for any unknown cursor;
    # never directly alter program state or synthesize a reducer dispatch.
    expected=cursor(channel);positions=[cursor(c,f) for c in (0,1) for f in fields]
    s=read();current=program(s)['screen']['cursor'];req(current in positions and expected in positions,'known two-channel physical navigation')
    start,target=positions.index(current),positions.index(expected)
    direction=1 if target>start else -1
    for i in range(start+direction,target+direction,direction):
     key,k=('keyDown','down') if direction==1 else ('keyUp','up')
     s=program_key(key,k,None,positions[i],apex(s))
    req(program(s)['screen']['cursor']==expected and runstate(s)['setup']['panel']['channel']==channel,'exact physical channel selected')
    return s
   def loop_to(start,end,key):
    req(apex(read())==start,'exact original loop')
    cursor_to(1)
    for n in range(start+(10 if end>start else -10),end+(10 if end>start else -10),10 if end>start else -10):
     program_key(key,'loop',1 if end>start else -1,cursor(1),n)
    cursor_to(0)
   # Reproduce the first natural run's genuine source-correct negative case
   # before navigating to the final channel. It persists a refusal journal
   # event, not a successful loop change or an unchanged entire raw string.
   req(program(read())['screen']['cursor']==cursor(0) and apex(read())==160,'exact original first-channel program')
   program_key('loopMinus','loop',-1,cursor(0),160,False,'Loop and Tail are available on the final channel of the selected wire.')
   loop_to(160,120,'loopMinus')
   physical('keySave');wait('physical SAVE prompt',lambda s:program(s).get('screen',{}).get('dialog')=='save');physical('enter')
   seed=wait('actual bank r1 at reset',lambda s:ready(s) and runstate(s).get('revision')==0 and program(s).get('memory',{}).get('revision')==1 and pose(s,'reset'))
   bank=json.loads(seed['raw'])['programBank'];req(bank['revision']==1 and locks()==lease,'raw bank/lease stable');note('seed',seed)
   def unchanged(s,a):
    req(healthy(s) and s['raw']==a['raw'] and s['bench']==a['bench'] and s['writes']==a['writes'] and locks()==lease,'macro altered raw/bench/writes/lease')
   def bank_current(s):
    z=json.loads(s['raw']);req(z['schema']=='bts.ks4523d.station.v1' and z['programBank']==bank and z['activeRun']==runstate(s),'exact raw bank/session')
    return z
   # Exact preceding green QA DOM fixture, applied BEFORE any physical hold.
   # Do not alter the normal camera or renderer during acquired native input.
   layout=p.evaluate("""()=>{const s=document.querySelector('.palace-stage');const list=[s,...s.children].filter(x=>x.tagName!=='CANVAS');window.__qaNativeLayout=list.map(x=>[x,x.getAttribute('style')]);window.__qaNativeScroll=[scrollX,scrollY];const describe=()=>list.map(x=>({tag:x.tagName,cls:x.className,rect:x.getBoundingClientRect().toJSON(),display:getComputedStyle(x).display}));const before=describe();Object.assign(s.style,{position:'fixed',left:'100px',top:'100px',right:'auto',bottom:'auto',width:'1600px',height:'1200px',minWidth:'1600px',maxWidth:'1600px',minHeight:'1200px',maxHeight:'1200px',boxSizing:'border-box',margin:'0',padding:'0',border:'0',overflow:'visible',zIndex:'100000'});let y=100;for(const e of s.children){if(e.tagName==='CANVAS'||e.hidden||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility==='hidden')continue;const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;if(e.matches('.culture-strip,.palace-hologram-open,.palace-touch')){Object.assign(e.style,{position:'fixed',left:'1750px',right:'auto',top:y+'px',bottom:'auto',width:'350px',maxWidth:'350px',margin:'0',transform:'none'});y+=e.getBoundingClientRect().height+15;}}return {before,after:describe()}}""")
   note('layoutBeforeResize',layout);p.set_viewport_size({'width':2200,'height':1600})
   def aligned(s):
    q=obs()['lastNormal'];l=(q or {}).get('layout',{})
    return q and l.get('rect')==RECT and l.get('css')==l.get('bitmap')==l.get('buffer')==[1600,1200] and l.get('view')==VIEW and l.get('dpr')==1 and all(l.get('hits',[])) and len(l.get('hits',[]))==9
   wait('actual original normal enlarged DPR1 canvas before hold',aligned,45);unchanged(read(),seed);note('enlargedNormal',obs()['lastNormal'])
   currentPointer=None;macro_number=0;held=False
   def manual_path():
    s=wait('actual first-hit Manual_Z_Trigger ray and projected source drag targets',lambda s:bool(audit(s).get('controls',{}).get('manual')) and all(k in audit(s).get('manualDragTargets',{}) for k in ('half','full')))
    q=audit(s);req(q['worldRays']['manual']['surface']=='Manual_Z_Trigger','named actual first hit')
    r=s['rect'];toxy=lambda v:[r[0]+v[0]*r[2],r[1]+v[1]*r[3]]
    xy=[toxy(q['controls']['manual']),toxy(q['manualDragTargets']['half']),toxy(q['manualDragTargets']['full'])]
    hits=p.evaluate("""a=>a.map(([x,y])=>document.elementFromPoint(x,y)===document.querySelector('.palace-stage > canvas'))""",xy)
    req(hits==[True,True,True] and xy[0]!=xy[1] and xy[1]!=xy[2],'real unobstructed projected pointer path')
    result.setdefault('manualPaths',[]).append({'screen':xy,'sourceRay':q['worldRays']['manual'],'sourceTargets':q['manualDragTargets'],'hits':hits,'normal':obs()['lastNormal']});save();return xy
   def manual_events(s):return [x for x in runstate(s).get('events',[]) if x.get('action')=='manualContact']
   def move_event(ev,point,pointer):
    return len([e for e in ev if e.get('type')=='pointermove' and e.get('trusted') is True and e.get('canvas') is True and e.get('buttons')==1 and e.get('pointerId')==pointer and near([e['x'],e['y']],point,2)])==1
   def start_manual(first):
    nonlocal currentPointer,held
    xy=manual_path();a=read();held=True
    action('trusted Manual Z down',lambda:(p.mouse.move(*xy[0]),p.mouse.down()),lambda e:trusted(e,'pointerdown',xy[0]))
    ev=result['actions'][-1]['events'];currentPointer=next(e['pointerId'] for e in ev if e.get('type')=='pointerdown' and e.get('canvas') and e.get('trusted'))
    phase='manualApproach1' if first else 'manualApproach2'
    wait('actual held progressive approach',lambda s:audit(s).get('pose',{}).get('holding')=='mouse' and audit(s).get('pose',{}).get('cycleOwner')=='mouse' and runstate(s).get('setup',{}).get('phase')==phase and runstate(s).get('setup',{}).get('manualDemand')==0)
    action('trusted Manual Z half',lambda:p.mouse.move(*xy[1]),lambda e:move_event(e,xy[1],currentPointer))
    wait('actual progressive half demand',lambda s:runstate(s).get('setup',{}).get('phase')==phase and runstate(s).get('setup',{}).get('manualDemand')==.5 and audit(s).get('pose',{}).get('holding')=='mouse')
    count=len(manual_events(read()))
    action('trusted Manual Z full',lambda:p.mouse.move(*xy[2]),lambda e:move_event(e,xy[2],currentPointer))
    s=wait('actual automatic held touchdown reducer receipt',lambda s:len(manual_events(s))==count+1 and manual_events(s)[-1].get('payload',{}).get('poseReady') is True and manual_events(s)[-1].get('payload',{}).get('recordProgram') is True)
    events=runstate(s)['events'];event=manual_events(s)[-1];req(any(x['action']=='manualMove' and x['ok'] and x['payload']['value']==1 for x in events[-4:]),'actual progressive full-demand event')
    bank_current(s);return s,event
   def release_manual(expected):
    nonlocal held,currentPointer
    point=result['manualPaths'][-1]['screen'][-1]
    action('trusted Manual Z up',p.mouse.up,lambda e:trusted(e,'pointerup',point) and any(x.get('type')=='pointerup' and x.get('pointerId')==currentPointer for x in e))
    held=False;currentPointer=None
    if expected=='loop':return wait('actual released loop',lambda s:pose(s,'loop','headReady'))
    return wait('actual parked reset after real release',lambda s:pose(s,'reset','cycleReady') and audit(s).get('pose',{}).get('cycleOwner') is None)
   def fixed_macro(r,name):
    o=r['owner'];m=o['matrix'];req(source_near(m,SOURCE_MATRIX) and o['source']==SOURCE and o['placement']=={'mode':'installed-owner','row':ROW,'tableId':'custom:25'},'exact source-basis macro')
    req(r['kind']==name and r['localEye']==[.015,.170,.190] and r['localTarget']==[0,.155,.164] and r['width']==.004 and r['height']==.003,'fixed standardized 4mm datum')
    eye,target=r['localEye'],r['localTarget'];e,t=trans(m,eye),trans(m,target);z=unit([x-y for x,y in zip(e,t)]);x=unit(cross(trans(m,[0,1,0],0),z));y=cross(z,x);expected=x+[0]+y+[0]+z+[0]+e+[1]
    c=r['metricCamera'];req(near(c['world'],expected) and near(c['position'],e) and near(c['projection'],[2/.004,0,0,0,0,2/.003,0,0,0,0,-2/(12-.001),0,0,0,-(12+.001)/(12-.001),1]),'unchanged physical metric camera/projection')
    l=r['layout'];req(l['rect']==RECT and l['css']==l['bitmap']==l['buffer']==[1600,1200] and l['view']==VIEW and l['dpr']==1 and len(l['hits'])==9 and all(l['hits']),'exact native macro canvas')
    contact=o['contact'];req(contact['padId']==('PAD-A' if name=='held120' else 'PAD-B'),'actual selected source pad')
    state=o['state'];req(state['bankRevision']==1 and state['revision']==(0 if name.endswith('120') else 1),'actual coupon/bank revision')
    req(state['lastManualContact']['payload']['poseReady'] is True and state['lastManualContact']['payload']['recordProgram'] is True,'actual source contact readiness receipt')
    if name.startswith('held'):
     req(o['hold']=={'key':'mouse','kind':'manual','requested':1,'contactAttempted':True,'cycleOwner':'mouse'} and r['mouse']['pointerId']==currentPointer and r['mouse']['held'] is True and r['mouse']['pointerCapture'] is True and state['manualDemand']==1,'actual same held pointer/owner')
     e=contact['residualUm'];req(abs(e[0])<=min(20,contact['padSizeUm'][0]/4) and abs(e[1])<=min(20,contact['padSizeUm'][1]/4) and abs(e[2])<=3 and abs(contact['actualHeadUm'])<=3,'actual postcontact geometric residual')
     req(state['phase']==('manualContact1' if name=='held120' else 'manualContact2') and state['pending']==(name=='held120') and state['lastManualContact']['ok'] is True,'actual held contact state')
    else:req(o['hold']=={'key':None,'kind':None,'requested':None,'contactAttempted':None,'cycleOwner':None} and r['mouse']['held'] is False and r['mouse']['pointerCapture'] is False and state['phase']=='reset' and state['manualDemand']==0 and state['pending'] is False,'actual parked state')
    req(r['padRays']['visible'] and any(k['uuid']==o['padMesh'] and k['geometry'] for k in r['submitted']),'actual pad first-hit source submission')
    if name.startswith('held'):req(r['toolRays']['visible'] and any(k['uuid']==o['toolMesh'] and k['geometry'] for k in r['submitted']),'actual held tool first-hit source submission')
   def macro(name):
    nonlocal macro_number
    a=read();bank_current(a);before=obs();req(before['status'] in ('idle','complete'),'macro request state')
    requested=root.evaluate('(e,n)=>e.nativeHeldMacroQA.request(n)',name)
    if not requested:
     detail=obs()
     if detail.get('receipt'):detail['receipt'].pop('png',None)
     note('macroRequestRefused',{'name':name,'state':a,'observer':detail})
    req(requested,'actual held macro request refused')
    # Do not poll/transfer the PNG repeatedly. Only the status is sampled
    # while the original one natural render and normal restoration proceed.
    def done(s):
     status=root.evaluate('e=>e.nativeHeldMacroQA.read().status')
     return status in ('complete','failed')
    try:wait('one natural macro render plus normal restoration '+name,done,45)
    finally:
     z=obs();r=z.get('receipt')
     if r and r.get('png'):
      dataURL=r.pop('png')
      try:
       png=base64.b64decode(dataURL.split(',',1)[1],validate=True)
       (out/(name+'-metric.png')).write_bytes(png)
       im=Image.open(io.BytesIO(png));pixels=im.convert('RGB');small=pixels.resize((128,96));r['pngSHA']=sha(png);r['pngBytes']=len(png);r['pixelSize']=list(im.size);r['sampledColors']=len(set(small.getdata()))
       r['rayPixels']={k:[{'pixel':x['pixel'],'RGB':pixels.getpixel(tuple(x['pixel']))} for x in r[k]['visible']] for k in ('padRays','toolRays')}
      except Exception as error:
       (out/(name+'-partial-data-url.txt')).write_text(dataURL);r['pngError']=str(error)
     result.setdefault('macroAttempts',[]).append({'name':name,'state':z});save()
    req(z['status']=='complete' and z['events']==[] and r is not None,'macro refused: '+str(z.get('reason')))
    macro_number+=1
    req(z['macroCount']==before['macroCount']+1==macro_number and r['frame']>r['normal']['frame'] and r['restored']['normal']['frame']>r['frame'] and r['restored']['macroCount']==macro_number,'exactly one actual macro render then natural normal restore')
    req(not r.get('pngError') and r['pixelSize']==[1600,1200] and r['sampledColors']>30 and r['rayPixels']['padRays'],'actual nonblank source PNG pixels')
    if name.startswith('held'):req(r['rayPixels']['toolRays'],'actual held tool pixels')
    fixed_macro(r,name)
    req(r['raw']==r['restored']['raw']==[a['raw'],a['bench']] and r['owner']['state']==r['restored']['owner']['state'] and r['owner']['hold']==r['restored']['owner']['hold'] and r['owner']['matrix']==r['restored']['owner']['matrix'] and r['normal']['camera']==r['restored']['normal']['camera'],'exact state/raw/hold/camera restored')
    unchanged(read(),a);result.setdefault('macros',[]).append(name);save()
   try:
    # 120 um: real first held contact, no revision yet; real second contact
    # rejected. No physical process claim or direct reducer command.
    setup('Align first coupon pad');wait('aligned first 120',lambda s:pose(s,'reset'))
    s,e=start_manual(True);req(e['ok'] and e['phaseAfter']=='manualContact1' and runstate(s)['revision']==0,'actual first contact pending')
    macro('held120');release_manual('loop')
    setup('Align second coupon pad');wait('aligned second 120',lambda s:pose(s,'loop'))
    s,e=start_manual(False);req(not e['ok'] and e['phaseAfter']=='reset' and e['revisionAfter']==0 and e['assessment']['gapUm']<0,'actual rejected second contact no revision')
    parked=release_manual('reset');req(runstate(parked)['revision']==0 and runstate(parked)['operations']==[],'actual refusal no accepted edge');macro('blocked120')
    # 160 um: actual first and second contact, second commits exactly one
    # virtual geometry link with both raw per-contact witnesses.
    loop_to(120,160,'loopPlus')
    setup('Align first coupon pad');wait('aligned first 160',lambda s:pose(s,'reset'))
    s,e=start_manual(True);req(e['ok'] and e['phaseAfter']=='manualContact1' and runstate(s)['revision']==0,'actual first successful cycle contact pending')
    release_manual('loop');setup('Align second coupon pad');wait('aligned second 160',lambda s:pose(s,'loop'))
    s,e=start_manual(False);req(e['ok'] and e['phaseAfter']=='manualContact2' and e['revisionAfter']==1 and e['assessment']['gapUm']>0,'actual second committed')
    r=runstate(s);req(r['revision']==1 and len(r['operations'])==1 and len(r['orientationWitnesses'])==1 and len(r['programWitnesses'])==1 and r['programWitnesses'][0]['first'] and r['programWitnesses'][0]['second'],'actual accepted witnesses')
    macro('held160');parked=release_manual('reset');macro('parked160');bank_current(parked)
   finally:
    if held:
     # Genuine physical release for failure cleanup only, after recording
     # the actual failure state; never claim a cleanup contact as evidence.
     try:
      note('failureBeforeRelease',read());p.mouse.up();held=False;note('failureRelease',read())
     except Exception as error:note('failureReleaseError',str(error))
   final=read();bank_current(final);req(final['bench']==seed['bench'] and locks()==lease,'unchanged unrelated bench and lease')
   req(runstate(final)['revision']==1 and len(runstate(final)['operations'])==1 and len(manual_events(final))==4,'exact four real manual contacts, one virtual accepted link')
   note('finalParked',final)
   p.set_viewport_size({'width':1100,'height':800})
   p.evaluate("""()=>{for(const [e,s] of window.__qaNativeLayout){if(s===null)e.removeAttribute('style');else e.setAttribute('style',s);}scrollTo(...window.__qaNativeScroll);delete window.__qaNativeLayout;delete window.__qaNativeScroll;}""")
   wait('original ordinary viewport restored',lambda s:s['rect']==seed['rect'] and s['buffer']==seed['buffer'],45);unchanged(read(),final);note('restored',read())
   p.screenshot(path=str(out/'ordinary-restored.png'),timeout=30000);unchanged(read(),final)
   req(result.get('macros')==['held120','blocked120','held160','parked160'] and result.get('donorResponses') and all(x['status']==200 for x in result['donorResponses']) and result['world']==[{'url':world,'method':'GET','cookie':False,'auth':False}] and valid(),'final exact actual scope')
   passed=True
  except Exception:
   note('failure',traceback.format_exc())
   if p and not p.is_closed():
    try:note('last',p.evaluate('activeReferenceEvidenceRead()'))
    except Exception as e:note('lastError',str(e))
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
