import argparse,json,os,threading,http.server,functools,urllib.parse,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser()
P.add_argument('--public',required=True);P.add_argument('--out',required=True);P.add_argument('--chrome',default='/usr/bin/chromium')
args=P.parse_args();root=Path(args.public).resolve();out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/equipment-prototypes/03-06/current/'
N='bts.instrument.03-06.cold-session.v1'
checks=[];errors=[];network=[]
def check(name,predicate):
 assert predicate,name
 checks.append(name)
def audit(p):return p.evaluate('fijiCurrentAudit()')
def ready(p,writer=True):
 p.wait_for_function("window.fijiCurrentAudit && fijiCurrentAudit().source && fijiCurrentAudit().frames>0")
 if writer:p.wait_for_function("fijiCurrentAudit().canWrite")
 else:p.wait_for_function("!fijiCurrentAudit().writer")
def settled(p):p.wait_for_function("!fijiCurrentAudit().flight")
def press(p,action,accepted=True):
 before=audit(p);loc=p.locator('[data-action="'+action+'"]')
 loc.click();settled(p);after=audit(p)
 check('action '+action, len(after['events'])==len(before['events'])+(1 if accepted else 0) and (accepted or after['raw']==before['raw']))
 return after
def toggle(p,name,action):
 before=audit(p);p.locator('[data-toggle="'+name+'"]').click();settled(p);after=audit(p)
 check('toggle '+action, after['events'][-1]['command']['type']==action and len(after['events'])==len(before['events'])+1)
 return after
def screenshot(p,name,canvas=False):
 p.wait_for_timeout(120);(p.locator('#viewport') if canvas else p).screenshot(path=str(out/name))
def reg(p):
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.on('request',lambda r:network.append(r.url))
def ray(p,node,expected_action,expected_event):
 b=p.locator('#model').bounding_box();a=audit(p);v=a['scene']['projections'][node]
 check('physical projection '+node,v['visible'])
 p.mouse.click(b['x']+v['x'],b['y']+v['y']);settled(p);after=audit(p)
 check('trusted named ray '+node,after['lastHit'] and after['lastHit']['action']==expected_action and len(after['events'])==len(a['events'])+1 and after['events'][-1]['command']['type']==expected_event)
 return after
