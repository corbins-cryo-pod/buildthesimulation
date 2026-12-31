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
url=f'http://127.0.0.1:{srv.server_port}/equipment-prototypes/13-14/current/';key='bts.instrument.13-14.inert-index.v2'
def check(name,predicate):
 assert predicate,name
 checks.append(name); print('PASS',name,flush=True)
def a(p):return p.evaluate('hm325Audit()')
def wait(p,pred):p.wait_for_function(pred,timeout=45000)
def ready(p,writer=True):
 p.goto(url);wait(p,"window.hm325Audit && (hm325Audit().canWrite || hm325Audit().modelError || hm325Audit().corrupt)" if writer else "window.hm325Audit && hm325Audit().source && hm325Audit().frames>0")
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
 p.locator('#'+n).click();wait(p,'!hm325Audit().flight')
def ray(p,n,source=False):
 p.locator('#viewport').scroll_into_view_if_needed();proj=p.evaluate('(n)=>hm325Projection(n)',n);check('visible actual ray '+n,proj is not None);x,y=proj['xy'];p.mouse.click(x,y);wait(p,'!hm325Audit().flight')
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
 wait(p,'hm325Audit().contextLost')
def restore_gl(p):
 p.evaluate('()=>window.testGL.restoreContext()');wait(p,'!hm325Audit().contextLost')
def export(p,button,name):
 with p.expect_download() as inf:p.locator('#'+button).click()
 inf.value.save_as(str(args.out/name));return (args.out/name).read_text()
def same(p,where):
 return math.dist(a(p)['scene']['body'],a(p)['scene'][where])<1e-7
