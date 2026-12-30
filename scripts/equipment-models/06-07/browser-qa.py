#!/usr/bin/env python3
"""Actual standard-dist browser QA only. No product hooks or source patches."""
import argparse, hashlib, http.server, json, math, os, pathlib, statistics, sys, threading, time, traceback, urllib.request
from playwright.sync_api import sync_playwright, expect
from PIL import Image
KEY='bts.instrument.06-07.current.v1'
ROUTE='/equipment-prototypes/06-07/current/'
CASES=['normal','math','shared','authority','consent','lifecycle','gl','broad','macros','narrow','integrity']
SHA=lambda b:hashlib.sha256(b).hexdigest()
FIXTURE_SHA='7fb5eca2a5a78d3dd3af770a53354fb1e3d05d4ab004921b21be3ccd8b86e700'
MODULE_SHA='13a18ff15050f5924fc75e3d9501fb0b5140bc7eb0dddbf856ea529c34ddf26f'
MODULE_PATH='/equipment/06-07/panel.mjs'
MODULE_BYTES=1606
# Passive instrumentation, except the explicitly adversarial peer/stall/fault fixtures.
# On a genuine scheduled shared callback, its original body is invoked once by the real
# browser RAF; no product getter before it. Same-origin iframe has distinct Document.
INSTRUMENT=r'''({key,seed,units,denyStartup,delayLease})=>{
 if(window!==top||location.origin==='null')return;
 const get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,localArea=window.localStorage,sessionArea=window.sessionStorage;
 if(!sessionStorage.getItem('qa-seeded')){if(units!==null)set.call(localStorage,key,String.fromCharCode(...units));else if(seed!==null)set.call(localStorage,key,seed);else remove.call(localStorage,key);sessionStorage.setItem('qa-seeded','1')}
 const q=window.__qa={reads:0,writes:[],events:[],deferred:[],storageEvents:[],draws:0,denyRead:denyStartup,denyWrite:false,arm:null,gl:null,documentId:crypto.randomUUID(),blobs:[],blobTasks:[],flatDraws:0,flatShaders:[],flatProgram:false,fileEvents:[],fileTasks:[],modalOpens:[],leaseEvents:[],leaseGate:null,statusEvents:[],accessorFaults:[],capturedStorageAfter:[]};
 const exact=()=>get.call(localArea,key);q.raw=exact;q.units=()=>{let x=exact();return x===null?null:Array.from({length:x.length},(_,i)=>x.charCodeAt(i))};
 Storage.prototype.getItem=function(k){if(this===localArea&&k===key){q.reads++;if(q.denyRead)throw new DOMException('deliberate QA saved-read denial','SecurityError')}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===localArea&&k===key){q.writes.push({raw:String(v),fault:q.denyWrite,at:performance.now()});if(q.denyWrite)throw new DOMException('deliberate QA targeted write fault','QuotaExceededError')}return set.call(this,k,v)};
 // Passively observe actual Blob creation and revocation. The original URL methods
 // are each called once, unmodified input/output. Blob byte reads do not feed source.
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
 URL.createObjectURL=function(obj){const url=create.call(URL,obj);if(obj instanceof Blob){const row={url,origin:location.origin,type:obj.type,size:obj.size,createdAt:performance.now(),stack:new Error().stack??'',sha256:null,observedBytes:null,revokedAt:null};q.blobs.push(row);q.blobTasks.push(obj.arrayBuffer().then(async b=>{row.observedBytes=b.byteLength;row.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')},e=>{row.error=String(e)}))}return url};
 URL.revokeObjectURL=function(url){const result=revoke.call(URL,url);const row=q.blobs.find(x=>x.url===url);if(row)row.revokedAt=performance.now();return result};
 q.blobEvidence=async()=>{await Promise.all(q.blobTasks);return {documentId:q.documentId,origin:location.origin,objects:q.blobs}};
 const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const gl=getContext.apply(this,args);if(this.id==='instrument'&&args[0]==='webgl2'&&gl)q.gl=gl;return gl};
 // Track genuine GL shader program use, not an inferred renderer invocation.
 // Preserve source text and all native GL calls; only count draw calls on programs
 // whose compiled fragment source actually enables derivative flat normals.
 const shaders=new WeakMap(),programs=new WeakMap(),shaderSource=WebGL2RenderingContext.prototype.shaderSource,attachShader=WebGL2RenderingContext.prototype.attachShader,useProgram=WebGL2RenderingContext.prototype.useProgram;
 WebGL2RenderingContext.prototype.shaderSource=function(shader,src){const flat=this===q.gl&&/^\s*#define\s+FLAT_SHADED(?:\s|$)/m.test(src)&&src.includes('cross( fdx, fdy )')&&src.includes('dFdx( vViewPosition )')&&src.includes('dFdy( vViewPosition )');shaders.set(shader,flat);if(flat)q.flatShaders.push({chars:src.length,define:true,derivatives:true,at:performance.now()});return shaderSource.call(this,shader,src)};
 WebGL2RenderingContext.prototype.attachShader=function(program,shader){if(this===q.gl&&shaders.get(shader))programs.set(program,true);return attachShader.call(this,program,shader)};
 WebGL2RenderingContext.prototype.useProgram=function(program){if(this===q.gl)q.flatProgram=!!program&&programs.get(program)===true;return useProgram.call(this,program)};
 for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const orig=WebGL2RenderingContext.prototype[name];if(typeof orig==='function')WebGL2RenderingContext.prototype[name]=function(...args){if(this===q.gl){q.draws++;if(q.flatProgram)q.flatDraws++}return orig.apply(this,args)}}

 // Capture native File bytes before an app handler clears the input, without
 // altering the selected File or its own application read. Modal receipt is passive.
 for(const type of ['click','pointerdown','pointerup','input','change','webglcontextlost','webglcontextrestored','pagehide'])addEventListener(type,e=>{
  q.events.push({type,isTrusted:e.isTrusted,id:e.target.id||null,tag:e.target.tagName||null,act:e.target.dataset?.act||null,mode:e.target.dataset?.mode||null,view:e.target.dataset?.view||null,x:e.clientX??null,y:e.clientY??null,at:performance.now(),nativeLost:q.gl?.isContextLost()??null});
  if((type==='input'||type==='change')&&e.target.id==='file-session'&&e.target.files?.[0]){const f=e.target.files[0],row={type,isTrusted:e.isTrusted,name:f.name,size:f.size,sha256:null,bytes:null,at:performance.now()};q.fileEvents.push(row);q.fileTasks.push(f.arrayBuffer().then(async b=>{row.bytes=b.byteLength;row.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')}))}
 },true);
 q.fileEvidence=async()=>{await Promise.all(q.fileTasks);return q.fileEvents};
 addEventListener("DOMContentLoaded",()=>{const el=document.getElementById("event");if(el)new MutationObserver(()=>q.statusEvents.push({text:el.textContent,at:performance.now()})).observe(el,{childList:true,characterData:true,subtree:true})},{once:true});
 const showModal=HTMLDialogElement.prototype.showModal;
 HTMLDialogElement.prototype.showModal=function(...a){const r=showModal.apply(this,a);if(this.id==='consent-dialog')q.modalOpens.push({at:performance.now(),open:this.open});return r};
 addEventListener('storage',e=>{const row={key:e.key,isTrusted:e.isTrusted,local:e.storageArea===localArea,session:e.storageArea===sessionArea,oldValue:e.oldValue,newValue:e.newValue,at:performance.now()};if(q.captureAccessorEvent)row.before=q.captureAccessorEvent();q.storageEvents.push(row)},true);
 // Control only fresh global accessor, after actual source startup. The captured
 // native Storage object/methods remain real, as in the independent repro.
 q.denyGlobalAccessor=()=>{const descriptor=Object.getOwnPropertyDescriptor(window,'localStorage');if(!descriptor?.configurable)throw Error('Native localStorage accessor cannot be faulted');Object.defineProperty(window,'localStorage',{configurable:true,enumerable:descriptor.enumerable,get(){q.accessorFaults.push({at:performance.now(),stack:new Error().stack??''});throw new DOMException('deliberate QA fresh accessor fault','SecurityError')}});let probe;try{void window.localStorage}catch(e){probe={name:e.name,message:e.message}}return {configured:Object.getOwnPropertyDescriptor(window,'localStorage').get!==descriptor.get,probe}};
 // Adversarial controlled scheduling only for the actual native station LockManager.
 // Native request/offer are real. The optional wrapper delays app callback while
 // the native object is held; actual genuine pagehide then releases the gate.
 if(delayLease&&location.pathname==="/equipment-prototypes/06-07/current/"){const req=LockManager.prototype.request;const retain=(kind,lock,extra={})=>{q.leaseEvents.push({kind,name:lock?.name??null,mode:lock?.mode??null,at:performance.now(),raw:exact(),writes:q.writes.length,...extra});try{set.call(sessionArea,'qa-late-lease-events',JSON.stringify(q.leaseEvents))}catch{}};LockManager.prototype.request=function(name,options,cb){if(this!==navigator.locks||name!==key)return req.call(this,name,options,cb);return req.call(this,name,options,async lock=>{retain('native-offer-before-app',lock);await new Promise(resolve=>q.leaseGate=resolve);retain('native-offer-delivered-to-app',lock,{pagehideObserved:q.pagehideObserved===true});const result=await cb(lock);const a=window.mfcsInspection;retain('app-callback-returned',lock,{pagehideObserved:q.pagehideObserved===true,writable:a?.writable??false,lease:a?.leaseHeld??false,unknown:a?.unknownSaved??true});return result})}}
 const raf=requestAnimationFrame.bind(window);const dom=()=>({visibility:getComputedStyle(document.getElementById('instrument')).visibility,unknown:!document.getElementById('scene-unavailable').hidden,body:document.getElementById('pair-readout').textContent,panelChildren:document.getElementById('panel-plot').childElementCount,networkChildren:document.getElementById('network-plot').childElementCount,authority:document.getElementById('authority').textContent,exportDisabled:document.getElementById('export-session').disabled,caseText:document.getElementById('case').textContent,caseDisabled:document.getElementById('case').disabled,modal:document.getElementById('consent-dialog').open});q.dom=dom;
 q.peer=raw=>{const f=document.querySelector('#qa-peer');if(!f)throw Error('separate peer document absent');const p=f.contentWindow;const distinct=p.document!==document&&p!==window;const a=p.localStorage.getItem(key);if(raw===null)p.localStorage.removeItem(key);else p.localStorage.setItem(key,raw);const b=p.localStorage.getItem(key);return {distinct,before:a,after:b,at:performance.now()}};
 window.requestAnimationFrame=function(cb){const src=Function.prototype.toString.call(cb),shared=src.includes('renderer.render(...last)')&&src.includes('active && last && canvas.isConnected');return raf(ts=>{
  if(shared){let peer=null;const arm=q.arm;if(arm){q.arm=null;peer=q.peer(arm.raw)}const before={reads:q.reads,writes:q.writes.length,draws:q.draws,raw:exact(),storageEvents:q.storageEvents.length,dom:dom(),at:performance.now()};let error=null;try{cb(ts)}catch(e){error=String(e);throw e}finally{q.deferred.push({src,ts,peer,before,after:{reads:q.reads,writes:q.writes.length,draws:q.draws,raw:exact(),storageEvents:q.storageEvents.length,dom:dom(),at:performance.now()},error})}return}
  cb(ts);
 })};
}'''
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
class QA:
 def __init__(self,browser,base,out,seeds,dist):
  self.browser,self.base,self.out,self.seeds,self.dist=browser,base,out,seeds,dist;self.counters=[];self.contexts=[];self.results=[];self.responses=[];self.errors=[];self.console=[];self.downloads=[];self.rendererReceipts=[];self.blobReceipts=[];self.pageIDs={};self.fileInputs=0;self.out.mkdir(parents=True,exist_ok=True)
 def save(self,name,obj):
  p=self.out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(obj,ensure_ascii=True,indent=2)+'\n');return obj
 def group(self,name,**data):
  self.results.append({'group':name,**data});self.save('groups.json',self.results)
 def open(self,seed='initial',size=(1440,1000),units=None,tamper=None,denyStartup=False,delayLease=False):
  c=self.browser.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=1,accept_downloads=True,color_scheme='light');self.contexts.append(c)
  raw=self.seeds['records'][seed]['raw'] if seed else None
  c.add_init_script(script='('+INSTRUMENT+')('+json.dumps({'key':KEY,'seed':raw,'units':units,'denyStartup':denyStartup,'delayLease':delayLease})+')')
  p=c.new_page();page_id='page-'+str(len(self.pageIDs)+1);self.pageIDs[p]=page_id
  p.on('download',lambda d:self.downloads.append(d.suggested_filename));p.on('pageerror',lambda e:self.errors.append(str(e)));p.on('console',lambda m:self.console.append({'type':m.type,'text':m.text}));p.on('response',lambda r:self.response(r,page_id));p.on('requestfailed',lambda r:self.responses.append({'page':page_id,'url':r.url,'failure':r.failure}))
  if tamper:
   def change(route):
    res=route.fetch();data=res.body();headers={k:v for k,v in res.headers.items() if k.lower() not in ['content-length','content-encoding']};route.fulfill(status=res.status,headers=headers,body=bytes([data[0]^1])+data[1:])
   p.route('**'+tamper,change)
  p.goto(self.base+ROUTE,wait_until='domcontentloaded');return p
 def ready(self,p,writable=True):
  p.wait_for_function('window.mfcsInspection!==undefined');p.wait_for_function('window.__qa.gl!==null');p.wait_for_function('(v)=>window.mfcsInspection.writable===v',arg=writable)
  a=self.audit(p)
  if a['scene'] and a['scene']['renderer']:self.rendererReceipts.append(a['scene']['renderer'])
  return a
 def raw(self,p):return p.evaluate('window.__qa.raw()')
 def audit(self,p):
  return p.evaluate('''()=>{const a=window.mfcsInspection,q=window.__qa;return {raw:q.raw(),writes:q.writes,reads:q.reads,draws:q.draws,events:q.events,storageEvents:q.storageEvents,dom:q.dom(),writable:a?.writable??false,lease:a?.leaseHeld??false,unknown:a?.unknownSaved??true,corrupt:a?.corrupt??false,repair:a?.canRepair??false,checkpoint:a?.checkpoint()??null,metrics:a?.metrics()??null,scene:a?.scene()??null,lastInput:a?.lastInput()??null,diagnostic:a?.diagnostic()??null,knownArchive:a?.knownArchive()??null,busy:a?.busy??false}}''')
 def settle(self,p):p.wait_for_function('!window.mfcsInspection.busy');return self.audit(p)
 def click(self,p,selector):
  loc=p.locator(selector);expect(loc).to_be_enabled();loc.click()
 def act(self,p,selector,event,settle=True):
  before=self.raw(p);n=len(json.loads(before)['journal']);self.click(p,selector)
  p.wait_for_function('([n,event])=>{const x=JSON.parse(window.__qa.raw());return x.journal.length>=n+1&&x.journal[n].type===event}',arg=[n,event]);a=self.settle(p) if settle else self.audit(p);return before,a
 def shot(self,p,name,full=False):
  s=self.out/(name+'.png');s.parent.mkdir(parents=True,exist_ok=True);p.screenshot(path=str(s),full_page=full);return {'file':str(s.relative_to(self.out)),'sha256':SHA(s.read_bytes()),'size':Image.open(s).size}
 def download(self,p,selector,name):
  with p.expect_download() as d:self.click(p,selector)
  path=self.out/name;path.parent.mkdir(parents=True,exist_ok=True);d.value.save_as(str(path));return path.read_bytes()
 def response(self,r,page_id):
  row={'page':page_id,'url':r.url,'status':r.status,'resourceType':r.request.resource_type}
  self.responses.append(row)
  if r.url in (self.base+MODULE_PATH,self.base+'/equipment/06-07/mfcs-ez-dormant.glb',self.base+'/equipment/06-07/example-panel.json',self.base+'/equipment/06-07/vr-station.json',self.base+'/simulations/crystal-palace/working-models/06-07.glb.gz'):
   # Actual served HTTP bytes, including the deliberate tampered response.
   try:b=r.body();row.update(bytes=len(b),sha256=SHA(b))
   except Exception as e:row['bodyError']=str(e)
 def collect_blobs(self,p):
  q=p.evaluate('()=>window.__qa.blobEvidence()');q['page']=self.pageIDs[p]
  if not any(x['documentId']==q['documentId'] for x in self.blobReceipts):self.blobReceipts.append(q)
  self.save('blob-provenance.json',self.blobReceipts)
 def close(self,p):self.collect_blobs(p);p.context.close()
 def add_peer(self,p):p.evaluate("()=>{const f=document.createElement('iframe');f.id='qa-peer';f.src='about:blank';f.style.display='none';document.body.append(f)}");p.wait_for_function("document.querySelector('#qa-peer')?.contentDocument!==null")
 def exact_identity(self,a,ident):
  assert a['metrics'] is not None
  for k in ['bodyId','boardUUID','bodyUUID','branchUUIDs','panelUUID','sourceKeyUUIDs']:assert a['metrics'][k]==ident[k],k
 def neutral(self,a):
  assert a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None
  d=a['dom'];assert d['visibility']=='hidden' and d['unknown'] and d['body']=='Unavailable' and d['panelChildren']==d['networkChildren']==0 and d['exportDisabled'] and d['caseDisabled'] and d['caseText']=='Case unavailable'
 def ray(self,p,name,view,source,value=None,event=None,hit_action=None):
  hit_action=hit_action or event
  self.click(p,'button[data-view="'+view+'"]');p.locator('#instrument').scroll_into_view_if_needed();p.evaluate('window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)')
  hit=p.evaluate('''({name,source,value,event})=>{const a=window.mfcsInspection,q=a.target(name);if(!q)return null;const f=Math.fround;const tries=[[0,0]];for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(dx||dy)tries.push([dx,dy]);tries.sort((i,j)=>i[0]*i[0]+i[1]*i[1]-j[0]*j[0]-j[1]*j[1]);for(const [dx,dy] of tries){const x=f(q.x+dx),y=f(q.y+dy),samples=[];for(const oy of [-.35,0,.35])for(const ox of [-.35,0,.35]){const X=f(x+ox),Y=f(y+oy),h=a.hit(X,Y);samples.push({x:X,y:Y,hit:h,own:document.elementFromPoint(X,Y)===document.getElementById('instrument')})}if(samples.every(s=>s.own&&s.hit?.action===event&&(source?s.hit.source===true&&s.hit.name===name&&s.hit.value===value:s.hit.authored===true&&s.hit.name.startsWith(name))))return {target:q,x,y,dx,dy,samples}}return {target:q,failed:true,center:a.hit(f(q.x),f(q.y))}}''',{'name':name,'source':source,'value':value,'event':hit_action})
  before=self.raw(p);n=len(json.loads(before)['journal']);self.save('rays/'+name+'-'+str(n)+'.json',hit);assert hit and not hit.get('failed'),(name,view,hit)
  p.mouse.click(hit['x'],hit['y']);p.wait_for_function('([n,event])=>JSON.parse(window.__qa.raw()).journal[n]?.type===event',arg=[n,event])
  actual=p.evaluate('''()=>{const q=window.__qa,a=window.mfcsInspection,e=q.events.filter(e=>e.type==="pointerup").at(-1);return {event:e,input:a.lastInput(),hit:a.hit(e.x,e.y),own:document.elementFromPoint(e.x,e.y)===document.getElementById('instrument'),raw:q.raw()}}''');hit['actual']=actual;hit['beforeRaw']=before;self.save('rays/'+name+'-'+str(n)+'-actual.json',hit)
  assert actual['event']['isTrusted'] and actual['event']['id']=='instrument' and actual['own'] and actual['hit']['action']==hit_action and actual['input']['type']==event and actual['input']['origin'].startswith('Trusted native pointer')
  assert (actual['hit']['source'] is True and actual['hit']['name']==name and actual['hit']['value']==value) if source else (actual['hit']['authored'] is True and actual['hit']['name'].startswith(name))
  assert json.loads(actual['raw'])['journal'][n]=={'seq':n+1,'type':event,'payload':value}
  return hit,n+1
 def passive_ray(self,p,view,world,group):
  self.click(p,'button[data-view="'+view+'"]');p.locator('#instrument').scroll_into_view_if_needed();p.evaluate('window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)')
  q=p.evaluate('''v=>{const z=window.__qa,a=window.mfcsInspection,s=a.scene(),r=document.getElementById('instrument').getBoundingClientRect(),mul=(m,x)=>[0,1,2,3].map(i=>[0,1,2,3].reduce((z,j)=>z+m[i+4*j]*x[j],0)),p=mul(s.projection,mul(s.worldInverse,[...v,1])),x=Math.fround(r.left+(p[0]/p[3]+1)*r.width/2),y=Math.fround(r.top+(1-p[1]/p[3])*r.height/2);return{x,y,world:v,scene:s,rect:[r.left,r.top,r.right,r.bottom],viewport:[innerWidth,innerHeight],hit:a.hit(x,y),own:document.elementFromPoint(x,y)===document.getElementById('instrument'),beforeRaw:z.raw(),beforeWrites:z.writes.slice(),eventStart:z.events.length}}''',world);self.save('rays/'+group+'-pre.json',q);assert q['own'] and q['hit'] and not q['hit']['action'],q
  p.mouse.click(q['x'],q['y']);a=self.audit(p);native=p.evaluate('''start=>{const q=window.__qa,a=window.mfcsInspection,events=q.events.slice(start),ups=events.filter(e=>e.type==="pointerup"),e=ups.at(-1);return {events,event:e??null,hit:e?a.hit(e.x,e.y):null,own:!!e&&document.elementFromPoint(e.x,e.y)===document.getElementById('instrument'),raw:q.raw(),writes:q.writes.slice()}}''',q['eventStart']);q['actual']=native;self.save('rays/'+group+'-actual.json',{'ray':q,'audit':a})
  assert a['raw']==native['raw']==q['beforeRaw'] and a['writes']==native['writes']==q['beforeWrites'] and native['event']['isTrusted'] and native['event']['id']=='instrument' and native['own'] and native['hit']['name']==q['hit']['name'] and not native['hit']['action'] and len([e for e in native['events'] if e['type']=='pointerup'])==1;return q,a
 def normal(self):
  p=self.open('initial');a=self.ready(p);ident=a['metrics'];assert ident['bodyId']=='06-07/abstract-parallel-board' and ident['panelVisible'] and ident['priorCabinetVisible'] and not ident['sourceCabinetVisible'];b=self.download(p,'#export-panel','downloads/original-panel.json');assert len(b)==1241 and SHA(b)==FIXTURE_SHA and a['knownArchive'];self.group('source-original-exact',audit=a,sha=SHA(b),image=self.shot(p,'normal-original'))
  r,_=self.ray(p,'Panel_pair_key','panel',True,None,'cycle');a=self.audit(p);self.exact_identity(a,ident);d=a['diagnostic']['sourcePanel']['result']['inspection'];assert d['pair']=='BC' and d['deltaMm']==d['distanceMm']==30 and not d['mirrored'] and not a['knownArchive'];self.group('source-native-pair',ray=r,audit=a,image=self.shot(p,'normal-pair'))
  r,_=self.ray(p,'Panel_mirror_key','panel',True,None,'mirror');a=self.audit(p);self.exact_identity(a,ident);d=a['diagnostic']['sourcePanel']['result']['inspection'];assert d['pair']=='BC' and d['mirrored'] and d['deltaMm']==-30 and d['distanceMm']==30 and [x['sourceXMm'] for x in d['markers']]==[30,60,90,120];self.group('source-native-mirror',ray=r,audit=a,image=self.shot(p,'normal-mirror'))
  for value,dist,delta in [('AD',90,-90),('AA',0,0)]:
   before,a=self.act(p,'button[data-act="pair"][data-value="'+value+'"]','pair');d=a['diagnostic']['sourcePanel']['result']['inspection'];assert d['pair']==value and d['distanceMm']==dist and d['deltaMm']==delta and d['mirrored'];self.group('source-'+value,audit=a,before=before)
  before,a=self.act(p,'button[data-act="reset-panel"]','reset-panel');assert a['knownArchive'] and a['raw']!=before;self.group('source-reset-original',audit=a,before=before)
  for idx,world in enumerate([[-.023,.025,.094],[.011,.025,.094],[.044,.025,.094],[.078,.025,.094],[-.070,.042,.085],[-.086,.018,.085]],1):
   q,a=self.passive_ray(p,'fascia',world,'passive-front-'+str(idx));assert q['actual']['hit']['name']==('Exterior_Boss_'+str(idx)+'_solid_white_cap' if idx<=4 else ['Smoked_static_opaque_display','Static_lower_fascia_round_mark_1'][idx-5]);self.group('passive-front-'+str(idx),ray=q,audit=a)
  q,a=self.passive_ray(p,'rear-fascia',[0,.03,-.08],'passive-rear');assert q['actual']['hit']['name']=='Rear_dormant_plate_no_nameplate_settings';self.group('passive-rear',ray=q,audit=a)
  q,a=self.passive_ray(p,'panel',[.282,.117,.030],'passive-drawing');h=q['actual']['hit'];assert h['name']=='original detached drawing display' and h['origin']=='source-panel-overlay' and not h['source'] and not h['authored'] and h['action'] is None;self.group('passive-drawing',ray=q,audit=a)
  self.act(p,'button[data-act="pair"][data-value="AD"]','pair');before=self.raw(p);b=self.download(p,'#export-session','downloads/drawing-session.json');assert b.decode()==before;self.collect_blobs(p);p.reload(wait_until='domcontentloaded');a=self.ready(p);assert a['raw']==before and a['diagnostic']['sourcePanel']['result']['inspection']['pair']=='AD' and a['diagnostic']['sourcePanel']['result']['inspection']['distanceMm']==90 and a['metrics']['bodyId']==ident['bodyId'] and not a['writes'];self.group('exact-drawing-reload-export',audit=a,sha=SHA(b));self.close(p)
 def exact_network(self,a,case):
  d=a['diagnostic']['evaluated'];assert d and d['request']['caseId']==d['result']['caseId']==case and d['result']['authoritative'] is False
  r=d['result'];expected={'equal':(120,[6,6],[20,20],[5,5],40,[{'n':1,'d':2},{'n':1,'d':2}]),'unequal':(120,[6,12],[20,10],[5,10],30,[{'n':2,'d':3},{'n':1,'d':3}]),'zero':(0,[6,6],[0,0],[None,None],0,[None,None])}[case];dp,R,Q,T,total,share=expected
  assert r['pressureDifferencePa']==dp and [x['resistancePaSecondPerNL'] for x in r['branches']]==R and [x['volumeNL'] for x in r['branches']]==[100,100] and [x['id'] for x in r['branches']]==['A','B'];assert [x['flowNLPerSecond'] for x in r['branches']]==[{'n':q,'d':1} for q in Q] and [x['residenceSeconds'] for x in r['branches']]==[None if t is None else {'n':t,'d':1} for t in T] and r['totalFlowNLPerSecond']=={'n':total,'d':1} and r['share']==share
  assert all(r['flags'][k] is False for k in ['actualDeviceControl','actualConnection','actualFluid','actualPressureCommand','physicalMeasurement','biologicalSample','chemicalProcess','calibrated','qualifiedProcess']);m=a['metrics'];assert m['branchVisible']=={k:q>0 for k,q in zip('AB',Q)}
  for k,q in zip('AB',Q):
   if q:assert abs(m['branchBox'][k]['size'][0]-.106*q/20)<1e-7
   else:assert m['branchBox'][k] is None
  assert a['diagnostic']['sourcePanel']['result']['inspection']['pair']=='AB' and a['knownArchive']
 def math(self):
  p=self.open('initial');a=self.ready(p);ident=a['metrics'];assert a['checkpoint']['receipt'] is None and a['metrics']['branchVisible']=={'A':False,'B':False};self.group('abstract-selected-no-receipt',audit=a,image=self.shot(p,'math-selected'))
  for case in ['equal','unequal','zero']:
   if case!='equal':
    r,_=self.ray(p,'CASE','board-top',False,case,'case','next-case');a=self.audit(p);self.exact_identity(a,ident);assert a['checkpoint']['receipt'] is None and a['metrics']['branchVisible']=={'A':False,'B':False} and a['diagnostic']['selected']['caseId']==case;self.group('abstract-case-'+case,ray=r,audit=a)
   r,_=self.ray(p,'EVALUATE','board-top',False,None,'evaluate');a=self.audit(p);self.exact_identity(a,ident);self.exact_network(a,case);d=self.download(p,'#export-network','downloads/'+case+'-network.json');assert json.loads(d)['network']==a['diagnostic']['evaluated']['result'] and not json.loads(d)['authoritative'];self.group('abstract-evaluate-'+case,ray=r,audit=a,sha=SHA(d),image=self.shot(p,'math-'+case))
  before=self.raw(p);b=self.download(p,'#export-session','downloads/zero-session.json');assert b.decode()==before;self.collect_blobs(p);p.reload(wait_until='domcontentloaded');a=self.ready(p);assert a['raw']==before and not a['writes'] and a['metrics']['bodyId']==ident['bodyId'];self.exact_network(a,'zero');self.group('abstract-exact-reload',audit=a,sha=SHA(b),image=self.shot(p,'math-reload'))
  r,_=self.ray(p,'CLEAR','board-top',False,None,'clear');a=self.audit(p);assert a['checkpoint']['receipt'] is None and a['metrics']['branchVisible']=={'A':False,'B':False} and a['diagnostic']['selected']['caseId']=='zero';self.group('abstract-clear',ray=r,audit=a);self.close(p)
  p=self.open('cap');self.ready(p);before=self.raw(p);self.click(p,'#evaluate');a=self.audit(p);assert a['raw']==before and len(json.loads(before)['journal'])==192 and len(a['writes'])==0 and 'capacity' in p.locator('#event').inner_text().lower();self.group('abstract-capacity-no-mutation',audit=a,image=self.shot(p,'math-capacity'));self.close(p)
 def shared(self):
  p=self.open('reverse');a=self.ready(p);assert a['scene'] and a['writable'];self.add_peer(p);p.wait_for_function('window.__qa.draws>0')
  before=p.evaluate('window.__qa.deferred.length');self.click(p,'#theme');p.wait_for_function('n=>window.__qa.deferred.length>n',arg=before);rows=p.evaluate('window.__qa.deferred');healthy=[x for x in rows[before:] if not x['peer'] and x['after']['draws']>x['before']['draws']];assert healthy,rows;h=healthy[-1];assert h['after']['reads']==h['before']['reads']+1 and h['before']['raw']==h['after']['raw'] and h['after']['writes']==h['before']['writes'] and h['after']['dom']['visibility']=='visible';self.group('published-healthy-native-shared-callback',row=h,image=self.shot(p,'shared-healthy'))
  target=self.seeds['records']['equal']['raw'];p.evaluate('b=>window.__qa.arm={raw:b}',target);self.click(p,'#theme');p.wait_for_function('window.__qa.deferred.some(x=>x.peer!==null)');row=p.evaluate('window.__qa.deferred.find(x=>x.peer!==null)');self.save('shared-peer-raw.json',row);assert row['peer']['distinct'] and row['peer']['after']==target and row['before']['raw']==target and row['after']['raw']==target;assert row['after']['draws']==row['before']['draws'] and row['after']['writes']==row['before']['writes'] and row['after']['reads']==row['before']['reads']+1 and row['after']['storageEvents']==row['before']['storageEvents'];assert row['after']['dom']['visibility']=='hidden' and row['after']['dom']['unknown'] and row['after']['dom']['panelChildren']==row['after']['dom']['networkChildren']==0 and row['after']['dom']['exportDisabled']
  p.wait_for_function('async()=>!(await navigator.locks.query()).held.some(x=>x.name==="'+KEY+'")');locks=p.evaluate('async()=>navigator.locks.query()');a=self.audit(p);self.neutral(a);self.group('published-stale-native-shared-callback',row=row,locks=locks,audit=a,image=self.shot(p,'shared-stale'));self.close(p)
 def captured_accessor_fault(self,kind):
  p=self.open('equal');a=self.ready(p);assert a['writable'] and a['lease'] and a['dom']['visibility']=='visible';self.add_peer(p);p.wait_for_function('window.__qa.draws>0');p.locator('#viewport').scroll_into_view_if_needed()
  beforefile=self.out/f'accessor-{kind}-before.png';p.locator('#viewport').screenshot(path=str(beforefile));raw=self.raw(p);target=self.seeds['records']['reverse']['raw']
  receipt=p.evaluate('''({kind,target,raw,key})=>{const q=window.__qa,peer=document.getElementById('qa-peer').contentWindow;const info=()=>{const view=document.getElementById('viewport'),cover=document.getElementById('scene-unavailable'),c=document.getElementById('instrument'),r=view.getBoundingClientRect(),o=getComputedStyle(cover);return {raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,dom:q.dom(),cover:{background:o.backgroundColor,display:o.display,visibility:o.visibility,opacity:o.opacity},viewport:[r.width,r.height],centerOwner:document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)?.id??null,canvas:c.id,accessorFaultCount:q.accessorFaults.length}};q.captureAccessorEvent=info;window.addEventListener('storage',e=>{const captured=q.storageEvents.at(-1);q.capturedStorageAfter.push({event:captured,after:info(),sameTrusted:e.isTrusted===captured.isTrusted,sameKey:e.key===captured.key})});const nativeFault=q.denyGlobalAccessor(),before=info(),eventStart=q.storageEvents.length;let readback;if(kind==='roundtrip'){peer.localStorage.setItem(key,target);const b=peer.localStorage.getItem(key);peer.localStorage.setItem(key,raw);readback=[b,peer.localStorage.getItem(key)]}else{peer.localStorage.clear();readback=[peer.localStorage.getItem(key)];if(kind==='clear-then-restore'){peer.localStorage.setItem(key,raw);readback.push(peer.localStorage.getItem(key))}}return {documentId:q.documentId,distinct:peer.document!==document&&peer!==window,kind,target,raw,readback,nativeFault,before,eventStart,finalRaw:q.raw(),afterPeer:{reads:q.reads,writes:q.writes.length,events:q.storageEvents.length}}}''',{'kind':kind,'target':target,'raw':raw,'key':KEY})
  self.save(f'accessor-{kind}-initial.json',receipt);assert receipt['nativeFault']['configured'] and receipt['nativeFault']['probe']['name']=='SecurityError' and receipt['distinct'] and receipt['before']['dom']['visibility']=='visible' and receipt['before']['dom']['panelChildren']>0 and receipt['before']['dom']['networkChildren']>0;assert receipt['afterPeer']=={'reads':receipt['before']['reads'],'writes':receipt['before']['writes'],'events':receipt['eventStart']}
  need=1 if kind=='clear' else 2;p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>=n',arg=need)
  # No product getter after peer mutation. Post-listener runs synchronously in
  # the same real event after the original app handler, before any own getter.
  actual=p.evaluate('''async key=>{const q=window.__qa,locks=await navigator.locks.query();return {rows:q.capturedStorageAfter,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,dom:q.dom(),locks,accessorFaults:q.accessorFaults}}''',KEY)
  self.save(f'accessor-{kind}-post-event.json',actual);rows=actual['rows'];assert len(rows)==need and all(x['sameTrusted'] and x['sameKey'] and x['event']['isTrusted'] and x['event']['local'] and not x['event']['session'] for x in rows);assert receipt['finalRaw']==actual['raw']==(None if kind=='clear' else raw)
  expected=[(KEY,raw,target),(KEY,target,raw)] if kind=='roundtrip' else [(None,None,None)]+([(KEY,None,raw)] if kind=='clear-then-restore' else [])
  assert [(x['event']['key'],x['event']['oldValue'],x['event']['newValue']) for x in rows]==expected
  assert receipt['readback']==([target,raw] if kind=='roundtrip' else [None,raw] if kind=='clear-then-restore' else [None]);assert rows[0]['event']['before']['dom']['visibility']=='visible'
  for x in rows:
   b=x['event']['before'];r=x['after'];assert b['raw']==r['raw']==receipt['finalRaw'] and b['reads']==r['reads']==receipt['before']['reads'] and b['writes']==r['writes']==receipt['before']['writes'] and b['draws']==r['draws'] and r['dom']['visibility']=='hidden' and r['dom']['unknown'] and r['dom']['body']=='Unavailable' and r['dom']['panelChildren']==r['dom']['networkChildren']==0 and r['dom']['exportDisabled'] and r['dom']['caseDisabled'] and r['dom']['caseText']=='Case unavailable' and 'External storage event' in r['dom']['authority'];assert r['cover']['display']!='none' and r['cover']['visibility']=='visible' and r['cover']['opacity']=='1' and r['centerOwner']=='scene-unavailable'
  p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY);actual['releasedBeforeGetter']=p.evaluate('async()=>navigator.locks.query()');assert not any(x['name']==KEY for x in actual['releasedBeforeGetter']['held']);assert actual['reads']==receipt['before']['reads'] and len(actual['writes'])==receipt['before']['writes']==0 and not any('/equipment-prototypes/06-07/current/app.mjs' in x['stack'] for x in actual['accessorFaults'])
  afterfile=self.out/f'accessor-{kind}-after.png';p.locator('#viewport').screenshot(path=str(afterfile));images=[{'file':f.name,'sha256':SHA(f.read_bytes()),'size':list(Image.open(f).size)} for f in [beforefile,afterfile]]
  with Image.open(beforefile) as b,Image.open(afterfile) as c:
   b=b.convert('RGB');c=c.convert('RGB');assert b.size==c.size;bg=rows[-1]['after']['cover']['background'];assert bg.startswith('rgb(');rgb=tuple(map(int,bg[4:-1].split(', ')));xy=[(int(c.width*x/10),int(c.height*y/10)) for x in [1,3,5,7,9] for y in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(b.getpixel(pt)),'after':list(c.getpixel(pt))} for pt in xy];assert all(x['after']==list(rgb) for x in samples) and any(x['before']!=x['after'] for x in samples);coverage=sum(px==rgb for px in c.getdata())/(c.width*c.height);assert coverage>=.9 and images[0]['sha256']!=images[1]['sha256']
  actual['pixelEvidence']={'background':list(rgb),'coverage':coverage,'samples':samples};actual['beforeFirstGetter']=p.evaluate('()=>({raw:window.__qa.raw(),reads:window.__qa.reads,writes:window.__qa.writes,dom:window.__qa.dom()})');assert actual['beforeFirstGetter']['reads']==receipt['before']['reads'] and not actual['beforeFirstGetter']['writes'] and actual['beforeFirstGetter']['raw']==receipt['finalRaw'];self.save(f'accessor-{kind}-complete-passive.json',actual)
  a=self.audit(p);self.neutral(a);assert a['raw']==receipt['finalRaw'] and not a['writes']
  self.collect_blobs(p);p.reload(wait_until='domcontentloaded');restored=self.ready(p);reentry=p.evaluate('()=>({documentId:window.__qa.documentId,accessorOK:window.localStorage instanceof Storage,raw:window.__qa.raw(),faults:window.__qa.accessorFaults})');assert reentry['documentId']!=receipt['documentId'] and reentry['accessorOK'] and not reentry['faults'] and reentry['raw']==receipt['finalRaw'] and restored['raw']==receipt['finalRaw'] and restored['writable'] and restored['lease'] and restored['dom']['visibility']=='visible' and not restored['writes'];self.group('captured-accessor-denied-'+kind,receipt=receipt,actual=actual,audit=a,reentry=reentry,restored=restored,images=images);self.close(p)
 def authority(self):
  getters={'writable':False,'leaseHeld':False,'unknownSaved':True,'corrupt':False,'canRepair':False,'busy':False,'snapshot':None,'checkpoint':None,'diagnostic':None,'knownArchive':None,'scene':None,'metrics':None,'lastInput':None,'target':None,'hit':None}
  for drift in ['change','clear','denial']:
   for k,expected in getters.items():
    p=self.open('equal');self.ready(p);self.add_peer(p);target=self.seeds['records']['reverse']['raw']
    r=p.evaluate('''({drift,k,target})=>{const q=window.__qa,a=window.mfcsInspection,prior=q.raw(),events=q.storageEvents.length,writes=q.writes.length;let peer=null;if(drift==='change')peer=q.peer(target);if(drift==='clear')peer=q.peer(null);if(drift==='denial')q.denyRead=true;const member=a[k];const first=typeof member==='function'?member('Panel_pair_key',0):member,after={raw:q.raw(),writes:q.writes.length,storageEvents:q.storageEvents.length,dom:q.dom()};return {first,prior,events,writes,peer,after}}''',{'drift':drift,'k':k,'target':target});self.save('getter-'+drift+'-'+k+'.json',r);assert r['first']==expected and r['writes']==r['after']['writes'] and r['events']==r['after']['storageEvents'];assert r['after']['dom']['visibility']=='hidden' and r['after']['dom']['body']=='Unavailable' and r['after']['dom']['panelChildren']==r['after']['dom']['networkChildren']==0 and r['after']['dom']['exportDisabled'];assert r['after']['raw']==(target if drift=='change' else None if drift=='clear' else r['prior']);a=self.audit(p);self.neutral(a);self.group('first-getter-'+drift+'-'+k,first=r,audit=a);self.close(p)
  for kind in ['roundtrip','clear-key-null','other-area']:
   p=self.open('equal');self.ready(p);self.add_peer(p);raw=self.raw(p);target=self.seeds['records']['reverse']['raw']
   r=p.evaluate('''({kind,target,raw,key})=>{const q=window.__qa,p=document.getElementById('qa-peer').contentWindow,events=q.storageEvents.length;let readback;if(kind==='roundtrip'){p.localStorage.setItem(key,target);const b=p.localStorage.getItem(key);p.localStorage.setItem(key,raw);readback=[b,p.localStorage.getItem(key)]}else if(kind==='clear-key-null'){p.localStorage.clear();readback=p.localStorage.getItem(key)}else{p.sessionStorage.setItem(key,target);readback=p.sessionStorage.getItem(key)}return {distinct:p.document!==document,events,readback,raw:q.raw(),writes:q.writes.length}}''',{'kind':kind,'target':target,'raw':raw,'key':KEY})
   self.save('captured-'+kind+'.json',r);assert r['distinct'];p.wait_for_function('n=>window.__qa.storageEvents.length>=n',arg=r['events']+(2 if kind=='roundtrip' else 1));a=self.audit(p);events=a['storageEvents'][r['events']:];assert all(x['isTrusted'] for x in events) and len(a['writes'])==r['writes']
   if kind=='roundtrip':assert r['readback']==[target,raw] and a['raw']==raw and [(x['oldValue'],x['newValue']) for x in events[:2]]==[(raw,target),(target,raw)] and all(x['local'] for x in events[:2]);self.neutral(a)
   elif kind=='clear-key-null':assert r['readback'] is None and a['raw'] is None and any(x['key'] is None and x['local'] for x in events);self.neutral(a)
   else:assert r['readback']==target and a['raw']==raw and events[0]['session'] and not events[0]['local'] and a['writable'] and a['lease'] and not a['unknown']
   self.group('captured-'+kind,peer=r,audit=a,image=self.shot(p,'authority-'+kind));self.close(p)
  for kind in ['roundtrip','clear','clear-then-restore']:self.captured_accessor_fault(kind)
  p=self.open('equal',denyStartup=True);a=self.ready(p,False);self.neutral(a);assert a['raw']==self.seeds['records']['equal']['raw'] and not a['writes'];self.group('denied-startup-no-default',audit=a,image=self.shot(p,'authority-denied-startup'));self.close(p)
  p=self.open('equal');self.ready(p);p.evaluate('''()=>document.getElementById('export-session').addEventListener('click',e=>{if(e.isTrusted)window.__qa.denyRead=true},{once:true,capture:true})''');before=self.raw(p);self.click(p,'#export-session');a=self.audit(p);assert a['raw']==before and not a['writes'] and not self.downloads;self.neutral(a);self.group('trusted-export-denied',audit=a,image=self.shot(p,'authority-export'));self.close(p)
  p=self.open('initial');self.ready(p);before=self.raw(p);quota=p.evaluate('''()=>{let i=0;for(;i<32;i++){try{localStorage.setItem('qa-fill-'+i,'x'.repeat(262144))}catch(e){if(e.name!=='QuotaExceededError')throw e;break}}if(i===32)throw Error('native storage quota not observed');let lo=0,hi=262144;while(lo<hi){const mid=Math.ceil((lo+hi)/2);try{localStorage.setItem('qa-tail','x'.repeat(mid));lo=mid}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=mid-1}}return {blocks:i,tail:lo,observedNativeQuota:true}}''');self.click(p,'#evaluate');p.wait_for_function('!window.mfcsInspection.writable');a=self.audit(p);assert a['raw']==before and not a['writable'] and a['writes'] and a['writes'][-1]['fault'] is False;self.group('actual-native-growing-quota',quota=quota,audit=a,image=self.shot(p,'authority-native-quota'));self.close(p)
 def choose(self,p,selector,data,name='session.json',buffer_negative=False):
  self.fileInputs+=1;number=self.fileInputs;path=self.out/'native-inputs'/f'{number:02d}-{name}';path.parent.mkdir(exist_ok=True);path.write_bytes(data)
  start=p.evaluate('window.__qa.events.length');fstart=p.evaluate('window.__qa.fileEvents.length');before=self.raw(p);modals=p.evaluate('window.__qa.modalOpens.length');writes=p.evaluate('window.__qa.writes.length')
  with p.expect_file_chooser() as ch:self.click(p,selector)
  if buffer_negative:ch.value.set_files({'name':name,'mimeType':'application/json','buffer':data})
  else:ch.value.set_files(str(path.resolve()))
  p.wait_for_function('n=>window.__qa.events.slice(n).some(e=>e.type==="change"&&e.id==="file-session")',arg=start)
  events=p.evaluate('n=>window.__qa.events.slice(n)',start);files=p.evaluate('async n=>(await window.__qa.fileEvidence()).slice(n)',fstart)
  clicks=[e for e in events if e['type']=='click' and e['id']==selector.removeprefix('#')];changes=[e for e in events if e['type'] in ['input','change'] and e['id']=='file-session']
  receipt={'fixture':str(path.relative_to(self.out)),'mode':'explicit synthetic payload-buffer negative' if buffer_negative else 'native local filesystem path chooser','expectedSHA':SHA(data),'expectedBytes':len(data),'files':files,'events':events,'beforeRaw':before,'afterRaw':self.raw(p),'modalsBefore':modals,'writesBefore':writes};self.save(f'native-inputs/receipt-{number:02d}.json',receipt)
  assert clicks and clicks[-1]['isTrusted'] and {e['type'] for e in changes}=={'input','change'} and all(e['isTrusted'] is (not buffer_negative) for e in changes),receipt
  assert len(files)>=2 and {e['type'] for e in files}=={'input','change'} and all(e['sha256']==SHA(data) and e['bytes']==e['size']==len(data) and e['isTrusted'] is (not buffer_negative) for e in files),receipt
  if not buffer_negative:assert all(e['name']==path.name for e in files)
  assert receipt['afterRaw']==before
  return receipt
 def refused_file(self,p,selector,data,name,buffer=False):
  status=p.evaluate('window.__qa.statusEvents.length');file=self.choose(p,selector,data,name,buffer);p.wait_for_function('n=>window.__qa.statusEvents.slice(n).some(x=>x.text.startsWith("Import refused:"))',arg=status)
  a=self.audit(p);modal=p.evaluate('window.__qa.modalOpens.length');assert a['raw']==file['beforeRaw'] and len(a['writes'])==file['writesBefore'] and modal==file['modalsBefore'] and not a['dom']['modal'];file['modalsAfter']=modal;file['writesAfter']=len(a['writes']);return file,a
 def consent(self):
  valid=self.seeds['records']['equal']['raw'].encode();units=[65,0,55296,66,56320,13,10]
  for scope in ['valid','damaged']:
   p=self.open('initial',units=units if scope=='damaged' else None);self.ready(p,scope=='valid');sel='#repair-session' if scope=='damaged' else '#import-session'
   if scope=='damaged':
    p.wait_for_function('window.mfcsInspection.canRepair');assert p.evaluate('window.__qa.units()')==units
    b=self.download(p,'#export-forensic','downloads/damaged-original.utf16le.bin');assert b==b''.join(x.to_bytes(2,'little') for x in units);a=self.audit(p);assert a['corrupt'] and a['repair'] and not a['writable'] and a['dom']['visibility']=='hidden';self.group('damaged-exact-utf16-forensic',units=units,sha=SHA(b),audit=a)
   for kind,data,buffer in [('untrusted-buffer',valid,True),('noncanonical-space',b' '+valid,False),('duplicate-schema',valid.replace(b'\"schema\":',b'\"schema\":\"shadow\",\"schema\":',1),False),('utf8-bom',b'\xef\xbb\xbf'+valid,False),('malformed-utf8',valid+b'\xff',False)]:
    f,a=self.refused_file(p,sel,data,scope+'-'+kind+'.json',buffer);self.group(scope+'-refused-'+kind,file=f,audit=a)
   f=self.choose(p,sel,valid,scope+'-valid.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=p.evaluate('()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})');self.click(p,'#consent-cancel');a=self.audit(p);assert a['raw']==f['beforeRaw'] and len(a['writes'])==f['writesBefore'] and not a['dom']['modal'];self.group(scope+'-native-cancel',file=f,audit=a)
   f=self.choose(p,sel,valid,scope+'-accept.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=p.evaluate('()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})');self.click(p,'#consent-accept');p.wait_for_function('v=>window.__qa.raw()===v',arg=valid.decode());a=self.audit(p);assert a['writable'] and a['raw']==valid.decode() and len(a['writes'])==f['writesBefore']+1;self.group(scope+'-native-accept-exact',file=f,audit=a,image=self.shot(p,'consent-'+scope+'-accepted'));self.close(p)
  target=self.seeds['records']['reverse']['raw']
  for scope in ['valid','damaged']:
   for path in ['notification-cancels','affirmative-capture']:
    p=self.open('initial',units=units if scope=='damaged' else None);self.ready(p,scope=='valid');self.add_peer(p);sel='#repair-session' if scope=='damaged' else '#import-session'
    if scope=='damaged':p.wait_for_function('window.mfcsInspection.canRepair')
    f=self.choose(p,sel,valid,scope+'-'+path+'.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=p.evaluate('()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})')
    if path=='notification-cancels':
     peer=p.evaluate('v=>window.__qa.peer(v)',target);assert peer['distinct'] and peer['after']==target
     p.wait_for_function('window.mfcsInspection.unknownSaved&&!window.mfcsInspection.writable&&!document.getElementById("consent-dialog").open');a=self.audit(p);assert a['raw']==target and not a['writes'];self.neutral(a);self.group(scope+'-peer-notification-cancels',file=f,peer=peer,audit=a)
    else:
     p.evaluate('''b=>document.getElementById('consent-accept').addEventListener('click',e=>{if(!e.isTrusted)return;const q=window.__qa;q.consentPeer={event:{isTrusted:e.isTrusted,id:e.target.id},before:q.raw(),writes:q.writes.length,modal:q.dom().modal,peer:q.peer(b),after:q.raw(),storageEvents:q.storageEvents.length}},{once:true,capture:true})''',target)
     self.click(p,'#consent-accept');p.wait_for_function('window.mfcsInspection.unknownSaved&&!window.mfcsInspection.writable&&!document.getElementById("consent-dialog").open')
     peer=p.evaluate('window.__qa.consentPeer');a=self.audit(p);self.save(scope+'-affirmative-peer.json',peer);assert peer['event']['isTrusted'] and peer['modal'] and peer['peer']['distinct'] and peer['after']==target and a['raw']==target and len(a['writes'])==peer['writes']==0;self.neutral(a);self.group(scope+'-peer-before-native-affirmative',file=f,peer=peer,audit=a)
    self.close(p)
 def lifecycle(self):
  for delayed in [False,True]:
   p=self.open('equal',delayLease=delayed);a=self.ready(p,not delayed);before=self.raw(p)
   if delayed:
    p.wait_for_function('window.__qa.leaseEvents.some(x=>x.kind==="native-offer-before-app")');stage=p.evaluate('async()=>({events:window.__qa.leaseEvents,locks:await navigator.locks.query(),writer:window.mfcsInspection.writable,lease:window.mfcsInspection.leaseHeld,raw:window.__qa.raw()})');assert stage['events'][0]['name']==KEY and stage['events'][0]['mode']=='exclusive' and any(x['name']==KEY for x in stage['locks']['held']) and not stage['writer'] and not stage['lease'] and stage['raw']==before;self.group('actual-native-lock-offered-delayed',stage=stage)
   else:
    p.wait_for_function('window.__qa.draws>0');p.locator('#instrument').scroll_into_view_if_needed();s=self.out/'lifecycle-before-synthetic.png';p.locator('#instrument').screenshot(path=str(s));before_sha=SHA(s.read_bytes())
    p.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))");a=self.audit(p);t=self.out/'lifecycle-after-synthetic.png';p.locator('#instrument').screenshot(path=str(t));assert SHA(t.read_bytes())==before_sha and a['raw']==before and not a['writes'] and a['writable'] and a['lease'] and a['dom']['visibility']=='visible' and any(e['type']=='pagehide' and not e['isTrusted'] for e in a['events']);self.group('synthetic-pagehide-inert',audit=a,images=[{'file':s.name,'sha256':before_sha,'size':list(Image.open(s).size)},{'file':t.name,'sha256':SHA(t.read_bytes()),'size':list(Image.open(t).size)}])
   # Actual navigation causes trusted native pagehide. Listener installed after
   # product handler records its synchronous withdrawal. Native offered lock
   # may be released by browser document departure, or by the late app callback;
   # observe which events actually occur, not infer a callback ran.
   p.evaluate('''()=>window.addEventListener('pagehide',e=>{const q=window.__qa,a=window.mfcsInspection;const receipt={trusted:e.isTrusted,target:e.target===window?'window':e.target===document?'document':'other',current:e.currentTarget===window,raw:q.raw(),writes:q.writes,lease:a.leaseHeld,writable:a.writable,unknown:a.unknownSaved,dom:q.dom(),lockEvents:q.leaseEvents};sessionStorage.setItem('qa-pagehide-receipt',JSON.stringify(receipt));q.pagehideObserved=e.isTrusted;if(q.leaseGate)q.leaseGate()},{once:true})''')
   self.collect_blobs(p);sink=self.base+'/qa-lifecycle-sink.html';p.route(sink,lambda route:route.fulfill(status=200,content_type='text/html',body='<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>'));p.goto(sink,wait_until='domcontentloaded')
   receipt=p.evaluate("JSON.parse(sessionStorage.getItem('qa-pagehide-receipt'))");self.save('lifecycle-departure-'+str(delayed)+'.json',receipt);assert receipt and receipt['trusted'] and receipt['target'] in ['window','document'] and receipt['current'] and receipt['raw']==before and not receipt['writes'] and not receipt['lease'] and not receipt['writable'] and receipt['unknown'] and receipt['dom']['visibility']=='hidden' and receipt['dom']['panelChildren']==receipt['dom']['networkChildren']==0
   p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY)
   successor=p.evaluate('''async key=>{const before=await navigator.locks.query(),raw=localStorage.getItem(key),offer=await navigator.locks.request(key,{ifAvailable:true,mode:'exclusive'},lock=>({name:lock?.name??null,mode:lock?.mode??null}));return {before,raw,offer,after:await navigator.locks.query(),lateAppEvents:JSON.parse(sessionStorage.getItem('qa-late-lease-events')||'null')}}''',KEY);assert successor['raw']==before and successor['offer']=={'name':KEY,'mode':'exclusive'} and not any(x['name']==KEY for x in successor['after']['held'])
   late=successor['lateAppEvents'];classification='not applicable; established writer'
   if delayed:
    assert late and late[0]==receipt['lockEvents'][0] and late[0]['kind']=='native-offer-before-app' and all(x['raw']==before and x['writes']==0 and x['name']==KEY and x['mode']=='exclusive' for x in late)
    if len(late)==1:classification='native offer observed; old app callback delivery not observed; no cancellation claim'
    else:
     assert [x['kind'] for x in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[2]['writable'] and not late[2]['lease'] and late[2]['unknown'];classification='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released'
   else:assert late is None
   self.save('lifecycle-successor-'+str(delayed)+'.json',{'successor':successor,'classification':classification});self.group('genuine-pagehide-'+('delayed-native-offer' if delayed else 'established-writer'),receipt=receipt,successor=successor,classification=classification)
   p.context.close()
 def gl(self):
  for kind in ['healthy','peer-restore','read-denied-restore']:
   p=self.open('equal');a=self.ready(p);ident=a['metrics'];initial=a['raw'];p.wait_for_function('window.__qa.gl!==null');self.add_peer(p)
   if kind=='healthy':
    p.wait_for_function('window.__qa.draws>0');p.locator('#instrument').scroll_into_view_if_needed();s=self.out/'gl-before-synthetic.png';p.locator('#instrument').screenshot(path=str(s));p.evaluate('''()=>{const c=document.getElementById('instrument');c.dispatchEvent(new Event('webglcontextlost',{bubbles:true,cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored',{bubbles:true}))}''');a=self.audit(p);t=self.out/'gl-after-synthetic.png';p.locator('#instrument').screenshot(path=str(t));assert SHA(s.read_bytes())==SHA(t.read_bytes()) and a['raw']==initial and not a['writes'] and a['writable'] and a['lease'] and not p.evaluate('window.__qa.gl.isContextLost()');self.exact_identity(a,ident);self.group('synthetic-gl-refused',audit=a,images=[{'file':s.name,'sha256':SHA(s.read_bytes()),'size':list(Image.open(s).size)},{'file':t.name,'sha256':SHA(t.read_bytes()),'size':list(Image.open(t).size)}])
   receipt=p.evaluate('''()=>{const q=window.__qa;const before={raw:q.raw(),writes:q.writes.length,draws:q.draws};q.lossExt=q.gl.getExtension('WEBGL_lose_context');if(!q.lossExt)throw Error('Actual WebGL lose extension unavailable');q.lossExt.loseContext();return before}''');p.wait_for_function("window.__qa.events.some(x=>x.type==='webglcontextlost'&&x.isTrusted&&x.nativeLost===true)");p.wait_for_function('window.__qa.gl.isContextLost()');lost=self.audit(p);self.save('gl-'+kind+'-lost.json',lost);assert receipt['raw']==lost['raw']==initial and not lost['writes'] and not lost['writable'] and lost['scene'] is None and lost['metrics'] is None and lost['dom']['visibility']=='hidden' and lost['dom']['panelChildren']==lost['dom']['networkChildren']==0 and lost['checkpoint']['receipt']['caseId']=='equal';peer=None
   if kind=='peer-restore':target=self.seeds['records']['reverse']['raw'];peer=p.evaluate('v=>{const q=window.__qa,r=q.peer(v);r.storageEvents=q.storageEvents.length;q.lossExt.restoreContext();return r}',target);assert peer['distinct'] and peer['after']==target
   elif kind=='read-denied-restore':target=initial;p.evaluate('()=>{const q=window.__qa;q.denyRead=true;q.lossExt.restoreContext()}')
   else:target=initial;p.evaluate('window.__qa.lossExt.restoreContext()')
   p.wait_for_function("window.__qa.events.some(x=>x.type==='webglcontextrestored'&&x.isTrusted&&x.nativeLost===false)");p.wait_for_function('!window.__qa.gl.isContextLost()')
   if kind=='healthy':p.wait_for_function('window.mfcsInspection.writable&&window.mfcsInspection.scene()!==null')
   else:p.wait_for_function('!window.mfcsInspection.writable')
   end=self.audit(p);self.save('gl-'+kind+'-restored.json',end);assert end['raw']==target and not end['writes']
   if kind=='healthy':self.exact_identity(end,ident);self.exact_network(end,'equal');assert end['dom']['visibility']=='visible' and end['lease'] and end['writable']
   else:self.neutral(end)
   image=self.shot(p,'gl-'+kind);reentry=None
   if kind!='healthy':
    oldDoc=p.evaluate('window.__qa.documentId');self.collect_blobs(p);p.reload(wait_until='domcontentloaded');q=self.ready(p);reentry={'oldDocument':oldDoc,'newDocument':p.evaluate('window.__qa.documentId'),'audit':q};assert reentry['newDocument']!=oldDoc and q['writable'] and q['lease'] and q['raw']==target and not q['writes'] and q['dom']['visibility']=='visible'
   self.group('native-gl-'+kind,initial=initial,identity=ident,receipt=receipt,lost=lost,end=end,peer=peer,reentry=reentry,image=image);self.close(p)
 def integrity(self):
  for path in ['/equipment/06-07/mfcs-ez-dormant.glb','/equipment/06-07/panel.mjs']:
   p=self.open('equal',tamper=path);p.wait_for_function("document.getElementById('authority').textContent.includes('Source digest mismatch')");p.wait_for_load_state('networkidle');a=self.audit(p);self.neutral(a);assert a['raw']==self.seeds['records']['equal']['raw'] and not a['writes'] and p.evaluate('window.__qa.gl===null');self.group('same-length-digest-refusal-'+path.split('/')[-1],audit=a,image=self.shot(p,'integrity-'+path.split('/')[-1]))
   opener=urllib.request.build_opener(urllib.request.ProxyHandler({}));with_url=self.base+'/favicon.ico'
   with opener.open(with_url,timeout=10) as res:data=res.read();receipt={'url':res.url,'status':res.status,'bytes':len(data),'sha256':SHA(data),'kind':'explicit separate localhost server probe, not browser-auto/page fetch'}
   assert receipt['status']==200 and len(data)==2630 and SHA(data)=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5';self.group('independent-icon-'+path.split('/')[-1],receipt=receipt);self.close(p)
 def metric_fixture(self,p):
  p.set_viewport_size({'width':2000,'height':1480});return p.add_style_tag(content='main{max-width:none!important;width:1800px!important}.workspace{grid-template-columns:1fr!important}#viewport{width:1600px!important;height:1200px!important;max-width:none!important;border:0!important;margin:0 auto!important;overflow:visible!important}#instrument{width:1600px!important;height:1200px!important;border:0!important;max-width:none!important;position:relative!important;left:0;top:0}')
 def metric(self,p,mode,view,theme):
  native_before=p.evaluate('()=>({draws:window.__qa.draws,flatDraws:window.__qa.flatDraws})')
  self.click(p,'button[data-mode="'+mode+'"]');self.click(p,'button[data-view="'+view+'"]');p.wait_for_function('([m,v])=>{let s=window.mfcsInspection.scene();return s?.mode===m&&s?.view===v&&s.drawingBuffer[0]===1600&&s.drawingBuffer[1]===1200}',arg=[mode,view])
  p.evaluate('''()=>{const c=document.getElementById('instrument');c.style.left='0px';c.style.top='0px';let r=c.getBoundingClientRect();c.style.left=(Math.round(r.left+scrollX)-(r.left+scrollX))+'px';c.style.top=(Math.round(r.top+scrollY)-(r.top+scrollY))+'px';r=c.getBoundingClientRect();scrollTo(0,Math.round(r.top+scrollY)-100)}''');p.wait_for_function('document.getElementById("instrument").getBoundingClientRect().top>=0');p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  metric=p.evaluate('''()=>{let c=document.getElementById('instrument'),r=c.getBoundingClientRect(),o=document.querySelector('.operator').getBoundingClientRect(),s=window.mfcsInspection.scene(),m=window.mfcsInspection.metrics();let css=getComputedStyle(c);return {rect:[r.left,r.top,r.right,r.bottom],docRect:[r.left+scrollX,r.top+scrollY,r.right+scrollX,r.bottom+scrollY],operator:[o.left,o.top,o.right,o.bottom],viewport:[innerWidth,innerHeight],backing:[c.width,c.height],client:[c.clientWidth,c.clientHeight],computed:[css.width,css.height,css.borderTopWidth],dpr:devicePixelRatio,hits:[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.left+x*r.width,r.top+y*r.height)===c)),scene:s,metrics:m,raw:window.__qa.raw(),theme:document.documentElement.dataset.theme}}''')
  l,t,r,b=metric['rect'];ol,ot,orr,ob=metric['operator'];dl,dt,dr,db=metric['docRect'];assert metric['backing']==metric['client']==[1600,1200] and metric['dpr']==1 and metric['computed']==['1600px','1200px','0px'];assert r-l==dr-dl==1600 and b-t==db-dt==1200 and all(x==int(x) for x in metric['docRect']);assert 0<=l<r<=metric['viewport'][0] and 0<=t<b<=metric['viewport'][1] and all(metric['hits']);assert r<=ol or orr<=l or b<=ot or ob<=t;assert metric['theme']==theme
  a=metric['scene'];assert a['drawingBuffer']==[1600,1200] and a['zoom']==1;assert abs((a['right']-a['left'])/(a['top']-a['bottom'])-4/3)<1e-12
  path=self.out/'metric'/f'{theme}-{view}-{mode}.png';path.parent.mkdir(exist_ok=True);p.locator('#instrument').screenshot(path=str(path));assert Image.open(path).size==(1600,1200);metric['image']={'file':str(path.relative_to(self.out)),'sha256':SHA(path.read_bytes()),'size':[1600,1200]};metric['cornersRGBA']=[Image.open(path).convert('RGBA').getpixel(x) for x in [(2,2),(1597,2),(2,1197),(1597,1197)]];metric['mode']=mode;metric['view']=view
  M=a['projection'];W=a['worldInverse'];m=metric['metrics'];names={'source':['sourceBox','panelBox'],'prior':['priorBox'],'refined':['priorBox','panelBox','boardBox']}[mode];boxes=[m[k] for k in names]
  def mul(mat,v):return [sum(mat[i+j*4]*v[j] for j in range(4)) for i in range(4)]
  corners=[mul(M,mul(W,[x,y,z,1])) for box in boxes for x in [box['min'][0],box['max'][0]] for y in [box['min'][1],box['max'][1]] for z in [box['min'][2],box['max'][2]]];n=[[x[i]/x[3] for i in range(3)] for x in corners];metric['boxNdc']={'min':[min(x[i] for x in n) for i in range(3)],'max':[max(x[i] for x in n) for i in range(3)]};metric['wholeBoxClipped']=any(abs(x)>1 for x in metric['boxNdc']['min']+metric['boxNdc']['max']);assert not metric['wholeBoxClipped'] if view in ['whole','front','rear','side','top'] else True
  native_after=p.evaluate('()=>({draws:window.__qa.draws,flatDraws:window.__qa.flatDraws,flatShaders:window.__qa.flatShaders})');metric['nativeShading']={'before':native_before,'after':native_after,'scope':'actual native GL draw calls on programs with source FLAT_SHADED and derivative face normal; not renderer invocation count'}
  if theme=='light' and view=='front':
   im=Image.open(path).convert('RGB');patches=[]
   # Three predetermined points in the opaque upper blue face band, outside
   # the exact display and printed-label bounds. Actual projection and raster.
   for point in [[-.035,.043,.082],[-.015,.052,.082],[.085,.052,.082]]:
    z=mul(M,mul(W,[*point,1]));x=round((z[0]/z[3]+1)*800);y=round((1-z[1]/z[3])*600);rect=[x-3,y-3,x+4,y+4];pixels=list(im.crop(tuple(rect)).getdata());luma=[.2126*rr+.7152*gg+.0722*bb for rr,gg,bb in pixels];rgb=[statistics.median(v[k] for v in pixels) for k in range(3)];bg=metric['cornersRGBA'][0][:3];patches.append({'world':point,'rect':rect,'count':len(pixels),'medianLuma':statistics.median(luma),'medianRGB':rgb,'nonBlackFraction':sum(q>25 for q in luma)/len(luma),'backgroundDifference':sum(abs(a-b) for a,b in zip(rgb,bg))})
   metric['litCabinetPixels']={'patches':patches,'scope':'fixed world points converted through actual common camera, actual native opaque face raster; not calibrated material color'}
  self.save('metric/'+path.stem+'.json',metric);assert native_after['draws']>native_before['draws'],'no actual native drawing'
  if view in ['whole','front','rear','side','top','cabinet','fascia','rear-fascia','panel']:assert native_after['flatDraws']>native_before['flatDraws'] and any(x['define'] and x['derivatives'] for x in native_after['flatShaders']),'no actual flat face program draw'
  if 'litCabinetPixels' in metric:assert all(x['medianLuma']>=32 and x['nonBlackFraction']>=.95 and x['backgroundDifference']>=15 for x in metric['litCabinetPixels']['patches']),metric['litCabinetPixels']
  return metric
 def match(self,p,view,theme,modes):
  rows=[self.metric(p,m,view,theme) for m in modes];fields=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer'];ref=rows[-1]['scene'];assert all(all(r['scene'][k]==ref[k] for k in fields) and r['raw']==rows[-1]['raw'] for r in rows);self.group('matched-'+theme+'-'+view,rows=rows,pairs=len(rows)-1)
  if rows[-1]['mode']=='refined':
   names={'board':'external teaching plaque','board-top':'ideal equation','branches':'branch A','panel':'pair legend'}
   if view in names:
    label=next(x for x in ref['labels'] if x['name']==names[view]);assert label['visible'] and all(abs(v)<1 for v in label['ndc']) and label['inkHeightCSS']>=12,(view,label)
  return rows
 def broad(self):
  p=self.open('equal',size=(2000,1480));self.ready(p);style=self.metric_fixture(p);light=self.match(p,'whole','light',['source','prior','refined'])
  for v in ['front','rear','side','top']:self.match(p,v,'light',['source','prior','refined'])
  style.evaluate('(s)=>s.remove()');self.click(p,'#theme');p.wait_for_function("document.documentElement.dataset.theme==='dark'");self.metric_fixture(p);dark=self.match(p,'whole','dark',['source','prior','refined']);assert all(a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] and a['raw']==b['raw'] for a,b in zip(light,dark));self.close(p)
 def macros(self):
  p=self.open('equal',size=(2000,1480));self.ready(p);self.metric_fixture(p)
  for v in ['cabinet','fascia','rear-fascia']:self.match(p,v,'light',['source','prior','refined'])
  self.match(p,'panel','light',['source','refined'])
  for v in ['board','board-top','branches']:self.match(p,v,'light',['refined'])
  self.close(p)
 def narrow(self):
  for seed,case,pair,mirror,delta,Q,total in [('equal','equal','AB',False,30,[20,20],40),('reverse','unequal','BC',True,-30,[20,10],30),('zero','zero','AB',False,30,[0,0],0)]:
   p=self.open(seed,size=(1440,900));a=self.ready(p);before=a['raw']
   for theme in ['light','dark']:
    if theme=='dark':self.click(p,'#theme');p.wait_for_function("document.documentElement.dataset.theme==='dark'")
    for w,h in [(390,844),(430,932),(1000,844),(1440,900)]:
     p.set_viewport_size({'width':w,'height':h});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
     q=p.evaluate('''()=>{const root=document.documentElement;let charts={};for(const id of ['panel-plot','network-plot']){const s=document.getElementById(id),rect=s.getBoundingClientRect(),texts=[...s.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return{text:t.textContent,rect:[r.left,r.top,r.right,r.bottom],height:r.height,width:r.width,font:getComputedStyle(t).fontSize,transform:t.getAttribute('transform'),family:getComputedStyle(t).fontFamily}});charts[id]={rect:[rect.left,rect.top,rect.right,rect.bottom],presentation:s.dataset.presentation,viewBox:s.getAttribute('viewBox'),pair:s.dataset.pair??null,mirrored:s.dataset.mirrored??null,delta:s.dataset.delta??null,case:s.dataset.case??null,evaluated:s.dataset.evaluated??null,total:s.dataset.total??null,texts,branches:[...s.querySelectorAll('[data-branch]')].map(x=>({id:x.dataset.branch,flow:x.dataset.flow}))}}return{root:[root.scrollWidth,root.clientWidth],body:document.body.scrollWidth,inner:innerWidth,viewport:[innerWidth,innerHeight],theme:root.dataset.theme,charts,raw:window.__qa.raw(),state:window.mfcsInspection.diagnostic(),table:[...document.querySelectorAll('#branch-rows tr')].map(r=>[...r.querySelectorAll('td')].map(x=>x.textContent)),drop:document.getElementById('drop-readout').textContent,writes:window.__qa.writes.length}}''');self.save(f'narrow-{case}-{theme}-{w}.json',q)
     for id,c in q['charts'].items():
      path=self.out/f'chart-{case}-{theme}-{w}-{id}.png';p.locator('#'+id).screenshot(path=str(path));c['image']={'file':path.name,'sha256':SHA(path.read_bytes()),'size':Image.open(path).size}
     q['viewportImage']=self.shot(p,f'viewport-{case}-{theme}-{w}');q['fixture']=seed;self.save(f'narrow-{case}-{theme}-{w}.json',q)
     assert q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['raw']==before and q['writes']==0 and q['theme']==theme and q['viewport']==[w,h] and q['viewportImage']['size']==(w,h)
     for id,c in q['charts'].items():
      assert c['texts'] and all('BTS Gothic' in t['family'] and (t['width'] if t['transform'] else t['height'])>=9 for t in c['texts']);l,t,r,b=c['rect'];assert all(x['rect'][0]>=l-.01 and x['rect'][2]<=r+.01 and x['rect'][1]>=t-.01 and x['rect'][3]<=b+.01 for x in c['texts'])
      for i,x in enumerate(c['texts']):
       for y in c['texts'][i+1:]:
        a,b=x['rect'],y['rect'];assert min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,(id,x,y)
      if id=='panel-plot':assert c['pair']==pair and c['mirrored']==str(mirror).lower() and c['delta']==str(delta) and [x['text'] for x in c['texts']]==['Mirrored drafting coordinates' if mirror else 'Original drafting coordinates','A','B','C','D','0','75 datum','150 mm','Signed ΔX: '+('+' if delta>0 else '')+str(delta)+' mm']
      else:assert c['case']==case and c['evaluated']=='true' and c['total']==str(total) and c['branches']==[{'id':k,'flow':str(v)} for k,v in zip('AB',Q)] and [x['text'] for x in c['texts']]==[{'equal':'Equal branches','unequal':'Unequal branches','zero':'Zero difference'}[case]+' · fixed math*','A · Q '+str(Q[0])+' nL/s','B · Q '+str(Q[1])+' nL/s','Total Q: '+str(total)+' nL/s','Evaluated illustration · no device']
     want={'equal':[['A','6','100','20','5','1/2'],['B','6','100','20','5','1/2']],'unequal':[['A','6','100','20','5','2/3'],['B','12','100','10','10','1/3']],'zero':[['A','6','100','0','Not defined','Not defined'],['B','6','100','0','Not defined','Not defined']]}[case];assert q['table']==want and q['drop']==('0 Pa*' if case=='zero' else '120 Pa*') and q['state']['evaluated']['result']['caseId']==case and q['state']['evaluated']['result']['authoritative'] is False and q['state']['sourcePanel']['result']['inspection']['pair']==pair
     self.group(f'{case}-charts-{theme}-{w}',metric=q)
   self.close(p)

