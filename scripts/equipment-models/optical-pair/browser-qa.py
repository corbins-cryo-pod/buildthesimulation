#!/usr/bin/env python3
"""Actual Chromium-only bounded shared optical source host. No hardware or Palace/XR."""
import argparse,hashlib,json,pathlib,threading,math
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--public',default='public');P.add_argument('--chrome',required=True);P.add_argument('--out',required=True);a=P.parse_args()
out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
base=pathlib.Path(a.public).resolve();L='bts.instrument.11-07.session.v1';M='bts.instrument.11-05.optical.v1'
checks=[];errors=[];warnings=[];requests=[];failures=[]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(base)));threading.Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}';path='/equipment-prototypes/optical-pair-lab/';led='/equipment-prototypes/11-07/current/';meter='/equipment-prototypes/11-05/current/'
def check(name,v):
 checks.append({'name':name,'pass':bool(v)});print(name,bool(v),flush=True)
 if not v:raise AssertionError(name)
def monitor(p):
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url))
 p.on('console',lambda e:errors.append(e.text) if e.type=='error' else warnings.append(e.text) if e.type=='warning' else None);return p
def raw(p,k):return p.evaluate('(k)=>localStorage.getItem(k)',k)
def both(p):return raw(p,L),raw(p,M)
def diag(p):return p.evaluate('window.__opticalPairInspection()')
def click(p,q):p.locator(q).click()
def status(p,msg):p.wait_for_function('(msg)=>document.querySelector("#transfer-status").textContent.includes(msg)',arg=msg,timeout=10000)
def setv(p,k,n):p.locator('#led-'+k).fill(str(n));click(p,f'[data-led-value="{k}"]')
def snap(p,n):p.screenshot(path=str(out/(n+'.png')),full_page=True)
def canvas_snap(p,n):p.locator('#model').screenshot(path=str(out/(n+'.png')))
def focus(p,v):click(p,f'[data-view="{v}"]');p.locator('#model').scroll_into_view_if_needed();p.wait_for_timeout(250)
def point(p,v,n):focus(p,v);x,y=diag(p)['points'][n];p.mouse.click(x,y);return diag(p)['lastHit']
def ready(p,writer=True):
 p.goto(origin+path);p.wait_for_function('window.__opticalPairInspection?.().ready===true',timeout=45000)
 if writer:p.wait_for_function('window.__opticalPairInspection().source.lease&&window.__opticalPairInspection().meter.writer',timeout=15000)
 p.evaluate('document.fonts.ready');return diag(p)
def wait_led(p,writer=True):
 p.goto(origin+led);p.wait_for_function("document.querySelector('#render-state').textContent.includes('hash verified')",timeout=45000)
 if writer:p.wait_for_function("document.querySelector('#storage').textContent.includes('Exclusive local writer')",timeout=15000)
def wait_meter(p,writer=True):
 p.goto(origin+meter);p.wait_for_function('window.__pm100dInspection?.().healthy===true',timeout=45000)
 if writer:p.wait_for_function('window.__pm100dInspection().writer===true',timeout=15000)
def save_raw(p,n): 
 for label,k in [('led',L),('meter',M)]:
  s=raw(p,k)
  if s is not None:(out/(n+'-'+label+'.json')).write_text(s)
