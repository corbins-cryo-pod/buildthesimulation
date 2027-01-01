#!/usr/bin/env python3
"""Focused actual Summit standalone physical model browser evidence (no equipment operation)."""
import argparse,hashlib,json,math,pathlib,time,subprocess
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--chrome',required=True);P.add_argument('--root',default='dist');P.add_argument('--out',required=True);P.add_argument('--case',required=True,choices=['desktop','narrow_320','narrow_390','narrow_768']);P.add_argument('--revision',required=True);a=P.parse_args()
out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
case=a.case;W,H=(1440,960) if case=='desktop' else (int(case.split('_')[1]),844)
HERE=pathlib.Path(__file__).resolve().parent;KEY='bts.instrument.05-07.current.v1';ENTRY='/equipment-prototypes/05-07/current/'
def need(v,m):
 if not v:raise AssertionError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def save(name,q):
 (out/name).write_text(json.dumps(q,ensure_ascii=True,separators=(',',':'))+'\n')
def oracle(kind,param):
 p=subprocess.run(['node',str(HERE/'oracle.mjs'),kind],input=json.dumps(param),text=True,capture_output=True,timeout=60)
 need(p.returncode==0,'exact source oracle '+kind+' '+p.stderr);return json.loads(p.stdout)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(pathlib.Path(a.root).resolve())));Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}'
snapshots=[];actions=[];images=[];geometries=[];documents=[];errors=[];transport=[];current=None;captures=[]
def ready(p,writer=True):
 p.wait_for_function('()=>window.summitInspection&&summitInspection.metrics().physical.meshes===851&&!summitInspection.busy()&&'+('summitInspection.writable()' if writer else 'true'),timeout=60000);p.evaluate('()=>document.fonts.ready.then(()=>true)');need(p.evaluate('()=>__suAttach()'),'native same source Three module instrumented')
def idle(p):p.wait_for_function('()=>window.summitInspection&&!summitInspection.busy()',timeout=30000);p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def snap(p,name,doc,wait=True):
 if wait:idle(p)
 q=p.evaluate('()=>__suSnapshot()');q['locks']=p.evaluate('()=>navigator.locks.query()');q.update(name=name,document=doc);snapshots.append(q);return q
def before_after(p,name,doc,kind,target,invoke,expected=None,extra=None):
 x=snap(p,name+':before',doc);invoke();z=snap(p,name+':after',doc)
 actions.append(dict(name=name,document=doc,kind=kind,target=target,before=x['name'],after=z['name'],expected=expected,extra=extra));return x,z
def view(p,name,doc):
 return before_after(p,'view-'+str(len(actions))+'-'+name,doc,'view',name,lambda:p.locator('[data-pose='+name+']').click())
def centered(p):
 p.locator('#instrument').evaluate("(c)=>c.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");idle(p)
 p.wait_for_function("()=>{const c=document.getElementById('instrument'),r=c.getBoundingClientRect();return c.isConnected&&r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>0&&r.height>0}",timeout=30000)
def theme(p,mode,doc):
 if p.evaluate('()=>document.documentElement.dataset.theme')!=mode:return before_after(p,'theme-'+str(len(actions))+'-'+mode,doc,'theme',mode,lambda:p.locator('#theme').click())
def model_ray(p,doc,label,pose,name,action,expected=None,direction=1):
 view(p,pose,doc);centered(p)
 v=p.evaluate('()=>__suSnapshot()');x,y,w,h=v['rect'];jo=v['state']['journal']
 # The independently constructed exact source scene provides a target point; the
 # producer does not synthesize or call the source action. Actual native ray
 # is retained by the real pointer release callback, independently checked.
 req={'journal':jo,'view':pose,'width':w,'height':h,'name':name,'action':action}
 loc=oracle('--locate',req);need(loc and loc['surface'],'independent source nearest target '+name)
 xx,yy=x+loc['x'],y+loc['y'];need(p.evaluate('([x,y])=>document.elementFromPoint(x,y)===document.getElementById("instrument")',[xx,yy]),'native actual canvas point')
 def invoke():
  if direction==-1:p.keyboard.down('Shift')
  try:p.mouse.click(xx,yy)
  finally:
   if direction==-1:p.keyboard.up('Shift')
 b,z=before_after(p,label,doc,'ray',name,invoke,expected,dict(view=pose,action=action,direction=direction,locator=loc,point=[xx,yy]))
 if expected:need(len(z['state']['journal'])==len(b['state']['journal'])+1 and z['state']['journal'][-1]['type']==expected,'native source actual action '+label)
 else:need(b['raw']==z['raw'] and b['writes']==z['writes'],'native no-write passive source ray')
 return b,z
def control(p,doc,name,expected=None):
 return before_after(p,'control-'+str(len(actions))+'-'+name,doc,'button',name,lambda:p.locator('[data-act='+name+']').click(),expected or name)
