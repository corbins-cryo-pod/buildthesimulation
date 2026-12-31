"""Actual standard-dist source metric and genuine source-owned native input receipts."""
import json,math,hashlib,pathlib,subprocess,time
from PIL import Image
KEY='bts.12-01.inert-stereo-journal.v1'
SHA=lambda b:hashlib.sha256(b).hexdigest()
ROOT=pathlib.Path(__file__).parent
VIEWS=['whole','front','rear','side','top'];MACROS=['oculars','controls','ruler','focus'];TARGETS={'oculars':8,'controls':10,'ruler':12,'focus':6}
def finite(x):return type(x)in (int,float) and math.isfinite(x)
def integer(x):return type(x)is int and 0<=x<=9007199254740991
def exact(a,b):
 if type(a)is not type(b):return False
 if type(a)is dict:return set(a)==set(b)and all(exact(a[k],b[k])for k in a)
 if type(a)is list:return len(a)==len(b)and all(exact(x,y)for x,y in zip(a,b))
 return a==b
def task(p):p.evaluate("()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();c.port2.close();r()};c.port2.postMessage(null)})")
def center(p,sel):p.locator(sel).evaluate('(e)=>e.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})')
def choose(q,p,asset,view):
 for sel in [f'button[data-v12-asset="{asset}"]',f'button[data-v12-view="{view}"]']:
  assert p.locator(sel).count()==1;q.click(p,sel)
 p.wait_for_function("([a,v])=>{const q=window.__v12QA,d=q.dom(),g=q.geometry();return d.asset===a&&d.view===v&&g.frame?.admitted.asset===a&&g.frame?.admitted.view===v}",arg=[asset,view]);center(p,'#v12-model')
def check_lock(before,after):
 assert before['held']==after['held'] and before['pending']==after['pending']==[] and len(before['held'])==1
 assert all(z['name']==KEY and z['mode']=='exclusive' and type(z['clientId'])is str and z['clientId'] for z in before['held'])
def owner(q,p,x,y,id=None):
 z=p.evaluate("arg=>window.__v12QA.captureProbe(arg)",{'id':id,'x':x,'y':y});assert z['canvasID']=='v12-model'and z['canvasCount']==1 and z['sameCanvas']is z['ownerDocument']is z['connected']is True and z['nativeLost']is False and z['dpr']==1 and z['pointOwned']is True
 assert z['pending']==[]and len(z['held'])==1;check_lock(z,z);return z
def input_geometry(q,p,name,asset,view,fixed=True,points=(),grid=False,target=None):
 a=q.audit(p);g=p.evaluate('()=>window.__v12QA.geometry()')
 req={'geometry':g,'asset':asset,'view':view,'isFixed':fixed,'queries':[list(x)for x in points],'grid':grid,'target':target}
 attempt='geometry-attempts/'+name+'.json'
 payload=geometry_payload(req)
 details={'audit':a,'request':req,'input':payload,'inputSHA256':SHA(payload.encode()),'status':'before-checker'}
 q.save(attempt,details)
 assert 'error'not in g and g['frame']['admitted']['asset']==asset and g['frame']['admitted']['view']==view
 assert (a['url'],a['timeOrigin'])==(g['frame']['documentURL'],g['frame']['timeOrigin']) and a['raw']==g['raw'] and len(a['writes'])==g['writes'] and a['draws']==g['draws'] and a['reads']==g['reads'] and a['dom']['authority']=='true' and a['dom']['graphics']=='true' and a['dom']['asset']==asset and a['dom']['view']==view and a['dom']['theme']==g['frame']['admitted']['theme'] and a['frameCustody']['sourceRoot']==g['frame']['owner'] and a['frameCustody']['cameraUUID']==g['frame']['cameraUUID'] and a['frameCustody']['sceneUUID']==g['frame']['sceneUUID'] and a['frameCustody']['ordinal']==g['frame']['admitted']['ordinal'] and exact(a['frameCustody']['matte'],g['frame']['nativeMatte'])
 record=run_geometry(req,lambda result:q.save(attempt,{**details,**result}));q.save('geometry/'+name+'.json',{'request':req,'replay':record})
 return a,{'file':'geometry/'+name+'.json','replay':record}
def geometry_payload(req):return json.dumps(req,separators=(',',':'))
def run_geometry(req,retain=None):
 payload=geometry_payload(req).encode()
 def output(status,returncode,stdout,stderr):
  # Binary transport of actual child bytes, including partial timeout output.
  import base64
  if retain is not None:retain({'status':status,'returncode':returncode,'stdoutBase64':base64.b64encode(stdout or b'').decode('ascii'),'stderrBase64':base64.b64encode(stderr or b'').decode('ascii')})
 try:
  r=subprocess.run(['node',str(ROOT/'qa-geometry-check.mjs')],input=payload,capture_output=True,timeout=120)
 except subprocess.TimeoutExpired as e:
  output('timeout',None,e.stdout,e.stderr);raise
 except OSError as e:
  if retain is not None:retain({'status':'spawn-error','errorType':type(e).__name__,'message':str(e)})
  raise
 output('completed',r.returncode,r.stdout,r.stderr)
 r.check_returncode()
 return json.loads(r.stdout)
def stable(a,b):
 assert a['raw']==b['raw'] and a['writes']==b['writes'] and a['dom']['authority']==b['dom']['authority']=='true' and a['dom']['graphics']==b['dom']['graphics']=='true' and (a['url'],a['timeOrigin'])==(b['url'],b['timeOrigin'])
def same_camera(a,b):return a['replay']['camera']==b['replay']['camera'] and a['replay']['bitmap']==b['replay']['bitmap']
def same_projection(a,b):return a['replay']['camera']['projection']==b['replay']['camera']['projection'] and a['replay']['camera']['zoom']==b['replay']['camera']['zoom'] and a['replay']['bitmap']==b['replay']['bitmap']
def hit(g):return g['replay']['queries'][0]['hit']
def same_source(a,b):return a is not None and b is not None and exact({k:a[k]for k in ('asset','node','primitive','uuid','source','authored','name','action','value')},{k:b[k]for k in ('asset','node','primitive','uuid','source','authored','name','action','value')})
def record_geometry(q,p,name,asset,view,fixed=True,points=(),grid=False,target=None):
 return input_geometry(q,p,name,asset,view,fixed,points,grid,target)
