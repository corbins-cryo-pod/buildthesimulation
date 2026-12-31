"""Actual isolated static-entry evidence; no simulated DOM writes or real equipment."""
import argparse,json,math,time,hashlib
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
args=argparse.ArgumentParser();args.add_argument('--chrome',required=True);args.add_argument('--out',required=True);args=args.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='public'));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/equipment-prototypes/03-07/current/'
KEY='bts.instrument.03-07.session.v1'
checks=[];errors=[];warnings=[];requests=set()
def check(label,result):
 assert result,label
 checks.append(label);print("PASS",label,flush=True)
def read(page):return page.evaluate('(key)=>localStorage.getItem(key)',KEY)
def state(page):return json.loads(read(page))['snapshot']
def pose(page):return json.loads(page.locator('#model').get_attribute('data-pose'))['coords']
def point(page,view,p):
 eyes={'hoist':([0,1.43,1.01],[0,1.10,.408]),'platen':([-.44,1.60,.71],[-.024,1.19,.096]),'bench':([-.69,1.20,.64],[-.7,.947,.23])}
 e,t=eyes[view]
 def sub(a,b):return [x-y for x,y in zip(a,b)]
 def dot(a,b):return sum(x*y for x,y in zip(a,b))
 def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 def norm(a):return [x/math.sqrt(dot(a,a)) for x in a]
 f=norm(sub(t,e));r=norm(cross(f,[0,1,0]));u=cross(r,f);v=sub(p,e);z=dot(v,f);s=math.tan(math.radians(43/2))
 canvas=page.locator('#model');canvas.scroll_into_view_if_needed();b=canvas.bounding_box()
 return b['x']+b['width']*(1+dot(v,r)/(z*s*b['width']/b['height']))/2,b['y']+b['height']*(1-dot(v,u)/(z*s))/2
def ray(page,view,p,expected):
 x,y=point(page,view,p);page.mouse.move(x,y);page.mouse.click(x,y)
 check('Actual source ray '+expected, page.locator('#model').get_attribute('data-last-hit')==expected)
def ready(page):
 page.goto(url);page.wait_for_function("document.querySelector('#render-state').textContent.includes('hashes verified')",timeout=45000)
def draw(page,name,full=False):
 if full:page.screenshot(path=str(out/name),full_page=True)
 else:page.locator('#model').screenshot(path=str(out/name))
def wait_motion(page,target):
 page.wait_for_function('(args)=>JSON.parse(localStorage.getItem(args[0])||"{}").snapshot?.hoodMm===args[1]',arg=[KEY,target],timeout=20000)
def hold_to(page,target):
 page.keyboard.down('q');page.keyboard.down('e')
 try:wait_motion(page,target)
 finally:page.keyboard.up('e');page.keyboard.up('q')
def view(page,name):page.locator(f'[data-view="{name}"]').click();page.wait_for_timeout(80)
def click(page,name):page.locator(f'[data-act="{name}"]').click()
def direction(page,name):
 if state(page)['direction']!=name:page.locator(f'[data-direction="{name}"]').click()