def geometry(p,doc,name):
 x=snap(p,name+':before',doc);q=p.evaluate('()=>__suGeometry()');z=snap(p,name+':after',doc);geometries.append(dict(name=name,document=doc,before=x['name'],after=z['name'],**q));need(x['raw']==z['raw'] and x['draws']==z['draws'],'native geometry stable bracket')
def shot(p,doc,name,pose,mode):
 theme(p,mode,doc);view(p,pose,doc);centered(p)
 x=snap(p,'image-'+name+':before',doc);f=name+'.png';b=p.screenshot(path=str(out/f));z=snap(p,'image-'+name+':after',doc);images.append(dict(name=name,file=f,sha256=sha(b),view=pose,theme=mode,document=doc,before=x['name'],after=z['name']))
def new_page(ctx,doc,writer=True):
 p=ctx.new_page();rq=[];rs=[];finished=[];failed=[];parsed=[];net=[]
 p.on('pageerror',lambda e:errors.append(dict(document=doc,error=str(e))))
 p.on('request',lambda r:rq.append(dict(url=r.url,method=r.method,type=r.resource_type)))
 p.on('response',lambda r:rs.append(r))
 p.on('requestfinished',lambda r:finished.append(dict(url=r.url,method=r.method,type=r.resource_type)))
 p.on('requestfailed',lambda r:failed.append(dict(url=r.url,error=r.failure)))
 cdp=ctx.new_cdp_session(p);cdp.send('Page.enable');cdp.send('Network.enable');
 for k in ('requestWillBeSent','responseReceived','loadingFinished','loadingFailed'):
  cdp.on('Network.'+k,lambda e,k=k:net.append({'kind':k,**e}))
 cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.on('Debugger.scriptParsed',lambda e:parsed.append(e) if e.get('url','').startswith('blob:') else None);cdp.send('Debugger.enable')
 captures.append((doc,p,rq,rs,finished,failed,parsed,cdp,net))
 p.goto(origin+ENTRY,wait_until='networkidle',timeout=60000);ready(p,writer);snap(p,doc+'-initial',doc);return p
