"""Run against the candidate's real static entry point, Chromium WebGL software rendering.
No physical headset or real hardware test is implied."""
from pathlib import Path
import os, json, http.server, threading, tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
PUBLIC=Path(os.environ.get('BTS_PUBLIC',ROOT/'public'))
OUT=Path(os.environ.get('BTS_QA_OUT',tempfile.gettempdir()))/'bts-08-02-browser'
OUT.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=PUBLIC,**kw)
 def log_message(self,*_): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/equipment-prototypes/08-02/current/'
def ready(p,phase=None):
 p.wait_for_function("ph=>!!window.wedgeAudit&&wedgeAudit().now>=wedgeAudit().readyAt&&(!ph||wedgeAudit().phase===ph)",arg=phase,timeout=45000)
def click(p,x):p.locator('#'+x).click()
def action(p,x,phase=None):click(p,x);ready(p,phase)
def set_input(p,x,v):p.locator('#'+x).fill(str(v));p.locator('#'+x).press('Tab');ready(p)
def cycle(p):
 for key,phase in [('aim-a','reset'),('semi','search1'),('semi','loop'),('aim-b','loop'),('semi','search2'),('semi','reset')]:action(p,key,phase)
def pointer_bond(p,key,search):
 action(p,key)
 p.locator('#scene canvas').scroll_into_view_if_needed()
 pt=p.evaluate("wedgeControlPoint('gesture')");assert pt,'No visible physical Semi Auto hit'
 assert p.evaluate("p=>document.elementFromPoint(p.x,p.y)?.tagName==='CANVAS'",pt),pt
 p.mouse.move(pt['x'],pt['y']);p.mouse.down()
 ready(p,search);p.wait_for_function('Math.abs(wedgeAudit().scene.tipLiftM-.00009)<=.00002',timeout=30000)
 p.mouse.up();ready(p)
def physical_click(p,kind):
 p.locator('#scene canvas').scroll_into_view_if_needed()
 pt=p.evaluate("kind=>wedgeControlPoint(kind)",kind);assert pt,'No visible physical '+kind+' surface'
 assert p.evaluate("q=>document.elementFromPoint(q.x,q.y)?.tagName==='CANVAS'",pt),pt
 p.mouse.click(pt['x'],pt['y']);ready(p)
def begin_physical_hold(p):
 action(p,'aim-a','reset');p.locator('[data-view=front]').click()
 p.locator('#scene canvas').scroll_into_view_if_needed()
 pt=p.evaluate("wedgeControlPoint('gesture')");assert pt
 p.mouse.move(pt['x'],pt['y']);p.mouse.down();ready(p,'search1')
 p.wait_for_function('Math.abs(wedgeAudit().scene.tipLiftM-.00009)<=.00002',timeout=30000)
 return pt
def download(p,id):
 with p.expect_download() as packet:click(p,id)
 return json.loads(Path(packet.value.path()).read_text())
def watch(p,errors):
 p.on('pageerror',lambda e:errors.append(str(e)))
 return p