def record(page):return read(page)
def same(a,b,tol=2e-6):return all(abs(x-y)<=tol for x,y in zip(a,b))
def track(page):
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else warnings.append(m.text) if m.type=='warning' else None)
 page.on('request',lambda r:requests.add(r.url))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 print('Chrome',b.version,flush=True)
 c=b.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
 page=c.new_page();track(page);ready(page)
 page.wait_for_function("document.querySelector('#storage').textContent.includes('Exclusive local writer')")
 page.evaluate('document.fonts.ready')
 check('Fonts loaded',page.evaluate("['BTS Century','BTS Bodoni','BTS Twentieth'].every(f=>[...document.fonts].some(x=>x.family.replaceAll('\"','')===f&&x.status==='loaded'))"))
 check('Model source name and triangle count', '121 named nodes' in page.locator('#render-state').inner_text() and '16,536' in page.locator('#render-state').inner_text())
 draw(page,'01-whole-light.png',True);view(page,'hoist');draw(page,'02-hoist.png')
 page.keyboard.down('q');page.wait_for_timeout(340);check('Single held key never writes',read(page) is None)
 x,y=point(page,'hoist',pose(page)['HoistRight']);page.mouse.move(x,y);page.mouse.down()
 page.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)||"{}").snapshot?.hoodMm>=30',arg=KEY)
 page.mouse.up();page.keyboard.up('q')
 pre=record(page);pp=pose(page);check('Physical right control + separate Q moves hood partially',0<state(page)['hoodMm']<270)
 page.wait_for_timeout(480);check('Release stops movement with exact bytes and pose',record(page)==pre and pose(page)==pp)
 h=state(page)['hoodMm'];check('Actual original shell pose follows saved travel',same(pp['Inspection_cutaway_shell'],[-.024+.245*h/270,1.30+.270*h/270,.096]))
 # Genuine context loss during partial travel. No fake writes to application state.
 page.evaluate("()=>{window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()}")
 page.wait_for_function("document.querySelector('#status').textContent.includes('Durable hold')")
 held=record(page);check('Lost context durable hold, exact partial pose custody',state(page)['hold'] and state(page)['hoodMm']==h and state(page)['coupons']==json.loads(pre)['snapshot']['coupons'])
 check('No action while lost',page.locator('#left').is_disabled())
 page.evaluate('()=>window.lossExt.restoreContext()');page.wait_for_function("document.querySelector('#status').textContent.includes('Graphics restored')",timeout=45000)
 check('Restore has no automatic mutation',record(page)==held);page.locator('#recover-hold').click();check('Explicit recovery preserves actual partial travel',not state(page)['hold'] and state(page)['hoodMm']==h)
 # Real selector face, not panel, then return to UP.
 view(page,'hoist');ray(page,'hoist',[-.152,1.1044,.4193],'SelectorRelief');check('Physical selector selects down',state(page)['direction']=='down')
 ray(page,'hoist',[-.152,1.1044,.4193],'SelectorRelief');check('Physical selector selects up',state(page)['direction']=='up')
 hold_to(page,270);check('Fully open shell real source transform',same(pose(page)['Inspection_cutaway_shell'],[.221,1.57,.096]))
 view(page,'platen');draw(page,'03-open-chamber.png')
 # A is the actual same named geometry across chamber and teaching bench.
 view(page,'bench');p_a=pose(page)['WitnessCouponA'];ray(page,'bench',[p_a[0],p_a[1]+.001001,p_a[2]],'WitnessCouponA')
 check('Actual picked body held',state(page)['coupons']['A']['phase']=='held' and same(pose(page)['WitnessCouponA'],[-.41,1.27,.39]))
 page.locator('#x-offset').fill('3');old=record(page);click(page,'place');check('Outside target refused without write',record(page)==old)
 page.locator('#x-offset').fill('1');page.locator('#z-offset').fill('-1');view(page,'platen');ray(page,'platen',[-.024,1.189,.096],'PlatenSeat')
 check('Actual platen custody and exact placement',state(page)['coupons']['A']['phase']=='platen' and same(pose(page)['WitnessCouponA'],[-.023,1.189,.095]));draw(page,'04-platen-A.png')
 direction(page,'down');hold_to(page,0);check('Closed visit; same A body remains on platen',state(page)['coupons']['A']['visit'] and same(pose(page)['WitnessCouponA'],[-.023,1.189,.095]))
 old=record(page);click(page,'retrieve');check('Closed retrieval refused',record(page)==old)
 direction(page,'up');hold_to(page,270);view(page,'platen');q=pose(page)['WitnessCouponA'];ray(page,'platen',[q[0],q[1]+.001001,q[2]],'WitnessCouponA')
 check('Actual same A retrieved',state(page)['coupons']['A']['phase']=='retrieved' and state(page)['pair']['coupons']['A']['sampleId']=='DRY-A')
 view(page,'bench');click(page,'load');check('Actual loaded pose',same(pose(page)['WitnessCouponA'],[-.62,.953,.19]))
 click(page,'seat');check('Actual seated pose',same(pose(page)['WitnessCouponA'],[-.62,.928,.19]))
 ray(page,'bench',[-.65,.914,.331],'MeasureKey');check('Actual read triggers exact ideal C',state(page)['measurements']['A']['capacitanceMicroPf']==354167513 and not state(page)['measurements']['A']['physicalMeasurement'])
 check('Actual probe lowers to authored top',same(pose(page)['ProbeCarriage'],[-.62,.929001,.19]));view(page,'probe');draw(page,'05-probe-A.png')
 view(page,'bench');ray(page,'bench',[-.561,.914,.331],'ReturnKey');check('A recovered same body',state(page)['coupons']['A']['phase']=='recovered' and same(pose(page)['WitnessCouponA'],p_a) and abs(pose(page)['ProbeCarriage'][1]-.964)<2e-6)
 # B follows the same physical/custody path with explicit UI controls.
 p_b=pose(page)['WitnessCouponB'];ray(page,'bench',[p_b[0],p_b[1]+.001001,p_b[2]],'WitnessCouponB')
 page.locator('#x-offset').fill('0');page.locator('#z-offset').fill('0');click(page,'place');direction(page,'down');hold_to(page,0);direction(page,'up');hold_to(page,270);click(page,'retrieve');click(page,'load');click(page,'seat');click(page,'read')
 check('B capacitance & contact identity',state(page)['measurements']['B']['capacitanceMicroPf']==177083756 and state(page)['measurements']['B']['contactId']=='PAD-B')
 click(page,'recoverCoupon');click(page,'compare');saved=record(page)
 check('Complete actual 2:1 checkout, both recovered',state(page)['comparison']['ratioMicro']=='2000000' and all(x['phase']=='recovered' for x in state(page)['coupons'].values()))
 check('No body identity, sample revision or material modification',state(page)['pair']['coupons']['A']['revision']==0 and state(page)['pair']['coupons']['B']['revision']==0)
 with page.expect_download() as d:page.locator('#session-export').click()
 d.value.save_as(out/'session.json');check('Actual export bytes exact', (out/'session.json').read_text()==saved)
 with page.expect_download() as d:page.locator('#report-export').click()
 d.value.save_as(out/'comparison.json');rep=json.loads((out/'comparison.json').read_text());check('Actual report scope flags false',not rep['physicalMeasurement'] and not rep['materialModified'] and not rep['operationQualified'])
 other=c.new_page();ready(other);check('Competing tab read-only',other.locator('#left').is_disabled() and read(other)==saved);other.close()
 page.reload();page.wait_for_function("document.querySelector('#render-state').textContent.includes('hashes verified')");page.wait_for_function("document.querySelector('#storage').textContent.includes('Exclusive local writer')")
 check('Reload replays exact bytes and identity',record(page)==saved and state(page)['comparison']['ratioMicro']=='2000000')
 page.emulate_media(color_scheme='dark');view(page,'whole');draw(page,'06-dark-result.png',True)
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(300);draw(page,'07-narrow-dark.png',True)
 check('Narrow layout fits actual viewport',page.evaluate('document.documentElement.scrollWidth===innerWidth'));check('Narrow controls precede analysis',page.locator('.operation').bounding_box()['y']<page.locator('.analysis').bounding_box()['y'])
 # Actual explicit replacement and replay import.
 page.locator('#replace').check();page.locator('#fixture').select_option('oversize');page.locator('#new-fixture').click();check('New fixture explicit reset',state(page)['pair']['pairId']=='OX-DEMO-FIT-FAIL' and state(page)['revision']==0)
 hold_to(page,270);click(page,'pickup');click(page,'place');direction(page,'down');hold_to(page,0);direction(page,'up');hold_to(page,270);click(page,'retrieve')
 before=read(page);click(page,'load');check('Oversize bench refusal with exact retained custody',read(page)==before and state(page)['coupons']['A']['phase']=='retrieved');click(page,'returnRack');check('Unread oversize safely returned',state(page)['coupons']['A']['phase']=='rack')
 page.locator('#replace').check();page.locator('#session-file').set_input_files(str((out/'session.json').resolve()));page.wait_for_function("document.querySelector('#status').textContent.includes('Canonical session replayed')")
 check('Actual import replaces with exact original session bytes',read(page)==saved)
 # File read may finish after another genuine action; never overwrite the newer session.
 page.evaluate("()=>{window.originalText=File.prototype.text;File.prototype.text=async function(){await new Promise(r=>setTimeout(r,2000));return window.originalText.call(this)}}")
 page.locator('#replace').check();page.locator('#session-file').set_input_files(str((out/'session.json').resolve()))
 page.locator('[data-direction="down"]').click();changed=read(page)
 page.wait_for_function("document.querySelector('#status').textContent.includes('Session changed during import')")
 check('Async stale import refused without overwriting new event',changed!=saved and read(page)==changed)
 page.evaluate("()=>{File.prototype.text=window.originalText}")
 page.locator('#replace').check();page.locator('#session-file').set_input_files(str((out/'session.json').resolve()));page.wait_for_function("document.querySelector('#status').textContent.includes('Canonical session replayed')")
 check('Intentional subsequent valid import restores exact bytes',read(page)==saved)
 # Corrupt raw preserved and source unavailable fail-closed, separate contexts.
 bad=b.new_context();bp=bad.new_page();bp.add_init_script("localStorage.setItem('"+KEY+"','corrupt')");ready(bp);check('Corrupt raw retained/read-only',read(bp)=='corrupt' and bp.locator('#left').is_disabled());bad.close()
 unavailable=b.new_context();up=unavailable.new_page();up.route('**/equipment-prototypes/03-07/index.html',lambda r:r.abort());up.goto(url);up.wait_for_function("document.querySelector('#render-state').textContent.includes('unavailable')",timeout=45000)
 check('Missing exact source fails closed without persistence',up.locator('#left').is_disabled() and read(up) is None);unavailable.close()
 tampered=b.new_context();tp=tampered.new_page();tp.route('**/equipment-prototypes/03-07/index.html',lambda r:r.fulfill(status=200,content_type='text/html',body='<html>wrong bytes</html>'));tp.goto(url);tp.wait_for_function("document.querySelector('#render-state').textContent.includes('hash mismatch')",timeout=45000)
 check('Hash-tampered source fails closed without persistence',tp.locator('#left').is_disabled() and read(tp) is None);tampered.close()
 # Genuine failure to durably persist context hold must not claim success.
 page.evaluate("()=>{const n=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='bts.instrument.03-07.session.v1')throw Error('test quota');return n.call(this,k,v)};window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()}")
 page.wait_for_function("document.querySelector('#status').textContent.includes('Hold not persisted')")
 check('Failed hold write keeps exact prior bytes; no fake hold',read(page)==saved and not state(page)['hold'] and page.locator('#left').is_disabled())
 page.evaluate('()=>window.lossExt.restoreContext()');page.wait_for_function("document.querySelector('#status').textContent.includes('Graphics restored')",timeout=45000)
 check('Failed hold recovery remains inspection-only',read(page)==saved and page.locator('#left').is_disabled() and page.locator('#new-fixture').is_disabled())
 draw(page,'08-failed-persistence.png',True)
 # Actual two distinct, trusted mobile touch pointers, without keyboard.
 touch=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
 mp=touch.new_page();track(mp);ready(mp);mp.wait_for_function("document.querySelector('#storage').textContent.includes('Exclusive local writer')")
 mp.locator('#left').scroll_into_view_if_needed();bb1=mp.locator('#left').bounding_box();bb2=mp.locator('#right').bounding_box()
 cdp=touch.new_cdp_session(mp);pts=[{'x':bb1['x']+bb1['width']/2,'y':bb1['y']+bb1['height']/2,'id':1},{'x':bb2['x']+bb2['width']/2,'y':bb2['y']+bb2['height']/2,'id':2}]
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pts[0]]});mp.wait_for_timeout(350);check('Actual one mobile touch does not advance',read(mp) is None)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pts});mp.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)||"{}").snapshot?.hoodMm>=30',arg=KEY)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});touchRaw=read(mp);mp.wait_for_timeout(350);check('Two independent mobile touches advance then halt',read(mp)==touchRaw and state(mp)['hoodMm']>0 and state(mp)['hoodMm']<=270)
 mp.screenshot(path=str(out/'09-mobile-touch.png'));touch.close()
 check('No application page/console errors',not errors)
 check('All application requests local loopback',all(x.startswith('http://127.0.0.1:') for x in requests))
 result={'browser':b.version,'checks':checks,'errors':errors,'warnings':warnings,'requests':sorted(requests),'revision':json.loads(saved)['snapshot']['revision'],'sessionSHA256':hashlib.sha256(saved.encode()).hexdigest(),'physicalQuest':False,'nativePalace':False,'hardwareCalibration':False}
 (out/'result.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2),flush=True);b.close()