def finish_document(p,doc):
 p.wait_for_function('()=>__suStatus().unrevoked===0',timeout=10000);evidence=p.evaluate('()=>__suEvidence()');documents.append(dict(document=doc,evidence=evidence));d,_,rq,rs,finished,failed,parsed,cdp,net=next(c for c in captures if c[0]==doc);responses=[]
 for r in rs:
  rec=dict(url=r.url,status=r.status,method=r.request.method,type=r.request.resource_type)
  try:b=r.body();rec.update(bytes=len(b),sha256=sha(b))
  except Exception as e:
   need(r.url.startswith('blob:'),'native static source body missing '+r.url);rec.update(bodyError=str(e))
  responses.append(rec)
 scripts=[]
 for s in parsed:
  v=cdp.send('Debugger.getScriptSource',{'scriptId':s['scriptId']})['scriptSource'].encode('utf-8');scripts.append(dict(url=s['url'],scriptId=s['scriptId'],executionContextId=s['executionContextId'],isModule=s.get('isModule'),bytes=len(v),sha256=sha(v)))
 transport.append(dict(document=doc,requests=rq,responses=responses,finished=finished,failed=failed,scripts=scripts,cdp=net,frame=cdp.send('Page.getFrameTree')['frameTree']['frame']))
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=1,accept_downloads=True,color_scheme='light');ctx.add_init_script(path=str(HERE/'runtime.js'))
  doc='source-1';p=new_page(ctx,doc)
  # All initial and loaded images use the same actual source scene root
  # retained by a real passive source ray; no test-only product interface.
  model_ray(p,doc,'initial-passive','broad','Physical base lower slab',None);geometry(p,doc,'initial-geometry')
  view(p,'broad',doc);centered(p)
  r=p.evaluate('()=>__suSnapshot().rect');xx=r[0]+r[2]*.43;yy=r[1]+r[3]*.47
  def orbit_drag():
   p.mouse.move(xx,yy);p.mouse.down();p.mouse.move(xx+32,yy+14,steps=5);p.mouse.up()
  before_after(p,'native-orbit',doc,'orbit','instrument',orbit_drag,extra={'point':[xx,yy],'end':[xx+32,yy+14]})
  for v in (['broad','front','side','rear','microscope','hi','lo','manual-drives'] if case=='desktop' else ['broad','hi','manual-drives']):shot(p,doc,'initial-light-'+v,v,'light')
  model_ray(p,doc,'open-shield','shield','Physical shield pull handle','shield','shield');model_ray(p,doc,'extend-rollout','drawer','Physical rollout handle charcoal grip','drawer','drawer')
  shot(p,doc,'extended-light','drawer','light')
  model_ray(p,doc,'load-coupon','tray','Authored_coupon_body','coupon','load')
  model_ray(p,doc,'insert-rollout','drawer','Physical rollout handle charcoal grip','drawer','drawer')
  geometry(p,doc,'loaded-geometry')
  drives=[('manual-drives','Physical_stage_x_drive','stage-x'),('manual-drives','Physical_stage_y_drive','stage-y'),('manual-drives','Physical_stage_theta_drive','stage-theta'),('hi','Physical_HI_x_drive','hi-x'),('hi','Physical_HI_y_drive','hi-y'),('hi','Physical_HI_z_drive','hi-z'),('lo','Physical_LO_x_drive','lo-x'),('lo','Physical_LO_y_drive','lo-y'),('lo','Physical_LO_z_drive','lo-z')]
  chosen=drives if case=='desktop' else [drives[0],drives[5],drives[8]]
  for pose,name,action in chosen:
   typ='stage' if action.startswith('stage-') else 'tip'
   model_ray(p,doc,'jog-'+action,pose,name,action,typ)
   model_ray(p,doc,'reverse-'+action,pose,name,action,typ,-1)
  geometry(p,doc,'after-drives-geometry')
  for v in (['broad','chuck','pad','contacts','hi','lo','manual-drives','microscope'] if case=='desktop' else ['broad','hi','contacts']):shot(p,doc,'loaded-dark-'+v,v,'dark')
  # Peer receives exact saved record read-only; native writer stays current.
  peer='peer-1';pp=new_page(ctx,peer,False);need(not pp.evaluate('()=>summitInspection.writable()'),'actual competing writer blocked');finish_document(pp,peer);pp.close();need(pp.is_closed(),'actual native peer closed');documents[-1]['closed']=True
  p.bring_to_front();idle(p);theme(p,'light',doc)
  # Native graphics loss and restore retain same coupon and saved journal.
  x=snap(p,'loss:before',doc);p.evaluate('()=>__suGraphics("loseContext")');p.wait_for_function("()=>__suSnapshot().lost&&!summitInspection.writable()&&__suStatus().lossComplete",timeout=30000)
  p.wait_for_function('async()=>!(await navigator.locks.query()).held.some(x=>x.name==="bts.instrument.05-07.current.v1")',timeout=10000)
  z=snap(p,'loss:after',doc);actions.append(dict(name='loss',document=doc,kind='loss',target='instrument',before=x['name'],after=z['name'],expected=None,extra=None))
  x=snap(p,'restore:before',doc);p.evaluate('()=>__suGraphics("restoreContext")');p.wait_for_function("()=>!__suSnapshot().lost&&summitInspection.writable()&&__suStatus().restoreComplete&&document.getElementById('instrument').dataset.unrecoveredGraphics==='clear'",timeout=30000)
  z=snap(p,'restore:after',doc);actions.append(dict(name='restore',document=doc,kind='restore',target='instrument',before=x['name'],after=z['name'],expected=None,extra=None))
  geometry(p,doc,'restored-geometry')
  # Same-body reverse custody and ordered rollout, all genuine source rays.
  model_ray(p,doc,'extend-return','drawer','Physical rollout handle charcoal grip','drawer','drawer')
  model_ray(p,doc,'return-coupon','load-coupon','Authored_coupon_body','coupon','return')
  model_ray(p,doc,'reinsert-empty','drawer','Physical rollout handle charcoal grip','drawer','drawer')
  model_ray(p,doc,'close-shield','shield','Physical shield pull handle','shield','shield')
  geometry(p,doc,'returned-geometry');shot(p,doc,'terminal-dark','broad','dark')
  # Release old writer by actual native navigation/close. Successor reads same raw.
  terminal=snap(p,'source-terminal',doc);finish_document(p,doc);p.close();need(p.is_closed(),'actual native previous writer closed');documents[-1]['closed']=True
  successor='source-2';pp=new_page(ctx,successor);z=snap(pp,'successor-current',successor);need(z['raw']==terminal['raw'],'actual successor recovered exact journal')
  with pp.expect_download(timeout=30000) as dl:pp.locator('#export').click()
  dl.value.save_as(out/'recovered-journal.json');x=snap(pp,'successor-exported',successor)
  need((out/'recovered-journal.json').read_bytes()==x['raw'].encode('utf-8'),'actual lossless current exported raw')
  finish_document(pp,successor);need(not errors and all(not v['failed'] for v in transport),'native source no request or page errors');ctx.close();need(pp.is_closed(),'actual native successor closed');documents[-1]['closed']=True;b.close()
finally:
 save('receipt.json',dict(schema='summit-physical-native/1',case=case,revision=a.revision,viewport=[W,H],origin=origin,snapshots=snapshots,actions=actions,images=images,geometries=geometries,documents=documents,transport=transport,errors=errors,physicalHardware=False,physicalHeadset=False));srv.shutdown()
