#!/usr/bin/env python3
"""Actual full standard-dist QA. CDP read-only geometry only; no timing case uses it."""
import argparse,base64,collections,hashlib,http.server,json,math,os,pathlib,sys,threading,time,traceback,urllib.request
from playwright.sync_api import sync_playwright,expect
from PIL import Image
KEY='bts.equipment.06-01.voxel.v1';ROUTE='/simulations/equipment/06-01/simulator/';CANVAS='#gt2-voxel-canvas';DONOR='/equipment/06-01/gt2-documentary.glb';DONOR_SHA='b3895f614a75e5544dc7c5c322dd922113d6497a84ad14b08e710302711e73e2';VIEWER='/scripts/viewer-theme.js';VIEWER_SHA='abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'
CASES=['normal','shared','authority','consent','gl','visual','narrow','integrity','lifecycle']
CORRUPT_UNITS=[65,0,13,10,55296,55357,56832,56320,90]
SHA=lambda b:hashlib.sha256(b).hexdigest()
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,fmt,*args): print('HTTP',fmt%args,flush=True)
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
class QA:
 def __init__(self,browser,base,out,seeds,dist,locator):
  self.browser,self.base,self.out,self.seeds,self.dist,self.locator=browser,base,out,seeds,dist,locator
  self.case=None;self.groups=[];self.raws=[];self.responses=[];self.console=[];self.errors=[];self.requests=[];self.requestIDs={};self.pages=[];self.contexts=[];self.shots=[];self.receipts=[];self.pauses=[];self.sessions=[];out.mkdir(parents=True,exist_ok=True)
  self.instrument=pathlib.Path(__file__).with_name('qa-runtime.js').read_text()
 def save(self,name,obj):
  f=self.out/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(obj,ensure_ascii=True,indent=2)+'\n');return obj
 def group(self,name,**data):
  self.groups.append({'group':name,**data});self.save('groups.json',self.groups);print('GROUP',name,flush=True)
 def record(self,name,raw,kind='canonical'):
  row={'name':name,'raw':raw,'kind':kind}
  if kind=='corrupt':
   assert raw=={'encoding':'UTF16LE-code-units','units':CORRUPT_UNITS};row.update(raw=None,rawMalformed=raw)
  else:assert kind=='canonical' and (raw is None or isinstance(raw,str))
  self.raws.append(row);self.save('raws.json',self.raws)
 def seed(self,k):return self.seeds['records'][k]['raw']
 def http(self,path):
  with urllib.request.urlopen(self.base+path,timeout=30) as r:
   b=r.read();return {'path':path,'status':r.status,'bytes':len(b),'sha256':SHA(b)}
 def on_request(self,r,pid):
  token=len(self.requests)+1;self.requestIDs[r]=token
  self.requests.append({'page':pid,'requestID':token,'url':r.url,'method':r.method,'type':r.resource_type})
 def response(self,r,pid):
  row={'page':pid,'requestID':self.requestIDs.get(r.request),'url':r.url,'status':r.status,'type':r.request.resource_type};self.responses.append(row)
  if r.url.startswith(self.base) and (r.request.resource_type in ['script','stylesheet','document'] or r.url.endswith(DONOR)):
   try:
    b=r.body();row.update(bytes=len(b),sha256=SHA(b));path=r.url[len(self.base):].split('?')[0];f=self.dist/path.lstrip('/')
    if f.is_dir():f=f/'index.html'
    if f.is_file():row.update(distSHA256=SHA(f.read_bytes()),sameDist=b==f.read_bytes())
   except Exception as e:row['bodyError']=str(e)
 def open(self,seed='A',size=(1440,1000),units=None,deny=False,delay=False,tamper=False,geometry=False):
  c=self.browser.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=1,accept_downloads=True,color_scheme='light');self.contexts.append(c)
  c.add_init_script(script='('+self.instrument+')('+json.dumps({'key':KEY,'seed':self.seed(seed) if seed else None,'units':units,'denyStartup':deny,'delayLease':delay,'traceStorageReads':self.case=='authority','deferredTimer':self.locator['deferredTimer'] if self.case=='authority' else None})+')')
  p=c.new_page();pid='page-'+str(len(self.pages)+1);self.pages.append((p,pid))
  p.on('console',lambda m:self.console.append({'page':pid,'type':m.type,'text':m.text,'location':m.location}))
  p.on('pageerror',lambda e:self.errors.append({'page':pid,'error':str(e)}))
  p.on('request',lambda r:self.on_request(r,pid))
  p.on('response',lambda r:self.response(r,pid));p.on('requestfailed',lambda r:self.responses.append({'page':pid,'requestID':self.requestIDs.get(r),'url':r.url,'failure':r.failure}))
  if tamper:
   def alter(r):
    res=r.fetch();b=res.body();assert len(b)==36676;bad=b[:-1]+bytes([b[-1]^1]);headers={k:v for k,v in res.headers.items() if k.lower() not in ['content-length','content-encoding']};r.fulfill(status=res.status,headers=headers,body=bad)
   p.route('**'+DONOR,alter)
  if geometry:self.debug_geometry(p)
  p.goto(self.base+ROUTE,wait_until='domcontentloaded');return p
 def audit(self,p):
  return p.evaluate('''()=>{const q=window.__qa;return q.safe({raw:q.raw(),units:q.units(),reads:q.reads,writes:q.writes,draws:q.draws,dom:q.dom(),events:q.events,storageEvents:q.storageEvents,storageAfter:q.storageAfter,readTrace:q.readTrace,storageOrder:q.storageOrder,storageTraceInstalled:q.storageTraceInstalled,themeTimers:q.themeTimers,themeTimerOverflow:q.themeTimerOverflow,callbacks:q.callbacks,accessorFaults:q.accessorFaults,modalOpens:q.modalOpens,leaseEvents:q.leaseEvents,clear:q.clear,rays:q.actualRays??[]})}''')
 def evidence(self,p,name):
  r=p.evaluate('async()=>window.__qa.safe(await window.__qa.evidence())');self.receipts.append({'name':name,**r});self.save('runtime-provenance.json',self.receipts);return r
 def ready(self,p,authority=True):
  p.wait_for_function("(v)=>document.getElementById('gt2-voxel').dataset.authority===String(v)&&document.getElementById('gt2-voxel-canvas').dataset.ready==='true'&&window.__qa.draws['gt2-voxel-canvas']>0",arg=authority,timeout=120000);return self.audit(p)
 def raw(self,p):
  x=p.evaluate('()=>window.__qa.safe({raw:window.__qa.raw()})');assert 'rawMalformed' not in x,'Unexpected malformed raw in canonical-only action; audit retains numeric units'
  return x['raw']
 def click(self,p,sel):
  b=p.locator(sel);expect(b).to_be_enabled(timeout=90000);b.click()
 def act(self,p,k):
  n=len(json.loads(self.raw(p))['events']);self.click(p,'button[data-gt2-act="'+k+'"]')
  p.wait_for_function("([n,k])=>JSON.parse(window.__qa.raw()).events[n]?.action===k",arg=[n,k],timeout=90000);a=self.audit(p);self.record(k+'-'+str(n+1),a['raw']);return a
 def choose(self,p,value):
  loc=p.locator('#gt2-voxel-preset');expect(loc).to_be_enabled();loc.click()
  options=loc.locator('option').evaluate_all('(x)=>x.map((o,i)=>({value:o.value,disabled:o.disabled,index:i}))');target=next(o for o in options if o['value']==value)
  p.keyboard.press('Home');enabled=[o['index'] for o in options if not o['disabled']]
  for _ in range(enabled.index(target['index'])):p.keyboard.press('ArrowDown')
  p.keyboard.press('Enter');expected='scaffold-cross' if value=='scaffold' else 'parallel-'+value
  p.wait_for_function("(id)=>JSON.parse(window.__qa.raw()).events.at(-1)?.payload?.id===id",arg=expected,timeout=30000)
  a=self.audit(p);assert any(e['isTrusted'] and e['type']=='change' and e['id']=='gt2-voxel-preset' for e in a['events']);self.record('design-'+value,a['raw']);return a
 def ready_action(self,p,k):expect(p.locator('button[data-gt2-act="'+k+'"]')).to_be_enabled(timeout=90000)
 def shot(self,p,name,locator=None,full=False):
  f=self.out/'images'/(name+'.png');f.parent.mkdir(parents=True,exist_ok=True)
  if locator:p.locator(locator).screenshot(path=str(f),animations='disabled',timeout=90000)
  else:p.screenshot(path=str(f),full_page=full,animations='disabled',timeout=90000)
  a={'path':str(f.relative_to(self.out)),'sha256':SHA(f.read_bytes()),'size':list(Image.open(f).size)};self.shots.append(a);self.save('images.json',self.shots);return a
 def download(self,p,sel,name):
  n=p.evaluate('window.__qa.blobs.length')
  with p.expect_download(timeout=90000) as d:self.click(p,sel)
  f=self.out/'downloads'/name;f.parent.mkdir(parents=True,exist_ok=True);d.value.save_as(str(f));b=f.read_bytes()
  p.wait_for_function("n=>window.__qa.blobs.slice(n).some(x=>x.revokedAt!==null&&x.sha256)",arg=n,timeout=10000)
  return {'file':str(f.relative_to(self.out)),'sha256':SHA(b),'bytes':len(b),'name':d.value.suggested_filename},b
 def add_peer(self,p):
  p.evaluate('()=>window.__qa.addPeer()');p.wait_for_function("()=>document.querySelector('#qa-peer')?.contentDocument!==null")
 def lease(self,p):self.add_peer(p);return p.evaluate('()=>window.__qa.leaseProbe()')
 def neutral(self,a):
  d=a['dom'];assert d['display']=='none' and d['hidden'] and d['aria']=='true' and d['ready'] is None
  assert d['authority']=='false' and d['body']=='Unavailable' and d['design']=='—' and d['layer']=='—' and d['metrics']=='No current geometry result available.'
  assert d['exportDisabled'] and d['repairDisabled'] and d['importDisabled'] and d['viewDisabled'] and d['controlsDisabled'] and d['selected']==-1
  assert not any(x['isCanvas'] for x in d['owner'])
 def neutral_pixels(self,p,name,before):
  a=self.audit(p);self.neutral(a);shot=self.shot(p,name,'.voxel-camera')
  def samples(r):
   im=Image.open(self.out/r['path']).convert('RGB');w,h=im.size;return [list(im.getpixel((int(w*x),int(h*y)))) for x in [.2,.35,.5,.65,.8] for y in [.2,.35,.5,.65,.8]]
  points,prior=samples(shot),samples(before);receipt={'image':shot,'samplePixels':points,'priorPixels':prior}
  self.save(name+'-pixel.json',receipt);assert len(set(map(tuple,points)))==1 and len(set(map(tuple,prior)))>1 and shot['sha256']!=before['sha256'],receipt;return receipt
 def backdrop(self,p,shot):
  im=Image.open(self.out/shot['path']).convert('RGB');w,h=im.size
  return {'css':p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim()"),'pixels':[list(im.getpixel((int(w*x),int(h*y)))) for x in [.03,.10,.90,.97] for y in [.03,.06]]}
 def backdrop_compare(self,l,d):
  assert l['css']!=d['css'] and len(l['pixels'])==len(d['pixels'])
  delta=[sum(a)-sum(b) for a,b in zip(l['pixels'],d['pixels'])]
  assert max(delta)>=60,(l,d,delta)
  return delta
 def theme(self,p):
  old=p.evaluate('document.documentElement.dataset.theme');p.locator('[data-theme-toggle]').first.click()
  p.wait_for_function('(v)=>document.documentElement.dataset.theme!==v',arg=old);return p.evaluate('document.documentElement.dataset.theme')
 def healthy_shared(self,p):
  n=p.evaluate('window.__qa.callbacks.length');self.theme(p)
  p.wait_for_function("n=>window.__qa.callbacks.slice(n).some(x=>(x.after.draws['gt2-voxel-canvas']??0)>(x.before.draws['gt2-voxel-canvas']??0))",arg=n,timeout=90000)
  rows=p.evaluate('n=>window.__qa.safe(window.__qa.callbacks.slice(n))',n);healthy=next(x for x in rows if x['after']['draws'].get('gt2-voxel-canvas',0)>x['before']['draws'].get('gt2-voxel-canvas',0))
  assert healthy['error'] is None and healthy['after']['raw']==healthy['before']['raw'] and healthy['after']['writes']==healthy['before']['writes'] and healthy['after']['dom']['display']!='none'
  self.group('healthy-original-shared-native-callback-'+str(len(self.groups)),actual=healthy);return healthy['ordinal']
 def arm_shared(self,p,ordinal,peer=None,loss=False):
  n=p.evaluate('window.__qa.callbacks.length');p.evaluate("([i,peer,loss])=>{window.__qa.arm={ordinal:i,themeNumber:window.__qa.themeNumber+1,peer,loss}}",[ordinal,peer,loss])
  self.theme(p);p.wait_for_function("n=>window.__qa.callbacks.slice(n).some(x=>x.adversary!==null)",arg=n,timeout=90000)
  r=p.evaluate("n=>window.__qa.safe(window.__qa.callbacks.slice(n).find(x=>x.adversary!==null))",n);self.save('armed-'+str(len(self.groups))+'.json',r);return r
 def shared_refusal(self,r,loss=False):
  b,a=r['before'],r['after'];assert b['dom']['authority']=='true' and b['dom']['display']!='none' and b['dom']['hidden'] is False;assert r['error'] is None and a['draws'].get('gt2-voxel-canvas',0)==b['draws'].get('gt2-voxel-canvas',0)
  assert a['writes']==b['writes'] and a['reads']>b['reads'] and a['storageEvents']==b['storageEvents'] and a['raw']==b['raw']
  assert a['dom']['display']=='none' and a['dom']['hidden'] and a['dom']['aria']=='true' and a['dom']['authority']=='false' and a['dom']['body']=='Unavailable'
  if loss:assert r['adversary']['actualLost'] and a['nativeLoss']==b['nativeLoss']==0
 def file(self,p,b,name):
  loc=p.locator('#gt2-voxel-import');expect(loc).to_be_enabled()
  f=self.out/'native-inputs'/name;f.parent.mkdir(parents=True,exist_ok=True)
  with f.open('xb') as stream:stream.write(b)
  assert f.read_bytes()==b
  start=p.evaluate('()=>({events:window.__qa.events.length,appFile:window.__qa.appFile.length})')
  with p.expect_file_chooser(timeout=30000) as fc:loc.click()
  fc.value.set_files(str(f.resolve()))
  p.wait_for_function("n=>['input','change'].every(type=>window.__qa.nativeFile.some(x=>x.name===n&&x.type===type&&x.sha256))&&window.__qa.appFile.some(x=>x.name===n&&x.sha256)",arg=name,timeout=90000)
  row=p.evaluate("([n,s])=>{const q=window.__qa;return q.safe({native:q.nativeFile.filter(x=>x.name===n),app:q.appFile.slice(s.appFile),clicks:q.events.slice(s.events).filter(e=>e.id==='gt2-voxel-import'&&e.type==='click')})}",[name,start])
  row.update(inputFile=str(f.relative_to(self.out)),diskBytes=len(b),diskSHA256=SHA(f.read_bytes()),mode='actual path chooser')
  self.save('file-'+name+'.json',row)
  assert len(row['native'])==2 and [x['type'] for x in row['native']]==['input','change'] and all(x['trusted'] and x['bytes']==len(b) and x['sha256']==SHA(b) for x in row['native'])
  assert len(row['app'])==1 and row['app'][0]['name']==name and row['app'][0]['bytes']==len(b) and row['app'][0]['sha256']==SHA(b)
  assert len(row['clicks'])==1 and row['clicks'][0]['isTrusted'] and row['clicks'][0]['at']<=row['native'][0]['at']<=row['native'][1]['at']<=row['app'][0]['at']
  return row
 def buffer_negative(self,p,b):
  name='untrusted-buffer.utf16le';a=self.audit(p);n=p.evaluate('window.__qa.appFile.length')
  # The old injected in-memory payload is a negative fixture, never accepted
  # as a genuine chooser. No trusted click/token is requested.
  p.locator('#gt2-voxel-import').set_input_files({'name':name,'mimeType':'application/octet-stream','buffer':b})
  p.wait_for_function("n=>['input','change'].every(t=>window.__qa.nativeFile.some(x=>x.name===n&&x.type===t&&x.sha256))",arg=name,timeout=30000)
  row=p.evaluate("n=>window.__qa.safe({native:window.__qa.nativeFile.filter(x=>x.name===n),app:window.__qa.appFile})",name);after=self.audit(p)
  self.save('buffer-negative-preassert.json',{'before':a,'after':after,'file':row})
  assert len(row['native'])==2 and all(not x['trusted'] and x['bytes']==len(b) and x['sha256']==SHA(b) for x in row['native'])
  assert len(row['app'])==n and after['raw']==a['raw'] and after['writes']==a['writes'] and after['modalOpens']==a['modalOpens'] and not after['dom']['modal']
  assert not any(x['type']=='click' and x['id']=='gt2-voxel-import' for x in after['events'][len(a['events']):])
  self.group('untrusted-buffer-no-app-read-modal-write',file=row,before=a,after=after)
 def close(self,p,name):
  self.evidence(p,name);p.context.close()
 def normal(self):
  p=self.open();a=self.ready(p);assert a['raw']==self.seed('A');self.record('normal-initial',a['raw'])
  expect(p.locator('#status')).to_contain_text('50 µm');self.click(p,'#reverse');expect(p.locator('#status')).to_contain_text('ΔX −30 µm')
  self.group('original-ruler-50-reverse-no-gt2-write',raw=self.raw(p),legacy=p.locator('#status').inner_text(),image=self.shot(p,'legacy-ruler'));assert self.raw(p)==a['raw']
  legacy=self.download(p,'#json','original-ruler.json');assert json.loads(legacy[1])['schema']=='bts.gt2.detached-ruler.v1'
  for i,n in enumerate([1,2,3,4,5]):
   self.choose(p,str(n));self.act(p,'mount');self.ready_action(p,'begin');self.act(p,'begin');b=self.act(p,'step');m=self.seeds['benchmark'][i];text=b['dom']['metrics']
   self.save('rod-'+str(n)+'-preassert.json',b);assert b['dom']['phase']=='complete' and f"Occupied cells {m['cells']}" in text and f"{m['componentCount']} component(s)" in text
   if n<=2:assert 'center spacing unresolved' in text
   else:assert f'center spacing {n} µm' in text
   self.ready_action(p,'eject');self.act(p,'eject');self.ready_action(p,'mount');self.group('independent-rod-'+str(n),audit=b,image=self.shot(p,'rod-'+str(n),CANVAS))
  before=self.raw(p);receipt,b=self.download(p,'#gt2-voxel-export','normal-traveler.utf16le');assert b==before.encode('utf-16-le','surrogatepass')
  p.reload(wait_until='domcontentloaded');a=self.ready(p);assert a['raw']==before and not a['writes'];self.record('normal-reload-exact',a['raw']);self.group('normal-export-reload',receipt=receipt,audit=a);self.close(p,'normal')
 def shared(self):
  p=self.open();self.ready(p);self.add_peer(p);p.locator(CANVAS).scroll_into_view_if_needed();ordinal=self.healthy_shared(p);p.locator(CANVAS).scroll_into_view_if_needed();before=self.shot(p,'shared-known-before','.voxel-camera')
  B=self.seed('B');r=self.arm_shared(p,ordinal,[{'raw':B}]);self.shared_refusal(r);assert r['adversary']['peer']['distinct'] and r['adversary']['peer']['rows'][0]['after']==B
  a=self.audit(p);self.neutral(a);assert self.lease(p)['acquired'];self.record('shared-peer-B',a['raw']);self.group('actual-original-shared-stale-before-getter',callback=r,audit=a,pixels=self.neutral_pixels(p,'shared-neutral-after',before));self.close(p,'shared')
 def healthy_deferred(self,p):
  # Genuine trusted theme toggles in both directions, no forced draw/tick.
  # Keep the last healthy page dark so the actual peer clear visibly changes
  # the global palette to its light fallback before source withdrawal.
  receipts=[];colors={}
  for wanted in ['dark','light','dark']:
   p.locator(CANVAS).scroll_into_view_if_needed();p.wait_for_function('()=>window.__qa.themeTimers.filter(x=>x.sourceMatch).every(x=>x.after!==null||x.cancel!==null)');before=self.audit(p);assert before['dom']['theme']!=wanted
   n=len(before['themeTimers']);baseDraw=before['draws']['gt2-voxel-canvas']
   mode=self.theme(p);assert mode==wanted
   p.wait_for_function("([n,d])=>window.__qa.themeTimers.slice(n).some(x=>x.sourceMatch&&x.deliveries===1&&x.after!==null)&&window.__qa.draws['gt2-voxel-canvas']>d",arg=[n,baseDraw],timeout=90000)
   p.locator(CANVAS).scroll_into_view_if_needed();image=self.shot(p,'healthy-deferred-'+str(len(receipts))+'-'+wanted,CANVAS);backdrop=self.backdrop(p,image);after=self.audit(p)
   rows=after['themeTimers'][n:];actual=[x for x in rows if x['sourceMatch']]
   receipt={'wanted':wanted,'before':before,'after':after,'timers':rows,'image':image,'backdrop':backdrop}
   receipts.append(receipt);self.save('healthy-deferred-theme-preassert.json',{'source':self.locator['deferredTimer'],'observations':receipts})
   assert not after['themeTimerOverflow'] and actual
   # Distinct genuine mutation tasks may produce distinct timeouts. Do
   # not assert a specific coalescing count not measured by the browser.
   assert all(x['after'] is not None and x['deliveries']==1 and x['cancel'] is None and x['error'] is None for x in actual)
   t=actual[-1];assert t['delay']==0 and t['extraArgs']==0 and t['id'] is not None and t['callback'] and t['cancel'] is None and t['deliveries']==1 and t['error'] is None
   assert t['scheduled']['at']<=t['before']['at']<=t['after']['at'] and t['scheduled']['theme']==t['before']['theme']==t['after']['theme']==wanted
   assert t['before']['authority']==t['after']['authority']=='true' and t['after']['reads']>t['before']['reads'] and t['after']['writes']==t['before']['writes']
   assert before['raw']==after['raw'] and before['writes']==after['writes'] and after['dom']['authority']=='true' and after['dom']['display']!='none' and after['dom']['theme']==wanted
   assert any(e['type']=='click' and e['isTrusted'] and e['themeToggle'] and e['at']<=t['scheduled']['at'] for e in after['events'][len(before['events']):])
   colors[wanted]=backdrop
  delta=self.backdrop_compare(colors['light'],colors['dark']);self.group('actual-native-deferred-healthy-latest',observations=receipts,backdropDelta=delta)
 def retired_deferred(self,p,receipt,priorSource):
  # Source withdrawal must cancel the actual scheduled old theme task.
  # Native trusted post-withdraw toggle tests retirement (no rearm), not
  # re-admission. Two ordinary timer turns observe the completed UI event.
  pre,mid,end=receipt['orderedEvent'];before=receipt['final'];n=len(before['themeTimers'])
  new=self.theme(p)
  p.evaluate("()=>new Promise(resolve=>setTimeout(()=>setTimeout(resolve,0),0))")
  p.locator('.voxel-camera').scroll_into_view_if_needed();pixels=self.neutral_pixels(p,'retired-deferred-after-toggle',priorSource)
  after=self.audit(p);rows=[x for x in before['themeTimers'] if x['sourceMatch'] and x['scheduled']['storageSequence']==pre['sequence']]
  evidence={'source':self.locator['deferredTimer'],'oldEvent':pre,'orderedEvent':receipt['orderedEvent'],'pendingDuringClear':rows,'beforeRetiredToggle':before,'latestGlobalTheme':new,'afterRetiredToggle':after,'postRetireTimers':after['themeTimers'][n:],'pixels':pixels}
  self.save('retired-deferred-theme-preassert.json',evidence)
  assert not before['themeTimerOverflow'] and not after['themeTimerOverflow'] and len(rows)==1,'Actual storage-event observer timer not observed'
  t=rows[0];c=t['cancel'];assert t['delay']==0 and t['extraArgs']==0 and t['id'] is not None and t['callback'] and c and c['sourceMatch'] and t['deliveries']==0 and t['before'] is None and t['after'] is None and t['error'] is None
  assert pre['at']<=t['scheduled']['at']<=c['at']<=mid['at']<=end['at'] and t['scheduled']['storageSequence']==c['storageSequence']==pre['sequence']
  assert t['scheduled']['theme']=='light' and t['scheduled']['authority']=='true' and t['scheduled']['reads']==c['reads']==pre['reads'] and t['scheduled']['writes']==c['writes']==0 and t['scheduled']['draws']==c['draws']==pre['draws']
  self.neutral(after);assert before['dom']['theme']=='light' and new==after['dom']['theme']=='dark'
  assert before['raw']==after['raw'] and before['writes']==after['writes']==[] and after['reads']==before['reads']==pre['reads'] and len(after['readTrace'])==len(before['readTrace'])
  assert after['draws']['gt2-voxel-canvas']==before['draws']['gt2-voxel-canvas']==pre['draws'] and after['themeTimers']==before['themeTimers']
  assert any(e['type']=='click' and e['isTrusted'] and e['themeToggle'] for e in after['events'][len(before['events']):])
  self.group('actual-native-deferred-cancel-retired',receipt=evidence)
 def authority(self):
  A,B=self.seed('A'),self.seed('B')
  for kind in ['B-to-A','clear-to-A']:
   p=self.open();self.ready(p);self.add_peer(p)
   if kind=='clear-to-A':self.healthy_deferred(p)
   p.locator(CANVAS).scroll_into_view_if_needed();before=self.shot(p,kind+'-before','.voxel-camera')
   p.evaluate("()=>window.__qa.installStorageTraceTail()")
   denial=p.evaluate("()=>window.__qa.denyFreshAccessor()");assert denial['name']=='SecurityError'
   ops=[{'raw':B},{'raw':A}] if kind=='B-to-A' else [{'clear':True},{'raw':A}]
   peer=p.evaluate('ops=>window.__qa.safe(window.__qa.peerOps(ops))',ops);assert peer['distinct'] and peer['rows'][-1]['rawAfter']==A
   p.wait_for_function("()=>document.getElementById('gt2-voxel').dataset.phase==='unknown'&&window.__qa.storageOrder.some(x=>x.phase==='noncapture-after-theme'&&x.isTrusted)",timeout=90000)
   a=self.audit(p);ev=next(e for e in a['storageEvents'] if e['isTrusted'] and e['area']=='local' and (e['key']==KEY and e['newValue']==B if kind=='B-to-A' else e['key'] is None))
   sameEvent=[x for x in a['storageOrder'] if x['sequence']==ev['sequence']]
   # Actual native lease probe and source-hidden pixels are retained before
   # the read-count assertion even on a subsequent provenance failure.
   lease=self.lease(p);self.save('captured-'+kind+'-receipt.json',{'beforeEvent':ev,'orderedEvent':sameEvent,'after':a,'peer':peer,'lease':lease,'denial':denial,'sourceBundle':self.base+self.locator['path']})
   self.neutral(a);pixels=self.neutral_pixels(p,kind+'-after',before);final=self.audit(p)
   receipt={'beforeEvent':ev,'orderedEvent':sameEvent,'after':a,'final':final,'peer':peer,'lease':lease,'pixels':pixels,'denial':denial}
   self.save('captured-'+kind+'-final-receipt.json',receipt)
   assert a['storageTraceInstalled'] and [x['phase'] for x in sameEvent]==['capture-before-source','capture-after-source','noncapture-after-theme']
   pre,mid,end=sameEvent;assert pre==ev and all(x['isTrusted'] and x['eventPhase']==2 and x['targetIsWindow'] and x['currentTargetIsWindow'] and x['area']=='local' and x['key']==ev['key'] and x['newValue']==ev['newValue'] and x['origin']==self.base and x['raw']==A for x in sameEvent)
   assert pre['at']<=mid['at']<=end['at'] and pre['dom']['authority']=='true' and pre['dom']['display']!='none'
   for x in [mid,end]:self.neutral({'dom':x['dom']})
   assert ev['raw']==A and a['raw']==final['raw']==A and not a['writes'] and not final['writes'] and lease['distinct'] and lease['acquired']
   assert all(x['reads']==pre['reads'] and x['writes']==0 and x['draws']==pre['draws'] for x in sameEvent) and a['reads']==final['reads']==pre['reads'] and a['draws'].get('gt2-voxel-canvas',0)==final['draws'].get('gt2-voxel-canvas',0)==pre['draws']
   assert len(a['readTrace'])==len(final['readTrace'])==pre['traceLength']==pre['reads'] and all(x['traceLength']==pre['traceLength'] for x in sameEvent)
   assert [x['ordinal'] for x in final['readTrace']]==list(range(1,pre['reads']+1)) and all(x['key']==KEY and x['area']=='bound-localStorage' and x['origin']==self.base and x['stack'] for x in final['readTrace'])
   assert any(self.base+self.locator['path'] in x['stack'] for x in final['readTrace']),'No actual compiled station getter provenance'
   self.record(kind+'-A',a['raw']);self.group('captured-'+kind,peer=peer,delivery=ev,denial=denial,audit=final,pixels=pixels,orderedEvent=sameEvent,lease=lease)
   if kind=='clear-to-A':self.retired_deferred(p,receipt,before)
   self.close(p,kind)
  p=self.open();self.ready(p);self.add_peer(p);base=self.audit(p)
  p.evaluate("({key,B})=>{window.__qa.peerOps([{area:'session',raw:B},{key:'qa-unrelated',raw:'foreign'}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:B,storageArea:localStorage}));}",{'key':KEY,'B':B})
  p.wait_for_function("(k)=>window.__qa.storageEvents.some(e=>e.isTrusted&&e.area==='session'&&e.key===k)&&window.__qa.storageEvents.some(e=>e.isTrusted&&e.key==='qa-unrelated')",arg=KEY)
  a=self.audit(p);assert a['raw']==A and a['dom']['authority']=='true' and a['writes']==base['writes'] and not self.lease(p)['acquired'];assert any(not e['isTrusted'] and e['key']==KEY for e in a['storageEvents']);self.group('foreign-session-synthetic-inert',audit=a);self.close(p,'inert')
  p=self.open(deny=True);p.wait_for_function("()=>document.getElementById('gt2-voxel').dataset.phase==='unknown'");a=self.audit(p);self.neutral(a);assert not a['writes'] and self.lease(p)['acquired'];self.record('denied-A',a['raw']);self.group('initial-native-read-denial',audit=a);self.close(p,'denied')
 def consent(self):
  A,B,C=map(self.seed,['A','B','C']);Bbytes=base64.b64decode(self.seeds['records']['B']['utf16LE']);Abytes=base64.b64decode(self.seeds['records']['A']['utf16LE'])
  p=self.open();self.ready(p);self.add_peer(p);self.buffer_negative(p,Bbytes)
  for i,bad in enumerate([b'\xff\xfe'+Bbytes,Bbytes+b'\x00']):
   self.file(p,bad,'invalid-'+str(i)+'.utf16le');p.wait_for_function("()=>document.getElementById('gt2-voxel-import').value===''");a=self.audit(p);assert not a['modalOpens'] and a['raw']==A and not a['writes'];self.group('strict-invalid-before-consent-'+str(i),audit=a)
  self.file(p,Bbytes,'cancel.utf16le');expect(p.locator('#gt2-voxel-consent')).to_be_visible();p.keyboard.press('Escape');expect(p.locator('#gt2-voxel-consent')).not_to_be_visible();assert self.raw(p)==A
  self.file(p,Bbytes,'accept.utf16le');expect(p.locator('#gt2-voxel-consent')).to_be_visible();self.click(p,'#gt2-voxel-affirm');p.wait_for_function('(raw)=>window.__qa.raw()===raw',arg=B)
  a=self.audit(p);assert len(a['writes'])==1 and any(e['id']=='gt2-voxel-affirm' and e['isTrusted'] for e in a['events']);self.record('accepted-B',B);self.group('actual-file-affirm',audit=a)
  self.file(p,Abytes,'stale.utf16le');expect(p.locator('#gt2-voxel-consent')).to_be_visible();peer=p.evaluate('raw=>window.__qa.safe(window.__qa.peerOps([{raw}]))',C);assert peer['rows'][0]['after']==C
  p.wait_for_function("()=>document.getElementById('gt2-voxel').dataset.phase==='unknown'");a=self.audit(p);self.neutral(a);assert a['raw']==C and len(a['writes'])==1 and not a['dom']['modal'];self.record('consent-external-C',C);self.group('actual-peer-drift-open-consent',audit=a,peer=peer);self.close(p,'consent')
  p=self.open();self.ready(p);self.add_peer(p);p.evaluate('()=>window.__qa.deferFile=true');self.file(p,Bbytes,'deferred.utf16le');p.wait_for_function("()=>typeof window.__qa.fileGate==='function'")
  peer=p.evaluate('raw=>window.__qa.safe(window.__qa.peerOps([{raw}]))',C);p.wait_for_function("()=>document.getElementById('gt2-voxel').dataset.phase==='unknown'");p.evaluate('()=>window.__qa.fileGate()');p.wait_for_function("()=>window.__qa.fileGate===null")
  a=self.audit(p);self.neutral(a);assert a['raw']==C and not a['writes'] and not a['modalOpens'];self.record('deferred-external-C',C);self.group('actual-deferred-file-drift',audit=a,peer=peer);self.close(p,'deferred')
  units=self.seeds['corruptUnits'];bad=b''.join(v.to_bytes(2,'little') for v in units);p=self.open(seed=None,units=units)
  assert units==CORRUPT_UNITS
  def malformed_receipt(x):
   assert x['raw'] is None and x['rawMalformed']=={'encoding':'UTF16LE-code-units','units':units} and x['units']==units and not x['writes'] and x['dom']['display']=='none'
   return x['rawMalformed']
  p.wait_for_function("()=>document.getElementById('gt2-voxel').dataset.phase==='corrupt'&&!document.getElementById('gt2-voxel-export').disabled",timeout=120000);a=self.audit(p);self.record('corrupt-original',malformed_receipt(a),'corrupt')
  receipt,b=self.download(p,'#gt2-voxel-export','forensic-corrupt.utf16le');afterDownload=self.audit(p);self.record('corrupt-after-download',malformed_receipt(afterDownload),'corrupt');assert b==bad and receipt['name'].endswith('.utf16le')
  self.click(p,'#gt2-voxel-repair');expect(p.locator('#gt2-voxel-consent')).to_be_visible();preRepair=self.audit(p);self.record('corrupt-before-repair',malformed_receipt(preRepair),'corrupt')
  self.save('forensic-pre-repair.json',{'before':a,'afterDownload':afterDownload,'preRepair':preRepair,'download':receipt})
  self.click(p,'#gt2-voxel-affirm');p.wait_for_function('(raw)=>window.__qa.raw()===raw',arg=A);a=self.ready(p);assert len(a['writes'])==1;self.record('repair-blank',a['raw']);self.group('exact-corrupt-UTF16LE-download-repair',receipt=receipt,audit=a,afterDownload=afterDownload,preRepair=preRepair);self.close(p,'forensic')
  p=self.open('cap127');a=self.ready(p);assert a['raw']==self.seed('cap127');a=self.act(p,'recover');assert a['raw']==self.seed('cap128');self.ready_action(p,'mount');self.click(p,'button[data-gt2-act="mount"]');p.wait_for_function("()=>document.getElementById('gt2-voxel-status').textContent.includes('Journal full')");b=self.audit(p);assert b['raw']==a['raw'] and len(b['writes'])==1;self.record('cap128',b['raw']);self.group('real-terminal-reserve-cap127-128',audit=b);self.close(p,'cap')
 def gl(self):
  B=self.seed('B')
  for mode in ['hold','late-drift','quota']:
   p=self.open();self.ready(p);self.add_peer(p);self.act(p,'mount');self.ready_action(p,'begin');self.act(p,'begin');prior=self.raw(p);n=len(json.loads(prior)['events'])
   ordinal=self.healthy_shared(p);p.locator(CANVAS).scroll_into_view_if_needed();before=self.shot(p,'gl-'+mode+'-before','.voxel-camera');quota=None
   if mode=='quota':quota=p.evaluate('()=>window.__qa.safe(window.__qa.fullQuota())');self.save('native-quota.json',quota);assert quota['next']=='QuotaExceededError' and quota['actualChars']==quota['maxChars'] and quota['raw']==prior
   peer=[{'raw':B}] if mode=='late-drift' else None;r=self.arm_shared(p,ordinal,peer,True);self.shared_refusal(r,loss=True);assert r['before']['raw']==(B if peer else prior)
   p.wait_for_function("()=>window.__qa.events.some(e=>e.type==='webglcontextlost'&&e.id==='gt2-voxel-canvas'&&e.isTrusted)",timeout=90000)
   if mode=='hold':p.wait_for_function("n=>JSON.parse(window.__qa.raw()).events[n]?.action==='hold'",arg=n)
   elif mode=='quota':p.wait_for_function("()=>window.__qa.writes.some(x=>x.error==='QuotaExceededError')")
   a=self.audit(p);self.save('native-loss-'+mode+'-preassert.json',a)
   if mode=='hold':assert len(json.loads(a['raw'])['events'])==n+1 and len(a['writes'])==n+1
   elif mode=='quota':assert a['raw']==prior and any(w['error']=='QuotaExceededError' for w in a['writes'])
   else:assert a['raw']==B and len(a['writes'])==n
   self.neutral(a);assert self.lease(p)['acquired'];self.record('native-loss-'+mode,a['raw']);self.group('pre-event-and-trusted-native-loss-'+mode,callback=r,audit=a,quota=quota,pixels=self.neutral_pixels(p,'gl-'+mode+'-after',before))
   p.evaluate("()=>window.__qa.lossExtension.restoreContext()");p.wait_for_function("()=>window.__qa.events.some(e=>e.type==='webglcontextrestored'&&e.id==='gt2-voxel-canvas'&&e.isTrusted)",timeout=90000)
   b=self.audit(p);self.neutral(b);assert b['raw']==a['raw'] and b['writes']==a['writes'];self.group('native-restored-withdrawn-'+mode,audit=b);self.close(p,'gl-'+mode)
  p=self.open();self.ready(p);a=self.audit(p);p.evaluate("()=>{const c=document.getElementById('gt2-voxel-canvas');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'));}");ordinal=self.healthy_shared(p);b=self.audit(p);assert b['raw']==a['raw'] and b['writes']==a['writes'] and b['dom']['authority']=='true' and b['dom']['nativeLost'] is False;self.group('synthetic-GL-inert-actual-healthy-following-render',audit=b,ordinal=ordinal);self.close(p,'synthetic')
 def narrow(self):
  p=self.open(size=(390,844));a=self.ready(p);p.locator(CANVAS).scroll_into_view_if_needed();a=self.audit(p);d=a['dom'];assert d['scroll']['root']==d['scroll']['client'] and d['scroll']['body']<=d['scroll']['client'] and d['scroll']['x']==d['scroll']['documentX']==0
  lightCanvas=self.shot(p,'narrow-light-canvas',CANVAS);lt=self.backdrop(p,lightCanvas);self.group('narrow-light',audit=a,image=self.shot(p,'narrow-light',full=True),canvas=lightCanvas,backdrop=lt);draws=p.evaluate("window.__qa.draws['gt2-voxel-canvas']");self.theme(p);p.wait_for_function("n=>window.__qa.draws['gt2-voxel-canvas']>n",arg=draws);p.locator(CANVAS).scroll_into_view_if_needed();b=self.audit(p);assert b['dom']['scroll']['root']==b['dom']['scroll']['client'] and b['dom']['scroll']['body']<=b['dom']['scroll']['client'] and b['dom']['scroll']['x']==b['dom']['scroll']['documentX']==0
  darkCanvas=self.shot(p,'narrow-dark-canvas',CANVAS);dt=self.backdrop(p,darkCanvas);self.save('narrow-backdrop-preassert.json',{'light':lt,'dark':dt});self.backdrop_compare(lt,dt);self.group('narrow-dark',audit=b,image=self.shot(p,'narrow-dark',full=True),canvas=darkCanvas,backdrop=dt);self.act(p,'mount');self.ready_action(p,'begin');self.act(p,'begin');c=self.act(p,'step');assert c['dom']['phase']=='complete';self.record('narrow-complete',c['raw']);self.group('narrow-native-operation',audit=c,image=self.shot(p,'narrow-complete',full=True));self.close(p,'narrow')
 def integrity(self):
  p=self.open();a=self.ready(p);r=self.evidence(p,'exact-valid-source');direct=[x for x in r['fetches'] if x['kind']=='explicit-string'];self.save('direct-source-'+str(len(self.groups))+'-preassert.json',{'audit':a,'fetches':r});assert len(direct)==1 and direct[0]['bytes']==36676 and direct[0]['sha256']==DONOR_SHA and direct[0]['status']==200
  matches=[x for x in self.responses if x.get('url')==self.base+DONOR and x.get('sameDist')];assert matches;self.record('valid-source-raw',a['raw']);self.group('one-verified-direct-immutable-GLB',audit=a,fetch=direct,responses=matches);self.close(p,'exact')
  p=self.open(tamper=True);p.wait_for_function("()=>document.getElementById('gt2-voxel-render-status').textContent.includes('hash mismatch')",timeout=120000);a=self.audit(p);self.neutral(a);assert not a['writes'] and self.lease(p)['acquired'];r=self.evidence(p,'same-length-negative-source');direct=[x for x in r['fetches'] if x['kind']=='explicit-string'];self.save('direct-source-'+str(len(self.groups))+'-preassert.json',{'audit':a,'fetches':r});assert len(direct)==1 and direct[0]['bytes']==36676 and direct[0]['sha256']!=DONOR_SHA
  self.record('same-length-untouched',a['raw']);self.group('same-length-poison-no-authority-or-write',audit=a,fetch=direct);self.close(p,'negative')
 def home_body_completion(self,p,req_start,res_start):
  # Departure/pagehide has already happened. Keep that exact timing and
  # retain actual native Response.body from the home navigation before
  # initiating the first station reentry. Never substitute a later fetch.
  pid=next(pid for page,pid in self.pages if page==p)
  p.wait_for_load_state('load',timeout=30000);p.wait_for_load_state('networkidle',timeout=30000)
  deadline=time.monotonic()+15
  while True:
   req=[x for x in self.requests[req_start:] if x['page']==pid and x['url'].startswith(self.base) and x['type'] in ('script','stylesheet','document')]
   ids={x['requestID'] for x in req}
   res=[x for x in self.responses[res_start:] if x['page']==pid and x.get('requestID') in ids]
   need=collections.Counter((x['requestID'],x['url'],x['type']) for x in req)
   completed=collections.Counter((x['requestID'],x['url'],x.get('type')) for x in res if x.get('status')==200 and x.get('sameDist') is True and x.get('sha256')==x.get('distSHA256') and x.get('bytes',0)>0)
   waiting=need-completed
   receipt={'requests':req,'responses':res,'waiting':[[i,u,t,c] for (i,u,t),c in waiting.items()],'actualPageURL':p.url,'nativeLoadAndNetworkIdle':True}
   self.save('home-native-body-completion-preassert.json',receipt)
   if any('bodyError'in x or 'failure'in x or x.get('status',200)>=400 for x in res) or not waiting:break
   if time.monotonic()>=deadline:break
   # Pump actual Playwright response callbacks only, not source state or GL.
   p.wait_for_timeout(50)
  assert p.url==self.base+'/' and not waiting and need==completed and len(req)==len(res)==len(ids)
  assert all(x.get('sameDist') is True and x.get('bytes',0)>0 and x.get('sha256')==x.get('distSHA256') for x in res)
  assert any(x['url']==self.base+'/' and x['type']=='document' for x in res)
  for name in ['hooks.module.','preact.module.','jsxRuntime.module.','preload-helper.']:
   assert any(x['type']=='script' and '/_astro/'+name in x['url'] for x in res),name
  self.group('actual-home-native-body-completion-before-reentry',receipt=receipt);return receipt
 def lifecycle(self):
  p=self.open();self.ready(p);self.add_peer(p);assert not self.lease(p)['acquired'];self.act(p,'mount');self.ready_action(p,'begin');self.act(p,'begin');prior=self.raw(p)
  req_start,res_start=len(self.requests),len(self.responses)
  p.goto(self.base+'/',wait_until='domcontentloaded');events=p.evaluate("()=>JSON.parse(sessionStorage.getItem('qa-pagehide')||'[]')");assert events and events[-1]['isTrusted'] and events[-1]['raw']==prior
  home=self.home_body_completion(p,req_start,res_start)
  assert p.evaluate("()=>JSON.parse(sessionStorage.getItem('qa-pagehide')||'[]')")==events
  p.goto(self.base+ROUTE,wait_until='domcontentloaded');a=self.ready(p);assert a['raw']==prior and a['dom']['phase']=='writing' and not a['writes'];assert p.locator('[data-gt2-act="step"]').is_disabled() and p.locator('[data-gt2-act="recover"]').is_enabled();self.act(p,'recover');self.group('native-pagehide-reentry-recovery',pagehide=events,audit=self.audit(p),homeCompletion=home);self.close(p,'lifecycle')
  p=self.open(delay=True);p.wait_for_function("()=>window.__qa.leaseEvents.some(x=>x.kind==='native-offer'&&x.name!==null)",timeout=90000);before=self.audit(p);assert before['dom']['authority']=='false' and not before['writes']
  p.goto(self.base+'/',wait_until='domcontentloaded');rows=p.evaluate("()=>({pagehide:JSON.parse(sessionStorage.getItem('qa-pagehide')||'[]'),lease:JSON.parse(sessionStorage.getItem('qa-lease')||'[]')})")
  assert rows['pagehide'] and rows['pagehide'][-1]['isTrusted'] and rows['lease'][0]['kind']=='native-offer'
  rows['successor']=p.evaluate('k=>navigator.locks.request(k,{ifAvailable:true},l=>!!l)',KEY);assert rows['successor']
  self.group('native-pending-offer-pagehide',before=before,retained=rows,qualification='Native offer and true pagehide only; no undelivered application callback claimed.');p.context.close()
 def debug_geometry(self,p):
  # Only visual case. CDP pauses actual source functions; no performance or custody timing claim.
  session=p.context.new_cdp_session(p);self.sessions.append(session);session.send('Debugger.enable');scripts={};checked=set()
  session.on('Debugger.scriptParsed',lambda e:scripts.update({e['scriptId']:e.get('url','')}))
  scene_bp=session.send('Debugger.setBreakpointByUrl',{'url':self.base+VIEWER,'lineNumber':31,'columnNumber':0,'condition':"renderer.domElement.id==='gt2-voxel-canvas'"})['breakpointId']
  loc=self.locator;ray_bp=session.send('Debugger.setBreakpointByUrl',{'url':self.base+loc['path'],'lineNumber':loc['line'],'columnNumber':loc['column']})['breakpointId']
  def paused(event):
   hit=event.get('hitBreakpoints',[]);frame=event['callFrames'][0];location=frame['location'];sid=location['scriptId'];row={'hits':hit,'location':location,'url':scripts.get(sid),'error':None}
   try:
    if sid not in checked:
     actual=session.send('Debugger.getScriptSource',{'scriptId':sid})['scriptSource'].encode();expected=VIEWER_SHA if scene_bp in hit else loc['sha256'];row['scriptSHA256']=SHA(actual);assert row['scriptSHA256']==expected;checked.add(sid)
    if scene_bp in hit:
     expr="(()=>{window.__qa.live={renderer,scene,camera};return {id:renderer.domElement.id,scene:scene.uuid,camera:camera.uuid,root:scene.getObjectByName('GT2 documented exterior plus explicitly inferred conceptual bench')?.uuid}})()"
    elif ray_bp in hit:
     expr="(()=>{const __qaHitMirror="+loc['hit']+",__qaRayMirror="+loc['ray']+",__qaRootMirror="+loc['root']+";const __qaObs=window.__qa;__qaObs.rayCtor=__qaRayMirror.constructor;__qaObs.rayRoot=__qaRootMirror;__qaObs.actualRays??=[];const __qaObj=__qaHitMirror?.object,__qaMapped=__qaObj?.userData?.actionSurface??__qaObj;const __qaAncestry=[];for(let __qaNode=__qaObj;__qaNode;__qaNode=__qaNode.parent)__qaAncestry.push(__qaNode.name);const __qaRow={root:__qaRootMirror.uuid,hit:__qaObj?.name??null,mapped:__qaMapped?.name??null,hitType:__qaObj?.type??null,isMesh:__qaObj?.isMesh===true,isInstancedMesh:__qaObj?.isInstancedMesh===true,nonphysicalMarker:__qaObj?.userData?.nonphysicalDataOverlay===true,ancestry:__qaAncestry,distance:__qaHitMirror?.distance??null,origin:__qaRayMirror.ray.origin.toArray(),direction:__qaRayMirror.ray.direction.toArray(),lineThreshold:__qaRayMirror.params.Line.threshold,pointThreshold:__qaRayMirror.params.Points.threshold};__qaObs.actualRays.push(__qaRow);return __qaRow})()"
    else:raise AssertionError('Unexpected CDP pause')
    val=session.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':expr,'returnByValue':True,'silent':False})
    if val.get('exceptionDetails'):raise AssertionError(val['exceptionDetails'])
    row['receipt']=val['result'].get('value');assert row['receipt']
    if scene_bp in hit:session.send('Debugger.removeBreakpoint',{'breakpointId':scene_bp})
   except Exception as e:row['error']=str(e)
   finally:
    self.pauses.append(row);self.save('geometry-paused-source-evidence.json',self.pauses);session.send('Debugger.resume')
  session.on('Debugger.paused',paused)
 def view(self,p,name):
  draws=p.evaluate("window.__qa.draws['gt2-voxel-canvas']");self.click(p,'button[data-gt2-view="'+name+'"]');p.locator(CANVAS).scroll_into_view_if_needed()
  p.wait_for_function("n=>window.__qa.live?.camera!==undefined&&window.__qa.draws['gt2-voxel-canvas']>n",arg=draws,timeout=90000)
 def metric(self,p):
  return p.evaluate('''()=>{const q=window.__qa,{scene,camera,renderer}=q.live,root=scene.getObjectByName('GT2 documented exterior plus explicitly inferred conceptual bench'),can=renderer.domElement,b=can.getBoundingClientRect(),V=camera.position.constructor,M=camera.matrixWorld.constructor;
   const o=n=>root.getObjectByName(n),project=v=>{const p=v.clone().project(camera);return [((p.x+1)/2)*b.width,((1-p.y)/2)*b.height,p.z]};
   function points(obj){const a=[];obj.traverse(m=>{const v=m.geometry?.attributes?.position;if(!v||m.isInstancedMesh)return;for(let i=0;i<v.count;i++)a.push(new V(v.getX(i),v.getY(i),v.getZ(i)).applyMatrix4(m.matrixWorld))});return a}
   function bounds(obj){const p=points(obj),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const x of p)for(let k=0;k<3;k++){min[k]=Math.min(min[k],x.getComponent(k));max[k]=Math.max(max[k],x.getComponent(k))}const projected=p.map(project);return {uuid:obj.uuid,min,max,span:max.map((v,i)=>v-min[i]),visible:obj.visible,projected:{left:Math.min(...projected.map(x=>x[0])),right:Math.max(...projected.map(x=>x[0])),top:Math.min(...projected.map(x=>x[1])),bottom:Math.max(...projected.map(x=>x[1]))}}}
   const labels={};for(const n of ['Conceptual section label','Conceptual section label2','Teaching control heading','GT2_Place_legend','GT2_Begin_legend','GT2_Next_legend','GT2_Stop_legend','GT2_Release_legend','GT2_Recover_legend','Data view legend','Carrier ID label']){const x=bounds(o(n)).projected;labels[n]={...x,w:x.right-x.left,h:x.bottom-x.top,inFrame:x.left>=0&&x.right<=b.width&&x.top>=0&&x.bottom<=b.height}}
   const particle=o('Computed occupied lattice cells'),stage=o('Concept_Moving_Stage'),carrier=o('Virtual_Inert_Carrier'),m=new M(),rows=[],nonphysical=[];root.traverse(x=>{if(x.userData.nonphysicalDataOverlay===true)nonphysical.push({name:x.name,type:x.type,uuid:x.uuid,visible:x.visible,vertexCount:x.geometry?.attributes?.position?.count??null})});for(const i of [0,Math.max(0,particle.count-1)])if(particle.count){particle.getMatrixAt(i,m);rows.push({i,matrix:m.toArray()})}
   return q.safe({root:root.uuid,actualCanvas:can===document.getElementById('gt2-voxel-canvas'),sameContext:renderer.getContext()===q.contexts[can.id],scene:scene.uuid,camera:camera.uuid,position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),world:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),fov:camera.fov,viewport:{w:b.width,h:b.height,bitmap:[can.width,can.height],dpr:devicePixelRatio},documentRect:{x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height},cabinet:bounds(o('Cabinet')),fixture:bounds(o('Concept_Optical_Bench')),data:bounds(o('Enlarged_Geometric_Data')),labels,nonphysical,stage:{uuid:stage.uuid,position:stage.position.toArray()},carrier:{uuid:carrier.uuid,position:carrier.position.toArray()},particles:{uuid:particle.uuid,count:particle.count,geometry:particle.geometry.parameters,rows,isInstancedMesh:particle.isInstancedMesh===true,nonphysicalMarker:particle.userData.nonphysicalDataOverlay===true},raw:q.raw(),nativeClearTail:q.clear[can.id]?.slice(-12)??[]});
  }''')
 def glyph_pixels(self,p,names,metric,shot,label):
  # Source texture and actual original label planes are inspected only in the
  # already isolated geometry case. No projection/scale/lighting modification.
  # Screenshot originates at Playwright's enclosing integer document rectangle.
  observed=p.evaluate('''names=>{const q=window.__qa,{scene,camera,renderer}=q.live,root=q.rayRoot,can=renderer.domElement,b=can.getBoundingClientRect(),V=camera.position.constructor,docX=b.left+scrollX,docY=b.top+scrollY,fx=docX-Math.floor(docX),fy=docY-Math.floor(docY),result={};
   const project=v=>{const p=v.project(camera);return [(p.x+1)*b.width/2+fx,(1-p.y)*b.height/2+fy]};
   const visible=h=>h.object.visible&&h.object.material?.visible!==false&&(!Array.isArray(h.object.material)||h.object.material.some(m=>m.visible!==false));
   const sw=Math.ceil(docX+b.width)-Math.floor(docX),sh=Math.ceil(docY+b.height)-Math.floor(docY);
   for(const name of names){const o=root.getObjectByName(name),tex=o.material.map.image,w=tex.width,h=tex.height,p=o.geometry.parameters,pix=tex.getContext('2d').getImageData(0,0,w,h).data;
    const val=(x,y)=>{const i=4*(y*w+x);return (pix[i]+pix[i+1]+pix[i+2])/3};let left=w,right=-1,top=h,bottom=-1;
    // Exclude the authored border, leaving only the original text pixels.
    for(let y=11;y<h-11;y++)for(let x=11;x<w-11;x++)if(val(x,y)>=175){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
    if(right<left||bottom<top){result[name]={error:'source glyph empty'};continue}
    const padding=[Math.max(14,Math.ceil(w*.04)),Math.max(12,Math.ceil(h*.12))];
    const paddedRaster=left>=padding[0]&&right<w-padding[0]&&top>=padding[1]&&bottom<h-padding[1];
    const uvProject=(x,y)=>project(new V((x/w-.5)*p.width,(.5-y/h)*p.height,0).applyMatrix4(o.matrixWorld)),quad=[[left,top],[right+1,top],[right+1,bottom+1],[left,bottom+1]].map(([x,y])=>uvProject(x,y));
    const xmin=Math.max(0,Math.floor(Math.min(...quad.map(x=>x[0])))),xmax=Math.min(sw-1,Math.ceil(Math.max(...quad.map(x=>x[0])))),ymin=Math.max(0,Math.floor(Math.min(...quad.map(x=>x[1])))),ymax=Math.min(sh-1,Math.ceil(Math.max(...quad.map(x=>x[1]))));
    const samples=[];for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){const r=new q.rayCtor();r.setFromCamera({x:2*(x+.5-fx)/b.width-1,y:1-2*(y+.5-fy)/b.height},camera);const ph=r.intersectObject(o,false)[0];if(!ph?.uv)continue;const tx=Math.max(0,Math.min(w-1,Math.floor(ph.uv.x*w))),ty=Math.max(0,Math.min(h-1,Math.floor((1-ph.uv.y)*h)));if(tx<left||tx>right||ty<top||ty>bottom)continue;
     const lv=val(tx,ty);if(lv<70||lv>=175){const nearest=r.intersectObject(root,true).find(visible);samples.push({x,y,tx,ty,expected:lv>=175?'glyph':'background',sourceLuma:lv,first:nearest?.object.name??null,same:nearest?.object===o})}}
    result[name]={sourceGlyphBounds:[left,top,right,bottom],sourceTexture:[w,h],sourcePadding:padding,paddedRaster,quad,samples};
   }return q.safe({labels:result,documentRect:{x:docX,y:docY,w:b.width,h:b.height},imageSize:[sw,sh],dpr:devicePixelRatio,raw:q.raw(),camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()})}''',names)
  self.save('glyph-'+label+'-source-before-mapping.json',observed)
  assert observed['dpr']==1 and observed['imageSize']==shot['size'] and observed['documentRect']==metric['documentRect'] and observed['camera']==metric['world'] and observed['projection']==metric['projection'] and observed['raw']==metric['raw']
  im=Image.open(self.out/shot['path']).convert('RGB');measurements={}
  for n in names:
   g=observed['labels'][n];samples=g.get('samples',[]);fg=[];bg=[];bright=[]
   for sample in samples:
    rgb=list(im.getpixel((sample['x'],sample['y'])));sample['actualRGB']=rgb;lum=sum(rgb)/3
    if sample['same']:
     if sample['expected']=='glyph':
      fg.append(lum)
      if lum>=115:bright.append((sample['x'],sample['y']))
     else:bg.append(lum)
   median=lambda x:sorted(x)[len(x)//2] if x else None
   box=None if not bright else [min(x for x,y in bright),min(y for x,y in bright),max(x for x,y in bright),max(y for x,y in bright)]
   measurements[n]={'visibleSourceGlyphSamples':len(fg),'visibleSourceBackgroundSamples':len(bg),'actualBrightGlyphSamples':len(bright),'actualGlyphPixelBounds':box,'actualGlyphPixelHeight':0 if box is None else box[3]-box[1]+1,'foregroundMedianLuma':median(fg),'backgroundMedianLuma':median(bg),'medianContrast':None if not fg or not bg else median(fg)-median(bg)}
  receipt={'image':shot,'nativeSourceObservation':observed,'actualMeasurements':measurements,'qualification':'Native source texture glyph positions, actual full-scene nearest label, actual screenshot RGB pixel bounds; not OCR or physical typography.'}
  self.save('glyph-'+label+'-preassert.json',receipt)
  for n,m in measurements.items():
   assert observed['labels'][n]['paddedRaster'] is True and m['actualBrightGlyphSamples']>=8 and m['actualGlyphPixelHeight']>=8 and m['visibleSourceBackgroundSamples']>=8 and m['actualBrightGlyphSamples']*2>=m['visibleSourceGlyphSamples'] and m['medianContrast'] is not None and m['medianContrast']>=35,(n,m)
  return receipt
 def static_click(self,p):
  self.view(p,'cabinet');pos=p.evaluate('''()=>{const q=window.__qa,{scene,camera,renderer}=q.live,o=scene.getObjectByName('Closed_right_upper_hood'),b=renderer.domElement.getBoundingClientRect(),v=o.getWorldPosition(new camera.position.constructor()).project(camera);return {x:Math.fround(b.left+(v.x+1)*b.width/2),y:Math.fround(b.top+(1-v.y)*b.height/2)}}''')
  before=self.raw(p);p.mouse.click(pos['x'],pos['y']);p.wait_for_function("()=>window.__qa.actualRays?.length>0");a=self.audit(p);r=a['rays'][-1]
  assert a['raw']==before and 'Cabinet' in r['ancestry'] and not str(r['mapped']).startswith('GT2_') and r['isMesh'] and not r['nonphysicalMarker'] and r['lineThreshold']==r['pointThreshold']==1
  assert any(e['type']=='pointerup' and e['isTrusted'] and e['id']=='gt2-voxel-canvas' for e in a['events']);self.group('actual-native-static-source-refusal',position=pos,sourceHit=r,audit=a)
 def ray(self,p,name,action):
  self.view(p,'fixture');plan=p.evaluate('''name=>{const q=window.__qa,{camera,renderer}=q.live,root=q.rayRoot,can=renderer.domElement,b=can.getBoundingClientRect(),o=root.getObjectByName(name+'_legend'),v=o.getWorldPosition(new camera.position.constructor()).project(camera),cx=b.left+(v.x+1)*b.width/2,cy=b.top+(1-v.y)*b.height/2;
   const test=(x,y)=>{const ray=new q.rayCtor();ray.setFromCamera({x:2*(x-b.left)/b.width-1,y:1-2*(y-b.top)/b.height},camera);const h=ray.intersectObject(root,true).find(h=>h.object.visible&&h.object.material?.visible!==false&&(!Array.isArray(h.object.material)||h.object.material.some(m=>m.visible!==false)));const ancestry=[];for(let obj=h?.object;obj;obj=obj.parent)ancestry.push(obj.name);return {x,y,own:document.elementFromPoint(x,y)===can,hit:h?.object.name??null,mapped:(h?.object.userData.actionSurface??h?.object)?.name??null,distance:h?.distance??null,type:h?.object.type??null,isMesh:h?.object.isMesh===true,nonphysicalMarker:h?.object.userData.nonphysicalDataOverlay===true,ancestry}};
   const probeRay=new q.rayCtor();probeRay.setFromCamera({x:2*(Math.fround(cx)-b.left)/b.width-1,y:1-2*(Math.fround(cy)-b.top)/b.height},camera);
   const nonphysical=[];root.traverse(x=>{if(x.userData.nonphysicalDataOverlay===true){const intersections=[];x.raycast(probeRay,intersections);nonphysical.push({name:x.name,type:x.type,uuid:x.uuid,visible:x.visible,vertexCount:x.geometry?.attributes?.position?.count??null,actualIntersections:intersections.length})}});
   const evidence={nonphysical,lineThreshold:probeRay.params.Line.threshold,pointThreshold:probeRay.params.Points.threshold};
   const offsets=[];for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++)offsets.push([dx,dy]);offsets.sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2);
   for(const [dx,dy] of offsets){const x=Math.fround(cx+dx),y=Math.fround(cy+dy),samples=[];for(const ox of [-.6,0,.6])for(const oy of [-.6,0,.6])samples.push(test(Math.fround(x+ox),Math.fround(y+oy)));if(samples.every(s=>s.own&&s.mapped===name&&s.isMesh&&!s.nonphysicalMarker))return{x,y,dx,dy,samples,...evidence}}
   return{failed:true,cx,cy,center:test(Math.fround(cx),Math.fround(cy)),...evidence};
  }''',name)
  before=self.raw(p);n=len(json.loads(before)['events']);old=len(self.audit(p)['rays']);self.save('ray-'+name+'-'+str(n)+'-plan.json',plan);assert not plan.get('failed'),plan
  assert plan['lineThreshold']==plan['pointThreshold']==1 and {x['name'] for x in plan['nonphysical']}=={'Computed lattice reference grid','Computed scan center lines','Exact input sample centers'} and len(plan['nonphysical'])==3 and all(x['actualIntersections']==0 and x['visible'] for x in plan['nonphysical'])
  assert {x['type'] for x in plan['nonphysical']}=={'GridHelper','LineSegments','Points'}
  p.mouse.click(plan['x'],plan['y']);p.wait_for_function("([n,a,r])=>window.__qa.actualRays.length>r&&JSON.parse(window.__qa.raw()).events[n]?.action===a",arg=[n,action,old],timeout=90000)
  a=self.audit(p);actual=a['rays'][-1];e=[x for x in a['events'] if x['type']=='pointerup' and x['id']=='gt2-voxel-canvas'][-1]
  assert actual['mapped']==name and actual['root']==self.metric(p)['root'] and e['isTrusted'] and actual['isMesh'] and not actual['nonphysicalMarker'] and actual['lineThreshold']==actual['pointThreshold']==1;self.record('native-ray-'+name,a['raw']);self.group('actual-native-'+name,planned=plan,actual=actual,event=e,audit=a);return a
 def visual(self):
  p=self.open(geometry=True);self.ready(p);p.wait_for_function("()=>window.__qa.live?.renderer!==undefined",timeout=90000);self.static_click(p);self.choose(p,'scaffold')
  start=self.metric(p);assert start['actualCanvas'] and start['sameContext'];assert all(abs(a-b)<=1e-7 for a,b in zip(start['cabinet']['span'],[.9,1.42,.9]));assert start['particles']['isInstancedMesh'] and not start['particles']['nonphysicalMarker'];assert len(start['nonphysical'])==3 and {x['name'] for x in start['nonphysical']}=={'Computed lattice reference grid','Computed scan center lines','Exact input sample centers'};self.group('source-proxy-envelope-actual-not-physical',metric=start)
  self.ray(p,'GT2_Place','mount');self.ready_action(p,'begin');mounted=self.metric(p)
  assert mounted['carrier']['uuid']==start['carrier']['uuid'] and mounted['stage']['uuid']==start['stage']['uuid'] and mounted['carrier']['position'][2]==mounted['stage']['position'][2]==-.085
  self.ray(p,'GT2_Begin','begin');self.ray(p,'GT2_Next','step');self.ray(p,'GT2_Stop','hold');self.ray(p,'GT2_Recover','recover');self.ready_action(p,'mount')
  self.ray(p,'GT2_Place','mount');self.ready_action(p,'begin');self.ray(p,'GT2_Begin','begin')
  for _ in self.seeds['scaffold']['layers']:self.act(p,'step')
  self.ready_action(p,'eject');complete=self.metric(p);assert complete['particles']['count']==self.seeds['scaffold']['metrics']['cells'];assert complete['carrier']['uuid']==start['carrier']['uuid'];assert complete['particles']['geometry']['width']==.0049;actualInstances=[{'i':v['i'],'translation':v['matrix'][12:15]} for v in complete['particles']['rows']];assert actualInstances==self.seeds['scaffold']['sampleInstances'];self.group('actual-native-stage-data-geometry',start=start,mounted=mounted,complete=complete)
  views=['whole','cabinet','fixture','geometry'];matched={};backdrops={}
  for theme in ['light','dark']:
   if p.evaluate("document.documentElement.dataset.theme")!=theme:self.theme(p)
   for name in views:
    self.view(p,name);m=self.metric(p);img=self.shot(p,theme+'-'+name,CANVAS);m2=self.metric(p);backdrop=self.backdrop(p,img);self.save('metric-'+theme+'-'+name+'-preassert.json',{'before':m,'after':m2,'image':img,'backdrop':backdrop})
    assert m['root']==m2['root']==start['root'] and m['world']==m2['world'] and m['projection']==m2['projection'] and m['raw']==m2['raw'] and m['documentRect']==m2['documentRect'] and 'rawMalformed' not in m and 'rawMalformed' not in m2
    if name=='fixture':
     required=['Conceptual section label','Conceptual section label2','Teaching control heading']+[x+'_legend' for x in ['GT2_Place','GT2_Begin','GT2_Next','GT2_Stop','GT2_Release','GT2_Recover']]
     assert all(m['labels'][n]['inFrame'] and m['labels'][n]['h']>=8 for n in required),m['labels']
     for i,a in enumerate(required):
      A=m['labels'][a]
      for b in required[i+1:]:
       B=m['labels'][b];assert min(A['right'],B['right'])<=max(A['left'],B['left']) or min(A['bottom'],B['bottom'])<=max(A['top'],B['top']),(a,b,A,B)
     self.group('native-glyph-pixels-'+theme+'-fixture',receipt=self.glyph_pixels(p,required,m2,img,theme+'-fixture'))
    if name=='geometry':
     assert m['labels']['Data view legend']['inFrame'] and m['labels']['Data view legend']['h']>=8
     self.group('native-glyph-pixels-'+theme+'-geometry',receipt=self.glyph_pixels(p,['Data view legend'],m2,img,theme+'-geometry'))
    if name in ['whole','cabinet']:
     b=m['cabinet']['projected'];assert b['left']>=0 and b['top']>=0 and b['right']<=m['viewport']['w'] and b['bottom']<=m['viewport']['h'],b
    if name=='whole':
     for key in ['fixture','data']:
      b=m[key]['projected'];assert b['left']>=0 and b['top']>=0 and b['right']<=m['viewport']['w'] and b['bottom']<=m['viewport']['h'],(key,b)
    if theme=='light':matched[name]=m;backdrops[name]=backdrop
    else:
     a=matched[name];assert a['world']==m['world'] and a['projection']==m['projection'] and a['viewport']==m['viewport'] and a['cabinet']==m['cabinet'];assert backdrops[name]['css']!=backdrop['css']
     if name=='whole':self.backdrop_compare(backdrops[name],backdrop)
    self.group('native-fixed-perspective-'+theme+'-'+name,metric=m,image=img,backdrop=backdrop,qualification='Actual fixed native perspective, authored proxy metres; no fit, no orthographic or physical accuracy claim. CDP read-only pauses for geometry only.')
  self.ray(p,'GT2_Release','eject');self.ready_action(p,'mount');p.wait_for_function("()=>{const s=window.__qa.live.scene;return s.getObjectByName('Virtual_Inert_Carrier').position.z===.2&&s.getObjectByName('Concept_Moving_Stage').position.z===.2}",timeout=90000);a=self.metric(p);assert a['carrier']['uuid']==start['carrier']['uuid'] and a['carrier']['position'][2]==a['stage']['position'][2]==.2
  assert all(x['error'] is None for x in self.pauses);self.group('native-same-carrier-return',metric=a);self.close(p,'visual')
 def finish(self,case,ok,error=None):
  for p,pid in self.pages:
   if not p.is_closed():
    try:self.save(pid+'-partial.json',self.audit(p));p.screenshot(path=str(self.out/(pid+'-partial.png')),timeout=10000)
    except Exception as e:self.save(pid+'-partial-error.json',str(e))
  self.save('requests.json',self.requests);self.save('responses.json',self.responses);self.save('console.json',self.console);self.save('page-errors.json',self.errors);self.save('groups.json',self.groups);self.save('raws.json',self.raws);self.save('images.json',self.shots)
  levels=dict(collections.Counter(x['type'] for x in self.console))
  self.save('console-classification.json',{'nativeLevels':levels,'records':self.console,'pageErrors':self.errors,'scope':'Actual observed console; warnings/errors are retained, not asserted absent.'})
  self.save('result.json',{'consoleLevels':levels,'case':case,'verified':ok,'error':error,'groups':[g['group'] for g in self.groups],'requests':len(self.requests),'responses':len(self.responses),'raws':len(self.raws),'images':len(self.shots),'nativeSoftwareOnly':True})
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--case',choices=CASES,required=True);ap.add_argument('--dist',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--seeds',type=pathlib.Path,required=True);ap.add_argument('--locate',type=pathlib.Path,required=True);ap.add_argument('--chrome',required=True);ap.add_argument('--revision',required=True);a=ap.parse_args();dist=a.dist.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
 handler=lambda *args,**kw:Handler(*args,directory=str(dist),**kw)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright() as pw:
  flags=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'];browser=pw.chromium.launch(executable_path=a.chrome,headless=False,args=flags)
  q=QA(browser,base,out,json.loads(a.seeds.read_text()),dist,json.loads(a.locate.read_text()));q.case=a.case;ok=False;error=None
  try:
   cdp=browser.new_browser_cdp_session();q.save('browser.json',{'revision':a.revision,'actualVersion':cdp.send('Browser.getVersion'),'gpu':cdp.send('SystemInfo.getInfo'),'flags':flags,'scope':'actual headful software renderer, not physical headset or GT2'})
   for path in [ROUTE,DONOR,VIEWER,q.locator['path'],'/technical-publication.json','/viewer-theme-coverage.json','/equipment/06-01/ruler.mjs','/equipment/06-01/voxel.mjs','/equipment/06-01/reference-elevation.svg','/equipment/06-01/vr-station.json','/simulations/crystal-palace/working-models/06-01.glb.gz']:
    r=q.http(path);f=dist/path.lstrip('/');f=f/'index.html' if f.is_dir() else f;assert r['status']==200 and r['sha256']==SHA(f.read_bytes());q.group('actual-standard-http-'+path,receipt=r)
   assert q.http(DONOR)['sha256']==DONOR_SHA and q.http(VIEWER)['sha256']==VIEWER_SHA
   getattr(q,a.case)()
   assert q.raws and not q.errors and all(x.get('status',200)<400 and 'failure' not in x and 'bodyError' not in x for x in q.responses)
   localReq=[x for x in q.requests if x['url'].startswith(base+'/')];localRes=[x for x in q.responses if x['url'].startswith(base+'/')]
   localNeed=collections.Counter((x['requestID'],x['page'],x['url']) for x in localReq);localReceived=collections.Counter((x['requestID'],x['page'],x['url']) for x in localRes)
   q.save('local-http-status-preassert.json',{'base':base,'requests':localReq,'responses':localRes})
   assert localNeed==localReceived and len(localReq)==len(localRes)==len(localNeed) and all(x['requestID'] is not None for x in localRes)
   assert all(x.get('status')==200 and 'failure' not in x and 'bodyError' not in x for x in localRes)
   # Actual browser-served standard route and compiled/source viewer bytes,
   # not merely a separate HTTP lookup or raw public fallback.
   for path in [ROUTE,VIEWER,q.locator['path']]:assert any(r.get('url')==base+path and r.get('sameDist') is True for r in q.responses),path
   mismatches=[r for r in q.responses if 'sameDist' in r and not r['sameDist']]
   assert all(a.case=='integrity' and r.get('url')==base+DONOR and r.get('bytes')==36676 for r in mismatches),mismatches
   assert all(x['url'].startswith(base) for x in q.requests if x['url'].startswith('http'))
   ok=True
  except Exception as e:error=traceback.format_exc();print(error,flush=True)
  finally:q.finish(a.case,ok,error);browser.close();server.shutdown()
 if not ok:raise SystemExit(1)
if __name__=='__main__':main()
