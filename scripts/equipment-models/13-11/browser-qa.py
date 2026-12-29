"""Actual static-entry Chromium QA; no production or native headset claims."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import argparse,json,math,hashlib,sys
ap=argparse.ArgumentParser();ap.add_argument('--public',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--chrome',required=True);args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
checks=[];errors=[];graphics=[];requests=[];cameras={};rays=[];shotlist=[]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(args.public.resolve())));Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/equipment-prototypes/13-11/current/';key='bts.instrument.13-11.marker-ledger.v2'
def check(name,predicate):
 assert predicate,name
 checks.append(name); print('PASS',name,flush=True)
def a(p):return p.evaluate('cpdCurrentAudit()')
def wait(p,pred):p.wait_for_function(pred,timeout=45000)
def ready(p,writer=True):
 p.goto(url);wait(p,"window.cpdCurrentAudit && (cpdCurrentAudit().canWrite || cpdCurrentAudit().modelError || cpdCurrentAudit().corrupt)" if writer else "window.cpdCurrentAudit && cpdCurrentAudit().source && cpdCurrentAudit().frames>0")
 if writer:check('writer-source-verified',a(p)['canWrite'])
 else:check('observer-source-verified',a(p)['source'] is not None and not a(p)['canWrite'])
def attach(p):
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:graphics.append(m.text) if m.type=='warning' and ('WebGL' in m.text or 'THREE.' in m.text) else None)
 p.on('request',lambda r:requests.append(r.url))
 return p
def view(p,n):
 p.locator(f'[data-view={n}]').click();p.wait_for_timeout(160)
def shot(p,n,viewport=True):
 (p.locator('#viewport').screenshot if viewport else p.screenshot)(path=str(args.out/(n+'.png')))
 shotlist.append(n+'.png');cameras[n]=a(p).get('scene',{}).get('camera')
def click(p,n):
 p.locator('#'+n).click();wait(p,'!cpdCurrentAudit().flight')
def ray(p,n,source=False):
 p.locator('#viewport').scroll_into_view_if_needed();x,y=a(p)['scene']['projections'][n];p.mouse.click(x,y);wait(p,'!cpdCurrentAudit().flight')
 hit=a(p)['lastHit'];rays.append({'target':n,'hit':hit});check('actual ray '+n,hit and hit['action']==n)
 if source:check('source mesh '+n,'-primitive' in hit['object'] and not hit['object'].startswith('Runtime'))
def raw(p):return p.evaluate('(key)=>localStorage.getItem(key)',key)
def write(n,v): (args.out/n).write_text(v if isinstance(v,str) else json.dumps(v,indent=2))
def placed(p,i,j):
 s=a(p)['scene'];return math.dist(s['bodyPositions'][i-1],s['seatPositions'][j-1])<1e-6
def parked(p,i):
 s=a(p)['scene'];return math.dist(s['bodyPositions'][i-1],s['parkPositions'][i-1])<1e-6
def lose(p):
 p.evaluate("()=>{const gl=document.querySelector('#model').getContext('webgl2');window.testGL=gl.getExtension('WEBGL_lose_context');window.testGL.loseContext()}")
 wait(p,'cpdCurrentAudit().contextLost')
def restore_gl(p):
 p.evaluate('()=>window.testGL.restoreContext()');wait(p,'!cpdCurrentAudit().contextLost')
def export(p,button,name):
 with p.expect_download() as inf:p.locator('#'+button).click()
 inf.value.save_as(str(args.out/name));return (args.out/name).read_text()
def select(p,m,s):
 p.locator('#marker').select_option(str(m-1));p.locator('#slot').select_option(str(s))
def insert(p,m,s):
 select(p,m,s);click(p,'assign')
def remove(p,s):
 p.locator('#slot').select_option(str(s));click(p,'remove')
def clean(p):
 for i,k in enumerate(a(p)['state']['slots'],1):
  if k:remove(p,i)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 try:
  ctx=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
  p=attach(ctx.new_page());ready(p)
  check('source topology',len(a(p)['nodes'])==204 and a(p)['triangles']==38605 and a(p)['meshNodes']==193)
  check('site fonts',p.evaluate("document.fonts.check('20px BTSBodoni')&&document.fonts.check('16px BTSCentury')&&document.fonts.check('13px BTSLabel')"))
  initial_matrix=a(p)['scene']['cabinetMatrix']
  shot(p,'01-overview')
  for n in ['front','rear','side','quarter']:view(p,n);shot(p,'02-'+n)
  view(p,'board');shot(p,'03-board-empty');check('all parked',all(parked(p,i) for i in range(1,5)))
  ray(p,'marker1',True);ray(p,'slot1',True);view(p,'keys');shot(p,'03a-source-keys');ray(p,'insert',True);check('same source body A seated',placed(p,1,1))
  view(p,'board');ray(p,'marker2',True);ray(p,'slot2',True);view(p,'keys');ray(p,'insert',True);check('same body B seated',placed(p,2,2))
  view(p,'board');ray(p,'marker3',True);ray(p,'slot3',True);view(p,'keys');ray(p,'insert',True);check('same body C seated',placed(p,3,3));check('6 accepted',a(p)['state']['totalWeight']==6)
  full=raw(p);write('full-session.json',full)
  view(p,'board');ray(p,'marker4',True);ray(p,'slot4',True);view(p,'keys');ray(p,'insert',True);check('capacity refusal bytes retained',raw(p)==full and parked(p,4) and '> 6' in p.locator('#status').inner_text())
  ray(p,'inspect',True);rec=json.loads(export(p,'export-receipt','full-receipt.json'));check('full snapshot body identity and flags',rec['totalWeight']==6 and len(rec['ledgerEvents'])==4 and [x['sourceBody'] for x in rec['slots']]==['Marker1','Marker2','Marker3',None] and not rec['calibrated'] and not rec['dryingPerformed'])
  view(p,'board');shot(p,'04-board-full');p.locator('#projection').screenshot(path=str(args.out/'04a-full-capacity-chart.png'));shotlist.append('04a-full-capacity-chart.png')
  ray(p,'slot2',True);view(p,'keys');ray(p,'remove',True);check('B recovered to own park',parked(p,2));check('inspection invalidated',p.locator('#export-receipt').is_disabled())
  view(p,'board');ray(p,'slot4',True);view(p,'keys');ray(p,'insert',True);check('D seated total5',placed(p,4,4) and a(p)['state']['totalWeight']==5);ray(p,'inspect',True);rec5=json.loads(export(p,'export-receipt','five-receipt.json'));check('replacement no identity or material change',rec5['totalWeight']==5 and rec5['slots'][3]['sourceBody']=='Marker4' and not rec5['specimenChanged'])
  mounted=raw(p);write('mounted-session.json',mounted);check('cabinet stayed fixed',a(p)['scene']['cabinetMatrix']==initial_matrix)
  view(p,'macro');shot(p,'05-board-five-top')
  select(p,1,2);before=raw(p);click(p,'assign');check('duplicate source marker refused',raw(p)==before and 'already' in p.locator('#status').inner_text())
  select(p,2,1);click(p,'assign');check('occupied source slot refused',raw(p)==before and 'occupied' in p.locator('#status').inner_text())
  click(p,'reset');check('mounted reset refusal',raw(p)==before)
  peer=attach(ctx.new_page());ready(peer,False);check('peer reads exact raw',a(peer)['raw']==mounted);lose(peer);check('passive GL loss no writer mutation',raw(peer)==mounted);restore_gl(peer);check('restored peer read-only',not a(peer)['canWrite'])
  lose(p);held=raw(p);write('held-session.json',held);check('active loss durable held',held!=mounted and a(p)['state']['hold'] and not a(p)['canWrite']);restore_gl(p);check('restored active inspection-only',not a(p)['canWrite'] and a(p)['state']['hold'])
  peer.close();p.close()
  q=attach(ctx.new_page());ready(q);check('successor held bytes exact',a(q)['raw']==held and a(q)['state']['hold'])
  click(q,'resume');clean(q);check('four source bodies recovered',all(parked(q,i) for i in range(1,5)) and a(q)['state']['totalWeight']==0)
  click(q,'inspect');recovered=raw(q);write('recovered-session.json',recovered);export(q,'export-session','recovered-export.json');check('full journal export exact',(args.out/'recovered-export.json').read_text()==recovered)
  shot(q,'06-recovered-page',False)
  q.locator('#session-input').set_input_files(str(args.out/'mounted-session.json'));wait(q,"cpdCurrentAudit().state.totalWeight===5");check('exact mounted import',raw(q)==mounted and placed(q,4,4));clean(q)
  # explicitly held async input; actual trusted mutation while reading invalidates generation.
  q.evaluate('''()=>{const saved=Blob.prototype.text;Blob.prototype.text=function(){const b=this;return new Promise(resolve=>{window.finishImport=()=>saved.call(b).then(resolve);window.pendingImport=true})}}''')
  q.locator('#session-input').set_input_files(str(args.out/'mounted-session.json'));wait(q,'window.pendingImport===true')
  click(q,'inspect');newraw=raw(q);q.evaluate('()=>window.finishImport()');wait(q,"document.querySelector('#status').textContent.includes('Authority changed')");check('stale async import no writes',raw(q)==newraw)
  # library example accepted material-free; use standalone file input after restoring normal Blob behavior via reload.
  q.reload();wait(q,'cpdCurrentAudit().canWrite');m={'schema':'bts.cpd300-logistics-input.v1','provenance':'authored-synthetic','sampleId':'ALT-13-11','revision':3,'markers':[{'id':'DIGITAL-Z','weight':2}]};write('alt-manifest.json',m)
  q.locator('#manifest-input').set_input_files(str(args.out/'alt-manifest.json'));wait(q,"cpdCurrentAudit().state.manifest.sampleId==='ALT-13-11'");check('typed manifest new epoch body maps and unused hidden',a(q)['scene']['bodyVisibility']==[True,False,False,False])
  insert(q,1,3);check('alternate same source body seated',placed(q,1,3));remove(q,3);check('alternate body recovered',parked(q,1));click(q,'inspect');alt=raw(q);write('alternate-session.json',alt)
  bad={**m,'revision':4,'provenance':'measured'};write('bad-manifest.json',bad);q.locator('#manifest-input').set_input_files(str(args.out/'bad-manifest.json'));wait(q,"document.querySelector('#status').textContent.includes('synthetic')");check('invalid manifest refused exact bytes',raw(q)==alt)
  shot(q,'07-alternate-page',False)
  q.close();ctx.close()
  # Fresh actual browser context with corrupted storage. Export original bytes and explicitly repair.
  corrupt=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True);corrupt.add_init_script(f"localStorage.setItem({json.dumps(key)},'bad journal bytes')") 
  c=attach(corrupt.new_page());c.goto(url);wait(c,"window.cpdCurrentAudit&&cpdCurrentAudit().corrupt&&cpdCurrentAudit().writer")
  check('corrupt raw preserved',a(c)['raw']=='bad journal bytes' and not a(c)['canWrite']);check('corrupt raw export exact',export(c,'export-session','corrupt-raw.txt')=='bad journal bytes')
  c.locator('#repair').check();c.locator('#session-input').set_input_files(str(args.out/'recovered-session.json'));wait(c,'cpdCurrentAudit().canWrite');check('explicit corruption repair exact',raw(c)==recovered)
  c.close();corrupt.close()
  # Real loss + write failure: state never falsely claims hold.
  fault=browser.new_context(viewport={'width':1440,'height':900});f=attach(fault.new_page());ready(f);insert(f,1,1);prior=raw(f)
  f.evaluate('''(key)=>{const fn=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new Error('injected quota fault');return fn.call(this,k,v)}}''',key)
  lose(f);check('failed actual loss hold prior raw retained',raw(f)==prior and not a(f)['state']['hold'] and a(f)['holdFailure']);restore_gl(f);check('failed hold inspection only',not a(f)['canWrite'] and 'no durable hold recorded' in f.locator('#status').inner_text().lower());shot(f,'08-failed-hold',False);f.close();fault.close()
  # Source hash/missing source refuse writer.
  for mode in ['tampered','missing']:
   fail=browser.new_context();p2=attach(fail.new_page())
   pattern='**/equipment-prototypes/13-11/index.html'
   if mode=='missing':p2.route(pattern,lambda route:route.fulfill(status=404,body='not found'))
   else:p2.route(pattern,lambda route:route.fulfill(status=200,body='changed source bytes',content_type='text/html'))
   p2.goto(url);wait(p2,"window.cpdCurrentAudit && cpdCurrentAudit().modelError");check(mode+' source fail-closed',not a(p2)['canWrite'] and raw(p2) is None);fail.close()
  narrow=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,accept_downloads=True);n=attach(narrow.new_page());ready(n);view(n,'board');n.locator('#viewport').scroll_into_view_if_needed();x,y=a(n)['scene']['projections']['marker2'];n.touchscreen.tap(x,y);check('actual narrow touch marker',a(n)['lastHit']['action']=='marker2')
  x,y=a(n)['scene']['projections']['slot2'];n.touchscreen.tap(x,y);check('actual narrow touch slot',a(n)['lastHit']['action']=='slot2')
  n.locator('#assign').focus();n.keyboard.press('Space');wait(n,'!cpdCurrentAudit().flight');check('actual narrow keyboard insert',placed(n,2,2))
  n.locator('[data-theme-choice=dark]').click();check('dark scene theme',a(n)['scene']['background']=='302c26');shot(n,'09-narrow-dark-page',False);shot(n,'09a-narrow-dark-board');n.locator('#projection').screenshot(path=str(args.out/'09b-narrow-dark-chart.png'));shotlist.append('09b-narrow-dark-chart.png');n.screenshot(path=str(args.out/'09c-narrow-full.png'),full_page=True);shotlist.append('09c-narrow-full.png')
  check('390px page fits',n.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  check('mobile graph legible',a(n)['plotStats']['fontCssPx']>=13)
  n.locator('[data-theme-choice=light]').click();check('light scene',a(n)['scene']['background']=='d7cebf');narrow.close()
  check('loopback requests only',all(u.startswith('http://127.0.0.1:') for u in requests))
  check('no uncaught errors',not errors);check('no graphics warnings',not graphics)
 finally:
  write('metrics.json',{'browser':browser.version,'checks':checks,'errors':errors,'graphics':graphics,'requests':len(requests),'rays':rays,'cameras':cameras,'screenshots':[{'file':s,'sha256':hashlib.sha256((args.out/s).read_bytes()).hexdigest()} for s in shotlist],'physicalQuest':False,'operationQualified':False})
  browser.close()
srv.shutdown()
print('SUCCESS',len(checks))
