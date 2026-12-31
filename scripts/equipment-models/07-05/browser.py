import os,inspect,argparse,base64,hashlib,http.server,io,json,math,pathlib,threading,traceback,urllib.parse,urllib.request,subprocess,re,time
from playwright.sync_api import sync_playwright
from PIL import Image
FOCUS_IGNORED=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
ROOT='/equipment-prototypes/07-05/current/';LEGACY='/simulations/equipment/07-05/simulator/';KEY='bts.07-05.independent-mask-review-journal.v1'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
PEER=b'<!doctype html><meta charset="utf-8"><title>Incucyte S3 QA peer only</title><p>Independent native storage peer.</p>\n'
SHA=lambda b:hashlib.sha256(b).hexdigest()
def lossless(p,expression):
 # The browser's JSON.stringify escapes isolated UTF-16 surrogates before the Playwright bridge.
 return json.loads(p.evaluate('async()=>JSON.stringify(await ('+expression+'))'))
class Handler(http.server.SimpleHTTPRequestHandler):
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
 def do_GET(self):
  p=urllib.parse.urlsplit(self.path).path
  if p=='/qa-peer.html' or p==self.server.poison:
   if p=='/qa-peer.html':b=PEER;ty='text/html; charset=utf-8'
   else:
    original=(pathlib.Path(self.directory)/p.lstrip('/')).read_bytes();b=bytes([original[0]^1])+original[1:];ty='text/javascript; charset=utf-8'
    self.server.poison_receipts.append({'path':p,'rawBytes':len(original),'rawSha256':SHA(original),'servedBytes':len(b),'servedSha256':SHA(b)})
   self.send_response(200);self.send_header('Content-Type',ty);self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  return super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.seeds=json.load(open(a.seeds));self.pins=json.load(open(a.pins));self.role_manifest=json.load(open(pathlib.Path(__file__).with_name('roles.json')))
  self.pages=[];self.contexts=[];self.snapshots=[];self.raws=[];self.images=[];self.rays=[];self.roles=[];self.overviews=[];self.actions=[];self.downloads=[];self.files=[];self.errors=[];self.focus_controls=None;self.file_bounds=[];self.chooser_cancel=None;self.plot_diagnostics=[]
 def need(self,q,m):
  if not q:raise AssertionError(m)
 def raw(self,k):return self.seeds[k]['raw']
 def wait(self,p,e,t=30000):p.wait_for_function(e,timeout=t)
 def context(self,width=1440,height=1000,touch=False):
  c=self.b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True,has_touch=touch,color_scheme='light');self.contexts.append(c);return c
 def page(self,c,label,route=ROOT,seed=None,seedEnabled=True,deny=False,aba=False):
  p=c.new_page();p.add_init_script('('+self.runtime+')('+json.dumps({'key':KEY,'seed':seed,'seedEnabled':seedEnabled,'denied':deny,'aba':aba,'focusEvidence':self.a.case=='focus','viewportEvidence':self.a.case=='viewport'})+')')
  s=c.new_cdp_session(p);n={'id':len(self.pages),'label':label,'origin':self.origin,'requests':{},'responses':{},'bodies':{},'scripts':[],'live':{},'documents':[],'pagehide':[],'failures':[],'finished':{},'redirects':[],'serverBodies':{}}
  self.pages.append((p,s,n));s.send('Page.enable');s.send('Network.enable',{'maxTotalBufferSize':64000000,'maxResourceBufferSize':12000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  s.on('Runtime.executionContextCreated',lambda e:n['live'].update({e['context']['id']:e['context']}));s.on('Runtime.executionContextDestroyed',lambda e:n['live'].pop(e['executionContextId'],None));s.on('Runtime.executionContextsCleared',lambda e:n['live'].clear());s.send('Runtime.enable');s.send('Debugger.enable')
  def request(e):
   if 'redirectResponse'in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]={'url':e['request']['url'],'method':e['request']['method'],'loader':e.get('loaderId'),'frame':e.get('frameId'),'type':e.get('type'),'initiator':e.get('initiator'),'documentURL':e.get('documentURL')}
  s.on('Network.requestWillBeSent',request)
  s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:{'url':e['response']['url'],'status':e['response']['status'],'loader':e.get('loaderId'),'frame':e.get('frameId'),'type':e.get('type')}}))
  s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:{'encodedDataLength':e['encodedDataLength'],'timestamp':e['timestamp']}}));s.on('Network.loadingFailed',lambda e:n['failures'].append(e));s.on('Debugger.scriptParsed',lambda e:n['scripts'].append({k:e.get(k) for k in ['scriptId','url','isModule','executionContextId','executionContextAuxData','hash']}))
  p.on('pageerror',lambda e:self.errors.append(str(e)));p.on('console',lambda e:n['pagehide'].append(json.loads(e.text.removeprefix('S3MASK-QA-PAGEHIDE '))) if e.text.startswith('S3MASK-QA-PAGEHIDE ') else None)
  p.goto(self.origin+route,wait_until='load',timeout=45000);return p
 def info(self,p):return next((s,n) for x,s,n in self.pages if x is p)
 def frame(self,p):return self.info(p)[0].send('Page.getFrameTree')['frameTree']['frame']
 def snap(self,p,name,model=True):
  n=self.info(p)[1];f=self.frame(p);q=lossless(p,'__s3maskqa.snap()');q.update({'name':name,'page':n['id'],'loader':f['loaderId'],'frame':f['id']});self.snapshots.append(q)
  if model:self.raws.append({k:q[k] for k in ['name','page','loader','raw']})
  return q
 def network_settled(self,p,f):
  # Keep the native document live until its exact HTTP requests have finished.
  # A quiet interval alone does not prove the required lazy image was requested.
  n=self.info(p)[1];deadline=time.monotonic()+20;previous=None;stable_since=None
  icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
  while time.monotonic()<deadline:
   now=self.frame(p);self.need((now['id'],now['loaderId'],now['url'])==(f['id'],f['loaderId'],f['url']),'native document changed during HTTP settlement')
   ids=[i for i,v in n['requests'].items()if (v['loader'],v['frame'])==(f['loaderId'],f['id'])]
   all_ids=list(dict.fromkeys(ids+[i for i,r in n['requests'].items()if urllib.parse.urlsplit(r['url']).path in icons]))
   http=[i for i in all_ids if urllib.parse.urlsplit(n['requests'][i]['url']).scheme in ('http','https')]
   failed={x['requestId']for x in n['failures']}
   self.need(not failed.intersection(http),'actual current native HTTP request failed')
   done=all(i in n['responses'] and i in n['finished'] for i in http)
   identity=(tuple(ids),tuple(http))
   if done and identity==previous:
    if stable_since is None:stable_since=time.monotonic()
    elif time.monotonic()-stable_since>=.18:return ids,http
   else:stable_since=time.monotonic()if done else None
   previous=identity;p.wait_for_timeout(60)
  raise AssertionError('current native HTTP request roster did not finish and settle')
 def reference(self,p):
  # The storage-denied and poisoned source must still admit the documentary
  # image through its real lazy HTML owner, never a QA fetch or borrowed bytes.
  c='/equipment/07-05/front-reference.webp';selector='img[src="'+c+'"]';l=p.locator(selector)
  self.need(l.count()==1,'exact current native lazy reference image owner');h=l.element_handle();self.need(h is not None,'actual current native image element')
  owner="""e=>({tag:e.tagName,connected:e.isConnected,owner:e.ownerDocument===document,unique:document.querySelectorAll('img[src="/equipment/07-05/front-reference.webp"]').length===1&&document.querySelector('img[src="/equipment/07-05/front-reference.webp"]')===e,src:e.getAttribute('src'),resolved:e.src,currentSrc:e.currentSrc,loading:e.getAttribute('loading'),alt:e.getAttribute('alt'),width:e.getAttribute('width'),height:e.getAttribute('height'),parent:e.parentElement?.tagName,caption:e.parentElement?.querySelector('figcaption')?.textContent,complete:e.complete,natural:[e.naturalWidth,e.naturalHeight],visible:getComputedStyle(e).visibility==='visible',rect:[e.getBoundingClientRect().left,e.getBoundingClientRect().top,e.getBoundingClientRect().right,e.getBoundingClientRect().bottom],viewport:[innerWidth,innerHeight]})"""
  f=self.frame(p);before=lossless(p,'__s3maskqa.snap()');first=h.evaluate(owner)
  l.scroll_into_view_if_needed()
  self.wait(p,"""()=>{const e=document.querySelector('img[src="/equipment/07-05/front-reference.webp"]');return e?.isConnected&&e.ownerDocument===document&&e.complete&&e.naturalWidth===596&&e.naturalHeight===410&&e.currentSrc===e.src}""")
  after_owner=h.evaluate(owner);timings=h.evaluate("""e=>performance.getEntriesByName(e.src,'resource').map(t=>({name:t.name,entryType:t.entryType,initiatorType:t.initiatorType,startTime:t.startTime,requestStart:t.requestStart,responseStart:t.responseStart,responseEnd:t.responseEnd,decodedBodySize:t.decodedBodySize,encodedBodySize:t.encodedBodySize,transferSize:t.transferSize}))""")
  after=lossless(p,'__s3maskqa.snap()');g=self.frame(p)
  self.need((f['id'],f['loaderId'],f['url'])==(g['id'],g['loaderId'],g['url']) and len(timings)==1,'exact live image resource timing and document')
  self.need(all(before[k]==after[k]for k in ('raw','rawUnits','writes','draws','phase','authority','hidden','dataHidden','actionDisabled','exportDisabled','importDisabled')),'native documentary image leaves held source unchanged')
  return {'frame':f['id'],'loader':f['loaderId'],'url':f['url'],'before':before,'after':after,'beforeOwner':first,'afterOwner':after_owner,'timing':timings[0]}
 def flush(self,p,reference=None):
  s,n=self.info(p);f=self.frame(p);ids,http=self.network_settled(p,f)
  previous=[z for z in n['documents']if z['frame']['loaderId']==f['loaderId']]
  def check_record():
   now_ids,now_http=self.network_settled(p,f)
   self.need(ids==now_ids and http==now_http and all(i in n['bodies'] and 'error'not in n['bodies'][i] for i in http),'exact stable live HTTP roster and all native response bodies')
   return {'ids':now_ids,'httpIds':[i for i in now_ids if i in now_http],'snapshot':lossless(p,'__s3maskqa.snap()')}
  if previous:
   self.need(len(previous)==1 and previous[0]['frame']['id']==f['id'] and previous[0]['frame']['url']==f['url'] and previous[0]['ids']==ids and reference is None,'exact repeated live document roster; no silent late native request')
   previous[0]['flushChecks'].append(check_record());return
  for i in http:
   if i in n['bodies'] or i not in n['responses']:continue
   r=n['responses'][i];u=urllib.parse.urlparse(r['url']);path=u.path+'index.html' if u.path.endswith('/') else u.path
   if not r['url'].startswith(self.origin+'/'):continue
   if path not in self.pins:
    if path=='/qa-peer.html':raw=PEER
    else:
     dest=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve()
     if not dest.is_relative_to(pathlib.Path(self.a.dist).resolve()) or not dest.is_file():continue
     raw=dest.read_bytes()
    n['serverBodies'][i]={'path':path,'bytes':len(raw),'sha256':SHA(raw),'bom':raw[:3].hex()}
   try:
    b=s.send('Network.getResponseBody',{'requestId':i});raw=base64.b64decode(b['body']) if b['base64Encoded'] else b['body'].encode('utf-8');n['bodies'][i]={'path':path,'bytes':len(raw),'sha256':SHA(raw),'representation':'base64-bytes' if b['base64Encoded'] else 'decoded-text'}
   except Exception as e:n['bodies'][i]={'path':path,'error':str(e)}
  p.evaluate('()=>__s3maskqa.blobSettled()');live=list(n['live'].values());liveids={x['id'] for x in live}
  for x in n['scripts']:
   if x['executionContextId'] in liveids and x['url'].startswith('blob:'+self.origin+'/') and 'bytes' not in x:
    try:b=s.send('Debugger.getScriptSource',{'scriptId':x['scriptId']})['scriptSource'].encode();x.update(bytes=len(b),sha256=SHA(b))
    except Exception as e:x['sourceError']=str(e)
  check=check_record()
  n['documents'].append({'frame':f,'ids':ids,'contexts':live,'evidence':lossless(p,'__s3maskqa.evidence()'),'legacyReady':p.locator('#s3-view').get_attribute('data-ready') if f['url']==self.origin+LEGACY else None,'reference':reference,'flushChecks':[check]})
 def reload(self,p):self.flush(p);p.reload(wait_until='load');self.ready(p)
 def ready(self,p,writer=True):
  own="&&__s3maskqa.snap().authority===true" if writer else "&&__s3maskqa.snap().authorityText==='Read-only virtual inspection'"
  self.wait(p,"()=>['ready','sealed'].includes(document.querySelector('#s3mask-custody')?.dataset.phase)&&!document.querySelector('#s3mask-model').hidden&&__s3maskqa.draws>0"+own);p.evaluate('()=>document.fonts.ready.then(()=>true)')
 def click(self,p,s):l=p.locator(s);self.need(l.is_enabled(),'disabled '+s);l.click()
 def pose(self,p,a,v):self.click(p,f'[data-s3mask-asset="{a}"]');self.click(p,f'[data-s3mask-view="{v}"]');p.locator('#s3mask-model').scroll_into_view_if_needed();p.wait_for_timeout(120)
 def theme(self,p,v):
  before=p.locator('html').get_attribute('data-theme') or 'light'
  if before!=v:self.click(p,'[data-theme-toggle]')
  self.wait(p,f"()=>document.documentElement.dataset.theme==={json.dumps(v)}");return before!=v
 def scene(self,p):return lossless(p,'__s3maskqa.scene()')
 def geometry(self,p):return lossless(p,'__s3maskqa.geometry()')
 def action(self,p,name,id,typ,payload=None,key=None):
  a=self.snap(p,name+':before');l=p.locator('#s3mask-'+id);self.need(l.is_enabled(),'disabled control '+id)
  if key is None:l.click()
  else:l.focus();l.press(key);l.press('Tab')
  self.wait(p,f'()=>__s3maskqa.snap().writes==={a["writes"]+1}');b=self.snap(p,name+':after');self.need(json.loads(b['raw'])['events'][-1]=={'action':typ,'value':payload},'exact source action '+name);self.actions.append({'name':name,'id':id,'type':typ,'payload':payload,'key':key,'before':a,'after':b});return b
 def photo(self,p,name,asset,view):
  l=p.locator('#s3mask-model');l.scroll_into_view_if_needed();p.wait_for_timeout(140);file=name+'.png';path=self.out/file
  f=self.frame(p);n=self.info(p)[1];a=self.snap(p,'image:'+name+':before');s=self.scene(p);g=self.geometry(p);self.need(s and s['asset']==asset,'native active source')
  l.screenshot(path=str(path),animations='disabled');im=Image.open(path).convert('RGB');b=self.snap(p,'image:'+name+':after');z=self.scene(p);afterGeometry=self.geometry(p);ff=self.frame(p)
  self.need(f['id']==ff['id'] and f['loaderId']==ff['loaderId'] and s==z and g==afterGeometry and a['raw']==b['raw'] and a['writes']==b['writes'] and a['authority']==b['authority'],'native model immutable screenshot bracket')
  samples=p.evaluate("""async ({w,h})=>{const b=document.getElementById('s3mask-model').getBoundingClientRect(),out=[];for(const y of [.08,.185,.29,.395,.5,.605,.71,.815,.92])for(const x of [.08,.185,.29,.395,.5,.605,.71,.815,.92]){const px=Math.round(x*(w-1)),py=Math.round(y*(h-1)),cx=b.left+(px+.5)/w*b.width,cy=b.top+(py+.5)/h*b.height;out.push({px,py,cx,cy,owner:document.elementFromPoint(cx,cy)?.id??null,hit:await __s3maskqa.hitAt(cx,cy)})}return out}""",{'w':im.width,'h':im.height})
  for q in samples:q['rgb']=list(im.getpixel((q['px'],q['py'])))
  self.need(im.width>100 and im.height>100 and len(im.getcolors(im.width*im.height) or [])>8,'native PNG empty')
  self.images.append({'name':name,'kind':'model','file':file,'bitmap':list(im.size),'sha256':SHA(path.read_bytes()),'asset':asset,'view':view,'theme':a['theme'],'scene':s,'geometry':g,'samples':samples,'snapshot':b,'before':a,'afterScene':z,'afterGeometry':afterGeometry,'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id']},'matte':p.evaluate("()=>({css:getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim(),shared:BTSViewer.color(),clear:__s3maskqa.clears.at(-1)})")})
 def switch_point(self,p,action='B'):
  return p.evaluate("""async value=>{const target={p:[.618+['A','B','U'].indexOf(value)*.106,.137,.1775],n:new RegExp('^(?:MARK_)?REVIEW_'+value+' / 0$')};const [x,y]=await __s3maskqa.project(target.p);for(const [dx,dy]of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){const a=x+dx,b=y+dy,h=await __s3maskqa.hitAt(a,b);if(h?.asset==='direct'&&target.n.test(h.name)&&document.elementFromPoint(a,b)?.id==='s3mask-model')return{x:a,y:b,hit:h}}return null}""",action)
 def ray(self,p,name,kind='mouse',action='B'):
  self.pose(p,'direct','detached');h=self.switch_point(p,action);self.need(h is not None,'source key native ray unavailable');s=self.scene(p);g=self.geometry(p);focus=p.evaluate("()=>({view:document.activeElement?.dataset?.s3maskView??null,tag:document.activeElement?.tagName??null})");self.need(name!='normal-source-A' or focus=={'view':'detached','tag':'BUTTON'},'actual focused detached view before mouse switch');a=self.snap(p,name+':before')
  if kind=='mouse':p.mouse.click(h['x'],h['y'])
  elif kind=='touch':p.touchscreen.tap(h['x'],h['y'])
  elif kind=='pen':
   q=self.info(p)[0];q.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':h['x'],'y':h['y'],'button':'left','buttons':1,'clickCount':1,'pointerType':'pen'});q.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':h['x'],'y':h['y'],'button':'left','buttons':0,'clickCount':1,'pointerType':'pen'})
  self.wait(p,f'()=>__s3maskqa.snap().writes==={a["writes"]+1}');p.wait_for_timeout(90);b=self.snap(p,name+':after');z=self.scene(p);afterG=self.geometry(p)
  self.rays.append({'name':name,'kind':kind,'focus':focus,'scene':s,'geometry':g,'before':a,**h,'after':b,'theme':a['theme'],'view':'detached','action':action,'afterScene':z,'afterGeometry':afterG,'afterHit':p.evaluate('([x,y])=>__s3maskqa.hitAt(x,y)',[h['x'],h['y']])})
 def file(self,p,name,data,defer=False,oversize=False):
  a=self.snap(p,'file:'+name+':before',model=p.evaluate('__s3maskqa.snap().phase')!='corrupt');path=self.out/name;path.write_bytes(data.encode() if isinstance(data,str) else data)
  if defer:p.evaluate('(n)=>__s3maskqa.gates[n]="arm"',name)
  with p.expect_file_chooser() as d:self.click(p,'#s3mask-file')
  fc=d.value;self.need(fc.element.evaluate("e=>e===document.getElementById('s3mask-file')&&e.ownerDocument===document&&e.isConnected"),'exact native chooser element')
  fc.set_files(str(path.resolve()))
  if defer:self.wait(p,f"()=>typeof __s3maskqa.gates[{json.dumps(name)}]?.resolve==='function'")
  elif not oversize:self.wait(p,f"()=>__s3maskqa.files.some(x=>x.name==={json.dumps(name)}&&x.delivered)")
  p.wait_for_timeout(80);b=self.snap(p,'file:'+name+':selected',model=p.evaluate('__s3maskqa.snap().phase')!='corrupt')
  self.files.append({'name':name,'path':str(path.resolve()),'bytes':len(path.read_bytes()),'sha256':SHA(path.read_bytes()),'mtimeMs':path.stat().st_mtime_ns//1000000,'before':a,'selected':b,'defer':defer,'oversize':oversize});return b
 def deliver(self,p,name,reject=False):
  a=self.snap(p,'deliver:'+name+':before');p.evaluate('([n,r])=>__s3maskqa.release(n,r)',[name,reject]);self.wait(p,f"()=>__s3maskqa.files.some(x=>x.name==={json.dumps(name)}&&x.delivered)");p.wait_for_timeout(150);b=self.snap(p,'deliver:'+name+':after');return a,b
 def affirm(self,p,name,expected,corrupt=False):
  self.wait(p,"()=>document.querySelector('#s3mask-consent').open");a=self.snap(p,name+':modal',model=not corrupt);self.click(p,'#s3mask-affirm');self.wait(p,"()=>!document.querySelector('#s3mask-consent').open");b=self.snap(p,name+':affirmed');self.need(b['raw']==expected and b['writes']==a['writes']+(a['raw']!=expected),'exact source consent');return a,b
 def download(self,p,s,name,suggested):
  a=self.snap(p,'download:'+name+':before',model=name!='forensic.utf16le')
  plot=None
  with p.expect_download() as d:self.click(p,s)
  self.need(d.value.suggested_filename==suggested,'exact native suggested filename');path=self.out/name;d.value.save_as(path);url=d.value.url;self.need(url.startswith('blob:'+self.origin+'/'),'exact native download event URL');self.wait(p,f"()=>__s3maskqa.blobs.some(x=>x.url==={json.dumps(url)}&&x.revoked!==null&&typeof x.sha256==='string')");b=self.snap(p,'download:'+name+':after',model=name!='forensic.utf16le');self.downloads.append({'file':name,'selector':s,'suggested':suggested,'url':url,'bytes':len(path.read_bytes()),'sha256':SHA(path.read_bytes()),'before':a,'after':b,'plot':plot});return path
 def normal(self):
  p=self.page(self.context(),'normal',LEGACY);self.wait(p,"()=>document.querySelector('#s3-view')?.dataset.ready==='true'");p.locator('img[src=\"/equipment/07-05/front-reference.webp\"]').scroll_into_view_if_needed();self.wait(p,"()=>{const q=document.querySelector('img[src=\"/equipment/07-05/front-reference.webp\"]');return q?.complete&&q.naturalWidth>0}");self.flush(p);p.locator('a[href="'+ROOT+'"]').first.click();p.wait_for_url(self.origin+ROOT);self.ready(p);self.snap(p,'normal-initial')
  self.pose(p,'direct','whole');self.photo(p,'normal-direct','direct','whole')
  for name,id,typ,payload,key in [('frame-6','frame','frame',6,'End'),('well-W4','well','well','W4','End'),('policy-withhold','policy','policy','withhold-W4','End')]:self.action(p,name,id,typ,payload,key)
  self.ray(p,'normal-source-A',action='A');self.ray(p,'normal-source-B',action='B');self.ray(p,'normal-source-U',action='U')
  for name,id,typ,payload,key in [('rewind','rewind','rewind',None,None),('advance','advance','advance',None,None),('seal','seal','seal',None,None)]:self.action(p,name,id,typ,payload,key)
  a=self.snap(p,'normal-final');self.need(a['raw']==self.raw('normal') and a['phase']=='sealed','canonical sealed normal record')
  self.pose(p,'history','whole');self.photo(p,'normal-history','history','whole')
  self.chart(p,'normal-projection','raster');self.chart(p,'normal-network','tile');self.chart(p,'normal-trace','trace')
  for sel,n,original in [('#s3mask-download','normal-journal.json','07-05-graphic-mask-journal.json'),('#s3mask-report','normal-report.json','07-05-independent-graphic-mask-diagnostic.json')]:self.download(p,sel,n,original)
  p.wait_for_timeout(1200);self.reload(p);self.snap(p,'normal-reload')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer');self.ready(p);self.ray(p,'mouse-switch',action='A');self.ray(p,'pen-switch','pen','B');self.ray(p,'touch-switch','touch','U')
  for name in ['synthetic','drag','right-pan','wheel','chord','unheld-mouse','unheld-pen']:
   self.pose(p,'direct','detached');h=self.switch_point(p);self.need(h is not None,'pointer source owner');x,y=h['x'],h['y'];a=self.snap(p,name+':before');s=self.scene(p);g=self.geometry(p)
   if name=='synthetic':p.evaluate("""([x,y])=>{const c=document.getElementById('s3mask-model');c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:99,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:x,clientY:y}));c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:99,pointerType:'mouse',isPrimary:true,button:0,buttons:0,clientX:x,clientY:y}));}""",[x,y])
   elif name=='drag':p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+36,y+14,steps=4);p.mouse.up()
   elif name=='right-pan':p.mouse.move(x,y);p.mouse.down(button='right');p.mouse.move(x+28,y+10,steps=4);p.mouse.up(button='right')
   elif name=='wheel':p.mouse.move(x,y);p.mouse.wheel(0,-100)
   elif name=='chord':p.mouse.move(x,y);p.mouse.down(button='left');p.mouse.down(button='right');p.mouse.up(button='right');p.mouse.up(button='left')
   elif name.startswith('unheld-'):
    q=self.info(p)[0];kind=name.split('-',1)[1]
    q.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':x,'y':y,'button':'left','buttons':1,'clickCount':1,'pointerType':kind})
    q.send('Input.dispatchMouseEvent',{'type':'mouseMoved','x':x+25,'y':y+7,'button':'none','buttons':0,'pointerType':kind})
    q.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':x+25,'y':y+7,'button':'left','buttons':0,'clickCount':1,'pointerType':kind})
   p.wait_for_timeout(120);b=self.snap(p,name+':after');z=self.scene(p);self.need(a['raw']==b['raw'] and a['writes']==b['writes'],'pointer must not commit '+name)
   self.actions.append({'name':name,'kind':'pointer-inert','before':a,'after':b,'beforeScene':s,'afterScene':z,'geometry':g,'point':[x,y],'hit':h['hit']})
  self.pose(p,'history','front');self.photo(p,'pointer-history','history','front')
 def focus(self):
  c=self.context(touch=True);p=self.page(c,'focus');self.ready(p);peer=self.page(c,'focus-peer','/qa-peer.html',seedEnabled=False);browser_session=self.b.new_browser_cdp_session()
  # The focus-only isolated, wheel-authenticated Playwright driver never
  # enables focus emulation on its owning main-frame CDP session. A false
  # command on the independent QA session alone cannot release that handle.
  import playwright
  from playwright._impl._driver import compute_driver_executable
  from playwright._repo_version import version
  driverRoot=pathlib.Path(os.environ['S3MASK_FOCUS_DRIVER_ROOT']).resolve();package=pathlib.Path(inspect.getfile(playwright)).resolve().parent
  node,cli=map(lambda x:pathlib.Path(x).resolve(),compute_driver_executable());compiled=package/'driver/package/lib/server/chromium/crPage.js'
  self.need(version=='1.57.0' and package==driverRoot/'playwright' and node==package/'driver/node' and cli==package/'driver/package/cli.js' and (len(compiled.read_bytes()),SHA(compiled.read_bytes()))==(46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'),'actual Python library and driver CLI resolve to exact focus-only patched package')
  driver={'version':version,'root':str(driverRoot),'package':str(package),'node':str(node),'cli':str(cli),'compiledBytes':46642,'compiledSHA256':SHA(compiled.read_bytes())}
  # Neither visibility nor focus is set to an artificial state. Independent
  # auxiliary session explicitly keeps its own focus emulation disabled.
  target={}
  for name,page in [('source',p),('peer',peer)]:
   session,_=self.info(page);disabled=session.send('Emulation.setFocusEmulationEnabled',{'enabled':False})
   info=session.send('Target.getTargetInfo')['targetInfo'];wid=browser_session.send('Browser.getWindowForTarget',{'targetId':info['targetId']})
   target[name]={'targetId':info['targetId'],'type':info['type'],'url':info['url'],'browserContextId':info.get('browserContextId'),'windowId':wid['windowId'],'frameId':self.frame(page)['id'],'focusCommand':'Emulation.setFocusEmulationEnabled','focusParams':{'enabled':False},'focusResult':disabled}
  self.need(target['source']['targetId']!=target['peer']['targetId'] and target['source']['type']==target['peer']['type']=='page' and target['source']['browserContextId'] and target['source']['browserContextId']==target['peer']['browserContextId'] and target['source']['windowId']==target['peer']['windowId'],'exact two native page targets in same browser context and window')
  argv=browser_session.send('Browser.getBrowserCommandLine')['arguments'];actual_disabled=[x for x in FOCUS_IGNORED if x in argv];self.need(not actual_disabled,'native focus browser must not carry Playwright backgrounding suppressors')
  self.focus_controls={'targets':target,'ignored':FOCUS_IGNORED,'presentBackgroundSuppressors':actual_disabled,'activations':[],'x11':None,'driver':driver}
  x_window=None
  def xdo(*args):return subprocess.check_output(['xdotool',*args],text=True,timeout=15).strip()
  def activate(name,stage):
   nonlocal x_window
   page=p if name=='source'else peer;other=peer if name=='source'else p
   result=browser_session.send('Target.activateTarget',{'targetId':target[name]['targetId']})
   if stage=='initial':
    title=page.title();found=xdo('search','--onlyvisible','--name',re.escape(title)).splitlines();self.need(len(found)==1 and found[0].isdigit(),'unique visible native Chrome window for actual source title');x_window=found[0];native_title=xdo('getwindowname',x_window);self.need(native_title.startswith(title),'exact native X11 source window title');xdo('windowfocus','--sync',x_window);focused=xdo('getwindowfocus');self.need(focused==x_window,'actual source native X11 window input focus');self.focus_controls['x11']={'windowId':int(x_window),'sourceTitle':title,'nativeTitle':native_title,'focusedWindow':int(focused),'command':'xdotool windowfocus --sync'}
   # Hidden documents suspend requestAnimationFrame; use native timer polling.
   page.wait_for_function("()=>document.hasFocus()&&document.visibilityState==='visible'&&!document.hidden",polling=100,timeout=30000)
   other.wait_for_function("()=>!document.hasFocus()&&document.visibilityState==='hidden'&&document.hidden",polling=100,timeout=30000)
   witness=lambda z:lossless(z,"({focused:document.hasFocus(),visibility:document.visibilityState,documentHidden:document.hidden,ordinal:__s3maskqa.snap().ordinal})")
   title=page.title();native_title=xdo('getwindowname',x_window);focused=xdo('getwindowfocus');self.need(focused==x_window and native_title.startswith(title),'actual Chrome native tab title/input focus after Target.activateTarget');self.focus_controls['activations'].append({'stage':stage,'target':name,'targetId':target[name]['targetId'],'command':'Target.activateTarget','result':result,'source':witness(p),'peer':witness(peer),'x11':{'windowId':int(x_window),'focusedWindow':int(focused),'tabTitle':title,'nativeTitle':native_title}})
  activate('source','initial')
  def native(kind,phase,x,y):
   d=self.info(p)[0]
   if kind=='touch':d.send('Input.dispatchTouchEvent',{'type':'touchStart' if phase=='down' else 'touchEnd','touchPoints':[{'x':x,'y':y,'id':7}] if phase=='down' else []})
   else:d.send('Input.dispatchMouseEvent',{'type':'mousePressed' if phase=='down' else 'mouseReleased','x':x,'y':y,'button':'left','buttons':1 if phase=='down' else 0,'clickCount':1,'pointerType':kind})
  for kind in ['mouse','pen','touch']:
   activate('source',kind+'-armed');self.pose(p,'direct','detached');h=self.switch_point(p);self.need(h is not None,'native focus scenario exact original panel')
   x,y=h['x'],h['y'];a=self.snap(p,'focus-'+kind+':before');scene=self.scene(p);g=self.geometry(p)
   native(kind,'down',x,y);self.wait(p,f"()=>__s3maskqa.events.some(e=>e.ordinal>{a['ordinal']}&&e.type==='pointerdown'&&e.trusted&&e.id==='s3mask-model'&&e.pointerType==={json.dumps(kind)})")
   activate('peer',kind+'-departed')
   p.wait_for_function(f"()=>__s3maskqa.events.some(e=>e.ordinal>{a['ordinal']}&&e.type==='blur'&&e.trusted&&e.targetWindow) && __s3maskqa.events.some(e=>e.ordinal>{a['ordinal']}&&e.type==='visibilitychange'&&e.trusted&&e.targetDocument&&e.visibility==='hidden'&&e.documentHidden===true)",polling=100,timeout=30000)
   mid=self.snap(p,'focus-'+kind+':departed');activate('source',kind+'-returned');native(kind,'up',x,y);p.wait_for_timeout(140);z=self.snap(p,'focus-'+kind+':after');after=self.scene(p)
   self.need(a['raw']==z['raw'] and a['writes']==z['writes'],'actual native focus departure cannot append')
   self.actions.append({'name':'focus-'+kind,'kind':'focus-departure','pointerType':kind,'before':a,'departed':mid,'after':z,'beforeScene':scene,'afterScene':after,'geometry':g,'point':[x,y],'hit':h['hit']})
   # An uninterrupted typed native click and modeled untrusted blur remain
   # separately necessary, so a source that disables all pointer input fails.
   self.pose(p,'direct','detached');h=self.switch_point(p);x,y=h['x'],h['y'];a=self.snap(p,'synthetic-blur-'+kind+':before');scene=self.scene(p);g=self.geometry(p)
   native(kind,'down',x,y);p.evaluate("()=>window.dispatchEvent(new Event('blur'))");native(kind,'up',x,y);self.wait(p,f"()=>__s3maskqa.snap().writes==={a['writes']+1}");z=self.snap(p,'synthetic-blur-'+kind+':after');self.actions.append({'name':'synthetic-blur-'+kind,'kind':'synthetic-blur','pointerType':kind,'before':a,'after':z,'beforeScene':scene,'geometry':g,'point':[x,y],'hit':h['hit']})
 def authority(self):
  c=self.context();p=self.page(c,'owner',seed=self.raw('a'));self.ready(p);q=self.page(c,'reader',seedEnabled=False);self.ready(q,False);self.snap(p,'owner-before');self.snap(q,'reader-before');self.download(q,'#s3mask-download','reader-journal.json','07-05-graphic-mask-journal.json');self.download(q,'#s3mask-report','reader-report.json','07-05-independent-graphic-mask-diagnostic.json');self.snap(p,'owner-after-reader-export');q.evaluate('(v)=>__s3maskqa.externalWrite(v)',self.raw('b'));self.wait(p,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(p,'owner-withdrawn')
  self.theme(q,'dark');self.wait(q,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(q,'reader-withdrawn');self.reload(p);self.snap(p,'successor')
  c=self.context();p=self.page(c,'aba-owner',seed=self.raw('a'),aba=True);self.ready(p);q=self.page(c,'aba-reader',seedEnabled=False);self.ready(q,False);self.snap(p,'aba-owner-before');self.snap(q,'aba-peer-before');p.evaluate('(v)=>__s3maskqa.restoreRaw=v',self.raw('a'));q.evaluate('(v)=>__s3maskqa.externalWrite(v)',self.raw('b'));self.wait(p,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(p,'aba-owner-withdrawn');self.wait(q,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(q,'aba-peer-after')
 def consent(self):
  p=self.page(self.context(),'consent');self.ready(p);A,B=self.raw('a'),self.raw('b')
  self.file(p,'A.json',A,True);self.file(p,'B.json',B,True);self.deliver(p,'B.json');self.wait(p,"()=>document.querySelector('#s3mask-consent').open");self.deliver(p,'A.json');self.affirm(p,'B-wins',B)
  self.file(p,'A2.json',A,True);self.file(p,'B2.json',self.raw('visual'),True);self.deliver(p,'B2.json');self.wait(p,"()=>document.querySelector('#s3mask-consent').open");self.deliver(p,'A2.json',True);self.affirm(p,'B2-wins',self.raw('visual'))
  self.file(p,'cancel-stale.json',A,True);s,_=self.info(p);before=self.snap(p,'native-chooser-cancel:before');enable={'enabled':True,'cancel':True};disable={'enabled':False};enabled=s.send('Page.setInterceptFileChooserDialog',enable);self.click(p,'#s3mask-file');self.wait(p,f"()=>__s3maskqa.events.some(e=>e.id==='s3mask-file'&&e.type==='cancel'&&e.trusted&&e.ordinal>{before['ordinal']})");disabled=s.send('Page.setInterceptFileChooserDialog',disable);empty=lossless(p,"(()=>{const e=document.getElementById('s3mask-file');return{tag:e.tagName,id:e.id,connected:e.isConnected,files:[...e.files].map(f=>f.name),value:e.value,ordinal:__s3maskqa.snap().ordinal}})()");self.deliver(p,'cancel-stale.json');after=self.snap(p,'native-chooser-cancel:after');self.chooser_cancel={'before':before,'after':after,'method':'Page.setInterceptFileChooserDialog','enable':enable,'enableResult':enabled,'disable':disable,'disableResult':disabled,'emptyAfterHandler':empty}
  for name,data,oversize in [('bom.json',b'\xef\xbb\xbf'+A.encode(),False),('malformed.json',b'\xc3\x28',False),('noncanonical.json',A+' ',False),('oversize.json',b' '*262145,True)]:
   self.file(p,name,data,oversize=oversize);self.snap(p,'refused:'+name)
  self.file(p,'dialog-cancel.json',A);self.wait(p,"()=>document.querySelector('#s3mask-consent').open");a=self.snap(p,'dialog-cancel:modal');self.click(p,'#s3mask-cancel');self.snap(p,'dialog-cancel:after')
  self.file(p,'dialog-escape.json',A);self.wait(p,"()=>document.querySelector('#s3mask-consent').open");self.snap(p,'dialog-escape:modal');p.keyboard.press('Escape');self.wait(p,"()=>!document.querySelector('#s3mask-consent').open");self.snap(p,'dialog-escape:after')
  a=self.snap(p,'identical:before');self.file(p,'identical.json',self.raw('visual'));b=self.snap(p,'identical:after');self.need(not b['modal'] and a['raw']==b['raw'] and a['writes']==b['writes'],'identical canonical chooser no-op')
 def gl(self):
  c=self.context();p=self.page(c,'gl',seed=self.raw('visual'));self.ready(p);q=self.page(c,'gl-peer','/qa-peer.html',seedEnabled=False);p.bring_to_front()
  self.snap(p,'gl-before')
  p.evaluate("()=>document.getElementById('s3mask-model').dispatchEvent(new Event('webglcontextlost',{bubbles:true,cancelable:true}))");self.snap(p,'gl-synthetic')
  r=lossless(p,'__s3maskqa.lossAndRender()');self.actions.append({'name':'native-pre-event-loss','kind':'gl-pre-event','receipt':r})
  self.wait(p,"()=>document.querySelector('#s3mask-model').hidden&&__s3maskqa.snap().nativeLost");self.snap(p,'gl-lost');p.wait_for_timeout(250);self.snap(p,'gl-settled')
  self.snap(q,'gl-peer-before');q.evaluate('(v)=>__s3maskqa.externalWrite(v)',self.raw('b'));self.snap(q,'gl-peer-after')
  self.wait(p,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(p,'gl-withdrawn')
  p.evaluate('__s3maskqa.restore()');self.wait(p,"()=>__s3maskqa.snap().nativeLost===false");self.snap(p,'gl-restored-held');self.reload(p);self.snap(p,'gl-reopen')
 def lifecycle(self):
  p=self.page(self.context(),'lifecycle',seed=self.raw('a'));self.ready(p)
  armed=lossless(p,'__s3maskqa.installLatePagehide()');before=self.snap(p,'lifecycle-before');self.need(armed['raw']==before['raw'] and armed['phase']=='ready' and armed['authority'] and armed['ordinal']<=before['ordinal'],'actual source-ready late capture installed')
  self.flush(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');r=json.loads(p.evaluate("()=>sessionStorage.getItem('s3mask-qa-last-depart')"));self.need(r and r['trusted'] and r['currentWindow'] and (r['targetDocument']or r['targetWindow']) and r['armedOrdinal']==armed['ordinal'] and r['phase']=='unknown' and r['hidden'] and r['dataHidden'],'actual late same-target capture after source retirement');peer=self.snap(p,'lifecycle-peer')
  self.wait(p,f"async()=>!(await navigator.locks.query()).held.some(x=>x.name==={json.dumps(KEY)})");lock_query=lossless(p,'navigator.locks.query()');self.need(not any(x['name']==KEY for x in lock_query['held']+lock_query['pending']),'actual native exclusive source lease released before explicit reopen')
  self.flush(p);p.goto(self.origin+ROOT,wait_until='load');self.ready(p);after=self.snap(p,'lifecycle-reopen');self.actions.append({'name':'native-pagehide','kind':'lifecycle','before':before,'armed':armed,'receipt':r,'peer':peer,'lockQuery':lock_query,'after':after})
 def integrity(self):
  p=self.page(self.context(),'denied',deny=True);self.wait(p,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(p,'storage-denied');self.flush(p,self.reference(p))
  self.server.poison='/equipment/07-05/graphic.mjs';p=self.page(self.context(),'poison');self.wait(p,"()=>document.querySelector('#s3mask-custody').dataset.phase==='unknown'");self.snap(p,'poison-refused');self.flush(p,self.reference(p));self.server.poison=None
  damaged='readable damaged journal'+chr(0)+chr(0xd800);p=self.page(self.context(),'corrupt',seed=damaged);self.wait(p,"()=>document.querySelector('#s3mask-custody').dataset.phase==='corrupt'&&!document.querySelector('#s3mask-download').disabled");a=self.snap(p,'forensic-before',model=False);encoded=p.evaluate("()=>JSON.stringify({raw:__s3maskqa.snap().raw,rawUnits:__s3maskqa.snap().rawUnits})");self.need(a['raw']==damaged and a['rawUnits']==[ord(x)for x in damaged] and a['rawUnits'][-2:]==[0,55296] and json.loads(encoded)=={k:a[k] for k in ['raw','rawUnits']} and chr(92)+'ud800' in encoded.lower() and chr(92)+'u0000' in encoded.lower(),'lossless native damaged journal actual NUL and lone U+D800 JSON transport');(self.out/'utf16-bridge.json').write_text(json.dumps({'page':a['page'],'loader':a['loader'],'frame':a['frame'],'encoded':encoded})+chr(10))
  self.download(p,'#s3mask-download','forensic.utf16le','07-05-unvalidated-exact.utf16le');self.wait(p,"()=>!document.getElementById('s3mask-repair').disabled");self.click(p,'#s3mask-repair');self.affirm(p,'repair',self.raw('blank'),corrupt=True);self.ready(p);self.snap(p,'repair-recovered')
 def visual(self):
  p=self.page(self.context(),'visual',seed=self.raw('visual'));self.ready(p)
  for t in ['light','dark']:
   a=self.snap(p,'theme-'+t+':before');changed=self.theme(p,t);b=self.snap(p,'theme-'+t+':after');self.actions.append({'name':'theme-'+t,'kind':'theme','changed':changed,'before':a,'after':b})
   for asset,views in [('direct',['whole','front','rear','side','top','microscope','controller','detached']),('history',['whole','front','rear','side','top'])]:
    for v in views:self.pose(p,asset,v);self.photo(p,f'{t}-{asset}-{v}',asset,v)
   self.chart(p,t+'-projection','raster');self.chart(p,t+'-network','tile');self.chart(p,t+'-trace','trace')
 def chart(self,p,name,id):
  l=p.locator('#s3mask-'+id);l.scroll_into_view_if_needed();p.mouse.move(0,0);p.wait_for_timeout(150);f=self.frame(p);n=self.info(p)[1]
  a=self.snap(p,'image:'+name+':before');scene=self.scene(p);expr='__s3maskqa.raster()' if id=='raster' else '__s3maskqa.plot('+json.dumps(id)+')';before=lossless(p,expr)
  scroll_expr='__s3maskqa.plotScroll()';initial=lossless(p,scroll_expr)
  self.overview(p,'plot-'+name,'#s3mask-'+id);ov=self.overviews[-1];tiled=lossless(p,scroll_expr)
  # The tiled capture deliberately changes scrollY. Restore exactly the original
  # integer scroll before re-reading screen-space native glyph extents; do not
  # normalize the tiny floating arithmetic differences or weaken equality.
  self.need(initial['scroll'][0]==0 and type(initial['scroll'][1]) is int,'exact original integer plot scroll')
  p.evaluate("([x,y])=>window.scrollTo({left:x,top:y,behavior:'instant'})",initial['scroll'])
  restored=lossless(p,scroll_expr);after=lossless(p,expr);b=self.snap(p,'image:'+name+':after');z=self.scene(p);ff=self.frame(p)
  receipt={'initial':initial,'tiled':tiled,'restored':restored}
  stable=before==after and initial==restored and scene==z and a['raw']==b['raw'] and a['writes']==b['writes'] and a['authority'] and b['authority'] and ff['loaderId']==f['loaderId']and ff['id']==f['id']
  if not stable:
   # Retain both exact original native producer objects before the failure.
   self.plot_diagnostics.append({'name':name,'beforePlot':before,'afterPlot':after,'plotScroll':receipt,'before':a,'after':b,'beforeScene':scene,'afterScene':z,'frameBefore':f,'frameAfter':ff})
  self.need(stable,'stable exact native plot after restoring original scroll including all viewport tiles')
  backing=None
  if id=='raster':
   data=base64.b64decode(before.pop('data').split(',',1)[1]);after.pop('data');path=self.out/(name+'-backing.png');path.write_bytes(data);backing={'file':path.name,'bytes':len(data),'sha256':SHA(data),'bitmap':list(Image.open(path).size)}
  self.images.append({'name':name,'kind':'chart','id':id,'file':ov['file'],'sha256':ov['sha256'],'bitmap':ov['bitmap'],'nativePlot':before,'afterPlot':after,'plotScroll':receipt,'overview':ov['name'],'backing':backing,'scene':scene,'afterScene':z,'before':a,'snapshot':b,'theme':a['theme'],'native':{'page':n['id'],'frame':f['id'],'loader':f['loaderId']}})
 def viewport(self):
  p=self.page(self.context(),'viewport',seed=self.raw('visual'));self.ready(p);self.pose(p,'direct','whole')
  external=lambda w,h,c=False:lossless(p,'__s3maskqa.externalViewport('+json.dumps({'width':w,'height':h,'collapse':c})+')')
  first=external(825.578125,648);p.locator('#s3mask-model').scroll_into_view_if_needed();p.wait_for_timeout(150)
  point=p.evaluate("""async()=>{const b=document.getElementById('s3mask-model').getBoundingClientRect();for(const v of [[-.248,.16,.242],[-.17,.19,.239],[.257,.08,.252]]){const [x,y]=await __s3maskqa.project(v),h=await __s3maskqa.hitAt(x,y);if(h&&!/REVIEW_[ABU]/.test(h.name)&&document.elementFromPoint(x,y)?.id==='s3mask-model')return{x,y,hit:h}}return null}""")
  self.need(point is not None,'actual passive source surface available');a=self.snap(p,'viewport-select:before');s=self.scene(p);g=self.geometry(p);p.mouse.click(point['x'],point['y']);self.wait(p,"()=>!document.getElementById('s3mask-plaque').hidden");b=self.snap(p,'viewport-select:after');z=self.scene(p);pl=lossless(p,'__s3maskqa.plaque()');self.need(a['raw']==b['raw']and a['writes']==b['writes']and not pl['hidden'],'actual passive plaque selection without source write')
  self.actions.append({'name':'viewport-select','kind':'passive-selection','before':a,'after':b,'beforeScene':s,'afterScene':z,'geometry':g,**point,'plaque':pl,'preparation':first})
  for name,w,h,collapsed in [('viewport-outer-first',1200,400,False),('viewport-zero',1200,400,True),('viewport-restore',1200,400,False)]:
   pre=self.snap(p,name+':before');oldScene=self.scene(p);receipt=external(w,h,collapsed);newScene=self.scene(p);p.wait_for_timeout(180);after=self.snap(p,name+':after');finalScene=self.scene(p);settledPaint=lossless(p,'__s3maskqa.viewportPaint()')
   self.need(pre['raw']==after['raw']and pre['writes']==after['writes'],'QA layout/render not a source action')
   self.actions.append({'name':name,'kind':'viewport-external','before':pre,'after':after,'beforeScene':oldScene,'afterScene':newScene,'settledScene':finalScene,'receipt':receipt,'settledPlaque':lossless(p,'__s3maskqa.plaque()'),'settledPaint':settledPaint})
   if collapsed:
    self.need(after['viewportState']=='parked' and after['canvasReady'] is None and after['draws']==pre['draws'],'actual source zero viewport suppresses native frame')
    self.action(p,'viewport-collapsed-action','rewind','rewind',None,None)
    x=self.snap(p,'viewport-collapsed-theme:before');changed=self.theme(p,'dark')
    # The product queues its own deferred theme task; shared viewer queues a
    # native rAF. Drain both while the source is still parked, not after restore.
    drain=lossless(p,'__s3maskqa.parkedThemeDrain()');y=self.snap(p,'viewport-collapsed-theme:after');self.actions.append({'name':'viewport-collapsed-theme','kind':'theme','changed':changed,'before':x,'after':y,'drain':drain})
    self.need(drain and drain[-1]['stage']=='task' and x['raw']==y['raw']and x['writes']==y['writes']and y['draws']==pre['draws'] and y['renderCalls']==x['renderCalls'] and y['viewportState']=='parked' and drain[-1]['paint']['rendererPalette']==drain[-1]['paint']['cssPalette']==drain[-1]['paint']['sharedPalette'],'actual collapsed dark source/shared palette settled without native draw after distinct native frames; timeout or callback cap is RED')
 def overview(self,p,name,selector):
  l=p.locator(selector);p.mouse.move(0,0);n=self.info(p)[1];f=self.frame(p)
  witness="""e=>{const b=e.getBoundingClientRect(),r=document.documentElement;return {rect:{x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height},scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight,devicePixelRatio],doc:[r.scrollWidth,r.scrollHeight,r.clientWidth,document.body.scrollWidth,document.body.clientWidth],theme:r.dataset.theme,text:e.innerText??e.textContent,owner:{tag:e.tagName,id:e.id,connected:e.isConnected}}}"""
  initial=l.evaluate(witness);scene=self.scene(p);before=lossless(p,'__s3maskqa.snap()');b=initial['rect'];width,height,dpr=initial['viewport'];client=initial['doc'][2]
  box=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['w']),math.ceil(b['y']+b['h'])]
  self.need(dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1],'overview exact real client document rectangle')
  canvas=Image.new('RGB',(box[2]-box[0],box[3]-box[1]));tiles=[];row=box[1]
  while row<box[3]:
   p.evaluate('(y)=>window.scrollTo(0,y)',min(row,max(0,initial['doc'][1]-height)));p.wait_for_timeout(50)
   pre=l.evaluate(witness);preScene=self.scene(p);preSnap=lossless(p,'__s3maskqa.snap()')
   full=p.screenshot(animations='disabled');im=Image.open(io.BytesIO(full)).convert('RGB');post=l.evaluate(witness);postScene=self.scene(p);postSnap=lossless(p,'__s3maskqa.snap()');ff=self.frame(p)
   self.need(pre==post and preScene==postScene==scene and ff['id']==f['id'] and ff['loaderId']==f['loaderId'] and preSnap['raw']==postSnap['raw']==before['raw'] and preSnap['writes']==postSnap['writes']==before['writes'],'overview native stable tile bracket')
   self.need(all(pre[k]==initial[k] for k in initial if k!='scroll') and im.size==(width,height),'overview invariant actual layout')
   sx,sy=pre['scroll'];self.need(sx==0 and type(sy) is int and sy<=row<sy+height,'overview exact viewport row')
   end=min(box[3],sy+height);clip=[box[0],row-sy,box[2],end-sy];dest=[0,row-box[1]];canvas.paste(im.crop(clip),tuple(dest))
   h=SHA(full);file=f'overview-tile-{name}-{len(tiles):02d}-{h}.png';(self.out/file).write_bytes(full)
   tiles.append({'file':file,'sha256':h,'bitmap':list(im.size),'clip':clip,'dest':dest,'before':pre,'after':post,'beforeScene':preScene,'afterScene':postScene,'beforeState':preSnap,'afterState':postSnap,'frame':ff['id'],'loader':ff['loaderId']});row=end
  file='overview-'+name+'.png';path=self.out/file;canvas.save(path)
  after=lossless(p,'__s3maskqa.snap()');self.overviews.append({'name':name,'file':file,'bitmap':list(canvas.size),'sha256':SHA(path.read_bytes()),'theme':initial['theme'],'viewport':initial['viewport'],'selector':selector,'elementBox':b,'text':initial['text'],'documentBox':box,'initial':initial,'tiles':tiles,'native':{'page':n['id'],'frame':f['id'],'loader':f['loaderId'],'before':before,'after':after,'scene':scene}})
 def narrow(self):
  width=int(self.a.case.split('_')[1]);p=self.page(self.context(width,844),self.a.case,seed=self.raw('visual'));self.ready(p)
  for t in ['light','dark']:
   a=self.snap(p,'theme-'+t+':before');changed=self.theme(p,t);b=self.snap(p,'theme-'+t+':after');self.actions.append({'name':'theme-'+t,'kind':'theme','changed':changed,'before':a,'after':b});self.pose(p,'direct','whole');self.photo(p,f'{width}-{t}-model','direct','whole');self.narrow_layout(p,width,t);self.chart(p,f'{width}-{t}-projection','raster');self.chart(p,f'{width}-{t}-network','tile');self.chart(p,f'{width}-{t}-trace','trace');self.narrow_file(p,width,t)
   for section in ['#s3mask-chart','section[aria-labelledby="title-inspection"]','main > section:last-of-type']:self.overview(p,f'{width}-{t}-'+('chart' if section=='#s3mask-chart' else 'model' if 'title-inspection' in section else 'reference'),section)
   for r in self.role_manifest:
    self.need(p.locator(r['selector']).count()==len(r['texts']),'native role cardinality '+r['role'])
    for i in range(len(r['texts'])):self.role(p,width,t,r,i)
 def narrow_layout(self,p,width,theme):
  n=self.info(p)[1];f=self.frame(p);a=lossless(p,'__s3maskqa.snap()');scene=self.scene(p);layout=lossless(p,'__s3maskqa.layoutAudit()');image=p.screenshot(animations='disabled');after=lossless(p,'__s3maskqa.layoutAudit()');z=lossless(p,'__s3maskqa.snap()');afterScene=self.scene(p);ff=self.frame(p)
  name=f'narrow-layout-{width}-{theme}';path=self.out/(name+'.png');path.write_bytes(image);im=Image.open(io.BytesIO(image))
  (self.out/(name+'.json')).write_text(json.dumps({'name':name,'layout':layout,'afterLayout':after,'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id'],'before':a,'after':z,'scene':scene,'afterScene':afterScene},'image':{'file':path.name,'bytes':len(image),'sha256':SHA(image),'bitmap':list(im.size)}},indent=2))
  client=layout['scroll']['client'];self.need(layout==after and scene==afterScene and a['raw']==z['raw'] and a['writes']==z['writes'] and (f['id'],f['loaderId'])==(ff['id'],ff['loaderId']) and layout['scroll']['x']==0 and layout['scroll']['doc']<=client and layout['scroll']['body']<=layout['scroll']['bodyClient']<=client and all(0<=e['rect'][0] and e['rect'][2]<=client for e in layout['rows'] if e['visible'] and e['tag'] in ('BUTTON','LABEL','INPUT','SELECT','CANVAS','svg','SECTION','ARTICLE','P','H1','H2','DD','DT','FIGCAPTION','FOOTER','FIGURE')),'actual native narrow element and document bounds; diagnostic retained before failure')
 def narrow_file(self,p,width,theme):
  l=p.locator('#s3mask-file');l.scroll_into_view_if_needed();l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center'})");p.mouse.move(width-1,0);p.wait_for_timeout(100)
  script="""e=>{const label=e.closest('label.file-box'),root=document.documentElement,b=document.body,rect=x=>{const r=x.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,bottom:r.bottom}},r=rect(e),q=rect(label),css=getComputedStyle(e),hit=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);return{input:r,label:q,inputId:e.id,inputTag:e.tagName,labelTag:label.tagName,connected:e.isConnected,belongs:label.contains(e),owner:{id:hit?.id??null,tag:hit?.tagName??null},minWidth:css.minWidth,maxWidth:css.maxWidth,scroll:{x:scrollX,y:scrollY,doc:root.scrollWidth,body:b.scrollWidth,client:root.clientWidth,bodyClient:b.clientWidth},viewport:[innerWidth,innerHeight,devicePixelRatio],theme:root.dataset.theme}}"""
  f=self.frame(p);n=self.info(p)[1];a=lossless(p,'__s3maskqa.snap()');scene=self.scene(p);before=l.evaluate(script);png=p.screenshot(animations='disabled');b=lossless(p,'__s3maskqa.snap()');afterScene=self.scene(p);after=l.evaluate(script);ff=self.frame(p)
  im=Image.open(io.BytesIO(png)).convert('RGB');name=f'file-bounds-{width}-{theme}';full=self.out/(name+'-viewport.png');full.write_bytes(png);rect=before['label'];clip=[math.floor(rect['x']),math.floor(rect['y']),math.ceil(rect['right']),math.ceil(rect['bottom'])]
  self.file_bounds.append({'name':name,'width':width,'theme':theme,'layout':before,'afterLayout':after,'full':{'file':full.name,'sha256':SHA(png),'bitmap':list(im.size),'clip':clip},'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id'],'before':a,'after':b,'scene':scene,'afterScene':afterScene}})
  self.need(before==after and scene==afterScene and a['raw']==b['raw']and a['writes']==b['writes']and f['id']==ff['id']and f['loaderId']==ff['loaderId'],'native file input stable exact document/layout/source bracket')
  self.need(0<=clip[0]<clip[2]<=im.width and 0<=clip[1]<clip[3]<=im.height,'actual file control parent complete native viewport')
  crop=im.crop(clip);path=self.out/(name+'.png');crop.save(path);self.file_bounds[-1].update({'file':path.name,'sha256':SHA(path.read_bytes()),'bitmap':list(crop.size)})
  i,q=before['input'],before['label'];client=before['scroll']['client'];self.need(before['scroll']['x']==0 and before['scroll']['doc']<=client and before['scroll']['body']<=before['scroll']['bodyClient']<=client and i['x']>=q['x']-.5 and i['right']<=q['right']+.5 and i['x']>=-.5 and i['right']<=client+.5 and i['y']>=q['y']-.5 and i['bottom']<=q['bottom']+.5 and i['y']>=-.5 and i['bottom']<=im.height+.5,'actual native file input contained by parent and no document horizontal overflow')

 def narrow_320(self):self.narrow()
 def narrow_390(self):self.narrow()
 def narrow_768(self):self.narrow()
 def role(self,p,width,theme,r,i):
  selector=r['selector'];role=r['role'];l=p.locator(selector).nth(i);l.scroll_into_view_if_needed();l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center'})");p.mouse.move(width-1,0);p.wait_for_timeout(60)
  script=r"""e=>{
   const b=e.getBoundingClientRect(),cs=getComputedStyle(e),paper=getComputedStyle(document.body).backgroundColor,norm=s=>s.trim().replace(/\s+/g,' '),members=[];
   const rgb=s=>s.match(/[\d.]+/g).map(Number).slice(0,3), base=rgb(paper);let bg=base;for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent'){bg=rgb(c);break}}
   const ink=n=>{let a=n.nodeType===3?n.parentElement:n,o=1;const color=rgb(getComputedStyle(a).color);for(let x=a;x;x=x.parentElement)o*=Number(getComputedStyle(x).opacity);return color.map((v,i)=>Math.round(v*o+bg[i]*(1-o)))};
   const owner=(x,y)=>{const t=document.elementFromPoint(x,y);return{contained:!!t&&(t===e||e.contains(t)),tag:t?.tagName??null,id:t?.id??null,rootTag:e.tagName,rootId:e.id,roleOrdinal:[...document.querySelectorAll(SELECTOR)].indexOf(e)}};
   const decoration=el=>{const a=el.closest('a');if(!a)return null;const cs=getComputedStyle(a),links=e.tagName==='A'?[e]:[...e.querySelectorAll('a')];return {index:links.indexOf(a),tag:a.tagName,connected:a.isConnected,within:a===e||e.contains(a),href:a.getAttribute('href'),text:norm(a.innerText),line:cs.textDecorationLine,style:cs.textDecorationStyle,offset:cs.textUnderlineOffset,thickness:cs.textDecorationThickness,color:cs.textDecorationColor}};
   const add=(text,r,n,node,begin,end,kind)=>{const x=r.left,y=r.top,w=r.width,h=r.height;const el=n.nodeType===3?n.parentElement:n,style=getComputedStyle(el),shown=style.textTransform==='uppercase'?text.toUpperCase():text;let opacity=1;for(let q=el;q;q=q.parentElement)opacity*=Number(getComputedStyle(q).opacity);members.push({text:shown,x,y,w,h,node,begin,end,kind,ink:ink(n),font:style.fontFamily,size:parseFloat(style.fontSize),weight:style.fontWeight,opacity,link:!!el.closest('a'),decoration:decoration(el),owner:owner(x+w/2,y+h/2)})};
   let text;
   if(e.tagName==='SELECT'){
    text=e.selectedOptions[0]?.textContent??'';const x=b.left+parseFloat(cs.paddingLeft)+parseFloat(cs.borderLeftWidth),y=b.top+Math.max(1,(b.height-parseFloat(cs.fontSize)*1.25)/2);
    const cv=document.createElement('canvas'),g=cv.getContext('2d');g.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;const measured=g.measureText(text).width;
    add(text,{left:x,top:y,width:Math.min(measured+4,b.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-15),height:parseFloat(cs.fontSize)*1.25},e,0,0,text.length,'native-select-band')
   }else{
    text=e.tagName==='LABEL'?[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' '):e.innerText;
    const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let node=0;
    for(let n=walker.nextNode();n;n=walker.nextNode()){
     if(!n.textContent.trim()||e.tagName==='LABEL'&&n.parentElement!==e||n.parentElement.closest('select,option')||getComputedStyle(n.parentElement).display==='none')continue;
     const t=n.textContent;let i=0;
     while(i<t.length){const c=String.fromCodePoint(t.codePointAt(i));if(/\s/u.test(c)){i+=c.length;continue}
      const lig=t.slice(i).match(/^(ffi|ffl|ff|fi|fl)/),member=lig?lig[0]:c,range=document.createRange();
      range.setStart(n,i);range.setEnd(n,i+member.length);const rects=[...range.getClientRects()].filter(x=>x.width>0&&x.height>0);
      if(rects.length===1)add(member,rects[0],n,node,i,i+member.length,'native-range');else for(let j=i;j<i+member.length;){const ch=String.fromCodePoint(t.codePointAt(j)),a=document.createRange();a.setStart(n,j);a.setEnd(n,j+ch.length);for(const r of a.getClientRects())if(r.width>0&&r.height>0)add(ch,r,n,node,j,j+ch.length,'native-range');j+=ch.length}
      i+=member.length
     }node++
    }
   }
   return{text:norm(cs.textTransform==='uppercase'?text.toUpperCase():text),fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),font:cs.fontFamily,size:parseFloat(cs.fontSize),weight:cs.fontWeight,rect:{x:b.left,y:b.top,w:b.width,h:b.height},members,viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:{x:scrollX,y:scrollY,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,client:document.documentElement.clientWidth,bodyClient:document.body.clientWidth},theme:document.documentElement.dataset.theme,identity:{tag:e.tagName,id:e.id,ordinal:[...document.querySelectorAll(SELECTOR)].indexOf(e),connected:e.isConnected,selected:e.getAttribute('aria-pressed'),disabled:!!e.disabled},cssBackground:bg,paper:base}
  }""".replace('SELECTOR',json.dumps(selector))
  n=self.info(p)[1];f=self.frame(p);a=lossless(p,'__s3maskqa.snap()');s=self.scene(p);d=l.evaluate(script);full=p.screenshot(animations='disabled');im=Image.open(io.BytesIO(full)).convert('RGB');h=SHA(full);fullName=f'role-composed-{width}-{theme}-{h}.png';fullPath=self.out/fullName
  if not fullPath.exists():fullPath.write_bytes(full)
  b=lossless(p,'__s3maskqa.snap()');afterS=self.scene(p);afterD=l.evaluate(script);ff=self.frame(p)
  if not(d==afterD and s==afterS and f['id']==ff['id'] and f['loaderId']==ff['loaderId']):
   self.roles.append({'role':role,'selector':selector,'ordinal':i,'layout':d,'afterLayout':afterD,'composed':{'file':fullName,'sha256':h,'bitmap':list(im.size)},'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id'],'before':a,'after':b,'scene':s,'afterScene':afterS}});raise AssertionError('current native role stable screenshot bracket')
  rect=d['rect'];bounds=[rect,*d['members']];clip=[max(0,math.floor(min(x['x']for x in bounds))),max(0,math.floor(min(x['y']for x in bounds))),min(im.width,math.ceil(max(x['x']+x['w']for x in bounds))),min(im.height,math.ceil(max(x['y']+x['h']for x in bounds)))]
  if not(clip[2]>clip[0] and clip[3]>clip[1] and im.size==(width,844)):
   self.roles.append({'role':role,'selector':selector,'ordinal':i,'layout':d,'afterLayout':afterD,'composed':{'file':fullName,'sha256':h,'bitmap':list(im.size),'clip':clip},'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id'],'before':a,'after':b,'scene':s}});raise AssertionError('native composed role clip')
  crop=im.crop(clip);name=f'role-{width}-{theme}-{role}-{i:02d}.png';path=self.out/name;crop.save(path)
  d.update({'role':role,'selector':selector,'ordinal':i,'width':width,'mode':theme,'file':name,'bitmap':list(crop.size),'sha256':SHA(path.read_bytes()),'composed':{'file':fullName,'sha256':h,'bitmap':list(im.size),'clip':clip},'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id'],'before':a,'after':b,'scene':s}})
  self.roles.append(d);self.need(d['text'] and d['members'] and all(q['owner']['contained'] for q in d['members']),'actual native role member ownership '+name)
 def finish(self,error):
  try:
   for p,s,n in self.pages:
    p.wait_for_timeout(2300);self.flush(p)
   with urllib.request.urlopen(self.origin+'/vendor/three/OrbitControls.js',timeout=10) as response:
    b=response.read();orbit={'url':response.geturl(),'status':response.status,'bytes':len(b),'sha256':SHA(b),'bom':b[:3].hex()}
  except Exception as e:self.errors.append('transport '+str(e));orbit=None
  for name,obj in [('focus-controls.json',self.focus_controls),('chooser-cancel.json',self.chooser_cancel),('file-bounds.json',self.file_bounds),('status.json',{'case':self.a.case,'revision':self.a.revision,'error':error,'pageerrors':self.errors,'browserType':'native-headful','poisonReceipts':self.server.poison_receipts}),('snapshots.json',self.snapshots),('raws.json',self.raws),('images.json',self.images),('rays.json',self.rays),('actions.json',self.actions),('downloads.json',self.downloads),('files.json',self.files),('roles.json',self.roles),('overviews.json',self.overviews),('plot-diagnostics.json',self.plot_diagnostics),('transport.json',[{k:v for k,v in n.items() if k!='live'} for _,_,n in self.pages]),('orbit-server.json',orbit)]:
   (self.out/name).write_text(json.dumps(obj,indent=2)+'\n')
def main():
 p=argparse.ArgumentParser();p.add_argument('--case',choices=CASES,required=True)
 for k in ['dist','out','chrome','seeds','pins','revision']:p.add_argument('--'+k,required=True)
 a=p.parse_args();root=pathlib.Path(a.dist).resolve();server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *x,**k:Handler(*x,directory=str(root),**k));server.poison=None;server.poison_receipts=[];threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=a.chrome,headless=False,ignore_default_args=FOCUS_IGNORED if a.case=='focus'else None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);q=QA(a,b,server);error=None
  try:getattr(q,a.case)()
  except Exception:error=traceback.format_exc();print(error,flush=True)
  finally:q.finish(error);b.close();server.shutdown()
  if error or q.errors:raise SystemExit(1)
if __name__=='__main__':main()