def pixel_support(q,shot,geo,required_target=None):
 im=Image.open(q.out/shot['viewportPath']).convert('RGB');r=geo['replay']['rect'];box=shot['box'];assert box==shot['postBox']=={'x':r['x'],'y':r['y'],'width':r['w'],'height':r['h']}
 rows=geo['replay']['samples'];assert len(rows)==441
 samples=[]
 for x in rows:
  a,b=math.floor(x['x']),math.floor(x['y']);assert box['x']<=a<box['x']+box['width']and box['y']<=b<box['y']+box['height'];rgb=list(im.getpixel((a,b)));samples.append({**x,'pixel':[a,b],'rgb':rgb})
 source=[x for x in samples if x['hit'] is not None and (required_target is None or x['hit']['node']==required_target)]
 assert len(source)>=3
 refs=[x for x in samples if x['hit'] is None];scope='nearest source vs genuine no-original-ray pixels'
 if not refs or required_target is not None:
  refs=[x for x in samples if x['hit'] is None or required_target is None or x['hit']['node']!=required_target];scope='source target and other genuine original/background native pixels, not pixel-ID or material calibration'
  if required_target is None:refs=source
 for x in source:
  x['contrast']=max([max(abs(a-b)for a,b in zip(x['rgb'],r['rgb']))for r in refs if r['pixel']!=x['pixel'] and (scope.startswith('nearest') or x['hit']['uuid']!=(r['hit']or{}).get('uuid') or required_target is None)]or[0])
 positive=[x for x in source if x['contrast']>=24];assert len({tuple(x['pixel'])for x in positive})>=3
 return {'scope':scope,'samples':samples,'target':required_target,'positive':len(positive)}
def metric_setup(q,p):
 original=p.evaluate("""()=>{const keys=['main','.visual-grid','#v12-host','#v12-model'];return keys.map(k=>({k,style:document.querySelector(k).getAttribute('style')}))}""")
 p.set_viewport_size({'width':2000,'height':1480})
 p.evaluate("""()=>{const style=(s,v)=>Object.assign(document.querySelector(s).style,v);style('main',{maxWidth:'none',width:'1800px'});style('.visual-grid',{gridTemplateColumns:'1fr'});style('#v12-host',{width:'1600px',height:'1200px',border:'0',transform:'none'});style('#v12-model',{width:'1600px',height:'1200px',border:'0'});}""")
 p.wait_for_function("()=>{const c=document.getElementById('v12-model'),r=c.getBoundingClientRect(),g=window.__v12QA.geometry();return r.width===1600&&r.height===1200&&c.width===1600&&c.height===1200&&g.bitmap?.[0]===1600&&g.bitmap?.[1]===1200}")
 return original
def metric_restore(p,original):
 p.evaluate("""rows=>{for(const {k,style}of rows){const x=document.querySelector(k);if(style===null)x.removeAttribute('style');else x.setAttribute('style',style)}}""",original)
 p.set_viewport_size({'width':1440,'height':1000})
def metric_align(p):
 center(p,'#v12-model')
 r=p.evaluate("""()=>{const c=document.getElementById('v12-model'),h=document.getElementById('v12-host'),r=c.getBoundingClientRect(),x=r.x+scrollX,y=r.y+scrollY,dx=Math.round(x)-x,dy=Math.round(y)-y;if(Math.abs(dx)>.5||Math.abs(dy)>.5)throw Error('Unexpected metric translation');const old=h.style.transform;h.style.transform='translate('+dx+'px,'+dy+'px)';return {old,x,y,dx,dy}}""")
 center(p,'#v12-model')
 z=p.evaluate("""()=>{const c=document.getElementById('v12-model'),b=c.getBoundingClientRect(),r={x:b.x,y:b.y,width:b.width,height:b.height},hits=[];for(const a of [.1,.5,.9])for(const d of [.1,.5,.9])hits.push(document.elementFromPoint(r.x+r.width*a,r.y+r.height*d)===c);return{rect:r,document:[r.x+scrollX,r.y+scrollY,r.x+r.width+scrollX,r.y+r.height+scrollY],bitmap:[c.width,c.height],hits,scroll:[scrollX,scrollY],dpr:devicePixelRatio,grid:getComputedStyle(document.querySelector('.visual-grid')).gridTemplateColumns}}""")
 assert z['bitmap']==[1600,1200]and z['rect']['width']==1600 and z['rect']['height']==1200 and all(int(x)==x for x in z['document']) and z['hits']==[True]*9 and z['dpr']==1;return {'translation':r,'native':z}
def metric_unalign(p):p.evaluate("()=>document.getElementById('v12-host').style.transform='none'")
def metric_case(q,macro=False):
 p=q.open(seed=None);q.ready(p);original=metric_setup(q,p);roster=[]
 for theme in ['light','dark']:
  if theme=='dark':
   metric_restore(p,original);assert q.theme(p)=='dark';original=metric_setup(q,p)
  for asset in ['direct','history']:
   for view in MACROS if macro else VIEWS:
    metric_unalign(p);choose(q,p,asset,view);alignment=metric_align(p);name=theme+'-'+asset+'-'+view;target=TARGETS[view] if macro and asset=='direct' else None
    a,g=record_geometry(q,p,name+'-before',asset,view,True,grid=True,target=target);shot=q.shot(p,name,'#v12-model');b,h=record_geometry(q,p,name+'-after',asset,view,True,grid=True,target=target);stable(a,b);assert a['raw'] is None and a['writes']==b['writes']==[] and same_camera(g,h)and g['replay']['rect']==h['replay']['rect'] and exact(g['replay']['samples'],h['replay']['samples']) and shot['size']==[1600,1200];pix=pixel_support(q,shot,h,target)
    q.group(('native-macro-' if macro else 'matched-common-metric-')+name,alignment=alignment,before=a,after=b,pre=g,post=h,shot=shot,pixels=pix);roster.append(name)
 assert len(roster)==(16 if macro else 20);metric_restore(p,original);q.record('metric-unchanged-absent',q.raw(p));q.close(p)
