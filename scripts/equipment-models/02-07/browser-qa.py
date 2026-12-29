"""Actual static-entry Chromium review for 02-07; no production or physical claims."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import argparse,json,math,hashlib,sys
ap=argparse.ArgumentParser();ap.add_argument('--public',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--chrome',required=True);args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
checks=[];errors=[];graphics=[];requests=[];cameras={};rays=[];shots=[]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(args.public.resolve())));Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/equipment/02-07/current/';key='bts.instrument.02-07.spin-virtual.v2'
def check(name,predicate):
 assert predicate,name
 checks.append(name);print('PASS',name,flush=True)
def a(p):return p.evaluate('laurellAudit()')
def wait(p,pred):p.wait_for_function('window.laurellAudit && ('+pred+')' if 'laurellAudit' in pred else pred,timeout=45000)
def raw(p):return p.evaluate('(key)=>localStorage.getItem(key)',key)
def write(n,v):
 (args.out/n).write_text(v if isinstance(v,str) else json.dumps(v,indent=2))
def ready(p,writer=True):
 p.goto(url);wait(p,"window.laurellAudit && (laurellAudit().canWrite || laurellAudit().modelError || laurellAudit().corrupt)" if writer else "window.laurellAudit && laurellAudit().source && laurellAudit().frames>0")
 if writer:check('writer source verified',a(p)['canWrite'])
 else:check('read-only source verified',a(p)['source'] is not None and not a(p)['canWrite'])
def attach(p):
 p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)))
 p.on('console',lambda m:(graphics.append(m.text),print('GRAPHICS WARNING',m.text,flush=True)) if m.type=='warning' and ('WebGL' in m.text or 'THREE.' in m.text) else None)
 p.on('request',lambda r:requests.append(r.url))
 return p
def view(p,n):p.locator(f'[data-view={n}]').click();p.wait_for_timeout(120)
def shot(p,n,viewport=True):
 (p.locator('#viewport').screenshot if viewport else p.screenshot)(path=str(args.out/(n+'.png')));shots.append(n+'.png');cameras[n]=a(p).get('scene',{}).get('camera')
def chart(p,id,n):p.locator('#'+id).screenshot(path=str(args.out/(n+'.png')));shots.append(n+'.png')
def click(p,n):p.locator('#'+n).click();wait(p,'!laurellAudit().flight')
def ray(p,n,source=True):
 p.locator('#viewport').scroll_into_view_if_needed();proj=p.evaluate('(n)=>laurellProjection(n)',n);check('visible actual ray '+n,proj is not None)
 p.mouse.click(*proj['xy']);wait(p,'!laurellAudit().flight');hit=a(p)['lastHit'];rays.append({'target':n,'hit':hit});check('actual ray '+n,hit and hit['action']==n)
 if source:check('source mesh '+n,hit['object'].endswith('-primitive'))
def same(p,where):
 d=a(p);s=d['scene'];expected=[x*.001 for x in s[where]]
 if where=='mount':expected[0]+=d['state']['job']['offsetX_mm']*.001;expected[2]+=d['state']['job']['offsetZ_mm']*.001
 return math.dist(s['body'],expected)<1e-7
def loss(p):
 p.evaluate("()=>{const gl=document.querySelector('#model').getContext('webgl2');window.testGL=gl.getExtension('WEBGL_lose_context');window.testGL.loseContext()}");wait(p,'laurellAudit().contextLost')
def restore_gl(p):p.evaluate('()=>window.testGL.restoreContext()');wait(p,'!laurellAudit().contextLost')
def export(p,button,name):
 with p.expect_download() as inf:p.locator('#'+button).click()
 inf.value.save_as(str(args.out/name));return (args.out/name).read_text()
def file(p,id,name,v):write(name,v);p.locator('#'+id).set_input_files(str(args.out/name))
def recover(p):
 view(p,'overview');ray(p,'lid');check('source lid open',a(p)['state']['lid']);view(p,'controller');ray(p,'vacuum');view(p,'bowl');ray(p,'wafer');check('same source wafer recovered',a(p)['state']['custody']=='recovered' and same(p,'rack'))
def prepare(p):
 view(p,'overview')
 if not a(p)['state']['lid']:ray(p,'lid')
 check('source 75 degree lid opened',abs(a(p)['scene']['lidDeg']+75)<1e-8)
 view(p,'rack');ray(p,'wafer');check('same source wafer on chuck',same(p,'mount') and a(p)['scene']['waferBodies']==1 and a(p)['state']['custody']=='chuck')
 view(p,'controller');ray(p,'vacuum');check('virtual vacuum secured',a(p)['state']['vacuum'])
 view(p,'pipette');ray(p,'dispense');check('authored dose, not prediction',a(p)['state']['dispensed'] and a(p)['state']['result'] is None)
 view(p,'overview');ray(p,'lid');check('source lid closed',a(p)['scene']['lidDeg']==0 and not a(p)['state']['lid'])
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 try:
  ctx=browser.new_context(viewport={'width':1450,'height':1000},accept_downloads=True,reduced_motion='reduce')
  p=attach(ctx.new_page());ready(p)
  check('exact donor topology and solver',len(a(p)['nodes'])==81 and a(p)['triangles']==19932 and a(p)['meshNodes']==73 and a(p)['solver']=='920eed84f7de48e9525553df971e85369d13b17d2611738ce0f6bb5fa6bb36b7')
  check('source-anchored overview labels',len(a(p)['labels'])>=3);p.locator('#component-labels').click();check('labels can be hidden without touching raw',a(p)['labels']==[] and raw(p) is None);p.locator('#component-labels').click();check('site fonts',p.evaluate("document.fonts.check('20px BTSBodoni')&&document.fonts.check('16px BTSCentury')&&document.fonts.check('13px BTSLabel')"))
  check('one original wafer at rest on rack',a(p)['scene']['waferBodies']==1 and same(p,'rack'));shot(p,'01-overview')
  for v in ['front','rear','side','quarter']:view(p,v);shot(p,'02-'+v)
  view(p,'controller');shot(p,'03-keypad');prior=raw(p);ray(p,'start');check('unseated start refuses no write',raw(p)==prior and a(p)['state']['phase']=='idle')
  ray(p,'mode1');ray(p,'down');check('named teaching controls draft only',raw(p)==prior and p.locator('#job-rpm').input_value()=='3900')
  ray(p,'up');ray(p,'f1');check('named apply uses existing typed job',a(p)['state']['job']['rpm']==4000 and raw(p)!=prior)
  view(p,'utilities');shot(p,'04-utilities');ray(p,'utility');check('virtual supply disabled',not a(p)['state']['utility']);ray(p,'utility');check('virtual supply deliberately restored',a(p)['state']['utility'])
  view(p,'overview');ray(p,'lid');check('lid source opens 75 degrees',abs(a(p)['scene']['lidDeg']+75)<1e-8);view(p,'bowl');shot(p,'05-open-empty-bowl')
  view(p,'rack');ray(p,'wafer');check('same original wafer seated',same(p,'mount') and a(p)['scene']['waferBodies']==1);view(p,'bowl');shot(p,'06-seated')
  view(p,'controller');ray(p,'vacuum');view(p,'pipette');ray(p,'dispense');check('same virtual dose on seated body, no predicted result yet',a(p)['state']['dispensed'] and a(p)['scene']['filmVisible'] and a(p)['state']['result'] is None)
  view(p,'controller');before=raw(p);ray(p,'start');check('open lid start refusal exact',raw(p)==before)
  view(p,'overview');ray(p,'lid');check('lid actual closed',not a(p)['state']['lid'])
  view(p,'controller');ray(p,'start');check('trusted source starts indexed history',a(p)['state']['phase']=='running')
  ray(p,'pause');check('source key pauses incomplete history',a(p)['state']['phase']=='paused' and a(p)['state']['segment']<5 and a(p)['state']['result'] is None)
  before=raw(p);checkpoint=a(p)['state']['segment'];write('paused-session.json',before);check('export prediction disabled before complete',p.locator('#export-prediction').is_disabled())
  click(p,'lid');check('pause interlock prevents opening exact bytes',raw(p)==before)
  peer=attach(ctx.new_page());ready(peer,False);check('peer exact paused raw',a(peer)['raw']==before)
  loss(peer);check('passive peer GL loss no journal write',raw(peer)==before);restore_gl(peer);check('restored peer inspection-only',not a(peer)['canWrite'])
  loss(p);held=raw(p);write('held-session.json',held);check('genuine writer loss durable hold exact indexed checkpoint',held!=before and a(p)['state']['hold'] and a(p)['state']['segment']==checkpoint and not a(p)['canWrite'])
  restore_gl(p);check('restored writer inspection-only',not a(p)['canWrite']);peer.close();p.close()
  q=attach(ctx.new_page());ready(q);check('successor exact held bytes and same mounted source',a(q)['raw']==held and a(q)['state']['hold'] and same(q,'mount'))
  click(q,'resume');check('explicit hold clearance does not auto restart',a(q)['state']['phase']=='paused' and not a(q)['state']['hold'])
  view(q,'controller')
  while a(q)['state']['phase']=='paused':ray(q,'advance')
  check('complete history gives maintained result only now',a(q)['state']['phase']=='complete' and a(q)['state']['segment']==5 and a(q)['state']['result']['history']['total_s']==63 and a(q)['state']['result']['metrics']['central_um']==1.326260058535491)
  check('predicted output retained but export awaits recovery',q.locator('#export-prediction').is_disabled());view(q,'overview');check('closed source label explicitly under lid',any(x['name']=='wafer' and 'under lid' in x['label'] for x in a(q)['labels']));shot(q,'07-closed-complete')
  recover(q);nominal=raw(q);write('nominal-session.json',nominal);out=json.loads(export(q,'export-prediction','nominal-prediction.json'));rc=json.loads(export(q,'export-receipt','nominal-receipt.json'))
  check('original direct solver receipt and unqualified flags',out['schema']=='bts.spin-coater.resist-layer.v1' and out['sampleId']=='SI-WAFER-150-001' and out['parentRevision']==0 and out['revision']==1 and out['grid']['values'][0] is None and len(out['grid']['values'])==81*81 and rc['result']==out and not any(rc[x] for x in ['physical','measured','calibrated','operationQualified','materialRevisionChanged','actualProcessCompleted']))
  check('canonical journal exact export',export(q,'export-session','nominal-export.json')==nominal)
  csv=export(q,'export-csv','nominal-map.csv');check('exact null omission map csv',csv.startswith('x_mm,z_mm,thickness_um') and len(csv.splitlines())==1+sum(v is not None for v in out['grid']['values']))
  chart(q,'map','08-nominal-map');chart(q,'history','08a-history');view(q,'rack');shot(q,'08b-recovered');shot(q,'08c-full-page',False)
  q.reload();wait(q,'laurellAudit().canWrite');check('reload exact recovered raw',raw(q)==nominal and same(q,'rack'))
  job=out['recipe'];bad={**job,'diameter_mm':149};file(q,'job-input','conflict-job.json',bad);wait(q,"document.querySelector('#status').textContent.includes('Conflicting')");check('identity conflict exact no write',raw(q)==nominal)
  bad={**job,'calibrationId':'bad'};file(q,'job-input','invalid-job.json',bad);wait(q,"document.querySelector('#status').textContent.includes('unsupported')");check('invalid calibration no write',raw(q)==nominal)
  alt={**job,'sampleId':'ALT-WAFER','parentRevision':7,'rpm':2000,'contactIds':['pad-01'],'offsetX_mm':1};file(q,'job-input','alternate-job.json',alt);wait(q,"laurellAudit().state.job.sampleId==='ALT-WAFER'");check('typed alternate identity and contact preserved',a(q)['state']['job']['parentRevision']==7 and a(q)['state']['job']['contactIds']==['pad-01'])
  prepare(q);view(q,'controller');ray(q,'start')
  wait(q,"laurellAudit().state.phase==='complete'");check('actual automatic indexed history complete alternate',a(q)['state']['result']['metrics']['central_um']>1.89 and a(q)['state']['result']['metrics']['central_um']<1.91 and a(q)['state']['result']['parentRevision']==7 and a(q)['state']['result']['revision']==8)
  recover(q);alternate=raw(q);write('alternate-session.json',alternate);altout=json.loads(export(q,'export-prediction','alternate-prediction.json'));check('alternate direct lineage',altout['contactIds']==['pad-01'] and altout['sampleId']=='ALT-WAFER' and altout['wafer']['offsetX_mm']==1)
  # Stale pending journal import: held promise and newer typed job event.
  q.evaluate('''()=>{const saved=Blob.prototype.text;Blob.prototype.text=function(){const b=this;return new Promise(resolve=>{window.finishImport=()=>saved.call(b).then(resolve);window.pendingImport=true})}}''')
  q.locator('#session-input').set_input_files(str(args.out/'nominal-session.json'));wait(q,'window.pendingImport===true');q.locator('#job-sampleId').fill('ABORT-WAFER');click(q,'apply-job');wait(q,"laurellAudit().state.job.sampleId==='ABORT-WAFER'");newraw=raw(q);q.evaluate('()=>window.finishImport()');wait(q,"document.querySelector('#status').textContent.includes('Authority changed')");check('stale asynchronous restore exact bytes',raw(q)==newraw)
  q.reload();wait(q,'laurellAudit().canWrite');prepare(q);view(q,'controller');ray(q,'start');ray(q,'abort');check('actual Stop abort no prediction',a(q)['state']['phase']=='aborted' and a(q)['state']['result'] is None);recover(q);abort=raw(q);write('abort-session.json',abort);check('abort export prediction refused',q.locator('#export-prediction').is_disabled())
  file(q,'session-input','restore-nominal.json',nominal);wait(q,"laurellAudit().state.job.sampleId==='SI-WAFER-150-001'");check('canonical import exact nominal',raw(q)==nominal and same(q,'rack'))
  running=json.loads((args.out/'paused-session.json').read_text());
  # The final paused event is PAUSE; stripping that event gives the prior canonical running checkpoint.
  assert running['events'][-1]['command']['type']=='PAUSE';running['events'].pop();file(q,'session-input','running-import.json',json.dumps(running,separators=(',',':')));wait(q,"document.querySelector('#status').textContent.includes('Active running snapshot')");check('running snapshot refuses import with exact previous bytes',raw(q)==nominal)
  q.close();ctx.close()
  corrupt=browser.new_context(viewport={'width':1450,'height':900},accept_downloads=True);corrupt.add_init_script(f"localStorage.setItem({json.dumps(key)},'bad raw bytes')")
  c=attach(corrupt.new_page());c.goto(url);wait(c,'window.laurellAudit&&laurellAudit().corrupt&&laurellAudit().writer');check('corrupt raw retained inspection-only',raw(c)=='bad raw bytes' and not a(c)['canWrite']);check('corrupt export unchanged',export(c,'export-session','corrupt.txt')=='bad raw bytes');c.locator('#repair').check();c.locator('#session-input').set_input_files(str(args.out/'nominal-session.json'));wait(c,'laurellAudit().canWrite');check('explicit repair exact canonical raw',raw(c)==nominal);corrupt.close()
  fault=browser.new_context(viewport={'width':1450,'height':900},reduced_motion='reduce');f=attach(fault.new_page());ready(f);prepare(f);view(f,'controller');ray(f,'start');ray(f,'pause');prior=raw(f)
  f.evaluate('''(k)=>{const fn=Storage.prototype.setItem;Storage.prototype.setItem=function(key,v){if(key===k)throw Error('injected quota fault');return fn.call(this,key,v)}}''',key);loss(f);check('real GL loss store failure preserves raw no false hold',raw(f)==prior and a(f)['holdFailure'] and not a(f)['state']['hold']);restore_gl(f);check('fault restored inspection-only explicit',not a(f)['canWrite'] and 'no durable hold recorded' in f.locator('#status').inner_text().lower());shot(f,'09-failed-hold',False);fault.close()
  for mode in ['tampered','missing','solver','solver-missing']:
   fail=browser.new_context();p2=attach(fail.new_page())
   pattern='**/equipment/02-07/solver.mjs' if mode.startswith('solver') else '**/equipment/02-07/laurell.glb'
   if mode in ['missing','solver-missing']:p2.route(pattern,lambda route:route.fulfill(status=404,body='not found'))
   elif mode=='solver':
    source='globalThis.__tamperedSolverExecuted=true;\n'+(args.public/'equipment/02-07/solver.mjs').read_text();p2.route(pattern,lambda route:route.fulfill(status=200,body=source,content_type='text/javascript'))
   else:p2.route(pattern,lambda route:route.fulfill(status=200,body=b'changed original model',content_type='model/gltf-binary'))
   p2.goto(url);wait(p2,'window.laurellAudit&&laurellAudit().modelError');check(mode+' source fail-closed',not a(p2)['canWrite'] and raw(p2) is None);
   if mode.startswith('solver'):check(mode+' no altered module execution or enabled control',not p2.evaluate('globalThis.__tamperedSolverExecuted===true') and p2.locator('#start').is_disabled());
   fail.close()
  narrow=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,accept_downloads=True,reduced_motion='reduce')
  n=attach(narrow.new_page());ready(n);n.locator('#lid').focus();n.keyboard.press('Space');wait(n,'!laurellAudit().flight')
  view(n,'rack');n.locator('#viewport').scroll_into_view_if_needed();proj=n.evaluate("laurellProjection('wafer')");check('visible narrow source wafer ray',bool(proj));n.touchscreen.tap(*proj['xy']);wait(n,'!laurellAudit().flight');check('actual narrow touch same wafer',a(n)['lastHit']['action']=='wafer' and same(n,'mount'))
  n.locator('#vacuum').focus();n.keyboard.press('Space');wait(n,'laurellAudit().state.vacuum');check('actual narrow keyboard virtual vacuum',a(n)['state']['vacuum'])
  n.locator('[data-theme-choice=dark]').click();check('dark scene charcoal',a(n)['scene']['background']=='302c26' and a(n)['scene']['floor']=='3d3933');view(n,'bowl');shot(n,'10-narrow-dark-bowl');chart(n,'history','10a-narrow-dark-history');n.screenshot(path=str(args.out/'10b-narrow-full.png'),full_page=True);shots.append('10b-narrow-full.png')
  check('390px no horizontal overflow',n.evaluate('document.documentElement.scrollWidth<=innerWidth'));check('site plot font',a(n)['plotStats']['fontCssPx']>=13)
  n.locator('[data-theme-choice=light]').click();check('light scene',a(n)['scene']['background']=='d7cebf' and a(n)['scene']['floor']=='c8bfae');narrow.close()
  # Genuine non-reduced motion from source latch and wafer ray. Sample actual source pose every render frame via read-only audit.
  anim=browser.new_context(viewport={'width':1150,'height':850},reduced_motion='no-preference');m=attach(anim.new_page());ready(m);view(m,'overview')
  m.evaluate('''()=>{window.observed=[];const sample=()=>{const a=laurellAudit();window.observed.push({t:performance.now(),flight:a.flight,body:a.scene.body,lid:a.scene.lidDeg,bodies:a.scene.waferBodies});if(window.observed.length<160)requestAnimationFrame(sample)};requestAnimationFrame(sample)}''')
  ray(m,'lid');check('actual animated latch reached inferred open endpoint',abs(a(m)['scene']['lidDeg']+75)<1e-8);wait(m,'window.observed.some(q=>q.lid<-.1&&q.lid>-74.9)');check('actual intermediate lid source rotation sampled',m.evaluate('window.observed.some(q=>q.lid<-.1&&q.lid>-74.9&&q.bodies===1)'))
  view(m,'rack');m.evaluate('''()=>{window.waferFlight=[];const sample=()=>{const a=laurellAudit();window.waferFlight.push({t:performance.now(),flight:a.flight,body:a.scene.body,bodies:a.scene.waferBodies});if(window.waferFlight.length<160)requestAnimationFrame(sample)};requestAnimationFrame(sample)}''')
  ray(m,'wafer');check('animated source wafer reaches exact chuck',same(m,'mount'));check('actual intermediate same-body transfer sampled',m.evaluate('window.waferFlight.some(q=>q.flight&&q.body[0]>-.19&&q.body[0]<-.001&&q.bodies===1)'))
  write('motion-observations.json',{'lid':m.evaluate('window.observed'),'wafer':m.evaluate('window.waferFlight')});view(m,'bowl');shot(m,'11-animated-endpoint');anim.close()
  check('loopback requests only',all(u.startswith(('http://127.0.0.1:','blob:http://127.0.0.1:')) for u in requests));check('zero uncaught errors',not errors);check('zero graphics warnings',not graphics)
 finally:
  write('metrics.json',{'browser':browser.version,'checks':checks,'errors':errors,'graphics':graphics,'requests':len(requests),'localBlobRequests':sum(u.startswith('blob:') for u in requests),'rays':rays,'cameras':cameras,'screenshots':[{'file':s,'sha256':hashlib.sha256((args.out/s).read_bytes()).hexdigest()} for s in shots],'physicalQuest':False,'operationQualified':False});browser.close()
srv.shutdown();print('SUCCESS',len(checks))
