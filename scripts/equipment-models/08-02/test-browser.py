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
  page.screenshot(path=OUT/'front.png')
  assert 'cannot fit' in page.locator('#compat-result').inner_text()
  page.locator('#compat-channel').select_option('64');page.locator('#compat-face').select_option('bottom')
  assert 'cannot fit' in page.locator('#compat-result').inner_text()
  # Physical power rocker on the original detailed mesh.
  page.locator('#scene canvas').scroll_into_view_if_needed()
  pt=page.evaluate("wedgeControlPoint('power')");assert pt,'No visible physical rocker hit'
  page.mouse.click(pt['x'],pt['y']);ready(page)
  assert page.locator('#power').get_attribute('aria-pressed')=='true','physical power rocker did not change state'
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
  page.locator('[data-view=front]').click()
  set_input(page,'apex',120);click(page,'trial');assert '-12.30' in page.locator('#result').inner_text()
  cycle(page);assert page.evaluate('wedgeAudit().revision===0&&wedgeAudit().accepted===0')
  set_input(page,'apex',160);click(page,'trial');assert '26.10' in page.locator('#result').inner_text()
  page.locator('[data-view=front]').click()
  pointer_bond(page,'aim-a','search1');assert page.evaluate('wedgeAudit().pending')
  pointer_bond(page,'aim-b','search2');assert page.evaluate('wedgeAudit().revision===1&&wedgeAudit().accepted===1')
  original=download(page,'export');session=download(page,'run-export')
  assert original['revision']==1 and len(original['connectivity']['edges'])==1
  assert original['connectivity']['measuredElectricalContinuity'] is False
  assert any('COLLISION' in e.get('assessment',{}).get('issues',[]) for e in session['events'])
  page.locator('[data-view=work]').click();page.screenshot(path=OUT/'tool.png')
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
  p2=watch(browser.new_page(viewport={'width':390,'height':830},has_touch=True,is_mobile=True,color_scheme='dark',accept_downloads=True),errs)
  p2.goto(URL);ready(p2)
  p2.locator('#import').set_input_files({'name':'run.json','mimeType':'application/json','buffer':json.dumps(session).encode()})
  p2.wait_for_function('wedgeAudit().revision===1')
  assert download(p2,'export')==original
  assert p2.evaluate('document.documentElement.scrollWidth===innerWidth')
  p2.screenshot(path=OUT/'mobile.png',full_page=True)
  checks.append('Mobile 390px/dark imported portable workpiece with exact accepted assembly and no horizontal overflow')
  # Separate browser profile: interrupted first contact never becomes a link.
  p3=watch(browser.new_page(viewport={'width':1180,'height':900}),errs);p3.goto(URL);ready(p3)
  click(p3,'power');click(p3,'mount');action(p3,'aim-a','reset');action(p3,'semi','search1');action(p3,'semi','loop')
  assert p3.evaluate('wedgeAudit().pending&&wedgeAudit().revision===0')
  p3.reload();ready(p3,'reset');assert p3.evaluate('!wedgeAudit().pending&&wedgeAudit().revision===0')
  # Two tabs of the same storage origin must not silently overwrite.
  p4=watch(p3.context.new_page(),errs);p4.goto(URL);ready(p4)
  action(p4,'aim-b','reset');p3.wait_for_function("document.querySelector('#status').textContent.includes('Another browser tab')")
  before=p3.evaluate('wedgeAudit().revision');click(p3,'semi');assert p3.evaluate('wedgeAudit().revision')==before
  assert 'frozen' in p3.locator('#status').inner_text().lower()
  checks.append('Stale same-profile tab is frozen and cannot overwrite the winning saved run')
  checks.append('Mid-cycle reload raises head and cancels pending contact')
  assert not errs,errs
 except Exception:
  for i,p in enumerate([p for c in browser.contexts for p in c.pages]):
   try:p.screenshot(path=OUT/f'failure-{i}.png');(OUT/f'failure-{i}.txt').write_text(p.locator('body').inner_text()[:12000])
   except Exception:pass
  raise

 browser.close()
print(json.dumps({'scope':'Chromium WebGL software rendering and DOM access; no physical headset','checks':checks,'screenshots':[str(OUT/x) for x in ['front.png','tool.png','mobile.png','dark.png','rear.png','side.png','micro.png']]},indent=2))