p=None
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chrome,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=b.new_context(viewport={'width':1440,'height':1000},accept_downloads=True);p=monitor(ctx.new_page());d=ready(p)
  check('exact donor source hashes, actual same full-scale host scene roots',d['evidence']['sourceHashes']['led']=='3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0' and d['evidence']['sourceHashes']['meter']=='41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33' and d['evidence']['rootCount']==2 and d['evidence']['mounted'] and d['evidence']['sourceScale']==[1,1,1] and d['evidence']['meterScale']==[1,1,1])
  check('one canvas, native bench not Palace or hardware',p.locator('canvas').count()==1 and not d['evidence']['nativePalaceIntegrated'] and not d['evidence']['measuredOptics'])
  check('blank independent original leases, no journal writes',both(p)==(None,None))
  check('actual anchored overview labels visible and 13px',all(not x['hidden'] and x['font']=='13px' for x in d['labels']) and d['labels'][0]['box'][0]+d['labels'][0]['box'][2]<d['labels'][1]['box'][0])
  check('site fonts loaded',p.evaluate("document.fonts.check('40px BTSBodoni')&&document.fonts.check('16px BTSCentury')&&document.fonts.check('16px BTSLabel')"))
  snap(p,'01-both-light');canvas_snap(p,'02-metric-rigs')
  hit=point(p,'led-ports','led:Plug_Electrical');check('overview labels hidden in physical closeup',all(x['hidden'] for x in diag(p)['labels']));check('trusted actual source M8 ray connects only LED',hit and hit['station']=='11-07' and hit['action']=='connect' and hit['accepted'] and diag(p)['source']['engine']['snapshot']['connections']['electrical'] and raw(p,M) is None)
  for k in ['dc','source','receiver','mod']:click(p,f'[data-connector="{k}"]')
  setv(p,'limit',1000);click(p,'[data-led-cmd="on"]');setv(p,'knob',100);click(p,'[data-led-cmd="measure"]')
  s=json.loads(raw(p,L))['snapshot'];check('original source reducer actual recorded spectrum 1→0.4mW',s['last']['inputPower_mW']==1 and math.isclose(s['last']['outputPower_mW'],.4) and raw(p,M) is None)
  canvas_snap(p,'03-source-connected')
  hit=point(p,'meter-port','meter:Power_slider');check('trusted actual receiver power ray',hit and hit['station']=='11-05' and hit['action']=='power' and hit['accepted'])
  hit=point(p,'meter-port','meter:Plug_DB9');check('trusted actual DB9 ray',hit and hit['station']=='11-05' and hit['action']=='db9' and hit['accepted'])
  hit=point(p,'meter-sensor','meter:Plug_Fiber');check('trusted actual optical SMA ray',hit and hit['station']=='11-05' and hit['action']=='fiber' and hit['accepted'])
  before=both(p);point(p,'meter-port','meter:Analog_SMA_OUT_electrical');check('passive electrical analog SMA does not transfer light',both(p)==before)
  # Original PM menu input remains its default sample until a confirmed handoff.
  check('receiver still default r1; no automatic transfer',diag(p)['meter']['session']['state']['input']['revision']==1)
  # Simulate a delayed actual crypto digest. Operator can cancel while hash is pending.
  before_pending=both(p)
  p.evaluate("""()=>{const orig=crypto.subtle.digest.bind(crypto.subtle);window.heldDigest=null;crypto.subtle.digest=(algorithm,bytes)=>new Promise(resolve=>{window.heldDigest=()=>{crypto.subtle.digest=orig;orig(algorithm,bytes).then(resolve)}})}""")
  click(p,'#select');p.wait_for_function('window.heldDigest!==null&&window.__opticalPairInspection().selectionPending')
  check('pending digest selection can be explicitly cancelled',not p.locator('#cancel').is_disabled())
  click(p,'#cancel');p.evaluate('window.heldDigest()');status(p,'Selection cancelled or replaced')
  check('async fingerprint completion after cancellation no write',both(p)==before_pending and diag(p)['selection'] is None)
  click(p,'#select');status(p,'Inspect selected receipt');selected=diag(p)['selection']
  check('typed source selection identity, planes, digest, no writes',both(p)==before and selected['revision']==s['last']['revision'] and len(selected['sha256'])==64 and selected['planes']==s['last']['referencePlanes'] and not selected['measured'])
  snap(p,'04-explicit-selection');click(p,'#cancel');status(p,'cancelled');check('explicit cancellation does not write',both(p)==before and diag(p)['selection'] is None)
  click(p,'#select');status(p,'Inspect selected receipt');click(p,'#confirm');status(p,'Receiver typed input committed')
  after=both(p);d=diag(p);check('one existing receiver typed input event, exact upstream receipt',after[0]==before[0] and len(json.loads(after[1])['events'])==len(json.loads(before[1])['events'])+1 and json.loads(after[1])['events'][-1]['action']['receipt']==s['last'] and d['meter']['session']['state']['input']==s['last'])
  check('confirmed fingerprint equals selected, nonmeasured',d['confirmation']['sha256']==selected['sha256'] and not d['confirmation']['measured'] and not d['confirmation']['calibrated'])
  (out/'receipt.json').write_text(json.dumps(s['last'],indent=2));(out/'confirmation.json').write_text(json.dumps(d['confirmation'],indent=2));save_raw(p,'confirmed')
  focus(p,'meter-console');canvas_snap(p,'05-meter-received');snap(p,'06-confirmed')
  click(p,'#select');status(p,'Duplicate receipt');check('duplicate no-write refusal',both(p)==after and diag(p)['selection'] is None)
  setv(p,'tau',50);click(p,'[data-led-cmd="measure"]');click(p,'#select');status(p,'Inspect selected receipt');before_meter=raw(p,M);setv(p,'tau',60);source_changed=raw(p,L);click(p,'#confirm');status(p,'Selection stale');check('source generation change cancels receiver write',raw(p,M)==before_meter and raw(p,L)==source_changed and diag(p)['selection'] is None)
  click(p,'[data-led-cmd="measure"]');click(p,'#select');status(p,'Inspect selected receipt');click(p,'[data-meter="lambda"]');changed=both(p);click(p,'#confirm');status(p,'Selection stale');check('receiver generation change cancels imported event',both(p)==changed)
  click(p,'[data-meter="exit"]');click(p,'[data-meter="fiber"]');blocked=both(p);click(p,'#select');status(p,'Seat meter');check('unseated receiver path refuses transfer before write',both(p)==blocked)
  click(p,'[data-meter="fiber"]');click(p,'#select');status(p,'Inspect selected receipt');click(p,'#confirm');status(p,'Receiver typed input committed');shared=both(p);save_raw(p,'second-confirm')
  # Both standalone tabs inspect same raw while bench owns exact original locks.
  q=monitor(ctx.new_page());wait_led(q,False);w=monitor(ctx.new_page());wait_meter(w,False)
  check('original standalone cross-entry peer read-only with same bytes',q.locator('[data-cmd="on"]').is_disabled() and w.locator('[data-action="power"]').is_disabled() and both(q)==shared and both(w)==shared)
  q.evaluate("window.lossPeer=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossPeer.loseContext()")
  q.wait_for_function("document.querySelector('#status').textContent.includes('Graphics context lost')")
  check('passive standalone actual GL loss does not write source hold',both(p)==shared)
  q.close();w.close();p.bring_to_front();click(p,'#release');status(p,'Both leases released');check('release preserves both exact raw bytes',both(p)==shared and p.locator('[data-led-cmd="measure"]').is_disabled() and p.locator('[data-meter="power"]').is_disabled())
  # Actual standalone writers now acquire their original locks, write original typed commands.
  q=monitor(ctx.new_page());wait_led(q);w=monitor(ctx.new_page());wait_meter(w)
  check('standalone writer successors replay shared raw',both(q)==shared and both(w)==shared)
  q.locator('#tau').fill('70');click(q,'[data-apply="tau"]');click(q,'[data-cmd="measure"]')
  click(w,'[data-action="capture"]');changed=both(q)
  check('source and meter standalone actions write same existing keys observed by host',changed[0]!=shared[0] and changed[1]!=shared[1] and both(p)==changed)
  q.close();w.close();p.reload();p.wait_for_function('window.__opticalPairInspection?.().ready&&window.__opticalPairInspection().source.lease&&window.__opticalPairInspection().meter.writer',timeout=45000)
  check('host successor replays exact standalone bytes',both(p)==changed and diag(p)['meter']['session']['state']['captures'])
  click(p,'#select');status(p,'Inspect selected receipt')
  before_loss=both(p);p.evaluate("window.lossPair=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossPair.loseContext()")
  p.wait_for_function('window.__opticalPairInspection().source.lost===true')
  held=both(p);ss=json.loads(held[0])['snapshot'];check('actual host GL source durable hold, meter raw untouched, selection cancelled',held[0]!=before_loss[0] and held[1]==before_loss[1] and ss['hold'] and ss['knob'] is None and diag(p)['selection'] is None)
  check('actual lost context controls disabled',p.locator('[data-led-cmd="measure"]').is_disabled() and p.locator('[data-meter="power"]').is_disabled())
  save_raw(p,'actual-held');p.wait_for_timeout(1100);p.evaluate('window.lossPair.restoreContext()');p.wait_for_function('window.__opticalPairInspection().ready===true',timeout=30000)
  click(p,'#led-recover');check('host context restored; explicit source recovery same journal, meter unchanged',not json.loads(raw(p,L))['snapshot']['hold'] and raw(p,M)==held[1])
  p.emulate_media(color_scheme='dark');p.wait_for_function("window.__opticalPairInspection().background==='25231f'");focus(p,'both');snap(p,'07-host-dark')
  # Forced real context loss and source storage failure.
  saved=both(p)
  p.evaluate("(key)=>{const native=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw Error('QA injected quota rejection');return native.call(this,k,v)};window.lossPair=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossPair.loseContext()}",L)
  p.wait_for_function("document.querySelector('#led-status').textContent.includes('Hold not persisted')")
  check('failed actual source hold retains both previous raw, no false hold',both(p)==saved and not json.loads(raw(p,L))['snapshot']['hold'] and diag(p)['source']['engine']['readOnly'])
  p.wait_for_timeout(1100);p.evaluate('window.lossPair.restoreContext()');p.wait_for_function('window.__opticalPairInspection().ready===true',timeout=30000)
  check('restored source remains inspection-only after unpersisted hold',p.locator('[data-led-cmd="measure"]').is_disabled() and both(p)==saved);snap(p,'08-actual-failed-hold')
  save_raw(p,'fault-retained');ctx.close()
  # Narrow actual touch and same shared path (new blank origin context).
  mo=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True,color_scheme='dark')
  m=monitor(mo.new_page());ready(m);check('narrow host no horizontal overflow',m.evaluate('document.documentElement.scrollWidth<=innerWidth'));check('narrow projected overview labels visible and 13px',all(not x['hidden'] and x['font']=='13px' for x in diag(m)['labels']) and diag(m)['labels'][0]['box'][0]+diag(m)['labels'][0]['box'][2]<diag(m)['labels'][1]['box'][0])
  m.locator('[data-connector="dc"]').tap();m.locator('[data-meter="power"]').focus();m.keyboard.press('Enter')
  check('actual mobile touch and keyboard source + receiver typed events',diag(m)['source']['engine']['snapshot']['connections']['dc'] and diag(m)['meter']['session']['state']['power'])
  snap(m,'09-mobile-dark');m.emulate_media(color_scheme='light');m.wait_for_function("window.__opticalPairInspection().background==='e3d8c5'");snap(m,'10-mobile-light');mo.close()
  # Exact source tamper denial before writer acquired; no journal mutation.
  bad=b.new_context();u=monitor(bad.new_page())
  def tamper(route):
   bytes_=bytearray((base/'equipment-prototypes/11-05/current/instrument.glb').read_bytes());bytes_[-1]^=1;route.fulfill(status=200,content_type='model/gltf-binary',body=bytes(bytes_))
  u.route('**/11-05/current/instrument.glb',tamper);u.goto(origin+path);u.wait_for_function("document.querySelector('#source-status').textContent.includes('hash mismatch')")
  check('tampered donor fails closed before either writer',both(u)==(None,None) and u.locator('[data-led-cmd="on"]').is_disabled() and u.locator('[data-meter="power"]').is_disabled());bad.close()
  check('no browser errors',not errors)
  check('all requests loopback',all(r.startswith(origin+'/') or r.startswith('blob:') for r in requests))
  b.close()
except Exception as e:
 failures.append(str(e))
 if p:
  try:snap(p,'failure')
  except:pass
 raise
finally:
 result={'checks':checks,'errors':errors,'warnings':warnings,'failures':failures,'requests':requests,'files':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in out.glob('*.png')},'nativePalaceIntegrated':False,'physicalHeadsetTested':False,'measuredOptics':False}
 (out/'result.json').write_text(json.dumps(result,indent=2));srv.shutdown()