def visual_case(q):return metric_case(q,False)
def macros_case(q):return metric_case(q,True)
def event_rows(a,b):
 assert (a['url'],a['timeOrigin'],a['page'],a['document'])==(b['url'],b['timeOrigin'],b['page'],b['document'])
 assert a['observedTime']<=b['observedTime'] and a['hostObservedAt']<=b['hostObservedAt'] and b['events'][:len(a['events'])]==a['events'] and b['canvasEvents'][:len(a['canvasEvents'])]==a['canvasEvents']
 out=b['events'][len(a['events']):];old=a['observedTime'];ids=set()
 for x in out:
  assert x['url']==a['url'] and x['timeOrigin']==a['timeOrigin'] and x['currentWindow']is True and type(x['trusted'])is bool and integer(x['nativeEventID']) and x['nativeEventID']not in ids and finite(x['eventTime']) and old<=x['at']<=b['observedTime'] and x['eventTime']<=x['at'];ids.add(x['nativeEventID']);old=x['at']
  if x['frameID'] is not None:
   assert integer(x['frameID']);f=b['eventFrames'][str(x['frameID'])];assert f['documentURL']==a['url'] and f['timeOrigin']==a['timeOrigin'] and f['admitted']['ordinal']==x['frameID'] and f['admitted']['returnedAt']<=x['at']
 for k,f in a['eventFrames'].items():assert exact(f,b['eventFrames'][k])
 for c in b['canvasEvents']:
  assert finite(c['at']) and finite(c['eventTime']) and 0<=c['eventTime']<=c['at']<=b['observedTime'] and c['documentURL']==b['url'] and c['timeOrigin']==b['timeOrigin']
  g=[e for e in b['events']if e['nativeEventID']==c['id']]
  if c['type']=='pointerleave'and not g:continue
  assert len(g)==1 and finite(g[0]['at']) and 0<=g[0]['at']<=c['at']
 return out
def physical(a,b):return [x for x in event_rows(a,b) if x['trusted']is True and x['type'] in ['pointerdown','pointermove','pointerup','pointercancel']]
def native_pointer(e,typ,mod,id_=None,canvas=True):
 assert e['trusted']is True and e['nativeLost']is False and e['type']==typ and e['pointerType']==mod and integer(e['pointerId']) and (id_ is None or e['pointerId']==id_) and type(e['primary'])is bool and type(e['button'])is type(e['buttons'])is int and finite(e['x'])and finite(e['y'])
 if canvas:assert e['targetIsCurrentCanvas']is e['targetIsCanvas']is e['ownerDocument']is True and e['target']=='v12-model' and e['targetTag']=='CANVAS'
 else:assert e['targetDocument']is True and e['target']=='Document' and e['targetTag']is None and e['targetIsCurrentCanvas']is e['ownerDocument']is False
 return e
def canvas_event(a,e):
 matches=[x for x in a['canvasEvents']if x['id']==e['nativeEventID']];assert len(matches)==1;x=matches[0]
 assert x['type']==e['type'] and x['trusted']is e['trusted']is True and x['targetCanvas']is x['currentCanvas']is x['owner']is True and x['pointerId']==e['pointerId'] and x['pointerType']==e['pointerType'] and x['primary']is e['primary'] and x['button']==e['button']and x['buttons']==e['buttons']and [x['x'],x['y']]==[e['x'],e['y']] and x['frameID']==e['frameID'] and x['documentURL']==e['url'] and x['timeOrigin']==e['timeOrigin'] and x['eventTime']==e['eventTime'] and finite(x['at'])and finite(a['observedTime'])and 0<=e['at']<=x['at']<=a['observedTime'] and x['nativeLost']is False;return x