def input_file(p,id,name,data):
 write(name,data);p.locator('#'+id).set_input_files(str(args.out/name))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 try:
  ctx=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
  p=attach(ctx.new_page());ready(p)
  check('source topology',len(a(p)['nodes'])==70 and a(p)['triangles']==18134 and a(p)['meshNodes']==65)
  check('site fonts',p.evaluate("document.fonts.check('20px BTSBodoni')&&document.fonts.check('16px BTSCentury')&&document.fonts.check('13px BTSLabel')"))
  matrix=a(p)['scene']['matrix'];check('one rack parent at rest',same(p,'rack'));shot(p,'01-overview')
  for v in ['front','rear','side','quarter']:view(p,v);shot(p,'02-'+v)
  view(p,'pitch');shot(p,'02a-pitch-key');ray(p,'pitch',True);check('source pitch key updated teaching index',a(p)['state']['pitchNm']==20000)
  p.locator('#pitch').fill('10');click(p,'set-pitch');check('pitch selected at home',a(p)['state']['pitchNm']==10000)
  view(p,'rack');shot(p,'03-rack');ray(p,'coupon',True);check('same source coupon seated',a(p)['state']['custody']=='mounted' and same(p,'mount'))
  view(p,'fixture');shot(p,'04-seated')
  view(p,'wheel');ray(p,'lock',True);check('lever source unlock',not a(p)['state']['locked'] and a(p)['scene']['leverDeg']<0)
  ray(p,'wheel',True);mounted=raw(p);write('partial-session.json',mounted);check('quarter source pose, no interval',a(p)['state']['phaseDeg']==90 and a(p)['state']['turns']==0 and abs(a(p)['scene']['carriageDropMm']-32)<1e-6 and abs(a(p)['scene']['body'][1]-a(p)['scene']['mount'][1]+.032)<1e-7)
  shot(p,'05-quarter-wheel');view(p,'fixture');shot(p,'05a-quarter-carriage')
  click(p,'lock');check('mid-cycle lock refusal exact',raw(p)==mounted)
  p.locator('#pitch').fill('5');click(p,'set-pitch');check('mid-cycle pitch refusal exact',raw(p)==mounted)
  click(p,'recover');check('mid-cycle recover refusal exact',raw(p)==mounted)
  peer=attach(ctx.new_page());ready(peer,False);check('peer exact partial raw',a(peer)['raw']==mounted)
  lose(peer);check('passive GL loss no write',raw(peer)==mounted);restore_gl(peer);check('restored peer inspection only',not a(peer)['canWrite'])
  lose(p);held=raw(p);write('held-session.json',held);check('writer actual loss hold and same partial phase',held!=mounted and a(p)['state']['hold'] and a(p)['state']['phaseDeg']==90 and not a(p)['canWrite'])
  restore_gl(p);check('restored writer remains inspection-only',not a(p)['canWrite'] and a(p)['state']['hold'])
  peer.close();p.close();q=attach(ctx.new_page());ready(q);check('successor exact held bytes',a(q)['raw']==held and a(q)['state']['hold'])
  click(q,'resume');view(q,'wheel');ray(q,'wheel',True);check('half turn actual 64mm excursion and no interval',a(q)['state']['phaseDeg']==180 and abs(a(q)['scene']['carriageDropMm']-64)<1e-7 and a(q)['state']['turns']==0)
  view(q,'fixture');shot(q,'06-half-carriage');view(q,'wheel');ray(q,'wheel',True);ray(q,'wheel',True);check('four quarters complete exactly one at home',a(q)['state']['turns']==1 and a(q)['state']['phaseDeg']==0 and same(q,'mount'))
  view(q,'turnkey');shot(q,'06a-turn-key');ray(q,'turn',True);ray(q,'turn',True);s=a(q)['state'];check('three exact analytic records',[(x['index'],x['zMinNm'],x['zMaxNm'],x['centerTwiceNm']) for x in s['intervals']]==[(7,0,10000,10000),(8,10000,20000,30000),(9,20000,30000,50000)] and s['remainingNm']==0)
  full=raw(q);write('complete-session.json',full);ray(q,'turn',True);check('fourth revolution refuses exact bytes',raw(q)==full and 'smaller' in q.locator('#status').inner_text())
  q.locator('#projection').screenshot(path=str(args.out/'07-interval-chart.png'));shotlist.append('07-interval-chart.png')
  view(q,'wheel');ray(q,'lock',True);view(q,'fixture');ray(q,'coupon',True);check('same source coupon recovered rack',same(q,'rack') and a(q)['state']['custody']=='recovered' and a(q)['scene']['matrix']==matrix)
  recovered=raw(q);write('recovered-session.json',recovered);rec=json.loads(export(q,'export-receipt','nominal-receipt.json'));check('actual receipt indexes lineage and false flags',rec['completedTurns']==3 and rec['remainingNm']==0 and rec['parent']=={'id':'HM-INERT-030','revision':0,'depthUm':30} and rec['materialModified']==False and not rec['physical'] and not rec['measured'] and not rec['calibrated'] and not rec['sectionCreated'] and not rec['tissueProcessed'] and len(rec['custody'])==2)
  check('exact full export',export(q,'export-session','recovered-export.json')==recovered);shot(q,'08-recovered-page',False)
  q.reload();wait(q,'hm325Audit().canWrite');check('reload recovered exact bytes',raw(q)==recovered and same(q,'rack'))
  # independent typed input and finite remainder
  rfix={'schema':'bts.hm325-inert-fixture.v1','fixtureId':'HM325-FIXTURE-032','sample':{'id':'HM-INERT-032','revision':0,'depthUm':32},'pitchUm':10,'startIndex':7}
  input_file(q,'fixture-input','remainder-fixture.json',rfix);wait(q,"hm325Audit().state.fixture.sample.depthUm===32");click(q,'mount');click(q,'lock')
  click(q,'turn');click(q,'turn');click(q,'quarter');r=raw(q);click(q,'turn');check('cannot cross final home into unavailable next interval',raw(q)==r and 'Finish at home' in q.locator('#status').inner_text());click(q,'finish');r=raw(q);click(q,'quarter');check('2µm remainder refusal exact',a(q)['state']['remainingNm']==2000 and raw(q)==r);click(q,'lock');click(q,'recover')
  remainder=raw(q);write('remainder-session.json',remainder);rr=json.loads(export(q,'export-receipt','remainder-receipt.json'));check('remainder receipt exact parent and flags',rr['remainingNm']==2000 and rr['parent']['depthUm']==32 and not rr['materialModified'])
  click(q,'thin');click(q,'mount');click(q,'lock');r=raw(q);click(q,'turn');check('subpitch no interval or write',raw(q)==r and a(q)['state']['turns']==0);click(q,'lock');click(q,'recover');check('zero result no receipt',q.locator('#export-receipt').is_disabled())
  q.locator('#session-input').set_input_files(str(args.out/'partial-session.json'));wait(q,'hm325Audit().state.phaseDeg===90');check('exact old mounted import',raw(q)==mounted and a(q)['state']['custody']=='mounted');click(q,'finish');click(q,'lock');click(q,'recover')
  # explicit controlled held asynchronous import
  q.evaluate('''()=>{const saved=Blob.prototype.text;Blob.prototype.text=function(){const b=this;return new Promise(resolve=>{window.finishImport=()=>saved.call(b).then(resolve);window.pendingImport=true})}}''')
  q.locator('#session-input').set_input_files(str(args.out/'recovered-session.json'));wait(q,'window.pendingImport===true');click(q,'nominal');newraw=raw(q);q.evaluate('()=>window.finishImport()');wait(q,"document.querySelector('#status').textContent.includes('Authority changed')");check('stale asynchronous restore exact bytes',raw(q)==newraw)
  q.reload();wait(q,'hm325Audit().canWrite');bad={**rfix,'fixtureId':'HM325-FIXTURE-030','sample':{'id':'HM-INERT-030','revision':0,'depthUm':31}};input_file(q,'fixture-input','conflict-fixture.json',bad);wait(q,"document.querySelector('#status').textContent.includes('Conflicting')");check('conflicting parent input refuses no write',raw(q)==newraw)
  q.close();ctx.close()
  # Explicit corruption repair and real graphics loss with storage failure.
  corrupt=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True);corrupt.add_init_script(f"localStorage.setItem({json.dumps(key)},'bad journal bytes')")
  c=attach(corrupt.new_page());c.goto(url);wait(c,'window.hm325Audit&&hm325Audit().corrupt&&hm325Audit().writer');check('corrupt raw retained',a(c)['raw']=='bad journal bytes' and not a(c)['canWrite']);check('corrupt raw export exact',export(c,'export-session','corrupt-raw.txt')=='bad journal bytes');c.locator('#repair').check();c.locator('#session-input').set_input_files(str(args.out/'recovered-session.json'));wait(c,'hm325Audit().canWrite');check('explicit replacement exact',raw(c)==recovered);corrupt.close()
  fault=browser.new_context(viewport={'width':1440,'height':900});f=attach(fault.new_page());ready(f);click(f,'mount');click(f,'lock');click(f,'quarter');prior=raw(f)
  f.evaluate('''(key)=>{const fn=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new Error('injected quota fault');return fn.call(this,k,v)}}''',key);lose(f);check('failed actual graphics hold prior raw',raw(f)==prior and not a(f)['state']['hold'] and a(f)['holdFailure']);restore_gl(f);check('failed hold explicit inspection-only',not a(f)['canWrite'] and 'no durable hold recorded' in f.locator('#status').inner_text().lower());shot(f,'09-failed-hold',False);fault.close()
  for mode in ['tampered','missing']:
   fail=browser.new_context();p2=attach(fail.new_page());pattern='**/equipment-prototypes/13-14/index.html'
   if mode=='missing':p2.route(pattern,lambda route:route.fulfill(status=404,body='not found'))
   else:p2.route(pattern,lambda route:route.fulfill(status=200,body='changed source bytes',content_type='text/html'))
   p2.goto(url);wait(p2,'window.hm325Audit&&hm325Audit().modelError');check(mode+' source fail-closed',not a(p2)['canWrite'] and raw(p2) is None);fail.close()
  narrow=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,accept_downloads=True);n=attach(narrow.new_page());ready(n);view(n,'rack');n.locator('#viewport').scroll_into_view_if_needed();proj=n.evaluate("hm325Projection('coupon')");check('visible narrow source ray',bool(proj));n.touchscreen.tap(*proj['xy']);wait(n,'!hm325Audit().flight');check('actual narrow touch same coupon',a(n)['lastHit']['action']=='coupon' and same(n,'mount'))
  n.locator('#lock').focus();n.keyboard.press('Space');wait(n,'!hm325Audit().flight');n.locator('#quarter').focus();n.keyboard.press('Space');wait(n,'!hm325Audit().flight');check('actual narrow keyboard sequence',a(n)['state']['phaseDeg']==90)
  n.locator('[data-theme-choice=dark]').click();check('dark scene and floor',a(n)['scene']['background']=='302c26' and a(n)['scene']['floor']=='3d3933');view(n,'fixture');shot(n,'10-narrow-dark-model');n.locator('#projection').screenshot(path=str(args.out/'10a-narrow-dark-chart.png'));shotlist.append('10a-narrow-dark-chart.png');n.screenshot(path=str(args.out/'10b-narrow-full.png'),full_page=True);shotlist.append('10b-narrow-full.png')
  check('390px viewport fits',n.evaluate('document.documentElement.scrollWidth<=innerWidth'));check('mobile graph label font',a(n)['plotStats']['fontCssPx']>=13)
  n.locator('[data-theme-choice=light]').click();check('light scene',a(n)['scene']['background']=='d7cebf');narrow.close()
  check('loopback requests only',all(u.startswith('http://127.0.0.1:') for u in requests));check('zero uncaught errors',not errors);check('zero graphics warnings',not graphics)
 finally:
  write('metrics.json',{'browser':browser.version,'checks':checks,'errors':errors,'graphics':graphics,'requests':len(requests),'rays':rays,'cameras':cameras,'screenshots':[{'file':s,'sha256':hashlib.sha256((args.out/s).read_bytes()).hexdigest()} for s in shotlist],'physicalQuest':False,'operationQualified':False})
  browser.close()
srv.shutdown()
print('SUCCESS',len(checks))
