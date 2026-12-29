"""Actual local Astro Palace route; trusted desktop/narrow events, no physical headset or optics.
Start the original Astro dev server (with materialized assets), in the same process namespace.
"""
import argparse,json,hashlib,math,traceback,os,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
os.environ['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
P=argparse.ArgumentParser();P.add_argument('--base',required=True);P.add_argument('--chrome',required=True);P.add_argument('--out',type=Path,required=True);P.add_argument('--dpr',type=float,default=.5);P.add_argument('--capture-after-core',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
L='bts.instrument.11-07.session.v1';M='bts.instrument.11-05.optical.v1';BNC='crystal-palace:virtual-bnc:v1'
result={'checks':[],'screens':[],'errors':[],'warnings':[],'requests':[],'failure':None,'physicalHeadsetTested':False,'measuredOptics':False,'softwareXRTested':False,'softwareDevicePixelRatio':args.dpr,'captureScope':'actual just-rendered host canvas only, not composed DOM viewport or headset'}
def checkpoint(): (args.out/'result-progress.json').write_text(json.dumps(result,indent=2))
def check(name,value,essential=True):
 result['checks'].append({'name':name,'pass':bool(value)});print(('PASS' if value else 'FAIL')+' '+name,flush=True)
 checkpoint()
 if not value and essential:raise AssertionError(name)
def raw(page,key):return page.evaluate('(k)=>localStorage.getItem(k)',key)
def store(name,text):assert isinstance(text,str);(args.out/(name+'.json')).write_text(text)
def screenshot(page,name):
 try:
  if page.evaluate("()=>document.querySelector('.palace-stage canvas').getContext('webgl2').isContextLost()"):
   result.setdefault('captureSkipped',[]).append({'name':name,'reason':'Actual graphics context lost; no rendered frame available.'});checkpoint();return
  page.evaluate("()=>{const s=document.querySelector('.palace-stage');delete s.dataset.capturedOptical;s.dataset.captureOptical='1'}")
  page.wait_for_function("document.querySelector('.palace-stage')?.dataset.capturedOptical",timeout=25000)
  raw_img=page.locator('.palace-stage').get_attribute('data-captured-optical');assert raw_img.startswith('data:image/png;base64,')
  from PIL import Image
  from io import BytesIO
  data=base64.b64decode(raw_img.split(',',1)[1]);im=Image.open(BytesIO(data)).convert('RGB')
  assert im.width>100 and im.height>100 and max(im.getextrema()[0])-min(im.getextrema()[0])>15
  (args.out/(name+'.png')).write_bytes(data);result['screens'].append(name+'.png');checkpoint()
  page.evaluate("()=>delete document.querySelector('.palace-stage').dataset.capturedOptical")
 except Exception as e:
  result.setdefault('captureFailures',[]).append({'name':name,'error':str(e)});checkpoint();print('CAPTURE TIMEOUT '+name,flush=True)

def monitor(page):
 page.on('pageerror',lambda e:result['errors'].append(str(e)))
 page.on('console',lambda c:result['warnings'].append({'type':c.type,'text':c.text}) if c.type in ('warning','error') else None)
 page.on('response',lambda r:result['requests'].append({'status':r.status,'url':r.url}))
def pan(page,id,writer=True):
 q=page.locator(f'.palace-optical-panel[data-station="{id}"][data-ready="true"]'+('[data-writer="true"]' if writer else ''))
 q.wait_for(timeout=180000);page.wait_for_timeout(350);return q
def meta(p):return p.evaluate('(p)=>Object.fromEntries(Object.entries(p.dataset))')
def act(p,id):
 print('START trusted DOM control '+id,flush=True);result['waitingStage']='trusted DOM control '+id;checkpoint()
 button=p.locator(f'[data-optical-action="{id}"]')
 xy=button.evaluate('''e=>{e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(document.elementFromPoint(x,y)!==e)throw Error('Control occluded');return {x,y}}''')
 p.page.mouse.click(xy['x'],xy['y']);print('FINISH trusted DOM control '+id,flush=True)

def text(p):return p.locator('.palace-optical-status').inner_text()
def route(page,id):
 page.goto(args.base+'/simulations/crystal-palace/?location=instrument-'+id+'&optical-evidence=1&hour=12',wait_until='domcontentloaded',timeout=180000)
 page.locator('.palace-stage').scroll_into_view_if_needed(timeout=60000)
def direct(page,p,choices,expected_key,expected_action=None):
 targets=json.loads(meta(p).get('rayTargets','{}'))
 available=[k for k in choices if k in targets];check('actual named source ray visible: '+str(choices),bool(available),essential=False)
 if not available:return None
 expected_action=expected_action or available[0]
 target=targets[available[0]]
 result['waitingStage']='trusted model ray '+available[0];checkpoint();print('START trusted model ray '+available[0],flush=True)
 before=raw(page,expected_key)
 page.mouse.click(target['x'],target['y'])
 try:page.wait_for_function('([k,old])=>localStorage.getItem(k)!==old',arg=[expected_key,before],polling=100,timeout=30000)
 except Exception:
  check('actual trusted physical pointer changed original journal',False,essential=False);return None
 after=json.loads(raw(page,expected_key));event=after['events'][-1]
 check('actual trusted pointer at '+target['node']+' dispatched '+expected_action,event.get('action')==expected_action if expected_key==L else event['action']['type']==expected_action)
 result.setdefault('rayHits',[]).append({'candidate':available[0],**target,'event':event})
 if page.evaluate('!!document.pointerLockElement'):page.keyboard.press('Escape')
 return available[0]
def lose(page):
 page.evaluate("""()=>{const gl=document.querySelector('.palace-stage canvas').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual WebGL loss extension unavailable');e.loseContext()}""")
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=browser.new_context(viewport={'width':1200,'height':900},device_scale_factor=args.dpr,reduced_motion='reduce')
 page=ctx.new_page();monitor(page)
 try:
  route(page,'11-07');src=pan(page,'11-07');s=meta(src);result['sourcePlacement']=s
  check('actual entry original Palace URL and registered native source',page.url.startswith(args.base+'/simulations/crystal-palace/') and s['sourceHash']=='3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0' and s['rootScale']=='1,1,1' and s['plinthSupported']=='true')
  check('no same-ID legacy iframes and no source journal on initial observation',page.locator('iframe[data-instrument="11-07"],iframe[data-instrument="11-05"]').count()==0 and raw(page,L) is None and raw(page,M) is None)
  patch_before=raw(page,BNC);checkpoint()
  result['waitingStage']='trusted model ray source';checkpoint()
  used=direct(page,src,['connect:electrical','connect:source','connect:receiver','connect:dc'],L,'connect');used=used.split(':')[-1] if used else None
  for a in ['electrical','dc','source','receiver']:
   if a!=used:act(src,a)
  for _ in range(4):act(src,'limit')
  act(src,'full');act(src,'measure')
  source_raw=raw(page,L);source=json.loads(source_raw);receipt=source['snapshot']['last']
  check('actual source complete current receipt, 1 to 0.4 mW authored',receipt and math.isclose(receipt['outputPower_mW'],.4,abs_tol=1e-12) and source['snapshot']['limit_mA']==1000)
  store('source-recorded',source_raw);(args.out/'receipt.json').write_text(json.dumps(receipt,indent=2))
  act(src,'visit');meter=pan(page,'11-05');m=meta(meter);result['meterPlacement']=m
  check('actual navigation to registered meter with same previously observed source',m['sourceHash']=='41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33' and m['rootScale']=='1,1,1' and m['plinthSupported']=='true' and m['sourceObserved']=='true')
  used=direct(page,meter,['power','db9','fiber'],M)
  for a in ['power','db9','fiber']:
   if a!=used:act(meter,a)
  meter_before=raw(page,M);check('prepared receiver state is exactly three original actions',len(json.loads(meter_before)['events'])==3)
  act(meter,'select');page.wait_for_function("document.querySelector('.palace-optical-panel').dataset.receipt.length>0",polling=100,timeout=30000)
  selected=json.loads(meta(meter)['receipt'])
  check('operator selection alone writes neither original session',raw(page,L)==source_raw and raw(page,M)==meter_before)
  act(meter,'cancel');check('explicit cancellation retains both original sessions',raw(page,L)==source_raw and raw(page,M)==meter_before and meta(meter)['receipt']=='')
  act(meter,'select');page.wait_for_function("document.querySelector('.palace-optical-panel').dataset.receipt.length>0",polling=100,timeout=30000)
  act(meter,'confirm');meter_raw=raw(page,M);events=json.loads(meter_raw)['events']
  check('one original meter input only and source unchanged',len(events)==4 and events[-1]['action']['type']=='input' and events[-1]['action']['receipt']==receipt and raw(page,L)==source_raw)
  check('selected source fingerprint and planes explicitly exposed',len(selected['sha256'])==64 and selected['planes']==receipt['referencePlanes']);(args.out/'selection.json').write_text(json.dumps(selected,indent=2));store('meter-confirmed',meter_raw)
  act(meter,'select');page.wait_for_function("document.querySelector('.palace-optical-status').textContent.includes('Duplicate receipt')",polling=100,timeout=30000)
  check('duplicate receipt refusal has no journal write',raw(page,L)==source_raw and raw(page,M)==meter_raw)
  result['waitingStage']='standalone peer navigation';checkpoint();print('START standalone peer navigation',flush=True)
  peer=ctx.new_page();monitor(peer);peer.goto(args.base+'/equipment-prototypes/11-07/current/index.html',wait_until='domcontentloaded',timeout=90000)
  peer.locator('#render-state').filter(has_text='Original authored geometry').wait_for(timeout=60000)
  peer.locator('#storage').filter(has_text='Inspection only').wait_for(timeout=60000)
  check('actual standalone source peer sees original stored bytes without writer lease',raw(peer,L)==source_raw and peer.locator('[data-connector="electrical"]').is_disabled());peer.close()
  result['waitingStage']='standalone peer navigation';checkpoint();print('START standalone peer navigation',flush=True)
  peer=ctx.new_page();monitor(peer);peer.goto(args.base+'/equipment-prototypes/11-05/current/index.html',wait_until='domcontentloaded',timeout=90000)
  peer.locator('#render-state').filter(has_text='Exact donor').wait_for(timeout=60000)
  peer.locator('#storage').filter(has_text='Read-only inspection').wait_for(timeout=60000)
  check('actual standalone meter peer sees original raw read-only',raw(peer,M)==meter_raw and peer.locator('[data-action="power"]').is_disabled());peer.close()
  check('legacy BNC patch graph byte exact throughout optical operations',raw(page,BNC)==patch_before)
  result['waitingStage']='actual host GL loss';checkpoint();print('START actual host GL loss',flush=True)
  lose(page);page.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.hold',arg=L,polling=100,timeout=30000)
  held=raw(page,L);check('actual host graphics loss records one LED durable hold, no meter changes',len(json.loads(held)['events'])==len(source['events'])+1 and raw(page,M)==meter_raw)
  store('source-held',held);store('meter-after-loss',raw(page,M))
  page.close();result['waitingStage']='standalone peer navigation';checkpoint();print('START standalone peer navigation',flush=True)
  peer=ctx.new_page();monitor(peer);peer.goto(args.base+'/equipment-prototypes/11-07/current/index.html',wait_until='domcontentloaded',timeout=90000)
  peer.locator('#storage').filter(has_text='Exclusive local writer').wait_for(timeout=60000)
  check('standalone successor owns same source lease and exact held bytes',raw(peer,L)==held);peer.close()
  page=ctx.new_page();monitor(page);route(page,'11-07');src=pan(page,'11-07')
  check('actual Palace reload exactly replays held original raw',raw(page,L)==held and 'Persisted hold' in text(src));act(src,'recover')
  before_fault=raw(page,L);store('source-before-fault',before_fault)
  page.evaluate("(key)=>{const w=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('Test quota fault','QuotaExceededError');return w.call(this,k,v)}}",L)
  lose(page);page.wait_for_timeout(2000);check('actual failed durable hold retains previous source and meter bytes',raw(page,L)==before_fault and raw(page,M)==meter_raw);store('source-fault-retained',raw(page,L))
  page.close();ctx.close();result['waitingStage']='narrow actual route';checkpoint();print('START narrow actual route',flush=True)
  narrow=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=args.dpr,is_mobile=True,has_touch=True,reduced_motion='reduce')
  q=narrow.new_page();monitor(q);route(q,'11-05');np=pan(q,'11-05')
  check('actual narrow viewport controls fully within viewport, no horizontal overflow',np.evaluate('(p)=>{const r=p.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&p.scrollWidth<=p.clientWidth+1}'))
  result['waitingStage']='core finished';checkpoint()
  if args.capture_after_core:screenshot(q,'08-narrow-meter')
  narrow.close()
 except Exception as e:
  result['failure']=str(e);traceback.print_exc();checkpoint()
  try:result['lastBody']=page.locator('body').inner_text(timeout=5000)[:10000];checkpoint()
  except Exception:pass
  # Do not block on any compositor or canvas capture after a failed core step.
 finally:
  (args.out/'result.json').write_text(json.dumps(result,indent=2));browser.close()
if result['failure'] or any(not c['pass'] for c in result['checks']):raise SystemExit(1)