def target_at(q,p,name,asset,view,node):
 # The actual retained native grid survey produces the selected source pixel.
 # Carry both its audit and its original replay alongside the later exact
 # target query, rather than dropping the survey when assigning the target.
 choose(q,p,asset,view);surveyAudit,survey=record_geometry(q,p,name+'-survey',asset,view,True,grid=True,target=node)
 if node is None:
  r=survey['replay']['samples'];opts=[x for x in r if x['hit'] and x['hit']['action']is None];assert opts;selected=opts[len(opts)//2];pt=[round(selected[k])for k in ('x','y')]
 else:
  selected=survey['replay']['targets'][0];pt=[selected[k]for k in ('x','y')]
 a,g=record_geometry(q,p,name+'-target',asset,view,True,[pt]);h=hit(g);assert h and (node is None or h['node']==node)
 stable(surveyAudit,a);assert same_camera(survey,g) and exact(survey['replay']['rect'],g['replay']['rect']) and same_source(selected['hit'],h)
 own=owner(q,p,*pt);return a,g,pt,h,own,surveyAudit,survey
def wait_event(p,typ,a,n=1):
 p.wait_for_function("([k,i,n])=>window.__v12QA.events.slice(i).filter(e=>e.type===k&&e.trusted).length>=n",arg=[typ,len(a['events']),n],timeout=15000)
def pointer_sample(q,p,name,asset,view,pt,fixed=False):return record_geometry(q,p,name,asset,view,fixed,[pt])
def expect_delta(a,b,action=None):
 if action is None:stable(a,b);assert a['writes']==b['writes']
 else:
  old=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(b['raw'])['events']==old+[{'action':action,'value':None}] and len(b['writes'])==len(a['writes'])+1 and b['dom']['authority']=='true'
def pointer_case(q):
 p=q.open(seed=None);q.ready(p);q.add_peer(p)
 for name,asset,view,node,action in [('zoom','direct','controls',10,'cycle'),('oculars','direct','oculars',8,'view'),('ruler','direct','ruler',12,'center'),('focus-passive','direct','focus',6,None),('history-passive','history','whole',None,None)]:
  a,g,pt,source,own,surveyAudit,survey=target_at(q,p,name,asset,view,node);assert source['action']==action
  p.mouse.move(*pt);p.mouse.down();wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,name+'-down',asset,view,pt);down=next(x for x in physical(a,b)if x['type']=='pointerdown');native_pointer(down,'pointerdown','mouse');assert down['primary']is True and down['button']==0 and down['buttons']==1;canvas_event(b,down);assert same_source(hit(s),source);held=owner(q,p,*pt,down['pointerId']);check_lock(own,held)
  p.mouse.up();wait_event(p,'pointerup',b);task(p);c,t=pointer_sample(q,p,name+'-up',asset,view,pt);up=next(x for x in physical(b,c)if x['type']=='pointerup');native_pointer(up,'pointerup','mouse',down['pointerId']);canvas_event(c,up);assert up['primary']is True and up['button']==up['buttons']==0 and [up['x'],up['y']]==pt;check_lock(held,owner(q,p,*pt,down['pointerId']));assert same_source(hit(t),source);expect_delta(a,c,action);q.record(name,c['raw']);q.group('native-original-'+name,before=a,initial=g,surveyAudit=surveyAudit,survey=survey,down=b,downFrame=s,downEvent=down,after=c,final=t,upEvent=up,source=source,owner=own,held=held)
 # Distinct synthetic malformed and direct ownerDocument active-ID negatives.
 a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'synthetic','direct','controls',10)
 p.evaluate("""([x,y])=>{const c=document.getElementById('v12-model');for(const t of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(t,{pointerId:123,pointerType:'mouse',isPrimary:true,button:0,buttons:t==='pointerdown'?1:0,clientX:x,clientY:y,bubbles:true}))}""",pt);b,s=pointer_sample(q,p,'synthetic-canvas','direct','controls',pt);stable(a,b);assert same_camera(g,s) and b['reads']==a['reads']and b['draws']==a['draws']
 p.mouse.move(*pt);p.mouse.down();wait_event(p,'pointerdown',b);c,t=pointer_sample(q,p,'synthetic-active','direct','controls',pt);down=next(x for x in physical(b,c)if x['type']=='pointerdown');native_pointer(down,'pointerdown','mouse');held=owner(q,p,*pt,down['pointerId'])
 p.evaluate("""([id,x,y])=>{for(const t of ['pointermove','pointerup'])document.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'mouse',isPrimary:true,button:t==='pointermove'?-1:0,buttons:t==='pointermove'?1:0,clientX:x+12,clientY:y,bubbles:true}))}""",[down['pointerId'],*pt]);d,u=pointer_sample(q,p,'synthetic-document','direct','controls',pt);stable(c,d);assert same_camera(t,u) and d['reads']==c['reads']and d['draws']==c['draws'];assert [x['type']for x in event_rows(c,d)if x['trusted']is False and x['targetDocument']is True]==['pointermove','pointerup']
 check_lock(held,owner(q,p,*pt,down['pointerId']));p.mouse.up();wait_event(p,'pointerup',d);task(p);e,v=pointer_sample(q,p,'synthetic-real-terminal','direct','controls',pt);expect_delta(a,e,'cycle');q.record('synthetic-true-source-terminal',e['raw']);q.group('native-untrusted-canvas-and-document-inert',before=a,initial=g,surveyAudit=surveyAudit,survey=survey,canvas=b,canvasFrame=s,down=c,downFrame=t,source=source,downEvent=down,document=d,documentFrame=u,after=e,final=v,owner=own,held=held)
 # Real observed fixed view/viewport ABA, both retire prior held source.
 for mode in ['view','resize']:
  a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'aba-'+mode,'direct','controls',10);p.mouse.move(*pt);p.mouse.down();wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,'aba-'+mode+'-down','direct','controls',pt);down=next(x for x in physical(a,b)if x['type']=='pointerdown');native_pointer(down,'pointerdown','mouse');canvas_event(b,down);assert down['primary']is True and down['button']==0 and down['buttons']==1 and [down['x'],down['y']]==pt and same_source(hit(s),source);held=owner(q,p,*pt,down['pointerId']);check_lock(own,held)
  if mode=='view':
   # Native keyboard activates exact currently visible view buttons without a
   # second mouse press or synthetic product event; original held pointer remains.
   p.locator('button[data-v12-view="whole"]').focus();p.keyboard.press('Enter');p.wait_for_function("()=>window.__v12QA.dom().view==='whole'");mid,m=record_geometry(q,p,'aba-view-mid','direct','whole',True);p.locator('button[data-v12-view="controls"]').focus();p.keyboard.press('Enter');p.wait_for_function("()=>window.__v12QA.dom().view==='controls'")
  else:
   v=p.viewport_size;p.set_viewport_size({'width':v['width']+40,'height':v['height']});p.wait_for_function("n=>window.__v12QA.geometry().bitmap[0]!==n",arg=g['replay']['bitmap'][0]);mid,m=record_geometry(q,p,'aba-resize-mid','direct','controls',True);p.set_viewport_size(v);p.wait_for_function("n=>window.__v12QA.geometry().bitmap[0]===n",arg=g['replay']['bitmap'][0])
  center(p,'#v12-model');c,t=pointer_sample(q,p,'aba-'+mode+'-returned','direct','controls',pt,True);assert same_projection(g,t) and same_source(hit(t),source);returnedOwner=owner(q,p,*pt,down['pointerId']);check_lock(held,returnedOwner);p.mouse.up();wait_event(p,'pointerup',c);task(p);d,u=pointer_sample(q,p,'aba-'+mode+'-terminal','direct','controls',pt);up=next(e for e in physical(c,d)if e['type']=='pointerup');native_pointer(up,'pointerup','mouse',down['pointerId']);canvas_event(d,up);assert up['primary']is True and up['button']==up['buttons']==0 and [up['x'],up['y']]==pt and same_source(hit(u),source);terminal=owner(q,p,*pt,down['pointerId']);check_lock(returnedOwner,terminal);assert [e for e in physical(a,d)if e['type']!='pointermove' or e['buttons']!=0]==[down,up];expect_delta(a,d);q.record('aba-'+mode,d['raw']);q.group('native-'+mode+'-ABA-retired',before=a,initial=g,surveyAudit=surveyAudit,survey=survey,down=b,downFrame=s,downEvent=down,intermediate=mid,intermediateFrame=m,returned=c,returnedFrame=t,after=d,final=u,upEvent=up,source=source,owner=own,held=held,returnedOwner=returnedOwner,terminalOwner=terminal)
 q.close(p)