def verified_blob_provenance(base,responses,documents,integrity=False):
 # Genuine process-local Blob module response only, exact current origin and
 # exact source HTTP response body. Never allow arbitrary blob: or another origin.
 source_rows=[(i,r) for i,r in enumerate(responses) if r['url']==base+MODULE_PATH]
 assert source_rows and all(r.get('status')==200 and 'sha256' in r and 'bodyError' not in r for i,r in source_rows),'actual panel HTTP body receipt absent'
 source_objects={};docs=set()
 for d in documents:
  assert d['origin']==base and d['documentId'] not in docs;docs.add(d['documentId'])
  for o in d['objects']:
   if o['type']=='text/javascript':
    assert o['url'].startswith('blob:'+base+'/') and o['origin']==base and o['size']==o['observedBytes']==MODULE_BYTES and o['sha256']==MODULE_SHA and o['revokedAt'] is not None and o['revokedAt']>=o['createdAt'] and '/equipment-prototypes/06-07/current/app.mjs' in o['stack'] and o['url'] not in source_objects,('invalid actual panel Blob',o)
    source_objects[o['url']]={'documentId':d['documentId'],'page':d['page'],'object':o}
 used=set();matched=[]
 for i,r in enumerate(responses):
  u=r['url']
  if u.startswith(base+'/'):continue
  assert u.startswith('blob:'+base+'/') and u in source_objects and r.get('status')==200 and r.get('resourceType')=='script',('unexpected non-HTTP or unmatched actual Blob response',r)
  o=source_objects[u];assert u not in used and o['page']==r['page'];eligible=[(j,s) for j,s in source_rows if j<i and s['page']==r['page'] and s['sha256']==MODULE_SHA and s['bytes']==MODULE_BYTES and j not in {x['httpIndex'] for x in matched}];assert eligible,('unpaired actual panel body',r)
  j,s=eligible[-1];used.add(u);matched.append({'blobURL':u,'page':r['page'],'documentId':o['documentId'],'httpIndex':j,'blobIndex':i,'http':s,'blob':o['object'],'response':r})
 assert used==set(source_objects),'actual JS blob created but no matched native response'
 if integrity:
  assert not source_objects and len(source_rows)==len(documents)==2 and sorted((r['bytes'],r['sha256']) for i,r in source_rows)==sorted([(1606,MODULE_SHA),(1606,'644733aa14776903422ac830b5f9248448a2f8ac8b520eb845e56dcbb7b64a26')]),'actual exact tampered panel response/refusal proof'
 else:
  assert len(matched)==len(source_rows)==len(documents) and all(r['sha256']==MODULE_SHA and r['bytes']==MODULE_BYTES for i,r in source_rows),'exact one verified panel per actual source document'
 return {'origin':base,'integrity':integrity,'documentCount':len(documents),'exactSourceHTTP':len(source_rows),'matchedPanelBlobs':matched,'scope':'passive actual verified byte source HTTP/body and actual same-origin JavaScript Blob response/create/revoke; zero arbitrary or foreign Blob responses'}