def dump(path,data):path.write_text(json.dumps(data,indent=2)+'\n')
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
  ctx=browser.new_context(viewport={'width':1500,'height':1000},device_scale_factor=1,color_scheme='light',accept_downloads=True)
  page=ctx.new_page();reg(page);page.goto(url);ready(page)
  initial=audit(page);check('exact source',initial['source']=='a218db529d9213509c9955c75df80417c8ce70fc4d04f04bcfea2990c8744e2e' and initial['triangles']==43712 and len(initial['nodes'])==32)
  page.evaluate('document.fonts.ready')
  fonts=page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].map(f=>document.fonts.check('16px '+f))")
  check('site fonts ready',all(fonts));check('light scheme',initial['scene']['background']=='d7cebf')
  screenshot(page,'01-system-light.png');page.wait_for_timeout(300);idle=audit(page)['frames'];page.wait_for_timeout(300);check('idle renderer does not redraw',audit(page)['frames']==idle)
  press(page,'EXTEND',False);press(page,'VENT')
  page.locator('[data-view="lock"]').click();page.wait_for_timeout(200)
  dump(out/'lock-projection.json',audit(page))
  ray(page,'LoadDoorPivot','lid','OPEN_LID')
  screenshot(page,'02-lid-open.png',True)
  ray(page,'InertCarrier','sample','LOAD');toggle(page,'lid','CLOSE_LID');press(page,'PUMP');page.locator('[data-view="transfer"]').click();page.wait_for_timeout(150);ray(page,'GateSlide','gate','OPEN_GATE')
  before=audit(page);check('cutaway uses original named covers',not before['scene']['covers'])
  screenshot(page,'03-lock-seat.png',True);dump(out/'transfer-before.json',before)
  press(page,'LIFT');press(page,'EXTEND');after=press(page,'LOWER')
  check('actual carrier at receiver',after['state']['custody']=='reactor' and all(abs(a-b)<1e-6 for a,b in zip(after['scene']['carrier'],after['scene']['receiver'])))
  check('source gate lifted 80 mm',abs(after['scene']['gateY']-.08)<1e-6)
  screenshot(page,'04-receiver.png',True)
  check('physical labels shown',all(l['visible']and l['bounds']['width']<=160 for l in after['scene']['labels']))
  raw=after['raw'];(out/'mounted-session.json').write_text(raw)
  page.reload();ready(page);check('reload exact mounted journal',audit(page)['raw']==raw and audit(page)['state']['custody']=='reactor')
  peer=ctx.new_page();reg(peer);peer.goto(url);ready(peer,False);check('same-origin second tab read-only',not audit(peer)['canWrite'] and audit(peer)['raw']==raw and peer.locator('[data-action="LIFT"]').is_disabled())
  # Real WebGL context loss. Input must revoke, state and exact storage remain.
  page.evaluate("window.testLossExtension=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context'); testLossExtension.loseContext()")
  page.wait_for_function("fijiCurrentAudit().contextLost && !fijiCurrentAudit().writer")
  check('context loss revokes writer and preserves saved bytes',audit(page)['raw']==raw and page.evaluate(f"localStorage.getItem('{N}')")==raw and page.locator('[data-action="LIFT"]').is_disabled())
  page.evaluate("testLossExtension.restoreContext()")
  page.wait_for_function("!fijiCurrentAudit().contextLost")
  check('graphics restoration inspection-only',not audit(page)['canWrite'] and audit(page)['raw']==raw)
  page.close();peer.reload();ready(peer);check('new exclusive writer same mounted state',audit(peer)['raw']==raw)
  page=peer;page.locator('[data-view="transfer"]').click()
  press(page,'RETRACT');toggle(page,'gate','CLOSE_GATE');toggle(page,'gate','OPEN_GATE');press(page,'EXTEND');press(page,'LIFT');press(page,'RETRACT');press(page,'LOWER');toggle(page,'gate','CLOSE_GATE');press(page,'VENT');toggle(page,'lid','OPEN_LID');end=toggle(page,'sample','UNLOAD');toggle(page,'lid','CLOSE_LID');press(page,'PUMP')
  check('original recovered specimen',end['state']['custody']=='recovered' and end['state']['carrier']['witnessId']=='WITNESS-042' and end['state']['carrier']['witnessRevision']==7)
  check('actual original mesh at staging pad',all(abs(a-b)<1e-6 for a,b in zip(end['scene']['carrier'],[.76,1.212,.48])))
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'custody-receipt.json');rec=json.loads((out/'custody-receipt.json').read_text())
  check('actual receipt six ordered owner changes',len(rec['custodyChanges'])==6 and not rec['materialRevisionChanged'] and not rec['operationQualified'] and not rec['physicalQuest'])
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'complete-session.json');complete=(out/'complete-session.json').read_text()
  check('download exact storage',complete==audit(page)['raw'])
  screenshot(page,'05-recovered.png')
  before=audit(page);page.locator('#new-run').click();settled(page);check('new run preserves history',len(audit(page)['events'])==len(before['events'])+1 and audit(page)['state']['custody']=='none')
  page.locator('#session-file').set_input_files(out/'complete-session.json');page.wait_for_function("fijiCurrentAudit().state.custody==='recovered'");check('file import exact',audit(page)['raw']==complete)
  page.locator('#theme').click();page.wait_for_function("fijiCurrentAudit().scene.background==='302c26'");check('dark scene floor and background match',audit(page)['scene']['floor']=='40382c');screenshot(page,'06-dark.png')
  page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(200);page.locator('[data-view="transfer"]').click();page.wait_for_timeout(200)
  narrow=page.evaluate("({w:document.documentElement.scrollWidth,v:innerWidth,view:document.querySelector('#viewport').getBoundingClientRect().toJSON()})")
  check('390px no horizontal overflow',narrow['w']==narrow['v']==390);n=audit(page);check('narrow source carrier center visible',n['scene']['projections']['InertCarrier']['visible']);check('narrow label bounds and all present',all(l['visible'] and l['bounds']['width']<=160 and narrow['view']['left']<=l['bounds']['left']<=l['bounds']['right']<=narrow['view']['right'] for l in n['scene']['labels']))
  screenshot(page,'07-narrow-dark.png');screenshot(page,'08-narrow-cutaway.png',True)
  # Fail-closed corrupted journal: explicit separate context fixture, no corruption to the good context.
  c2=browser.new_context(viewport={'width':1000,'height':800})
  p2=c2.new_page();reg(p2);p2.goto(url);ready(p2)
  p2.evaluate(f"localStorage.setItem('{N}', '{{\"invalid\":true}}')");p2.reload()
  p2.wait_for_function("fijiCurrentAudit().source && fijiCurrentAudit().corrupt && fijiCurrentAudit().writer")
  check('corrupt stored journal stays read-only',not audit(p2)['canWrite'] and audit(p2)['raw']=='{"invalid":true}')
  with p2.expect_download() as d:p2.locator('#session-export').click()
  d.value.save_as(out/'corrupt-retained.json');check('corrupt export exact',(out/'corrupt-retained.json').read_text()=='{"invalid":true}')
  p2.locator('#repair').check();p2.locator('#session-file').set_input_files(out/'complete-session.json')
  p2.wait_for_function("fijiCurrentAudit().canWrite && fijiCurrentAudit().state.custody==='recovered'");check('explicit valid repair',audit(p2)['raw']==complete)
  check('all traffic loopback',all(urllib.parse.urlparse(u).hostname=='127.0.0.1' or u.startswith('blob:') for u in network))
  check('no browser errors',not errors)
  dump(out/'final-audit.json',audit(page));dump(out/'metrics.json',{'checks':checks,'errors':errors,'networkCount':len(network),'fonts':fonts,'narrow':narrow,'physicalQuest':False,'operationQualified':False,'browser':browser.version,'sha256':hashlib.sha256(complete.encode()).hexdigest(),'staticEntryOnly':True})
  browser.close()
except BaseException:
 dump(out/'partial.json',{'checks':checks,'errors':errors,'networkCount':len(network)})
 raise
finally:srv.shutdown()