def touch_send(c,type_,points):c.send('Input.dispatchTouchEvent',{'type':type_,'touchPoints':[{'id':i,'x':x,'y':y}for i,x,y in points]})
def pinch_case(q):
 p=q.open(seed=None,touch=True);q.ready(p);q.add_peer(p);cdp=q.nativeSessions[q.pid(p)]
 cap=p.evaluate('()=>({maxTouchPoints:navigator.maxTouchPoints,dpr:devicePixelRatio})');assert cap=={'maxTouchPoints':5,'dpr':1}
 for name,secondary,moving,aba in [('single',False,False,False),('compatible',True,False,False),('pinch',True,True,False),('pinch-ABA',True,True,True)]:
  a,g,pt,source,own,surveyAudit,survey=target_at(q,p,name,'direct','controls',10);x,y=pt
  for extra in ([x+35,y+25],[x+37,y+26]):
   assert p.evaluate("([x,y])=>document.elementFromPoint(x,y)===document.getElementById('v12-model')",extra)is True
  touch_send(cdp,'touchStart',[(1,x,y)]);wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,name+'-primary','direct','controls',pt);down=next(e for e in physical(a,b)if e['type']=='pointerdown');native_pointer(down,'pointerdown','touch');canvas_event(b,down);assert down['primary']is True and down['buttons']==1 and down['button']==0 and [down['x'],down['y']]==pt
  held=owner(q,p,x,y,down['pointerId']);check_lock(own,held);assert same_source(hit(s),source);stable(a,b);steps=[{'stage':'primary','audit':b,'geometry':s,'event':down,'owner':held}];cur=b;geom=s;sid=None
  if secondary:
   touch_send(cdp,'touchStart',[(1,x,y),(2,x+35,y+25)]);wait_event(p,'pointerdown',cur);c,t=pointer_sample(q,p,name+'-secondary','direct','controls',pt);e=next(e for e in physical(cur,c)if e['type']=='pointerdown');native_pointer(e,'pointerdown','touch');canvas_event(c,e);sid=e['pointerId'];assert sid!=down['pointerId']and e['primary']is False and [e['x'],e['y']]==[x+35,y+25] and c['reads']==cur['reads']and same_projection(geom,t);stable(a,c);own2=owner(q,p,x,y,down['pointerId']);check_lock(held,own2);steps.append({'stage':'secondary','audit':c,'geometry':t,'event':e,'owner':own2});cur,geom=c,t
  for stage,moved in ([('pinch',[x+37,y+26])]+([('restored-projection',[x+35,y+25])]if aba else []))if moving else []:
   old=geom['replay']['frame'];touch_send(cdp,'touchMove',[(1,x,y),(2,*moved)]);wait_event(p,'pointermove',cur);p.wait_for_function("n=>window.__v12QA.geometry().frame.admitted.ordinal>n",arg=old);c,t=pointer_sample(q,p,name+'-'+stage,'direct','controls',pt);moves=[e for e in physical(cur,c)if e['type']=='pointermove'];assert len(moves)==1;e=moves[0];native_pointer(e,'pointermove','touch',sid);canvas_event(c,e);assert [e['x'],e['y']]==moved and e['buttons']==1 and t['replay']['frame']==old+1 and same_source(hit(t),source);stable(a,c)
   if stage=='pinch':assert not same_projection(g,t) and t['replay']['camera']['zoom']>1
   else:assert same_projection(g,t)
   own2=owner(q,p,x,y,down['pointerId']);check_lock(held,own2);steps.append({'stage':stage,'audit':c,'geometry':t,'event':e,'owner':own2});cur,geom=c,t
  touch_send(cdp,'touchEnd',[]);wait_event(p,'pointerup',cur,2 if secondary else 1);task(p);d,u=pointer_sample(q,p,name+'-terminal','direct','controls',pt);ups=[e for e in physical(cur,d)if e['type']=='pointerup'];assert len(ups)==(2 if secondary else 1)and {e['pointerId']for e in ups}==({down['pointerId'],sid}if secondary else {down['pointerId']})
  for e in ups:native_pointer(e,'pointerup','touch');canvas_event(d,e);assert e['button']==e['buttons']==0 and e['primary']is(e['pointerId']==down['pointerId'])
  assert not any(e['trusted']and e['type']=='pointercancel'for e in event_rows(a,d))
  expect_delta(a,d,None if moving else 'cycle')
  if moving:assert d['reads']==cur['reads']and u['replay']['frame']==geom['replay']['frame']
  terminalOwner=owner(q,p,x,y,down['pointerId']);check_lock(held,terminalOwner);assert terminalOwner['capture']is False
  q.record('touch-'+name,d['raw']);q.group('native-touch-'+name,before=a,initial=g,surveyAudit=surveyAudit,survey=survey,source=source,capability=cap,owner=own,steps=steps,after=d,final=u,terminalEvents=ups,terminalOwner=terminalOwner)
 # Genuine release from actual established capture then leave current canvas;
 # keep exact native terminal target Document/root, not a fabricated cancel.
 a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'touch-document','direct','controls',10);x,y=pt
 touch_send(cdp,'touchStart',[(9,x,y)]);wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,'touch-document-down','direct','controls',pt);down=next(e for e in physical(a,b)if e['type']=='pointerdown');native_pointer(down,'pointerdown','touch');id_=down['pointerId'];canvas_event(b,down);assert down['primary']is True and down['button']==0 and down['buttons']==1 and [down['x'],down['y']]==pt and same_source(hit(s),source);probe=owner(q,p,x,y,id_);check_lock(own,probe)
 touch_send(cdp,'touchMove',[(9,x+1,y)]);wait_event(p,'gotpointercapture',b);c,t=pointer_sample(q,p,'touch-document-got','direct','controls',[x+1,y]);got=next(e for e in event_rows(b,c)if e['trusted']and e['type']=='gotpointercapture');native_pointer(got,'gotpointercapture','touch',id_);canvas_event(c,got);held=owner(q,p,x+1,y,id_);check_lock(held,probe);assert held['capture']is True and same_source(hit(t),source)
 release=p.evaluate("id=>{const c=document.getElementById('v12-model'),before=c.hasPointerCapture(id);if(before)c.releasePointerCapture(id);return {id,before,after:c.hasPointerCapture(id),at:performance.now()}}",id_);assert release['before']is True and release['after']is False
 touch_send(cdp,'touchMove',[(9,-8,y)]);wait_event(p,'lostpointercapture',c);d=q.audit(p);lost=next(e for e in event_rows(c,d)if e['trusted']and e['type']=='lostpointercapture');native_pointer(lost,'lostpointercapture','touch',id_);canvas_event(d,lost)
 touch_send(cdp,'touchEnd',[]);wait_event(p,'pointerup',d);task(p);f=q.audit(p);up=next(e for e in event_rows(d,f)if e['trusted']and e['type']=='pointerup')
 if up['targetDocument']is True:native_pointer(up,'pointerup','touch',id_,False)
 else:assert up['trusted']is True and up['targetRoot']is True and up['targetTag']=='HTML' and up['ownerDocument']is True and up['targetIsCurrentCanvas']is False and up['pointerType']=='touch'and up['pointerId']==id_ and up['nativeLost']is False
 assert up['button']==up['buttons']==0 and up['primary']is True and got['at']<=release['at']<=lost['at']<=up['at'];terminal=owner(q,p,x,y,id_);check_lock(held,terminal);assert terminal['capture']is False;expect_delta(a,f);q.record('touch-document-terminal',f['raw']);q.group('native-touch-document-or-root-terminal',before=a,source=source,initial=g,surveyAudit=surveyAudit,survey=survey,down=b,downFrame=s,downEvent=down,got=c,gotFrame=t,gotEvent=got,owner=own,held0=probe,held=held,release=release,lost=d,lostEvent=lost,after=f,terminalEvent=up,terminalOwner=terminal)
 q.close(p)
