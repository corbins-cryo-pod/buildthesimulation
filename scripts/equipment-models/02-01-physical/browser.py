#!/usr/bin/env python3
"""Focused real browser current MA6 physical model and same-body cold motion receipt."""
import argparse,hashlib,json,math,pathlib,time,urllib.parse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chrome');p.add_argument('--root',default='dist');p.add_argument('--out');p.add_argument('--case',choices=['desktop','narrow_320','narrow_390','narrow_768']);p.add_argument('--revision');a=p.parse_args()
if not all((a.chrome,a.out,a.case,a.revision)):p.error('chrome/out/case/revision required')
out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
case=a.case; W,H=(1440,960) if case=='desktop' else (int(case.split('_')[1]),844)
KEY='bts.instrument.02-01.cold-alignment.v1';ENTRY='/equipment-prototypes/02-01/current/'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(pathlib.Path(a.root).resolve())));Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}'
def need(v,m):
 if not v:raise AssertionError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def save(name,q): (out/name).write_text(json.dumps(q,ensure_ascii=True,separators=(',',':')))
INIT=r"""(()=>{const key='bts.instrument.02-01.cold-alignment.v1',q={ordinal:0,events:[],writes:[],draws:0,clears:0,contexts:0,calls:[]};const ids=new WeakMap();function current(c){return c instanceof HTMLCanvasElement&&c.id==='model'&&c===document.getElementById('model')&&c.isConnected&&c.ownerDocument===document&&c.getRootNode()===document}function ctx(g){return current(g.canvas)?ids.get(g):null}function log(k,v){const row={kind:k,ordinal:++q.ordinal,at:performance.now(),...v};q.events.push(row);return row}
const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const g=gc.apply(this,args);if(g&&current(this)&&/^(webgl2?|experimental-webgl)$/.test(args[0])&&!ids.has(g))ids.set(g,++q.contexts);return g};
for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','clear']){if(!Object.hasOwn(C.prototype,k)||typeof C.prototype[k]!=='function')continue;const f=C.prototype[k];C.prototype[k]=function(...args){const r=f.apply(this,args);if(ctx(this)&&!this.isContextLost()){if(k==='clear')q.clears++;else q.draws++}return r}}
const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){const mine=this===localStorage&&k===key,before=mine?this.getItem(k):null;const r=set.call(this,k,v);if(mine)q.writes.push({ordinal:++q.ordinal,at:performance.now(),before,after:this.getItem(k)});return r};
for(const k of ['pointerdown','pointerup','click','keydown','webglcontextlost','webglcontextrestored','pagehide'])window.addEventListener(k,e=>{const t=e.target,model=document.getElementById('model');if(!current(model))return;const gl=model.getContext('webgl2'),row=log(k,{trusted:e.isTrusted,target:t?.id||'',tag:t?.tagName||'',view:t?.dataset?.view||null,theme:t?.dataset?.theme||null,button:e.button??null,buttons:e.buttons??null,primary:e.isPrimary??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,key:e.key??null,x:e.clientX??null,y:e.clientY??null,current:!!t?.isConnected&&t.ownerDocument===document,front:e.clientX!==undefined&&document.elementFromPoint(e.clientX,e.clientY)===t,context:gl?ctx(gl):null,nativeLost:gl?.isContextLost()??null,raw:localStorage.getItem(key)});if(k.startsWith('webglcontext'))setTimeout(()=>log(k+':complete',{eventOrdinal:row.ordinal,trusted:e.isTrusted,target:e.target===model,current:current(model),phase:e.eventPhase,prevented:e.defaultPrevented,context:ctx(gl),nativeLost:gl.isContextLost(),raw:localStorage.getItem(key)}),0)},true);
window.__maQA=()=>({ordinal:++q.ordinal,at:performance.now(),draws:q.draws,clears:q.clears,contexts:q.contexts,events:q.events.slice(),writes:q.writes.slice(),calls:q.calls.slice()});
let retainedLoss=null;window.__maGraphics=(action)=>{const c=document.getElementById('model'),g=c.getContext('webgl2');if(!current(c)||!g||!ctx(g))throw Error('native current WebGL context absent');
 if(action==='loseContext'){if(retainedLoss||g.isContextLost()||q.calls.length)throw Error('native loss already requested');const x=g.getExtension('WEBGL_lose_context');if(!x)throw Error('native loss extension absent');retainedLoss={canvas:c,context:g,extension:x};}
 else if(action==='restoreContext'){const completions=q.events.filter(e=>e.kind==='webglcontextlost:complete'&&e.current&&e.trusted&&e.prevented&&e.phase===0&&e.nativeLost&&e.context===ctx(g));if(!retainedLoss||retainedLoss.context!==g||retainedLoss.canvas!==c||!g.isContextLost()||q.calls.length!==1||completions.length!==1)throw Error('exact retained native loss and completed dispatch required before restore');}
 else throw Error('unknown native graphics action');
 q.calls.push({kind:action,ordinal:++q.ordinal,at:performance.now(),context:ctx(g),nativeLost:g.isContextLost(),raw:localStorage.getItem(key)});retainedLoss.extension[action]();};})()"""