def exact_http_provenance(base,responses,docs,integrity=False):
 expected={MODULE_PATH:(1606,MODULE_SHA),'/equipment/06-07/mfcs-ez-dormant.glb':(53448,'557ea9c634e3ce8d3ce0c0ca981fbd5cd11f28e3e7b0f847771ae58ebacec270'),'/equipment/06-07/example-panel.json':(1241,FIXTURE_SHA),'/equipment/06-07/vr-station.json':(1140,'2e461aaec7ac8b1b9ee0d6a75f8d2918987cd3db1e4587811d8f425a64d631c4'),'/simulations/crystal-palace/working-models/06-07.glb.gz':(24403,'d54e2c5c117204e18dc16d175127b1f312f2fbbe00acbfd83ccedf4e17b94abf')}
 tampered={MODULE_PATH:(1606,'644733aa14776903422ac830b5f9248448a2f8ac8b520eb845e56dcbb7b64a26'),'/equipment/06-07/mfcs-ez-dormant.glb':(53448,'e75565d9ee793ad2c8069f947b644d472b45ed9c76374c98fcb8bb6c8fcead23')}
 out={}
 for path,pin in expected.items():
  rows=[r for r in responses if r['url']==base+path];assert len(rows)==len(docs) and all(r.get('status')==200 and 'sha256' in r and 'bodyError' not in r for r in rows),(path,rows,len(docs))
  actual=sorted((r['bytes'],r['sha256']) for r in rows);wanted=sorted([pin,tampered[path]]) if integrity and path in tampered else [pin]*len(docs);assert actual==wanted,(path,actual,wanted)
  out[path]=rows
 return out

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--case',choices=CASES,required=True);parser.add_argument('--dist',type=pathlib.Path,required=True);parser.add_argument('--seeds',type=pathlib.Path,required=True);parser.add_argument('--out',type=pathlib.Path,required=True);parser.add_argument('--chrome',required=True);parser.add_argument('--revision',required=True);args=parser.parse_args();args.dist=args.dist.resolve();args.out=args.out.resolve();args.out.mkdir(parents=True,exist_ok=True)
 source=pathlib.Path('public');pins=['equipment/06-07/mfcs-ez-dormant.glb','equipment/06-07/panel.mjs','equipment/06-07/example-panel.json','equipment/06-07/vr-station.json','simulations/crystal-palace/working-models/06-07.glb.gz','scripts/viewer-theme.js','equipment-prototypes/06-07/current/app.mjs','equipment-prototypes/06-07/current/rig.mjs','equipment-prototypes/06-07/current/session.mjs','equipment-prototypes/06-07/current/state.mjs','equipment-prototypes/06-07/current/station.css'];prov={}
 for n in pins:
  a=(source/n).read_bytes();b=(args.dist/n).read_bytes();assert a==b,n;prov[n]={'bytes':len(b),'sha256':SHA(b),'sourceEqual':True}
 html=(args.dist/ROUTE.strip('/')/'index.html').read_bytes();vendor=(args.dist/'vendor/three/three.module.js').read_bytes();assert b'/scripts/viewer-theme.js' in html and b'/styles/viewer-theme.css' in html and b'globalThis.BTSViewer?.attach(this);' in vendor;coverage=json.loads((args.dist/'viewer-theme-coverage.json').read_text());assert any(x['file']=='equipment-prototypes/06-07/current/index.html' for x in coverage['changed']) and any(x['file']=='vendor/three/three.module.js' and x['bundled']>0 for x in coverage['changed']);prov['published']={'htmlSHA':SHA(html),'vendorSHA':SHA(vendor),'htmlSourceSHA':SHA((source/ROUTE.strip('/')/'index.html').read_bytes()),'vendorSourceSHA':SHA((source/'vendor/three/three.module.js').read_bytes()),'coverageSHA':SHA((args.dist/'viewer-theme-coverage.json').read_bytes()),'technicalPublicationSHA':SHA((args.dist/'technical-publication.json').read_bytes()),'count':coverage['counts'],'scope':'actual standard npm build dist, not raw public'};(args.out/'provenance.json').write_text(json.dumps(prov,indent=2)+'\n')
 import functools
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(args.dist)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}';seeds=json.loads(args.seeds.read_text());assert seeds['canonicalSha256']=='e46f4d5edf892b12b5cda56bb8a24e2b504e9c120160948823d34fd62dbe8bf5';start=time.monotonic();q=None;err=None
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);version=browser.version;q=QA(browser,base,args.out,seeds,args.dist)
  try:
   getattr(q,args.case)();assert not q.errors,q.errors
   unexpected=[x for x in q.console if x['type'] in ['error','warning'] and not (args.case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not (args.case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())];assert not unexpected,unexpected
   q.save('verified-panel-provenance.json',verified_blob_provenance(base,q.responses,q.blobReceipts,args.case=='integrity'));q.save('verified-source-http.json',exact_http_provenance(base,q.responses,q.blobReceipts,args.case=='integrity'))
  except BaseException as e:
   err=traceback.format_exc();print(err[:6000],file=sys.stderr)  # complete raw exception remains in case-result.json
   for i,c in enumerate(q.contexts):
    try:
     for j,p in enumerate(c.pages):
      try:q.collect_blobs(p)
      except Exception as x:q.save(f'failure-{i}-{j}-blob-collection-error.json',{'error':str(x)})
      try:q.save(f'failure-{i}-{j}-passive.json',p.evaluate('()=>({raw:window.__qa?.raw(),dom:window.__qa?.dom(),events:window.__qa?.events,deferred:window.__qa?.deferred,writes:window.__qa?.writes,blobs:window.__qa?.blobs})'));q.shot(p,f'failure-{i}-{j}')
      except Exception:pass
    except Exception:pass
  finally:
   q.save('groups.json',q.results);q.save('responses.json',q.responses);q.save('blob-provenance.json',q.blobReceipts);q.save('console.json',q.console);q.save('page-errors.json',q.errors);q.save('downloads.json',q.downloads);q.save('case-result.json',{'case':args.case,'revision':args.revision,'pass':err is None,'error':err,'seconds':time.monotonic()-start,'browser':version,'rendererReceipts':q.rendererReceipts,'url':base+ROUTE,'rawSourceOnly':False,'nativePhysical':False,'actualHardware':False,'actualProcess':False,'physicalQuest':False,'groups':[r['group'] for r in q.results]});browser.close();server.shutdown()
 if err:raise SystemExit(1)
if __name__=='__main__':main()
