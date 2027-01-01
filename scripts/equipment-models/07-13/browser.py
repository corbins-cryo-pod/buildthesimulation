import os,argparse,base64,hashlib,http.server,io,json,math,pathlib,threading,traceback,urllib.parse,subprocess,re
from PIL import Image
from ray import locate,poster_points
ROOT='/equipment-prototypes/07-13/current/';KEY='bts.07-13.dry-fictional-inventory.v1';DOC='ls0713-model'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
PEER=b'<!doctype html><meta charset="utf-8"><title>Worthington QA peer only</title><p>Independent fictional storage peer.</p>\n'
SHA=lambda b:hashlib.sha256(b).hexdigest()
def bootstrap_script(runtime,seed,seedEnabled):
 return '('+runtime+'\n)('+json.dumps({'key':KEY,'seed':seed,'seedEnabled':seedEnabled},ensure_ascii=True)+');'
def lossless(p,e):return json.loads(p.evaluate('async()=>JSON.stringify(await ('+e+'))'))
def dump(p,x):pathlib.Path(p).write_text(json.dumps(x,ensure_ascii=True,indent=2)+'\n')
class Handler(http.server.SimpleHTTPRequestHandler):
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
 def do_GET(self):
  if urllib.parse.urlsplit(self.path).path=='/qa-peer.html':self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.origin='http://127.0.0.1:'+str(server.server_port);self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True);self.dist=pathlib.Path(a.dist).resolve();self.pub=json.load(open(a.published));self.seeds=json.load(open(a.seeds));self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.pages=[];self.contexts=[];self.snapshots=[];self.scenes=[];self.rays=[];self.actions=[];self.images=[];self.roles=[];self.layouts=[];self.downloads=[];self.files=[];self.errors=[];self.focus_controls=[];self.nativeFonts=[]
  paths=[x['url']for x in self.pub['files'][ROOT+'index.html']['edges']if x['path']==ROOT+'app.mjs'and x['kind']=='script'];self.need(len(paths)==1,'exact published source module URL');self.module=self.origin+paths[0]
 def need(self,q,m):
  if not q:raise AssertionError(m)
 def context(self,width=1440,height=1000,touch=False):
  c=self.b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True,has_touch=touch,color_scheme='light');self.contexts.append(c);return c
 def info(self,p):return next((s,n)for x,s,n in self.pages if x is p)
 def frame(self,p):return self.info(p)[0].send('Page.getFrameTree')['frameTree']['frame']
 def arm(self,p):
  s,n=self.info(p);self.need(not n['active']and n.get('instrumentation') is None,'clean native breakpoint arm before current source navigation')
  i=s.send('Debugger.setInstrumentationBreakpoint',{'instrumentation':'beforeScriptExecution'})['breakpointId'];n['instrumentation']=i
  n['debugTimeline'].append(dict(kind='arm',ordinal=len(n['debugTimeline'])+1,breakpointId=i))
 def arm_source(self,p,e,script,ctx,doc):
  s,n=self.info(p);self.need(n.get('instrumentation') and not n['active'],'actual native beforeScriptExecution app instrumentation')
  id=n['instrumentation'];s.send('Debugger.removeBreakpoint',{'breakpointId':id});n['instrumentation']=None
  code=s.send('Debugger.getScriptSource',{'scriptId':script['scriptId']})['scriptSource'].encode();want=self.pub['files'][ROOT+'app.mjs'];self.need((len(code),SHA(code))==(want['bytes'],want['sha256']),'actual exact app native before-execution module bytes')
  row=dict(kind='instrumentation',ordinal=len(n['debugTimeline'])+1,breakpointId=id,reason=e['reason'],nativeData=e.get('data'),script=script,context=ctx,frame=doc['id'],loader=doc['loaderId'],url=doc['url'],bytes=len(code),sha256=SHA(code),locations=[])
  n['debugTimeline'].append(row)
  for site in self.pub['sites']:
   if site['kind']not in ('bind','ray','fileRead','modalShow','acceptReplace'):continue
   begin=dict(scriptId=script['scriptId'],lineNumber=site['line'],columnNumber=site['column']);end=dict(scriptId=script['scriptId'],lineNumber=site['line'],columnNumber=site['endColumn']+1)
   choices=s.send('Debugger.getPossibleBreakpoints',{'start':begin,'end':end,'restrictToFunction':False})['locations'];exact=[v for v in choices if v['scriptId']==script['scriptId']and v['lineNumber']==site['line']and site['column']<=v['columnNumber']<=site['endColumn']]
   self.need(bool(exact),'actual executable exact lexical breakpoint '+site['kind']);selected=min(exact,key=lambda v:v['columnNumber']);location={k:selected[k]for k in ('scriptId','lineNumber','columnNumber')};b=s.send('Debugger.setBreakpoint',{'location':location});self.need(b['actualLocation']==location,'exact actual script-identified lexical breakpoint')
   record=dict(site=site,possible=choices,selected=selected,breakpointId=b['breakpointId'],actualLocation=b['actualLocation']);row['locations'].append(record);n['active'][b['breakpointId']]=record
 def page(self,c,label,seed=None,route=ROOT,seedEnabled=True):
  p=c.new_page();script=bootstrap_script(self.runtime,seed,seedEnabled);p.add_init_script(script);s=c.new_cdp_session(p);target=s.send('Target.getTargetInfo')['targetInfo'];n=dict(id=len(self.pages),label=label,origin=self.origin,bootstrapConfig=dict(seed=seed,seedEnabled=seedEnabled,scriptSHA256=SHA(script.encode()),scriptBytes=len(script.encode())),targetId=target['targetId'],browserContextId=target['browserContextId'],requests={},responses={},finished={},failures=[],redirects=[],network=[],bodies={},documents=[],live={},scripts=[],active={},instrumentation=None,debugTimeline=[],bindings=[],hits=[],fileScopes=[],modalScopes=[],acceptScopes=[],debugErrors=[],pagehide=[]);self.pages.append((p,s,n))
  s.send('Page.enable');s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True});s.on('Runtime.executionContextCreated',lambda e:n['live'].update({e['context']['id']:e['context']}));s.on('Runtime.executionContextDestroyed',lambda e:n['live'].pop(e['executionContextId'],None));s.on('Runtime.executionContextsCleared',lambda e:n['live'].clear());s.send('Runtime.enable')
  def order(k,e):
   o=len(n['network'])+1;n['network'].append(dict(kind=k,id=e['requestId'],ordinal=o,time=e['timestamp']));return o
  def request(e):
   if 'redirectResponse'in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]=dict(url=e['request']['url'],method=e['request']['method'],loader=e.get('loaderId'),frame=e.get('frameId'),type=e.get('type'),initiator=e.get('initiator'),documentURL=e.get('documentURL'),time=e['timestamp'],ordinal=order('request',e))
  s.on('Network.requestWillBeSent',request);s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:dict(url=e['response']['url'],status=e['response']['status'],loader=e.get('loaderId'),frame=e.get('frameId'),type=e.get('type'),time=e['timestamp'],ordinal=order('response',e))}));s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:dict(time=e['timestamp'],ordinal=order('finish',e))}));s.on('Network.loadingFailed',lambda e:n['failures'].append(e))
  s.on('Debugger.scriptParsed',lambda e:n['scripts'].append({k:e.get(k)for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')}));s.send('Debugger.enable')
  def pause(e):
   try:
    frames=e.get('callFrames',[]);loc=frames[0]['location']if frames else None;nativeData=e.get('data')or{};scriptId=nativeData.get('scriptId')if e['reason']=='instrumentation'and nativeData.get('scriptId')else loc['scriptId']if loc else None;script=next((x for x in n['scripts']if x['scriptId']==scriptId),None)
    if e['reason']=='instrumentation':
     # Resume unrelated native scripts, but before the exact current module
     # evaluates, install script-ID breakpoints at verified executable sites.
     if script and script['url']==self.module:
      doc=self.frame(p);ctx=n['live'][script['executionContextId']];self.need(script['isModule'] is True and ctx['auxData']['isDefault'] is True and ctx['auxData']['frameId']==doc['id'] and ctx['origin']==self.origin and doc['url']==self.origin+ROOT,'actual source before-execution native context');self.arm_source(p,e,script,ctx,doc)
     return
    self.need(bool(frames)and script is not None,'actual paused lexical source call frame');f=frames[0]
    hits=[v for v in e.get('hitBreakpoints',[])if v in n['active']];self.need(len(hits)==1,'exact actual source native breakpoint');bp=hits[0];record=n['active'][bp];site=record['site'];doc=self.frame(p);ctx=n['live'][script['executionContextId']]
    self.need(script['url']==self.module and script['isModule'] is True and ctx['auxData']['isDefault'] is True and ctx['auxData']['frameId']==doc['id']and ctx['origin']==self.origin and loc==record['actualLocation'],'actual exact default-context script-identified source call location')
    code=s.send('Debugger.getScriptSource',{'scriptId':loc['scriptId']})['scriptSource'].encode();want=self.pub['files'][site['path']];self.need((len(code),SHA(code))==(want['bytes'],want['sha256']),'actual independently rebuilt source module bytes')
    expr={'bind':'__lsQA.bind(renderer,scene,camera,rig)','ray':'__lsQA.hit(ray,rig,view)','fileRead':'__lsQA.fileScope(f,epoch,fileEpoch,a)','modalShow':'__lsQA.modalScope(dialog,epoch,fileEpoch,a,pending,raw)','acceptReplace':'__lsQA.acceptScope(p,fileEpoch,forensic)'}[site['kind']]
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':f['callFrameId'],'expression':'JSON.stringify('+expr+')','returnByValue':True,'silent':True});self.need('exceptionDetails'not in result and result['result'].get('type')=='string' and isinstance(result['result'].get('value'),str),'actual native source scope available as lossless JSON string')
    wire=result['result']['value'];binding=json.loads(wire);receipt=dict(site=site,script=script,context=ctx,location=loc,loader=doc['loaderId'],frame=doc['id'],url=doc['url'],bytes=len(code),sha256=SHA(code),binding=binding,bindingJSON=wire,breakpointId=bp,debugOrdinal=len(n['debugTimeline'])+1)
    n['debugTimeline'].append(dict(kind='pause',ordinal=receipt['debugOrdinal'],breakpointId=bp,scriptId=script['scriptId'],loader=doc['loaderId'],frame=doc['id'],location=loc,reason=e['reason']))
    if site['kind']=='bind':n['bindings'].append(receipt);n['active'].pop(bp);s.send('Debugger.removeBreakpoint',{'breakpointId':bp})
    else:n[{'ray':'hits','fileRead':'fileScopes','modalShow':'modalScopes','acceptReplace':'acceptScopes'}[site['kind']]].append(receipt)
   except Exception as ex:n['debugErrors'].append(str(ex))
   finally:s.send('Debugger.resume')
  s.on('Debugger.paused',pause);p.on('pageerror',lambda e:self.errors.append(dict(page=n['id'],error=str(e))));p.on('console',lambda e:n['pagehide'].append(json.loads(e.text.removeprefix('LS0713-PAGEHIDE ')))if e.text.startswith('LS0713-PAGEHIDE ')else None)
  n['fontDomains']=None
  if route==ROOT and (self.a.case=='visual'or self.a.case.startswith('narrow_')):
   blank=self.frame(p);self.need(blank['url']=='about:blank'and not n['network'],'initial source target before navigation and before native resource callbacks')
   command=[dict(method='DOM.enable',result=s.send('DOM.enable')),dict(method='CSS.enable',result=s.send('CSS.enable'))]
   self.need(not n['network']and command==[dict(method='DOM.enable',result={}),dict(method='CSS.enable',result={})],'one pre-navigation native DOM/CSS enable; no orphan source callbacks')
   n['fontDomains']=dict(targetId=n['targetId'],blankURL=blank['url'],blankFrame=blank['id'],blankLoader=blank['loaderId'],beforeNetwork=0,commands=command,afterNetwork=len(n['network']),navigationURL=self.origin+route)
  if route==ROOT:self.arm(p)
  p.goto(self.origin+route,wait_until='load',timeout=60000);self.check_bootstrap(p);return p
 def check_bootstrap(self,p):
  s,n=self.info(p);f=self.frame(p);ctx=[v for v in n['live'].values()if v.get('auxData',{}).get('isDefault')and v['auxData'].get('frameId')==f['id']];self.need(len(ctx)==1,'actual native bootstrap current default context');q=lossless(p,'__lsQA.evidence().bootstrap');self.need(q['url']==f['url']and q['ordinal']==1 and q['readyState']=='loading'and q['sourceRootAbsent'] is True and q['sourceCanvasAbsent'] is True,'actual synchronous pre-source bootstrap executed before DOM source');n.setdefault('bootstraps',[]).append(dict(frame=f['id'],loader=f['loaderId'],context=ctx[0],marker=q))
 def snap(self,p,name):
  s,n=self.info(p);f=self.frame(p);q=lossless(p,'__lsQA.snapshot()');ctx=[v for v in n['live'].values()if v.get('auxData',{}).get('isDefault')and v['auxData'].get('frameId')==f['id']];self.need(len(ctx)==1,'exact native current execution context');q.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId'],executionContext=ctx[0]['id'],locks=lossless(p,'navigator.locks.query()'));self.snapshots.append(q);return q
 def ready(self,p,writer=True):
  w='&&__lsQA.snapshot().authority===true'if writer else'&&__lsQA.snapshot().authority===false';p.wait_for_function("()=>['ready','sealed'].includes(document.querySelector('#ls0713')?.dataset.phase)&&document.querySelector('#ls0713-model').dataset.ready==='true'"+w,timeout=45000);p.evaluate('()=>document.fonts.ready.then(()=>true)');self.need(not self.info(p)[1]['debugErrors'],'actual native source binding')
 def flush(self,p):
  s,n=self.info(p);p.wait_for_timeout(2000 if self.downloads else 250);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId']for x in n['documents']):return
  ids=[i for i,r in n['requests'].items()if r['loader']==f['loaderId']and r['frame']==f['id']]
  for i,r in n['requests'].items():
   if i not in n['bodies']and urllib.parse.urlsplit(r['url']).path in ('/favicon.ico','/favicon-16.png','/favicon-32.png'):ids.append(i)
  ids=list(dict.fromkeys(ids))
  for i in ids:
   if i in n['bodies']or i not in n['responses']:continue
   r=n['responses'][i];u=urllib.parse.urlsplit(r['url']);path=u.path+'index.html'if u.path.endswith('/')else u.path
   try:
    data=s.send('Network.getResponseBody',{'requestId':i});b=base64.b64decode(data['body'])if data['base64Encoded']else data['body'].encode();n['bodies'][i]=dict(path=path,bytes=len(b),sha256=SHA(b),representation='base64'if data['base64Encoded']else'UTF8')
   except Exception as ex:n['bodies'][i]=dict(path=path,error=str(ex))
  p.evaluate('()=>__lsQA.settle()')
  for x in n['scripts']:
   if x['executionContextId']in n['live']and x['url'].startswith('blob:'+self.origin+'/')and 'bytes'not in x:
    try:b=s.send('Debugger.getScriptSource',{'scriptId':x['scriptId']})['scriptSource'].encode();x.update(bytes=len(b),sha256=SHA(b))
    except Exception as ex:x['error']=str(ex)
  terminal=self.snap(p,'terminal-'+str(n['id'])+'-'+f['loaderId']);n['documents'].append(dict(frame=f,ids=ids,contexts=list(n['live'].values()),evidence=lossless(p,'__lsQA.evidence()'),terminal=terminal))
  for bp in list(n['active']):s.send('Debugger.removeBreakpoint',{'breakpointId':bp});n['active'].pop(bp)
  if n.get('instrumentation'):s.send('Debugger.removeBreakpoint',{'breakpointId':n['instrumentation']});n['instrumentation']=None
 def reload(self,p):
  self.flush(p);self.arm(p);p.reload(wait_until='load');self.check_bootstrap(p);self.ready(p)
 def click(self,p,selector):
  l=p.locator(selector);self.need(l.is_enabled(),'disabled '+selector);l.click()
 def center(self,p,l):
  l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center',behavior:'instant'})");p.wait_for_timeout(120);b=l.bounding_box();client=p.evaluate('()=>[document.documentElement.clientWidth,innerHeight]')
  self.need(b is not None,'actual visible native owner');return b,client
 def pose(self,p,view):
  self.click(p,'#ls0713 button[data-view="'+view+'"]');self.center(p,p.locator('#'+DOC));p.wait_for_timeout(120)
 def theme(self,p,theme):
  if p.locator('html').get_attribute('data-theme')!=theme:self.click(p,'[data-theme-toggle]')
  p.wait_for_function('()=>document.documentElement.dataset.theme==='+json.dumps(theme));p.wait_for_timeout(200)
 def geometry(self,p):
  g=lossless(p,'__lsQA.geometry()');f=self.frame(p);n=self.info(p)[1];g.update(id=len(self.scenes),page=n['id'],frame=f['id'],loader=f['loaderId']);self.scenes.append(g);return g
 def native(self,p,kind,phase,x,y,buttons=None):
  s,_=self.info(p)
  if kind=='touch':return s.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','up':'touchEnd','cancel':'touchCancel','move':'touchMove'}[phase],'touchPoints':[{'x':x,'y':y,'id':7}]if phase in ('down','move')else[]})
  if phase=='move':return s.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=1 if buttons is None else buttons,pointerType=kind))
  return s.send('Input.dispatchMouseEvent',dict(type='mousePressed'if phase=='down'else'mouseReleased',x=x,y=y,button='left',buttons=1 if phase=='down'else 0,clickCount=1,pointerType=kind))
 def ray(self,p,name,kind,target,action,value=None,view='desk-top',pose=True):
  if pose:self.pose(p,view)
  a=self.snap(p,name+':before');g=self.geometry(p);names=[m['name']for m in g['meshes']if target(m['owner'])];self.need(bool(names),'source owner roster for native action');hit=locate(g['camera'],g,names);self.need(0<=hit['x']<a['client'][0]and 0<=hit['y']<a['client'][1],'actual visible source ray')
  self.native(p,kind,'down',hit['x'],hit['y']);self.native(p,kind,'up',hit['x'],hit['y']);p.wait_for_timeout(100);z=self.snap(p,name+':after')
  if action in ('slot','select'):self.need(z['writes']==a['writes']+1 and json.loads(z['raw'])['events'][-1]==dict(action=action,value=value),'actual native owned inventory action')
  else:self.need(z['raw']==a['raw']and z['writes']==a['writes'],'passive/independent poster cannot write fictional inventory')
  self.rays.append(dict(name=name,pointer=kind,action=action,value=value,before=a['name'],after=z['name'],geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']));return hit
 def act(self,p,name,id,action,value=None):
  a=self.snap(p,name+':before');self.click(p,'#ls0713-'+id);p.wait_for_timeout(90);z=self.snap(p,name+':after');self.need(z['writes']==a['writes']+1 and json.loads(z['raw'])['events'][-1]==dict(action=action,value=value),'actual imported source button event '+name);self.actions.append(dict(kind='write',id='ls0713-'+id,action=action,value=value,before=a['name'],after=z['name']))
 def file(self,p,name,data):
  before=self.snap(p,name+':before');dest=self.out/name;dest.write_bytes(data.encode()if isinstance(data,str)else data)
  with p.expect_file_chooser()as d:self.click(p,'#ls0713-file')
  fc=d.value;self.need(fc.element.evaluate("e=>e===document.getElementById('ls0713-file')&&e.isConnected&&e.ownerDocument===document"),'actual owned native chooser');fc.set_files(str(dest.resolve()));p.wait_for_timeout(180);z=self.snap(p,name+':selected');self.files.append(dict(name=name,file=dest.name,path=str(dest.resolve()),bytes=len(dest.read_bytes()),sha256=SHA(dest.read_bytes()),mtime=dest.stat().st_mtime_ns//1000000,before=before['name'],selected=z['name']));return z
 def download(self,p,name,selector,suggested):
  a=self.snap(p,name+':before')
  with p.expect_download()as d:self.click(p,selector)
  x=d.value;dest=self.out/name;x.save_as(dest);self.need(x.suggested_filename==suggested and x.url.startswith('blob:'+self.origin+'/'),'exact native download filename/URL')
  p.wait_for_timeout(2000);z=self.snap(p,name+':after');self.downloads.append(dict(name=name,file=dest.name,url=x.url,suggested=x.suggested_filename,selector=selector,bytes=len(dest.read_bytes()),sha256=SHA(dest.read_bytes()),before=a['name'],after=z['name']))
 def texture_fonts(self,p):
  s,n=self.info(p);f=self.frame(p)
  if any(v['loader']==f['loaderId']and v['page']==n['id']for v in self.nativeFonts):return
  self.need(n['fontDomains'] is not None,'exact native pre-navigation font domains already enabled')
  probeText='ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 - ·'
  for css in ('bold 34px sans-serif','bold 24px sans-serif','bold 19px sans-serif','19px sans-serif'):
   stem='font-'+str(n['id'])+'-'+css.replace(' ','-');before=self.snap(p,stem+':before')
   style=p.evaluate("""([css,text])=>{const e=document.createElement('span');e.id='ls0713-native-font-probe';e.style.cssText='position:fixed;left:8px;top:8px;max-width:calc(100% - 16px);box-sizing:border-box;overflow-wrap:anywhere;white-space:normal;display:block;z-index:2147483647;background:#e8dfce;color:#282621;padding:4px;letter-spacing:normal;word-spacing:normal;direction:ltr;font-kerning:auto;';e.style.font=css;e.textContent=text;document.body.append(e);const s=getComputedStyle(e);return{font:s.fontFamily,weight:s.fontWeight,size:s.fontSize,style:s.fontStyle,text:e.textContent}}""",[css,probeText])
   row=dict(page=n['id'],loader=f['loaderId'],frame=f['id'],documentToken=before['documentToken'],executionContext=before['executionContext'],before=before['name'],css=css,style=style);self.nativeFonts.append(row)
   try:
    p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    paint=p.evaluate("""()=>{const e=document.getElementById('ls0713-native-font-probe'),s=getComputedStyle(e),r=e.getBoundingClientRect(),rect=b=>[b.x,b.y,b.width,b.height],g=document.createElement('canvas').getContext('2d');g.font=s.fontWeight+' '+s.fontSize+' sans-serif';g.textAlign='left';g.textBaseline='alphabetic';const metric=t=>{const m=g.measureText(t);return{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent,fontAscent:m.fontBoundingBoxAscent,fontDescent:m.fontBoundingBoxDescent}};return{tag:e.tagName,id:e.id,parent:e.parentElement.tagName,connected:e.isConnected&&e.ownerDocument===document,text:e.textContent,rect:rect(r),viewport:[document.documentElement.clientWidth,innerHeight,devicePixelRatio],position:s.position,display:s.display,visibility:s.visibility,opacity:s.opacity,color:s.color,bg:s.backgroundColor,weight:s.fontWeight,font:s.fontFamily,size:s.fontSize,style:s.fontStyle,padding:s.padding,letterSpacing:s.letterSpacing,wordSpacing:s.wordSpacing,direction:s.direction,fontKerning:s.fontKerning,owner:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e,lines:[...(()=>{const q=document.createRange();q.selectNodeContents(e);return q.getClientRects()})()].map(rect),members:Array.from(e.textContent,(ch,i)=>{const q=document.createRange();q.setStart(e.firstChild,i);q.setEnd(e.firstChild,i+1);return{char:ch,offset:i,rect:rect(q.getBoundingClientRect()),metrics:metric(ch)}})}}""")
    full=p.screenshot(animations='disabled');dest=self.out/(stem+'-probe.png');dest.write_bytes(full);row.update(paint=paint,probeFile=dest.name,probeSHA256=SHA(full))
    root=s.send('DOM.getDocument',{'depth':0})['root']['nodeId'];node=s.send('DOM.querySelector',{'nodeId':root,'selector':'#ls0713-native-font-probe'})['nodeId'];native=s.send('DOM.describeNode',{'nodeId':node})['node'];font=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'];row.update(nodeId=node,nativeNode=native,nativeFonts=font)
    self.need(paint['connected']and paint['owner']and paint['visibility']=='visible'and len(font)==1 and font[0]['isCustomFont']is False and font[0]['glyphCount']>0,'actual one native painted generic sans platform font')
    rows=subprocess.check_output(['fc-list','-f','%{file}\t%{family}\t%{postscriptname}\t%{index}\n'],text=True,stderr=subprocess.DEVNULL).splitlines();matches=[]
    for line in rows:
     path,family,ps,index=line.split('\t')
     if ps!=font[0]['postScriptName']or font[0]['familyName'] not in family.split(','):continue
     source=pathlib.Path(path).resolve()
     if not source.is_file() or not any(source.is_relative_to(pathlib.Path(x))for x in ('/usr/share/fonts','/usr/local/share/fonts')):continue
     raw=source.read_bytes();matches.append(dict(path=str(source),family=family,postscript=ps,index=int(index),sha256=SHA(raw),bytes=len(raw)))
    self.need(matches and len({(x['sha256'],x['index'])for x in matches})==1,'one exact actual native generic font file identity');m=sorted(matches,key=lambda x:x['path'])[0];dest=self.out/('native-font-'+m['sha256']+'.bin');dest.write_bytes(pathlib.Path(m['path']).read_bytes());row.update(native=font[0],font=m,file=dest.name)
   finally:
    p.evaluate("()=>document.getElementById('ls0713-native-font-probe')?.remove()");self.need(p.locator('#ls0713-native-font-probe').count()==0,'transient native font probe removed before source photo');z=self.snap(p,stem+':after');row.update(snapshot=z['name'],removed=True)
 def photo(self,p,name,view):
  self.pose(p,view);self.texture_fonts(p);l=p.locator('#'+DOC);b,client=self.center(p,l);a=self.snap(p,name+':before');g=self.geometry(p);textures=lossless(p,'__lsQA.texturePixels()');points=p.evaluate('()=>{const c=document.getElementById("ls0713-model"),b=c.getBoundingClientRect();return Array.from({length:49},(_,i)=>{const x=Math.floor(b.x+b.width*(i%7+1)/8),y=Math.floor(b.y+b.height*(Math.floor(i/7)+1)/8),e=document.elementFromPoint(x+.5,y+.5);return{x,y,id:e?.id??null,tag:e?.tagName??null,owner:e===c&&c.ownerDocument===document&&c.isConnected}})}');poster=poster_points(g['camera'],g)if view=='poster'else[];posterOwners=p.evaluate('rows=>rows.map(v=>{const e=document.elementFromPoint(v.x+.5,v.y+.5),c=document.getElementById("ls0713-model");return{x:v.x,y:v.y,id:e?.id??null,tag:e?.tagName??null,owner:e===c&&c.isConnected&&c.ownerDocument===document}})',poster);full=p.screenshot(animations='disabled');g2=self.geometry(p);textures2=lossless(p,'__lsQA.texturePixels()');z=self.snap(p,name+':after');clip=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['width']),math.ceil(b['y']+b['height'])];im=Image.open(io.BytesIO(full)).convert('RGB');path=self.out/(name+'-viewport.png');path.write_bytes(full)
  self.images.append(dict(name=name,view=view,before=a['name'],after=z['name'],geometry=g['id'],geometryAfter=g2['id'],file=path.name,sha256=SHA(full),clip=clip,rect=b,client=client,textures=textures,points=points,posterOwners=posterOwners,sameTextures=textures==textures2))
  self.need(0<=clip[0]<clip[2]<=client[0]and 0<=clip[1]<clip[3]<=client[1]and g['camera']['latestDraw']==g2['camera']['latestDraw']and textures==textures2 and g['meshes']==g2['meshes'],'complete native static source model screenshot bracket')
 def role(self,p,name,selector):
  l=p.locator(selector);b,client=self.center(p,l);a=self.snap(p,name+':before')
  expr="""e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),members=[],nodes=[];let n;const box=b=>[b.x,b.y,b.width,b.height];while(n=w.nextNode()){const i=nodes.length,p=n.parentElement,st=getComputedStyle(p),z=p.getBoundingClientRect();nodes.push({text:n.data,node:i,tag:p.tagName,owner:e.contains(p)&&p.ownerDocument===document&&p.isConnected,rect:box(z),lines:[...(()=>{const u=document.createRange();u.selectNodeContents(n);return u.getClientRects()})()].map(box)});for(let k=0;k<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(k)),j=k+c.length;if(!/\\s/u.test(c)){const rr=document.createRange();rr.setStart(n,k);rr.setEnd(n,j);members.push({node:i,offset:k,end:j,char:c,rect:box(rr.getBoundingClientRect()),font:st.fontFamily,weight:st.fontWeight,size:st.fontSize,color:st.color,transform:st.textTransform})}k=j}}return{tag:e.tagName,id:e.id,text:e.textContent,connected:e.isConnected&&e.ownerDocument===document,rect:box(r),font:s.fontFamily,weight:s.fontWeight,size:s.fontSize,color:s.color,bg:getComputedStyle(document.body).backgroundColor,style:s.fontStyle,lineHeight:s.lineHeight,transform:s.textTransform,display:s.display,visibility:s.visibility,viewport:[innerWidth,innerHeight,devicePixelRatio],ancestry:[...(()=>{const a=[];for(let z=e;z;z=z.parentElement)a.push({tag:z.tagName,id:z.id,classes:z.className});return a})()],nodes,members}}"""
  s,n=self.info(p);self.need(n['fontDomains'] is not None,'exact native pre-navigation font domains already enabled');root=s.send('DOM.getDocument',{'depth':0})['root']['nodeId'];node=s.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId'];self.need(node>0,'native exact source role CDP DOM owner')
  capture=lambda:dict(l.evaluate(expr),platformFonts=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'],nodeId=node,nativeQuads=s.send('DOM.getContentQuads',{'nodeId':node})['quads'],nativeNode=s.send('DOM.describeNode',{'nodeId':node})['node']);d=capture();full=p.screenshot(animations='disabled');d2=capture();z=self.snap(p,name+':after');clip=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['width']),math.ceil(b['y']+b['height'])];path=self.out/(name+'-viewport.png');path.write_bytes(full);self.roles.append(dict(name=name,selector=selector,before=a['name'],after=z['name'],detail=d,detailAfter=d2,file=path.name,sha256=SHA(full),clip=clip,client=client));self.need(d==d2 and 0<=clip[0]<clip[2]<=client[0]and 0<=clip[1]<clip[3]<=client[1],'exact visible native role pre/post crop')
 def normal(self):
  p=self.page(self.context(),'normal');self.ready(p);self.snap(p,'normal-initial');self.ray(p,'passive-vessel','mouse',lambda o:o['source']and o['action'] is None,None,view='vessel');self.ray(p,'artwork-switch','mouse',lambda o:o['action']=='poster-next','poster-next',view='poster');self.click(p,'#ls0713-poster-inspect')
  self.ray(p,'select-V02','mouse',lambda o:o['action']=='select'and o['value']=='V02','select','V02');self.act(p,'retrieve','retrieve','retrieve');self.ray(p,'slot-T2C4','mouse',lambda o:o['action']=='slot'and o['value']=='T2-C4','slot','T2-C4');self.act(p,'place','place','place','T2-C4');self.act(p,'retrieve-again','retrieve','retrieve');self.act(p,'return','return','return');self.act(p,'seal','seal','seal');z=self.snap(p,'normal-final');self.need(z['raw']==self.seeds['normal']['raw'],'exact independently generated final journal')
  a=self.snap(p,'replay-before');p.locator('#ls0713-replay').focus();p.locator('#ls0713-replay').press('Home');z=self.snap(p,'replay-zero');self.need(z['values']['replay']=='0'and z['raw']==a['raw']and z['writes']==a['writes'],'actual native historical prefix');p.locator('#ls0713-replay').press('End');self.snap(p,'replay-latest');self.download(p,'journal.json','#ls0713-save','07-13-dry-inventory.json');self.download(p,'report.json','#ls0713-report','07-13-dry-inventory-report.json');self.download(p,'artwork.json','#ls0713-poster-save','07-13-original-artwork.json');self.reload(p);self.snap(p,'normal-reload')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer');self.ready(p)
  for typ,id in [('mouse','V02'),('pen','V03'),('touch','V04')]:self.ray(p,'pointer-'+typ,typ,lambda o,id=id:o['action']=='select'and o['value']==id,'select',id)
  for typ,test in [('mouse','drag'),('pen','unheld'),('touch','cancel')]:
   self.pose(p,'desk-top');a=self.snap(p,test+'-before');g=self.geometry(p);h=locate(g['camera'],g,[m['name']for m in g['meshes']if m['owner']['action']=='slot'and m['owner']['value']=='T3-C4']);self.native(p,typ,'down',h['x'],h['y'])
   if test=='drag':
    for i in range(1,6):self.native(p,typ,'move',h['x']+i*9,h['y']+i*4)
    self.native(p,typ,'up',h['x']+45,h['y']+20)
   elif test=='unheld':self.native(p,typ,'move',h['x']+20,h['y']+4,buttons=0);self.native(p,typ,'up',h['x'],h['y'])
   else:self.native(p,typ,'cancel',h['x'],h['y'])
   z=self.snap(p,test+'-after');g2=self.geometry(p);self.need(z['raw']==a['raw']and z['writes']==a['writes'],'native nonaction never writes');self.actions.append(dict(kind=test,pointer=typ,point=[h['x'],h['y']],geometry=g['id'],geometryAfter=g2['id'],before=a['name'],after=z['name']))
 def focus(self):
  import inspect,playwright
  from playwright._impl._driver import compute_driver_executable
  from playwright._repo_version import version
  root=pathlib.Path(os.environ['LS0713_FOCUS_DRIVER_ROOT']).resolve();pkg=pathlib.Path(inspect.getfile(playwright)).resolve().parent;node,cli=map(lambda x:pathlib.Path(x).resolve(),compute_driver_executable());compiled=pkg/'driver/package/lib/server/chromium/crPage.js'
  self.need(version=='1.57.0' and pkg==root/'playwright' and node==pkg/'driver/node' and cli==pkg/'driver/package/cli.js' and (len(compiled.read_bytes()),SHA(compiled.read_bytes()))==(46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'),'actual native focus driver exact isolated reviewed package')
  c=self.context(touch=True);p=self.page(c,'focus-source');self.ready(p);peer=self.page(c,'focus-peer',route='/qa-peer.html',seedEnabled=False);bc=self.b.new_browser_cdp_session();args=bc.send('Browser.getBrowserCommandLine')['arguments'];self.need(not set(args)&{'--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'},'real native focus driver flags')
  targets={};xdo=lambda *a:subprocess.check_output(['xdotool',*a],text=True).strip()
  for label,page in [('source',p),('peer',peer)]:
   s,n=self.info(page);s.send('Emulation.setFocusEmulationEnabled',{'enabled':False});targets[label]=s.send('Target.getTargetInfo')['targetInfo']['targetId']
  def activate(label,stage):
   page=p if label=='source'else peer;bc.send('Target.activateTarget',{'targetId':targets[label]});page.wait_for_timeout(170);title=page.title();wins=xdo('search','--onlyvisible','--name',re.escape(title)).splitlines();self.need(len(wins)==1,'actual native unique X11 title');xdo('windowfocus','--sync',wins[0]);page.wait_for_timeout(120);self.need(xdo('getwindowfocus')==wins[0],'actual native X11 target focused');self.focus_controls.append(dict(stage=stage,target=label,targetId=targets[label],window=wins[0],source=lossless(p,'({focused:document.hasFocus(),hidden:document.hidden})'),peer=lossless(peer,'({focused:document.hasFocus(),hidden:document.hidden})')))
  for typ in ('mouse','pen','touch'):
   activate('source',typ+'-arm');self.pose(p,'desk-top');g=self.geometry(p);h=locate(g['camera'],g,[m['name']for m in g['meshes']if m['owner']['action']=='slot'and m['owner']['value']=='T3-C4'])
   if typ!='touch':
    p.mouse.move(h['x'],h['y']);p.wait_for_timeout(100)
    screen=lossless(p,"__lsQA.evidence().events.filter(e=>e.type==='pointermove'&&e.trusted&&e.canvasCurrent).at(-1)");self.need(screen and abs(screen['x']-h['x'])<=1 and abs(screen['y']-h['y'])<=1,'native coordinate alignment witness');xdo('mousemove','--sync',str(round(screen['screenX'])),str(round(screen['screenY'])));p.wait_for_timeout(100)
   a=self.snap(p,typ+'-focus-before');self.native(p,typ,'down',h['x'],h['y']);activate('peer',typ+'-depart');mid=self.snap(p,typ+'-focus-departed');self.need(not mid['focused']or mid['visibility']=='hidden','genuine source departure');activate('source',typ+'-return');self.native(p,typ,'up',h['x'],h['y']);z=self.snap(p,typ+'-focus-after');g2=self.geometry(p);self.need(a['raw']==z['raw']and a['writes']==z['writes'],'native focus retirement no action');self.actions.append(dict(kind='focus',pointer=typ,before=a['name'],departed=mid['name'],after=z['name'],geometry=g['id'],geometryAfter=g2['id'],point=[h['x'],h['y']]))
   self.ray(p,'focus-recovery-'+typ,typ,lambda o:o['action']=='slot'and o['value']=='T3-C4','slot','T3-C4')
 def authority(self):
  c=self.context();p=self.page(c,'owner',self.seeds['a']['raw']);self.ready(p);reader=self.page(c,'reader',seedEnabled=False);self.ready(reader,False);a=self.snap(p,'owner-before');r=self.snap(reader,'reader-before');self.need(not r['authority'],'actual reader no writer');peer=self.page(c,'peer',route='/qa-peer.html',seedEnabled=False);peer.evaluate("(v)=>{__lsQA.driver(v[0]);__lsQA.driver(v[1])}",[self.seeds['b']['raw'],self.seeds['a']['raw']]);p.wait_for_function("()=>document.querySelector('#ls0713').dataset.phase==='retired'");reader.wait_for_function("()=>document.querySelector('#ls0713').dataset.phase==='retired'");self.snap(p,'owner-retired');self.snap(reader,'reader-retired');successor=self.page(c,'successor',seedEnabled=False);self.ready(successor);z=self.snap(successor,'successor');self.need(z['raw']==a['raw']and z['authority'],'actual ABA exact prior raw and fresh exclusive successor')
 def consent(self):
  p=self.page(self.context(),'consent',self.seeds['a']['raw']);self.ready(p)
  for name,data in [('bom.json',b'\xef\xbb\xbf'+self.seeds['b']['raw'].encode()),('malformed.json',b'\xc3\x28'),('noncanonical.json',self.seeds['b']['raw']+' ')]:z=self.file(p,name,data);self.need(not z['modal']and z['raw']==self.seeds['a']['raw'],'malformed canonical file refused')
  z=self.file(p,'cancel.json',self.seeds['b']['raw']);self.need(z['modal'],'actual native consent modal');self.click(p,'#ls0713-cancel');self.snap(p,'cancelled')
  s,_=self.info(p);a=self.snap(p,'chooser-cancel-before');s.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#ls0713-file');p.wait_for_function('()=>__lsQA.events.some(e=>e.type==="cancel"&&e.id==="ls0713-file"&&e.ordinal>'+str(a['ordinal'])+'&&e.trusted)');s.send('Page.setInterceptFileChooserDialog',{'enabled':False});self.snap(p,'chooser-cancel-after')
  z=self.file(p,'accept.json',self.seeds['b']['raw']);self.need(z['modal'],'actual native affirmative modal');self.click(p,'#ls0713-accept');self.ready(p);self.snap(p,'consent-accepted')
 def gl(self):
  p=self.page(self.context(),'gl',self.seeds['a']['raw']);self.ready(p);a=self.snap(p,'gl-before');p.evaluate("__lsQA.gl('lose')");p.wait_for_function("()=>__lsQA.glEvents.some(e=>e.type==='webglcontextlost'&&e.stage==='post-task'&&e.defaultPrevented&&e.lost)");h=self.snap(p,'gl-held');self.need(h['raw']==a['raw']and h['writes']==a['writes']and not h['authority']and not h['canvas']['visible'],'native graphics held and concealed');p.evaluate("__lsQA.gl('restore')");self.ready(p);z=self.snap(p,'gl-restored');self.need(z['canvas']['latestDraw']>a['canvas']['latestDraw']and z['raw']==a['raw'],'actual source restored current graphics');self.ray(p,'gl-recovery','mouse',lambda o:o['action']=='slot'and o['value']=='T3-C4','slot','T3-C4')
 def lifecycle(self):
  p=self.page(self.context(),'lifecycle',self.seeds['a']['raw']);self.ready(p);p.evaluate('__lsQA.latePagehide()');self.snap(p,'lifecycle-before');self.flush(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');self.check_bootstrap(p);p.wait_for_function('async()=>!(await navigator.locks.query()).held.some(x=>x.name==='+json.dumps(KEY)+')');self.snap(p,'lifecycle-peer');self.flush(p);self.arm(p);p.goto(self.origin+ROOT,wait_until='load');self.check_bootstrap(p);self.ready(p);self.snap(p,'lifecycle-reopened')
 def integrity(self):
  damaged='wrong'+chr(0)+chr(0xd800)+'\n';p=self.page(self.context(),'integrity',damaged);p.wait_for_function("()=>document.querySelector('#ls0713').dataset.phase==='corrupt'&&!document.querySelector('#ls0713-save').disabled");a=self.snap(p,'corrupt-before');self.need(a['raw']==damaged and a['rawUnits'][-3:]==[0,55296,10],'exact native NUL/lone surrogate');self.download(p,'forensic.utf16le','#ls0713-save','07-13-forensic.utf16le');z=self.file(p,'repair.json',self.seeds['blank']['raw']);self.need(z['modal'],'native explicit repair consent');self.click(p,'#ls0713-accept');self.ready(p);self.snap(p,'repair-recovered')
 def viewport(self):
  p=self.page(self.context(),'viewport',self.seeds['a']['raw']);self.ready(p);self.pose(p,'desk');a=self.snap(p,'viewport-start')
  for name,w,h in [('collapse','0px','0px'),('subpixel','.25px','.25px'),('fractional','242.8px','300px'),('recover',None,None)]:
   p.evaluate('([w,h])=>__lsQA.setLayout(w,h)',[w,h]);p.wait_for_timeout(180)
   if w in ('0px','.25px'):self.theme(p,'dark'if name=='collapse'else'light')
   z=self.snap(p,'viewport-'+name);self.need(z['raw']==a['raw']and z['writes']==a['writes'],'native viewport change no inventory mutation')
 def visual(self):
  p=self.page(self.context(),'visual',self.seeds['a']['raw']);self.ready(p)
  for theme in ('light','dark'):
   self.theme(p,theme)
   for view in ('whole','vessel','poster','desk-top'):self.photo(p,theme+'-'+view,view)
   for sel in ('h1','#ls0713-identity','#ls0713-counts','#ls0713-authority','#ls0713-replay-summary'):self.role(p,theme+'-role-'+sel.replace('#',''),sel)
 def narrow(self):
  width=int(self.a.case.split('_')[1]);p=self.page(self.context(width,844),'narrow',self.seeds['a']['raw']);self.ready(p)
  for theme in ('light','dark'):
   self.theme(p,theme);self.photo(p,theme+'-desk-top','desk-top');self.photo(p,theme+'-vessel','vessel')
   for sel in ('h1','#ls0713-identity','#ls0713-counts','#ls0713-authority'):self.role(p,theme+'-role-'+sel.replace('#',''),sel)
   a=self.snap(p,theme+'-layout-before');ly=lossless(p,'__lsQA.layout()');z=self.snap(p,theme+'-layout-after');self.layouts.append(dict(before=a['name'],after=z['name'],layout=ly))
 def execute(self):
  if self.a.case.startswith('narrow_'):self.narrow()
  else:getattr(self,self.a.case)()
  self.need(not self.errors,'actual source pageerrors')
 def retain(self,error):
  for p,s,n in self.pages:
   try:self.flush(p)
   except Exception as ex:n['flushError']=str(ex)
  for name,obj in [('status',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors)),('snapshots',self.snapshots),('scenes',self.scenes),('rays',self.rays),('actions',self.actions),('images',self.images),('roles',self.roles),('layouts',self.layouts),('downloads',self.downloads),('files',self.files),('focus-controls',self.focus_controls),('native-fonts',self.nativeFonts),('transport',[{k:v for k,v in n.items()if k!='active'}for _,_,n in self.pages])]:dump(self.out/(name+'.json'),obj)
def main():
 from playwright.sync_api import sync_playwright
 a=argparse.ArgumentParser();a.add_argument('--case',choices=CASES,required=True);a.add_argument('--dist',required=True);a.add_argument('--out',required=True);a.add_argument('--chrome',required=True);a.add_argument('--published',required=True);a.add_argument('--seeds',required=True);a.add_argument('--revision',required=True);a=a.parse_args()
 from functools import partial
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=a.dist));threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as pw:
  ignore=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']if a.case=='focus'else[]
  args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'];b=pw.chromium.launch(executable_path=a.chrome,headless=False,args=args,ignore_default_args=ignore);q=QA(a,b,server);error=None
  try:q.execute()
  except Exception as e:error=str(e);traceback.print_exc()
  finally:q.retain(error);b.close();server.shutdown()
  if error:raise SystemExit(1)
if __name__=='__main__':main()