captures=[];errors=[];network=[];snapshots=[];actions=[];images=[];docs=[]
# Native page state projected from the frozen source's published audit. No product edit.
OBS=r"""async()=>{const a=ma6Audit(),c=document.getElementById('model'),o=document.getElementById('viewport'),g=c.getContext('webgl2'),r=c.getBoundingClientRect(),v=o.getBoundingClientRect(),root=document.documentElement,b=document.body,rect=x=>({x:x.x,y:x.y,width:x.width,height:x.height,right:x.right,bottom:x.bottom});const locks=await navigator.locks.query();return JSON.stringify({locks,audit:a,raw:localStorage.getItem('bts.instrument.02-01.cold-alignment.v1'),graphics:__maQA(),layout:{viewport:[innerWidth,innerHeight],root:[root.clientWidth,root.scrollWidth],body:[b.clientWidth,b.scrollWidth],scroll:[scrollX,scrollY],canvas:{current:c.isConnected&&c.ownerDocument===document&&c.getRootNode()===document,tag:c.tagName,id:c.id,rect:rect(r),backing:[c.width,c.height],client:[c.clientWidth,c.clientHeight],inline:c.getAttribute('style'),nativeLost:g.isContextLost()},owner:{id:o.id,current:o.isConnected&&o.ownerDocument===document&&o.getRootNode()===document,rect:rect(v)},theme:root.dataset.theme||null,devicePixelRatio},controls:Object.fromEntries(['wafer','mask','drawer','holder','guard','resume'].map(id=>[id,{disabled:document.getElementById(id).disabled,tag:document.getElementById(id).tagName,text:document.getElementById(id).textContent}]))})}"""
def observe(page):
 return json.loads(page.evaluate(OBS))
def ready(page,writer=True):
 page.wait_for_function('window.ma6Audit && ma6Audit().metrics && !ma6Audit().modelError && !ma6Audit().flight && '+('ma6Audit().canWrite' if writer else 'true'),timeout=60000)
 page.wait_for_function('window.__maQA && __maQA().draws>0',timeout=60000)
def idle(page):
 page.wait_for_function('!ma6Audit().flight',timeout=30000);page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def snap(page,name,phase,doc):
 idle(page);q=observe(page);q.update(name=name,phase=phase,document=doc);snapshots.append(q);return q
def native_action(page,name,phase,afterphase,doc,kind,target,invoke,extra=None):
 x=snap(page,name+':before',phase,doc);invoke();idle(page);z=snap(page,name+':after',afterphase,doc)
 actions.append(dict(name=name,kind=kind,target=target,before=x['name'],after=z['name'],extra=extra))
 return x,z
def camera(page,name,phase,doc):
 native_action(page,'view-'+str(len(actions))+'-'+name,phase,phase,doc,'view',name,lambda:page.locator('[data-view='+name+']').click())
def theme(page,name,phase,doc):
 native_action(page,'theme-'+name,phase,phase,doc,'theme',name,lambda:page.locator('button[data-theme='+name+']').click())
def shot(page,phase,name,mode,doc):
 camera(page,name,phase,doc)
 # A real centered scroll leaves positive viewport margin rather than
 # the minimal scroll that can put a fractional CSS bottom beyond 844.
 page.locator('#model').evaluate("(c)=>c.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");idle(page)
 page.wait_for_function("()=>{const c=document.getElementById('model'),r=c.getBoundingClientRect();return c.isConnected&&c.ownerDocument===document&&c.getRootNode()===document&&r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>0&&r.height>0}",timeout=30000)
 q=snap(page,'image-'+mode+'-'+phase+'-'+name,phase,doc)
 r=q['layout']['canvas']['rect'];need(0<=r['x']<r['right']<=W and 0<=r['y']<r['bottom']<=H,'current source canvas fully visible before native photo')
 fn=mode+'-'+phase+'-'+name+'.png';b=page.screenshot(path=str(out/fn))
 z=snap(page,'image-after-'+mode+'-'+phase+'-'+name,phase,doc);images.append(dict(file=fn,sha256=sha(b),before=q['name'],after=z['name'],phase=phase,view=name,theme=mode))
def ray(page,phase,afterphase,view,name,action,doc):
 camera(page,view,phase,doc);page.locator('#model').scroll_into_view_if_needed();idle(page)
 v=page.evaluate('n=>ma6Projection(n)',name);need(v and v['action']==action and v['hit'],'exact current source projected native hit '+name)
 x,y=v['xy'];need(page.evaluate('([x,y])=>document.elementFromPoint(x,y)===document.getElementById("model")',[x,y]),'actual current source canvas ray front')
 native_action(page,afterphase,phase,afterphase,doc,'ray',action,lambda:page.mouse.click(x,y),dict(view=view,name=name,projection=v))