def wheel_case(q):
 p=q.open(seed=None);q.ready(p);q.add_peer(p);cdp=q.nativeSessions[q.pid(p)]
 # Real genuine right and middle button source refusals, no durable act.
 for btn,mask,button in [('right',2,2),('middle',4,1)]:
  a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'button-'+btn,'direct','controls',10);p.mouse.move(*pt);p.mouse.down(button=btn);wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,'button-'+btn+'-down','direct','controls',pt);down=next(e for e in physical(a,b)if e['type']=='pointerdown');native_pointer(down,'pointerdown','mouse');assert down['button']==button and down['buttons']==mask;canvas_event(b,down);p.mouse.up(button=btn);wait_event(p,'pointerup',b);task(p);c,t=pointer_sample(q,p,'button-'+btn+'-terminal','direct','controls',pt);up=next(e for e in physical(b,c)if e['type']=='pointerup');native_pointer(up,'pointerup','mouse',down['pointerId']);canvas_event(c,up);assert up['button']==button and up['buttons']==0;expect_delta(a,c);q.group('native-'+btn+'-source-refusal',before=a,initial=g,surveyAudit=surveyAudit,survey=survey,down=b,downFrame=s,downEvent=down,after=c,final=t,upEvent=up,source=source,owner=own)
 # Real held same pointer, native got capture then separately released + lost.
 a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'lost','direct','controls',10);x,y=pt;p.mouse.move(*pt);p.mouse.down();wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,'lost-down','direct','controls',pt);down=next(e for e in physical(a,b)if e['type']=='pointerdown');native_pointer(down,'pointerdown','mouse');held0=owner(q,p,x,y,down['pointerId'])
 p.mouse.move(x+1,y);wait_event(p,'gotpointercapture',b);c,t=pointer_sample(q,p,'lost-established','direct','controls',[x+1,y]);got=next(e for e in event_rows(b,c)if e['trusted']and e['type']=='gotpointercapture');native_pointer(got,'gotpointercapture','mouse',down['pointerId']);canvas_event(c,got);held=owner(q,p,x+1,y,down['pointerId']);check_lock(held0,held);assert held['capture']is True and same_source(hit(t),source)
 r=p.evaluate("id=>{const c=document.getElementById('v12-model'),before=c.hasPointerCapture(id);if(before)c.releasePointerCapture(id);return {id,before,after:c.hasPointerCapture(id),at:performance.now()}}",down['pointerId']);assert r['before']is True and r['after']is False
 p.mouse.move(x,y);wait_event(p,'lostpointercapture',c);d,u=pointer_sample(q,p,'lost-observed','direct','controls',pt);lost=next(e for e in event_rows(c,d)if e['trusted']and e['type']=='lostpointercapture');native_pointer(lost,'lostpointercapture','mouse',down['pointerId']);canvas_event(d,lost);lostOwn=owner(q,p,x,y,down['pointerId']);check_lock(held,lostOwn);assert lostOwn['capture']is False and same_source(hit(u),source)
 p.mouse.up();wait_event(p,'pointerup',d);task(p);e,v=pointer_sample(q,p,'lost-terminal','direct','controls',pt);up=next(e for e in physical(d,e)if e['type']=='pointerup');native_pointer(up,'pointerup','mouse',down['pointerId']);canvas_event(e,up);terminal=owner(q,p,x,y,down['pointerId']);check_lock(lostOwn,terminal);assert got['at']<=r['at']<=lost['at']<=up['at'];expect_delta(a,e);q.record('mouse-lost',e['raw']);q.group('native-got-release-lost-before-up',before=a,initial=g,surveyAudit=surveyAudit,survey=survey,down=b,downFrame=s,downEvent=down,got=c,gotFrame=t,gotEvent=got,owner=own,held0=held0,held=held,release=r,lost=d,lostFrame=u,lostEvent=lost,lostOwner=lostOwn,after=e,final=v,upEvent=up,terminalOwner=terminal,source=source)
 # Real browser button chord 1→3→1→0, original geometry/authority unchanged.
 a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'chord','direct','controls',10);x,y=pt
 def send(t,button,buttons):cdp.send('Input.dispatchMouseEvent',{'type':t,'x':x,'y':y,'button':button,'buttons':buttons,'clickCount':1})
 p.mouse.move(*pt);send('mousePressed','left',1);wait_event(p,'pointerdown',a);b,s=pointer_sample(q,p,'chord-primary','direct','controls',pt);down=next(e for e in physical(a,b)if e['type']=='pointerdown');native_pointer(down,'pointerdown','mouse');canvas_event(b,down);assert down['primary']is True and down['button']==0 and down['buttons']==1 and [down['x'],down['y']]==pt and same_source(hit(s),source);held=owner(q,p,x,y,down['pointerId']);check_lock(own,held);stages=[]
 for t,btn,mask in [('mousePressed','right',3),('mouseReleased','right',1)]:
  prev=b if not stages else stages[-1]['audit'];send(t,btn,mask);p.wait_for_function("([n,m])=>window.__v12QA.events.slice(n).some(e=>e.trusted&&e.type==='pointermove'&&e.buttons===m)",arg=[len(prev['events']),mask]);c,t_=pointer_sample(q,p,'chord-'+str(mask),'direct','controls',pt);moves=[e for e in physical(prev,c)if e['type']=='pointermove'];assert len(moves)==1;e=moves[0];native_pointer(e,'pointermove','mouse',down['pointerId']);canvas_event(c,e);assert e['primary']is True and e['button']==2 and e['buttons']==mask and [e['x'],e['y']]==pt and same_camera(g,t_)and same_source(hit(t_),source)and c['reads']==prev['reads']and c['draws']==prev['draws'];stable(a,c);stageOwner=owner(q,p,x,y,down['pointerId']);check_lock(held,stageOwner);stages.append({'audit':c,'geometry':t_,'event':e,'mask':mask,'owner':stageOwner})
 send('mouseReleased','left',0);prev=stages[-1]['audit'];wait_event(p,'pointerup',prev);task(p);d,u=pointer_sample(q,p,'chord-terminal','direct','controls',pt);up=next(e for e in physical(prev,d)if e['type']=='pointerup');native_pointer(up,'pointerup','mouse',down['pointerId']);canvas_event(d,up);assert up['primary']is True and [up['x'],up['y']]==pt and up['buttons']==up['button']==0 and same_camera(g,u) and same_source(hit(u),source) and d['reads']==prev['reads']and d['draws']==prev['draws'];terminal=owner(q,p,x,y,down['pointerId']);check_lock(held,terminal);assert [e for e in physical(a,d)if e['type']!='pointermove' or e['buttons']!=0]==[down,*[z['event']for z in stages],up];expect_delta(a,d);q.record('mixed-chord-no-write',d['raw']);q.group('native-mixed-mask-ABA-retired',before=a,initial=g,surveyAudit=surveyAudit,survey=survey,down=b,downFrame=s,downEvent=down,owner=own,held=held,stages=stages,after=d,final=u,upEvent=up,source=source,terminalOwner=terminal)
 # Genuine post-terminal hover; explicit scope, not claimed still tracked.
 p.mouse.move(x+1,y);wait_event(p,'pointermove',d);task(p);e,v=pointer_sample(q,p,'unheld-post-terminal','direct','controls',[x+1,y]);hover=[z for z in physical(d,e)if z['type']=='pointermove'];assert len(hover)==1 and hover[0]['buttons']==0;expect_delta(d,e);assert e['reads']==d['reads']and e['draws']==d['draws'] and same_camera(u,v);q.group('native-unheld-post-terminal-inert',before=d,initial=u,after=e,final=v,event=hover[0],scope='Actual observed post-terminal native unheld hover; no unobserved tracked-pointer claim.')
 a,g,pt,source,own,surveyAudit,survey=target_at(q,p,'wheel','direct','controls',10);x,y=pt
 p.evaluate("""()=>{const c=document.getElementById('v12-model');c.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));document.dispatchEvent(new KeyboardEvent('keydown',{key:'Control',bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{key:'Control',bubbles:true}))}""");b,s=pointer_sample(q,p,'synthetic-wheel-control','direct','controls',pt);assert same_camera(g,s)and b['reads']==a['reads']and b['draws']==a['draws'];expect_delta(a,b)
 p.mouse.move(x,y);p.keyboard.down('Control');wait_event(p,'keydown',b);p.mouse.wheel(0,-100);wait_event(p,'wheel',b);p.wait_for_function("n=>window.__v12QA.geometry().frame.admitted.ordinal>n",arg=s['replay']['frame']);p.keyboard.up('Control');wait_event(p,'keyup',b);task(p);c,t=pointer_sample(q,p,'native-control-wheel','direct','controls',pt);rows=[z for z in event_rows(b,c)if z['trusted']and z['type']in ['keydown','wheel','keyup']];assert [z['type']for z in rows]==['keydown','wheel','keyup']and rows[0]['key']==rows[2]['key']=='Control' and rows[1]['targetIsCurrentCanvas']is True and rows[1]['ctrlKey']is True and rows[1]['deltaY']==-100 and not same_projection(g,t);expect_delta(a,c);q.record('native-wheel-no-write',c['raw']);q.group('genuine-wheel-Control-and-untrusted-refusal',before=a,initial=g,surveyAudit=surveyAudit,survey=survey,source=source,owner=own,synthetic=b,syntheticFrame=s,after=c,final=t,events=rows)
 q.close(p)