checks=[];errs=[]
with sync_playwright() as w:
 chrome=os.environ.get('WORKSHOP_CHROME') or w.chromium.executable_path
 browser=w.chromium.launch(executable_path=chrome,args=['--no-sandbox','--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=watch(browser.new_page(viewport={'width':1300,'height':985},accept_downloads=True),errs)
 try:
  page.goto(URL);ready(page)
  assert page.evaluate('wedgeAudit().leaseOwner'),page.locator('#status').inner_text()
  page.screenshot(path=OUT/'front.png')
  assert 'cannot fit' in page.locator('#compat-result').inner_text()
  page.locator('#compat-channel').select_option('64');page.locator('#compat-face').select_option('bottom')
  assert 'cannot fit' in page.locator('#compat-result').inner_text()
  # Physical power rocker on the original detailed mesh.
  page.locator('#scene canvas').scroll_into_view_if_needed()
  pt=page.evaluate("wedgeControlPoint('power')");assert pt,'No visible physical rocker hit'
  page.mouse.click(pt['x'],pt['y']);ready(page)
  assert page.locator('#power').get_attribute('aria-pressed')=='true','physical power rocker did not change state'
  # The actual named LOOP keys operate the source-supported control, using
  # bounded teaching increments and the physical 20x4 LCD as a readout.
  page.locator('[data-view=controls]').click();physical_click(page,'loopMinus')
  page.wait_for_function("wedgeAudit().apex===150&&wedgeAudit().scene.lcdRows[2].includes('150 UM')")
  assert all(len(row)==20 for row in page.evaluate('wedgeAudit().scene.lcdRows'))
  page.screenshot(path=OUT/'controls.png')
  page.locator('[data-view=display]').click();page.screenshot(path=OUT/'lcd.png')
  page.locator('[data-view=controls]').click();physical_click(page,'loopPlus')
  page.wait_for_function("wedgeAudit().apex===160&&wedgeAudit().scene.lcdRows[2].includes('160 UM')")
  page.locator('[data-view=front]').click()
  prior=page.evaluate('wedgeAudit().events');physical_click(page,'stitch')
  assert 'does not yet model stitch' in page.locator('#status').inner_text().lower()
  assert page.evaluate('wedgeAudit().events')==prior
  click(page,'mount');ready(page)
  # Physical mouse translation under the actual cabinet occlusion checks.
  initial=page.evaluate('wedgeAudit().scene.stage')
  pt=page.evaluate("wedgeControlPoint('mouseDrag')");assert pt,'No visible physical Multi Mouse drag surface'
  page.mouse.move(pt['x'],pt['y']);page.mouse.down();page.mouse.move(pt['x']+22,pt['y']-7,steps=4);page.mouse.up();ready(page)
  moved=page.evaluate('wedgeAudit().scene.stage')
  assert moved!=initial,'Real mouse drag did not translate the stage'
  # Theme should redraw the actual viewer without changing article state.
  page.locator('[data-theme-toggle]').click()
  assert page.evaluate("document.documentElement.dataset.theme==='dark'")
  page.screenshot(path=OUT/'dark.png')
  page.locator('[data-theme-toggle]').click()
  for view in ['rear','side','micro']:
   page.locator('[data-view='+view+']').click();page.screenshot(path=OUT/(view+'.png'))
   if view=='rear':
    for control in ['power','gesture','mouseDrag']:
     assert page.evaluate("control=>wedgeControlPoint(control)===null",control),'Rear ray selected a cabinet-occluded physical control: '+control
  page.locator('[data-view=front]').click()
  set_input(page,'apex',120);click(page,'trial');assert '-12.30' in page.locator('#result').inner_text()
  cycle(page);assert page.evaluate('wedgeAudit().revision===0&&wedgeAudit().accepted===0')
  set_input(page,'apex',160);click(page,'trial');assert '26.10' in page.locator('#result').inner_text()
  page.locator('[data-view=front]').click()
  pointer_bond(page,'aim-a','search1');assert page.evaluate('wedgeAudit().pending')
  page.locator('[data-view=controls]').click();physical_click(page,'loopPlus')
  assert 'finish or cancel' in page.locator('#status').inner_text().lower()
  assert page.evaluate('wedgeAudit().apex===160&&wedgeAudit().pending')
  page.locator('[data-view=front]').click()
  pointer_bond(page,'aim-b','search2');assert page.evaluate('wedgeAudit().revision===1&&wedgeAudit().accepted===1')
  original=download(page,'export');session=download(page,'run-export')
  assert original['revision']==1 and len(original['connectivity']['edges'])==1
  assert original['connectivity']['measuredElectricalContinuity'] is False
  assert any('COLLISION' in e.get('assessment',{}).get('issues',[]) for e in session['events'])
  page.locator('[data-view=work]').click();page.screenshot(path=OUT/'tool.png')
  assert any(e['action']=='loopDelta' and e['ok'] and e['payload']['deltaUm']==-10 for e in session['events'])
  assert any(e['action']=='loopDelta' and not e['ok'] for e in session['events'])
  checks.append('Actual physical LOOP−/+ keys update model 20×4 LCD and durable operation; refuse in-cycle change; identified Stitch does not accidentally move stage')
  checks.append('Physical model rocker, direct stage drag, two actual Multi Mouse holds; theme, blocked and passing ribbon; finite geometry exports')
  page.reload();ready(page)
  assert page.evaluate('wedgeAudit().revision===1&&wedgeAudit().accepted===1')
  assert download(page,'export')==original
  click(page,'load-example');assert 'remove the coupon' in page.locator('#status').inner_text().lower()
  click(page,'mount');ready(page);click(page,'load-example');ready(page)
  assert page.evaluate('wedgeAudit().accepted===0')
  assert page.locator('#archives option').count()==1
  assert download(page,'archive-export')['revision']==1
  checks.append('Reload retained exact assembly; mounted replacement refused; archived original run export restored')
  page.close()
  p2=watch(browser.new_page(viewport={'width':390,'height':830},has_touch=True,is_mobile=True,color_scheme='dark',accept_downloads=True),errs)
  p2.goto(URL);ready(p2)
  p2.locator('#import').set_input_files({'name':'run.json','mimeType':'application/json','buffer':json.dumps(session).encode()})
  p2.wait_for_function('wedgeAudit().revision===1')
  assert download(p2,'export')==original
  assert p2.evaluate('document.documentElement.scrollWidth===innerWidth')
  p2.screenshot(path=OUT/'mobile.png',full_page=True)
  checks.append('Mobile 390px/dark imported portable workpiece with exact accepted assembly and no horizontal overflow')
  p2.close()
  # Separate browser profile: interrupted first contact never becomes a link.
  ctx3=browser.new_context(viewport={'width':1180,'height':900},accept_downloads=True)
  p3=watch(ctx3.new_page(),errs)
  p3.add_init_script("window.testPageShowPersisted=null;window.addEventListener('pageshow',e=>{window.testPageShowPersisted=e.persisted;});")
  p3.goto(URL);ready(p3)
  click(p3,'power');click(p3,'mount');action(p3,'aim-a','reset');action(p3,'semi','search1');action(p3,'semi','loop')
  assert p3.evaluate('wedgeAudit().pending&&wedgeAudit().revision===0')
  p3.reload();ready(p3,'reset');assert p3.evaluate('!wedgeAudit().pending&&wedgeAudit().revision===0')
  # Trusted pointercapture loss after a real mouse press must cancel rather
  # than treating the subsequent physical mouse-up as a bonding release.
  p3.evaluate("""()=>{const c=document.querySelector('#scene canvas'); window.testPointer={captured:null,downTrusted:false,lost:false}; window.addEventListener('pointerdown',e=>{if(e.target===c){window.testPointer.captured=e.pointerId;window.testPointer.downTrusted=e.isTrusted;}},{capture:true}); c.addEventListener('lostpointercapture',e=>{window.testPointer.lost=e.isTrusted;});}""")
  pt=begin_physical_hold(p3)
  p3.evaluate("""()=>{const c=document.querySelector('#scene canvas'),id=window.testPointer.captured;if(!window.testPointer.downTrusted||!c.hasPointerCapture(id))throw Error('Trusted physical press did not capture pointer');c.releasePointerCapture(id);}""")
  p3.mouse.move(pt['x']+1,pt['y']+1);p3.wait_for_function('window.testPointer.lost')
  ready(p3,'reset');p3.mouse.up();assert p3.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  # A second tab cannot take the station lease even before an actual write.
  p4=watch(ctx3.new_page(),errs);p4.goto(URL);ready(p4)
  assert p3.evaluate('wedgeAudit().leaseOwner') and not p4.evaluate('wedgeAudit().leaseOwner')
  assert 'another editor' in p4.locator('#status').inner_text().lower()
  original_locked=download(p4,'run-export');click(p4,'semi');assert download(p4,'run-export')==original_locked
  assert 'inspection and export only' in p4.locator('#status').inner_text().lower()
  # Actual focus transfer (not a synthetic event) while a physical search is
  # held. Explicitly verify the browser's trusted blur signal before checking.
  p3.bring_to_front();p3.wait_for_function('document.hasFocus()')
  p3.evaluate("()=>{window.testBlur=false;window.addEventListener('blur',e=>{window.testBlur=e.isTrusted;},{once:true});}")
  pt=begin_physical_hold(p3);p4.bring_to_front()
  p3.wait_for_function('window.testBlur&&!document.hasFocus()');ready(p3,'reset')
  p3.mouse.up();assert p3.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  # Real navigation releases the lifetime lease. The previous page, if
  # restored from BFCache, remains frozen or acquires a fresh read-only lease.
  page_before=download(p3,'run-export');p3.goto('about:blank')
  p4.reload();ready(p4);assert p4.evaluate('wedgeAudit().leaseOwner')
  assert download(p4,'run-export')==page_before
  p3.go_back();ready(p3);assert not p3.evaluate('wedgeAudit().leaseOwner')
  p3.wait_for_function("typeof window.testPageShowPersisted==='boolean'")
  back_cached=p3.evaluate('window.testPageShowPersisted')
  a=download(p3,'run-export');click(p3,'semi');assert download(p3,'run-export')==a
  p4.close();p3.reload();ready(p3);assert p3.evaluate('wedgeAudit().leaseOwner')
  checks.append('Trusted pointer capture loss and actual window blur prevent any tentative bond from committing')
  checks.append('Exclusive same-origin editor lease rejects other writer, preserves inspect/export, releases on page navigation and permits handoff; previous page cannot mutate; pageshow.persisted='+str(back_cached))
  checks.append('Mid-cycle reload raises head and cancels pending contact')
  ctx3.close()
  # API absence must fail closed without suppressing detailed model inspection
  # or the portable run export. A separate context does not share the lease.
  p5=watch(browser.new_page(viewport={'width':1080,'height':900},accept_downloads=True),errs)
  p5.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true})")
  p5.goto(URL);ready(p5)
  assert not p5.evaluate('wedgeAudit().leaseOwner')
  assert 'inspection and export only' in p5.locator('#status').inner_text().lower()
  old=download(p5,'run-export')
  click(p5,'power');assert download(p5,'run-export')==old
  assert p5.evaluate('wedgeAudit().revision===0&&wedgeAudit().storageBlocked')
  checks.append('Actual Chromium API-disabled context remains detailed-model inspection/export-only; cannot mutate')
  assert not errs,errs
 except Exception:
  for i,p in enumerate([p for c in browser.contexts for p in c.pages]):
   try:p.screenshot(path=OUT/f'failure-{i}.png');(OUT/f'failure-{i}.txt').write_text(p.locator('body').inner_text()[:12000])
   except Exception:pass
  raise

 browser.close()
print(json.dumps({'scope':'Chromium WebGL software rendering and DOM access; no physical headset','checks':checks,'screenshots':[str(OUT/x) for x in ['front.png','controls.png','lcd.png','tool.png','mobile.png','dark.png','rear.png','side.png','micro.png']]},indent=2))