def button(page,phase,afterphase,name,doc):
 native_action(page,afterphase,phase,afterphase,doc,'button',name,lambda:page.locator('#'+name).click())
def new_page(ctx,doc):
 page=ctx.new_page();rq=[];rs=[];finished=[];failed=[]
 page.on('pageerror',lambda e:errors.append(dict(document=doc,error=str(e))))
 page.on('request',lambda x:rq.append((x.url,x.method,x.resource_type)))
 page.on('response',lambda x:rs.append(x))
 page.on('requestfinished',lambda x:finished.append((x.url,x.method,x.resource_type)))
 page.on('requestfailed',lambda x:failed.append((x.url,x.failure)))
 cdp=ctx.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});page.goto(origin+ENTRY,wait_until='networkidle',timeout=60000);page.evaluate('()=>document.fonts.ready.then(()=>true)');ready(page)
 captures.append((doc,page,rq,rs,finished,failed));return page
def transport():
 for doc,page,rq,rs,finished,failed in captures:
  rows=[]
  for x in rs:
   b=x.body();rows.append(dict(url=x.url,status=x.status,method=x.request.method,type=x.request.resource_type,bytes=len(b),sha256=sha(b)))
  network.append(dict(document=doc,requests=rq,responses=rows,finished=finished,failed=failed))
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=b.new_context(viewport={'width':W,'height':H},device_scale_factor=1,accept_downloads=True,color_scheme='light')
  ctx.add_init_script(INIT)
  doc='source-1';page=new_page(ctx,doc);snap(page,'initial','initial',doc);theme(page,'light','initial',doc)
  views=['overview','front','rear','left','underbench','controls','lamp','service','frontpanel','optics','rack'] if case=='desktop' else ['overview','underbench','controls']
  for v in views:shot(page,'initial',v,'light',doc)
  for phase,nxt,view,name,action in [('initial','wafer','rack','wafer','wafer'),('wafer','mask','rack','mask_plate','mask'),('mask','drawer','drawer','drawer_handle','drawer'),('drawer','holder','stage','holder_finger_grip_0','holder'),('holder','guard','guard','guard_header','guard')]:ray(page,phase,nxt,view,name,action,doc)
  for v in (['drawer','stage','holder','guard','screen'] if case=='desktop' else ['stage','holder']):shot(page,'guard',v,'light',doc)
  theme(page,'dark','guard',doc)
  for v in (['overview','rear','underbench','controls','stage','holder','guard','screen'] if case=='desktop' else ['overview','stage','holder']):shot(page,'guard',v,'dark',doc)
  # Genuine active-source loss and hold. Native dispatch must finish and prevent default before restoring.
  x=snap(page,'loss:before','guard',doc);page.evaluate('()=>__maGraphics("loseContext")');page.wait_for_function('ma6Audit().contextLost && __maQA().events.some(e=>e.kind==="webglcontextlost:complete"&&e.trusted&&e.prevented&&e.phase===0&&e.nativeLost)',timeout=30000)
  z=snap(page,'loss:after','hold',doc);actions.append(dict(name='loss',kind='loss',target='model',before=x['name'],after=z['name'],extra=None))
  x=snap(page,'restore:before','hold',doc);page.evaluate('()=>__maGraphics("restoreContext")');page.wait_for_function('!ma6Audit().contextLost && __maQA().events.some(e=>e.kind==="webglcontextrestored:complete"&&e.trusted&&!e.nativeLost)',timeout=30000)
  page.wait_for_function('n=>__maQA().draws>n',arg=z['graphics']['draws'],timeout=30000)
  z=snap(page,'restore:after','hold',doc);actions.append(dict(name='restore',kind='restore',target='model',before=x['name'],after=z['name'],extra=None))
  doc='source-2';successor=new_page(ctx,doc);snap(successor,'successor','hold',doc)
  button(successor,'hold','resume','resume',doc)
  for phase,nxt,id in [('resume','open','guard'),('open','withdraw','drawer'),('withdraw','release','holder'),('release','recover-wafer','wafer'),('recover-wafer','recover-mask','mask')]:button(successor,phase,nxt,id,doc)
  shot(successor,'recover-mask','rack','light',doc)
  with successor.expect_download(timeout=30000) as dl:successor.locator('#export-journal').click()
  dl.value.save_as(out/'recovered-journal.json');x=snap(successor,'terminal','recover-mask',doc)
  need((out/'recovered-journal.json').read_bytes()==x['raw'].encode(),'actual native downloaded exact recovered source journal')
  docs=[dict(document=d,pageClosed=p.is_closed())for d,p,*_ in captures]
  transport();need(not errors and all(not q['failed'] for q in network),'actual native source no page or request failure');ctx.close();b.close()
finally:
 save('receipt.json',dict(schema='ma6-physical-capture/1',case=case,revision=a.revision,viewport=[W,H],origin=origin,snapshots=snapshots,actions=actions,images=images,network=network,errors=errors,documents=docs,physicalHardware=False,physicalHeadset=False));srv.shutdown()
