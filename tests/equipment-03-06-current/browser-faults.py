"""Separate narrow touch, source integrity refusal and persistence-failure evidence."""
import argparse,functools,http.server,threading,json,urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);a=p.parse_args()
root=Path(a.public).resolve();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/equipment-prototypes/03-06/current/'
KEY='bts.instrument.03-06.cold-session.v1';checks=[];errors=[];traffic=[]
def check(k,v):
 assert v,k
 checks.append(k)
def reg(page):
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text)if m.type=='error'else None);page.on('request',lambda r:traffic.append(r.url))
def audit(p):return p.evaluate('fijiCurrentAudit()')
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark')
  page=c.new_page();reg(page);page.goto(url);page.wait_for_function('window.fijiCurrentAudit && fijiCurrentAudit().canWrite && fijiCurrentAudit().frames>0')
  check('system dark background and floor',audit(page)['scene']['background']=='302c26' and audit(page)['scene']['floor']=='40382c')
  check('narrow no spill',page.evaluate('document.documentElement.scrollWidth===innerWidth&&innerWidth===390'))
  page.locator('[data-action="VENT"]').tap();page.wait_for_function("fijiCurrentAudit().state.pressure==='vented'");check('trusted mobile tap accepts VENT',audit(page)['events'][-1]['command']=={'type':'VENT'})
  page.locator('[data-toggle="lid"]').tap();page.wait_for_function("fijiCurrentAudit().state.lid==='open'&&!fijiCurrentAudit().flight");check('trusted mobile tap moves source lid',audit(page)['pose']['axis'][0]==1)
  page.locator('[data-toggle="lid"]').focus();page.keyboard.press('Enter');page.wait_for_function("fijiCurrentAudit().state.lid==='closed'&&!fijiCurrentAudit().flight");check('keyboard operation',audit(page)['events'][-1]['command']['type']=='CLOSE_LID')
  page.screenshot(path=str(out/'narrow-controls.png'));raw=audit(page)['raw'];(out/'prior-session.json').write_text(raw)
  page.evaluate("""() => {const original=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k==='bts.instrument.03-06.cold-session.v1')throw new DOMException('QA quota failure','QuotaExceededError');return original.call(this,k,v)}}""")
  page.locator('[data-action="PUMP"]').tap()
  check('real browser refused injected quota failure',not audit(page)['canWrite'] and audit(page)['state']['pressure']=='vented' and audit(page)['raw']==raw and page.evaluate(f"localStorage.getItem('{KEY}')")==raw)
  check('failure surfaced and commands disabled','Persistence failed' in page.locator('#status').inner_text() and page.locator('[data-action="PUMP"]').is_disabled())
  page.screenshot(path=str(out/'quota-hold.png'))
  page.reload();page.wait_for_function('fijiCurrentAudit().canWrite');check('reload after fault replays exact prior bytes',audit(page)['raw']==raw and audit(page)['state']['pressure']=='vented')
  c2=b.new_context(viewport={'width':1000,'height':800})
  bad=c2.new_page();reg(bad)
  def tamper(route):
   response=route.fetch();data=bytearray(response.body());data[200]^=1;route.fulfill(response=response,body=bytes(data))
  bad.route('**/instrument.glb',tamper);bad.goto(url);bad.wait_for_function("document.querySelector('#loading').textContent.includes('integrity mismatch')")
  check('actual tampered GLB refuses source and writer',not audit(bad)['canWrite'] and not audit(bad)['writer'] and audit(bad)['source'] is None)
  check('tampered source makes no journal',bad.evaluate(f"localStorage.getItem('{KEY}')") is None)
  bad.screenshot(path=str(out/'source-refusal.png'))
  check('loopback only',all(urllib.parse.urlparse(u).hostname=='127.0.0.1' or u.startswith('blob:') for u in traffic))
  check('no unhandled page errors',not errors)
  (out/'metrics.json').write_text(json.dumps({'checks':checks,'errors':errors,'browser':b.version,'physicalQuest':False,'operationQualified':False},indent=2)+'\n')
  b.close()
finally:
 s.shutdown()