def replay_raw(raw):
 data=json.loads(subprocess.run(['node',str(ROOT/'qa-replay.mjs')],input=json.dumps({'raws':[raw]}),text=True,capture_output=True,check=True,timeout=30).stdout);assert len(data)==1;return data[0]
def assert_nodes(actual,wanted):
 assert len(actual)==len(wanted)
 for a,b in zip(actual,wanted):
  assert a['name']==b['name'] and a['text']==b['text'] and set(a['attrs'])==set(b['attrs'])
  for k,v in b['attrs'].items():
   if k in ['x','y','width','height','x1','y1','x2','y2','cx','cy','r','rx']:
    # Original analytic display reference declared absolute 1e-8 px. This
    # applies only to nonauthoritative finite math, never raw or real geometry.
    assert finite(float(a['attrs'][k]))and abs(float(a['attrs'][k])-float(v))<=1e-8
   else:assert a['attrs'][k]==v
def narrow_case(q,width):
 from qa_glyphs import glyph_proof
 assert type(width)is int and (q.case,width) in (('narrow_320',320),('narrow_390',390),('narrow_768',768),('narrow_1000',1000))
 for width in [width]:
  p=q.open(seed=None,size=(width,900));q.ready(p);q.add_peer(p)
  for theme in ['light','dark']:
   if theme=='dark':
    assert q.theme(p)=='dark';q.trusted_action(p,'cycle') # exact index4→0, genuine journal event
   for index in range(5):
    if index: q.trusted_action(p,'select',index)
    a=q.audit(p);raw=a['raw'];d= a['dom'];expected=replay_raw(raw);assert expected['state']['index']==index and d['theme']==theme and d['authority']=='true'and d['phase']=='ready'
    scroll=d['scroll'];assert scroll['root']==scroll['client'] and scroll['body']<=scroll['client']and scroll['x']==scroll['documentX']==0 and scroll['inner']==width
    charts=[]
    for i,side in enumerate(['left','right']):
     z=d['diagrams'][i];assert z['id']=='v12-'+side and z['visible']is z['owner']is True and z['viewBox']=='0 0 480 320';assert_nodes(z['children'],expected['diagrams'][i]);names=[e['text']for e in expected['diagrams'][i] if e['name']=='text']
     shot=q.shot(p,'narrow-'+str(width)+'-'+theme+'-'+str(index)+'-'+side,'#v12-'+side,glyph=True);glyph=glyph_proof(shot['glyphBefore'],shot,q.out/shot['viewportPath'],names);assert exact(shot['glyphBefore'],shot['glyphAfter'])
     charts.append({'side':side,'shot':shot,'glyphs':glyph,'names':names})
    b=q.audit(p);stable(a,b);assert len(charts)==2 and b['reads']==a['reads'] and b['draws']==a['draws'];q.group('native-narrow-chart-'+str(width)+'-'+theme+'-'+str(index),width=width,theme=theme,index=index,before=a,after=b,charts=charts,reference=expected)
   # Full native footer source text separate from diagram and original model.
   prior=q.audit(p);foot=[]
   for sel in ['#scope-footer','#rights-footer']:
    shot=q.shot(p,'narrow-footer-'+str(width)+'-'+theme+'-'+sel[1:],sel,glyph=True);glyph=glyph_proof(shot['glyphBefore'],shot,q.out/shot['viewportPath']);foot.append({'selector':sel,'shot':shot,'glyphs':glyph})
   after=q.audit(p);stable(prior,after);assert after['reads']==prior['reads'] and after['draws']==prior['draws'];q.group('native-narrow-footer-'+str(width)+'-'+theme,before=prior,after=after,footers=foot)
   # A real owned native original projected body at the ordinary responsive
   # layout. No adaptive camera fit or metric screenshot claim at this width.
   choose(q,p,'direct','whole');name='narrow-body-'+str(width)+'-'+theme;a,g=record_geometry(q,p,name+'-before','direct','whole',True,grid=True);shot=q.shot(p,name,'#v12-model');b,h=record_geometry(q,p,name+'-after','direct','whole',True,grid=True);stable(a,b);assert same_camera(g,h);pixels=pixel_support(q,shot,h);q.group('native-'+name,before=a,after=b,pre=g,post=h,shot=shot,pixels=pixels)
  # In the genuine native dark 390 CSS viewport, actual SVG integer point input on each independent owned diagram.
  if width==390:
   for side in ['left','right']:
    center(p,'#v12-'+side);a=q.audit(p);r=p.locator('#v12-'+side).bounding_box();assert r and r['width']>0 and r['height']>0
    x=round(r['x']+r['width']*(.38 if side=='left'else .63));y=round(r['y']+r['height']*.44);assert p.evaluate("([s,x,y])=>document.elementFromPoint(x,y)===document.getElementById('v12-'+s)",[side,x,y])is True
    p.mouse.click(x,y);task(p);b=q.audit(p);old=json.loads(a['raw'])['events'];raw=json.loads(b['raw']);point=[math.floor((x-r['x'])*480/r['width']+.5),math.floor((y-r['y'])*320/r['height']+.5)];assert raw['events']==old+[{'action':'point','value':point}] and len(b['writes'])==len(a['writes'])+1
    rows=event_rows(a,b);pairs=[e for e in rows if e['trusted']and e['type'] in ['pointerdown','pointerup']];assert len(pairs)==2 and [e['type']for e in pairs]==['pointerdown','pointerup'] and all(e['targetChart']==side and e['ownerDocument']is True and str(e['targetTag']).lower()=='svg'and e['pointerType']=='mouse' and e['primary']is True and [e['x'],e['y']]==[x,y] for e in pairs);assert pairs[0]['pointerId']==pairs[1]['pointerId']and [e['buttons']for e in pairs]==[1,0]
    q.record('native-chart-point-'+side,b['raw']);q.group('native-chart-owned-point-'+side,before=a,after=b,events=pairs,rect=r,point=point)
   center(p,'#v12-left');a=q.audit(p);p.evaluate("""()=>{const s=document.getElementById('v12-left'),b=s.getBoundingClientRect();for(const t of ['pointerdown','pointerup'])s.dispatchEvent(new PointerEvent(t,{pointerId:123,pointerType:'mouse',isPrimary:true,button:0,buttons:t==='pointerdown'?1:0,bubbles:true,clientX:b.x+5,clientY:b.y+5}))}""");b=q.audit(p);stable(a,b);assert b['reads']==a['reads'] and b['draws']==a['draws'];rows=event_rows(a,b);assert [x['type']for x in rows if x['trusted']is False and x['targetChart']=='left']==['pointerdown','pointerup'];q.group('native-chart-synthetic-refused',before=a,after=b,events=rows)
  q.record('narrow-final-'+str(width),q.raw(p))
  from qa_validation_cases import verify_narrow_raws
  verify_narrow_raws(q.out,{g['group']:g for g in q.groups},q.case)
  q.close(p)
