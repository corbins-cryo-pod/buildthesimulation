import re
"""Actual input and native admitted-source pixels. CPU verifier only reads original source and actual retained matrices."""
import hashlib,json,math,pathlib,subprocess,time
from PIL import Image
from playwright.sync_api import expect
SHA=lambda b:hashlib.sha256(b).hexdigest()
KEY='bts.equipment.11-01.detached-card-custody.v1'
def number(x):return type(x) in (int,float) and math.isfinite(x) and x>=0
def integer(x):return type(x)is int and 0<=x<=9007199254740991
def event_rows(a,b):
 assert (a['page'],a['document'],a['timeOrigin'],a['url'])==(b['page'],b['document'],b['timeOrigin'],b['url'])
 assert all(number(z[k])for z in (a,b)for k in ('timeOrigin','observedTime','hostObservedAt')) and a['observedTime']<=b['observedTime'] and a['hostObservedAt']<=b['hostObservedAt']
 assert b['events'][:len(a['events'])]==a['events'];rows=b['events'][len(a['events']):];prior=a['observedTime']
 for e in rows:
  assert number(e['at']) and number(e['eventTime']) and e['eventTime']<=e['at'] and prior<=e['at']<=b['observedTime'] and (e['url'],e['timeOrigin'])==(b['url'],b['timeOrigin']) and type(e['trusted'])is bool and e['currentWindow']is True
  prior=e['at']
 return rows
def terminal_rows(rows,a,id,sid,x,y):
 assert len(rows)==(2 if sid is not None else 1) and {e['pointerId']for e in rows}==({id,sid}if sid is not None else{id})
 for e in rows:
  pointer(e,'pointerup','touch',a,e['pointerId']);assert e['primary']is(e['pointerId']==id) and e['button']==e['buttons']==0
  if e['primary']:assert [e['x'],e['y']]==[x,y]
def keywheel(rows,a):
 assert [e['type']for e in rows]==['keydown','wheel','keyup']
 for e in rows:
  assert e['trusted'] is True and e['currentWindow'] is True and e['nativeLost'] is False and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and number(e['at']) and number(e['eventTime']) and e['eventTime']<=e['at']<=a['observedTime']
  if e['type']=='wheel':assert e['target']==e['id']=='doric-model' and e['targetTag']=='CANVAS' and e['targetIsCanvas']is e['targetIsCurrentCanvas']is e['ownerDocument']is True and e['ctrlKey'] is True and type(e['deltaY'])in(int,float) and e['deltaY']==-100 and type(e['deltaX'])in(int,float)and e['deltaX']==0 and type(e['deltaMode'])is int and e['deltaMode']==0
  else:assert e['key']=='Control' and ((e['target']=='Document'and e['ownerDocument']is False and e['targetTag']is None)or(e['ownerDocument']is True and type(e['targetTag'])is str))
def outside_native(e,a):
 assert e['type'] in ('pointermove','pointerup') and e['pointerType']=='touch'
 assert e['targetIsCurrentCanvas'] is e['targetIsCanvas'] is False
 m=e['outsideMeta'];assert set(m)=={'eventIsPointer','targetIsRoot','targetIsDocument','currentDocument','rootConnected','pathStartIsTarget','pathHasDocument','pathEndsWindow','bubbles','windowPhase','delivery'}
 for k in ('eventIsPointer','currentDocument','rootConnected','pathStartIsTarget','pathHasDocument','pathEndsWindow','bubbles'):assert m[k] is True
 root=m['targetIsRoot'];doc=m['targetIsDocument']
 assert type(root)is type(doc)is bool and root is not doc
 assert type(m['windowPhase'])is int and m['windowPhase']==1
 if root:assert e['target']==e['id']=='' and e['targetTag']=='HTML' and e['ownerDocument'] is True
 else:assert e['target']=='Document' and e['id'] is e['targetTag'] is None and e['ownerDocument'] is False
 d=m['delivery'];assert set(d)=={'sameEvent','currentTargetIsDocument','sameCurrentDocument','sameTarget','targetIsRoot','targetIsDocument','pathStartIsTarget','pathHasDocument','pathEndsWindow','trusted','type','pointerId','eventTime','phase','at'}
 for k in ('sameEvent','currentTargetIsDocument','sameCurrentDocument','sameTarget','pathStartIsTarget','pathHasDocument','pathEndsWindow','trusted'):assert d[k] is True
 assert d['targetIsRoot'] is root and d['targetIsDocument'] is doc and d['type']==e['type']
 assert integer(d['pointerId']) and d['pointerId']==e['pointerId'] and number(d['eventTime']) and d['eventTime']==e['eventTime']
 assert type(d['phase'])is int and d['phase']==(3 if root else 2)
 assert number(d['at']) and e['at']<=d['at']<=a['observedTime']

def pointer(e,kind,modality,a,id=None,canvas=True):
 assert e['type']==kind and e['trusted']is True and e['currentWindow']is True and e['nativeLost']is False and e['pointerType']==modality and integer(e['pointerId']) and (id is None or e['pointerId']==id) and number(e['at']) and number(e['eventTime']) and e['eventTime']<=e['at']<=a['observedTime'] and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin'])
 if canvas:assert e['targetIsCurrentCanvas']is e['targetIsCanvas']is e['ownerDocument']is True and e['target']==e['id']=='doric-model' and e['targetTag']=='CANVAS'
 else:outside_native(e,a)
 assert type(e['primary'])is bool and all(type(e[k])in(int,float)and math.isfinite(e[k])for k in ['x','y'])
 if kind in ['pointerdown','pointermove','pointerup','pointercancel']:assert type(e['button'])is int and type(e['buttons'])is int
 return e

def frame(q,p,name,asset,view,fixed=False,points=(),grid=False,targets=False):
 qpid=q.pid(p);z=p.evaluate("async key=>{const q=window.__doricQA,locks=await navigator.locks.query(),lease={at:performance.now(),held:locks.held.filter(x=>x.name===key),pending:locks.pending.filter(x=>x.name===key)};return {lease,frame:q.geometry(),audit:q.nativeAudit()}}",KEY)
 a=z['audit'];a['page']=qpid;a['document']=q.documents[qpid];a['hostObservedAt']=time.monotonic();r={'audit':a,'lease':z['lease'],'frame':z['frame'],'asset':asset,'view':view,'fixed':fixed,'points':list(points),'grid':grid,'targets':targets};path=q.out/'geometry'/(name+'.json');path.parent.mkdir(exist_ok=True);assert not path.exists();path.write_text(json.dumps([r],ensure_ascii=True,separators=(',',':'))+'\n');
 cmd=['node',str(pathlib.Path(__file__).with_name('qa-geometry-check.mjs')),str(path)];out=subprocess.check_output(cmd,timeout=90);v=json.loads(out);assert type(v)is list and len(v)==1;receipt={'input':str(path.relative_to(q.out)),'sha256':SHA(path.read_bytes()),'replay':v[0]};q.save('geometry/'+name+'-receipt.json',receipt);return a,z['frame'],receipt

def camera_equal(a,b):return a['camera']==b['camera'] and a['rect']==b['rect'] and a['bitmap']==b['bitmap'] and a['owner']==b['owner'] and a['direct']==b['direct'] and a['history']==b['history'] and a['scene']==b['scene'] and a['lease']==b['lease']
def projection_equal(a,b):return a['camera']['projection']==b['camera']['projection'] and a['camera']['zoom']==b['camera']['zoom'] and a['bitmap']==b['bitmap']
def same_source(a,b):return all(a[k]==b[k]for k in ['asset','index','uuid','mesh','name','action','value'])
def native_state(q,p,id,x,y):
 z=p.evaluate('a=>window.__doricQA.captureProbe(a)',{'id':id,'x':x,'y':y});assert z['canvasID']=='doric-model' and z['sameCanvas']is z['ownerDocument']is z['connected']is True and z['canvasCount']==1 and z['nativeLost']is False and z['dpr']==1 and len(z['held'])==1 and not z['pending'];lock=z['held'][0];assert lock['name']==KEY and lock['mode']=='exclusive' and type(lock['clientId'])is str and lock['clientId'];assert z['id']==id and z['x']==x and z['y']==y and number(z['at']) and z['pointOwned']is True;return z

def choose(q,p,asset,view):
 a=q.audit(p);q.click(p,'[data-doric-asset="'+asset+'"]');b=q.audit(p);q.click(p,'[data-doric-view="'+view+'"]');p.wait_for_function('([a,v])=>{const q=window.__doricQA,d=q.dom();return d.asset===a&&d.view===v&&q.draws>0}',arg=[asset,view]);c=q.audit(p)
 for before,after,kind,want in [(a,b,'asset',asset),(b,c,'view',view)]:
  assert before['raw']==after['raw'] and before['writes']==after['writes'];r=[x for x in event_rows(before,after)if x['type']=='click' and x.get(kind)==want];assert len(r)==1 and r[0]['trusted']is True and r[0]['targetTag']=='BUTTON' and r[0]['ownerDocument']is r[0]['currentWindow']is True and r[0]['nativeLost']is False
  if kind=='asset':assert r[0]['targetIsOriginalAsset']is True
 return c

def exact_matte(im,box,mode):
 assert mode in ('light','dark');r=[box['x'],box['y'],box['width'],box['height']];corners=[]
 for x,y in [(.025,.025),(.025,.975),(.975,.025),(.975,.975)]:corners.append(list(im.getpixel((math.floor(r[0]+r[2]*x),math.floor(r[1]+r[3]*y)))))
 counts={tuple(x):corners.count(x)for x in corners};bg=max(counts,key=counts.get)
 assert counts[bg]>=2 and bg==((16,16,15)if mode=='dark'else(232,223,206)),('exact station native matte',mode,corners)
 return bg,corners
def pixel_receipt(q,shot,samples,mode):
 assert shot['selector']=='#doric-model' and shot['clip'] and shot['box']==shot['postBox'];im=Image.open(q.out/shot['viewportPath']).convert('RGB');box=shot['box'];r=[box['x'],box['y'],box['width'],box['height']];background,corners=exact_matte(im,box,mode)
 results=[]
 for z in samples:
  x,y=math.floor(z['x']),math.floor(z['y']);assert r[0]<=z['x']<r[0]+r[2] and r[1]<=z['y']<r[1]+r[3];rgb=list(im.getpixel((x,y)));contrast=max(abs(v-w)for v,w in zip(rgb,background));results.append({**z,'pixel':[x,y],'rgb':rgb,'contrast':contrast})
 assert results and sum(x['contrast']>=24 for x in results)>=min(3,len(results)),('native spatial source pixel contrast',results)
 return {'background':list(background),'corners':corners,'samples':results,'positive':sum(x['contrast']>=24 for x in results),'scope':'nearest source ray at actual CSS pixel and independent native color difference; not pixel-ID or OEM exactness'}

def center(p,selector):p.locator(selector).evaluate('(e)=>e.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})')
def native_art(q,p,name,frame):
 a=p.evaluate('()=>window.__doricQA.artwork()');uri=a.pop('nativePNG');import base64,io
 assert uri.startswith('data:image/png;base64,');raw=base64.b64decode(uri.split(',',1)[1],validate=True);f=q.out/'artwork'/(name+'.png');f.parent.mkdir(exist_ok=True);assert not f.exists();f.write_bytes(raw);im=Image.open(io.BytesIO(raw));assert im.format=='PNG' and im.size==(640,370);im=im.convert('RGB')
 g=frame['replay'];assert a['uuid']==g['artwork']['uuid']and a['visible']is g['artwork']['visible'] and a['textureUUID']==g['artwork']['map']['uuid'] and a['imageID']==g['artwork']['map']['imageID'] and a['dimensions']==[640,370]
 index=0 if a['raw']is None else json.loads(a['raw'])['checkpoint']['index'];counts=[[1,3,4],[2,6,8],[0,0,0]][index];colors=[(225,193,122),(168,214,206),(245,178,155)];samples=[]
 for row,count in enumerate(counts):
  for col in range(8):
   xy=(218+31*col,144+62*row);rgb=im.getpixel(xy);expected=colors[row]if col<count else(33,72,84);assert rgb==expected,(xy,rgb,expected);samples.append({'row':row,'col':col,'xy':list(xy),'rgb':list(rgb)})
 return {'path':str(f.relative_to(q.out)),'sha256':SHA(raw),'size':[640,370],'native':a,'samples':samples,'index':index}
def scroll_scene(data):
 return {**{k:data[k] for k in ('sceneUUID','owner','anchor','groups','history','artwork')},'objects':[{k:o[k] for k in ('uuid','parent','matrix','world','effectiveVisible','geometry')}for o in data['objects']]}

def scroll_finite(x):
 return type(x) in (int,float) and math.isfinite(x)

def scroll_full(v):
 r=v['canvas']['rect']
 return r['x']>=0 and r['y']>=0 and r['x']+r['w']<=v['root'][0] and r['y']+r['h']<=v['viewport'][1]

def scroll_snapshot(v):
 assert set(v)=={'url','timeOrigin','at','raw','writes','authority','phase','graphics','asset','view','theme','viewport','scroll','root','currentCanvas','canvas','camera','scene','lock','page','document','hostObservedAt'}
 assert type(v['url'])is str and v['url'] and all(number(v[k])for k in ('timeOrigin','at','hostObservedAt')) and type(v['page'])is str and re.fullmatch(r'page-[1-9][0-9]*',v['page']) and integer(v['document']) and v['document']>0
 assert v['raw'] is None or type(v['raw'])is str
 assert type(v['writes'])is list and v['authority']==v['graphics']=='true' and v['phase'] in ('ready','sealed') and v['asset']=='direct' and v['view']=='card' and v['theme']in ('light','dark')
 vw,vy=v['viewport'];sx,sy=v['scroll'];cw,sw,sh=v['root']
 assert all(integer(x) for x in (vw,vy,cw,sw,sh)) and 0<cw<=vw and vy>0 and sw==cw and sh>=vy
 assert type(sx)in(int,float) and sx==0 and number(sy) and sy<=sh-vy
 assert v['currentCanvas'] is True
 cv=v['canvas'];assert set(cv)=={'id','rect','hostRect','bitmap','dpr','owner','connected'} and cv['id']=='doric-model' and cv['owner']is cv['connected']is True and type(cv['dpr'])in(int,float)and cv['dpr']==1
 assert len(cv['bitmap'])==2 and all(integer(x)and x>0 for x in cv['bitmap'])
 for r in (cv['rect'],cv['hostRect']):assert set(r)=={'x','y','w','h'} and all(scroll_finite(x)for x in r.values()) and r['w']>0 and r['h']>0
 cam=v['camera'];assert cam['type']=='OrthographicCamera' and type(cam['uuid'])is str and cam['uuid'] and type(cam['zoom'])in(int,float)and cam['zoom']==1
 assert all(len(cam[k])==n and all(scroll_finite(x)for x in cam[k])for k,n in [('world',16),('projection',16),('position',3),('quaternion',4)])
 assert all(scroll_finite(cam[k])for k in ('left','right','top','bottom','near','far','zoom')) and cam['left']<cam['right'] and cam['bottom']<cam['top'] and 0<cam['near']<cam['far']
 scene=v['scene'];assert set(scene)=={'sceneUUID','owner','anchor','groups','history','artwork','objects'} and all(type(scene[k])is str and scene[k]for k in ('sceneUUID','owner','anchor','history','artwork')) and len(scene['groups'])==1 and type(scene['groups'][0])is str and scene['groups'][0]
 objects=scene['objects'];assert type(objects)is list and len(objects)>0
 ids=[o['uuid']for o in objects];assert len(ids)==len(set(ids)) and {scene['owner'],scene['anchor'],scene['history'],scene['artwork'],scene['groups'][0]}<=set(ids)
 for o in objects:
  assert set(o)=={'uuid','parent','matrix','world','effectiveVisible','geometry'} and type(o['uuid'])is str and o['uuid'] and (o['parent'] is None or type(o['parent'])is str) and (o['geometry'] is None or type(o['geometry'])is str) and type(o['effectiveVisible'])is bool
  assert all(len(o[k])==16 and all(scroll_finite(x)for x in o[k])for k in ('matrix','world'))
 lock=v['lock'];assert set(lock)=={'at','held','pending'} and number(lock['at']) and lock['at']<=v['at'] and lock['pending']==[] and type(lock['held'])is list and len(lock['held'])==1
 l=lock['held'][0];assert set(l)=={'name','mode','clientId'} and l['name']==KEY and l['mode']=='exclusive' and type(l['clientId'])is str and l['clientId']

def card_scroll_proof(scroll,row):
 assert set(scroll)=={'before','after'};a=scroll['before'];b=scroll['after'];scroll_snapshot(a);scroll_snapshot(b)
 assert all(a[k]==b[k]for k in ('url','timeOrigin','page','document','raw','writes','authority','phase','graphics','asset','view','theme','viewport','root','currentCanvas','camera','scene'))
 assert a['at']<=b['lock']['at']<=b['at'] and a['hostObservedAt']<=b['hostObservedAt'] and a['lock']['held']==b['lock']['held']
 assert all(a['canvas'][k]==b['canvas'][k]for k in ('id','bitmap','dpr','owner','connected'))
 for k in ('rect','hostRect'):
  ar=a['canvas'][k];br=b['canvas'][k];assert ar['w']==br['w'] and ar['h']==br['h']
  assert ar['x']+a['scroll'][0]==br['x']+b['scroll'][0] and ar['y']+a['scroll'][1]==br['y']+b['scroll'][1]
 assert scroll_full(b) and (scroll_full(a) or a['scroll'][1]!=b['scroll'][1])
 audit=row['audit'];f=row['frame'];d=f['data'];lease=row['lease']
 assert row['asset']==b['asset']=='direct' and row['view']==b['view']=='card' and row['fixed']is row['grid']is row['targets']is True
 assert all(audit[k]==b[k]for k in ('page','document','url','timeOrigin','raw','writes'))
 assert all(audit['dom'][k]==b[k]for k in ('authority','graphics','phase','asset','view','theme'))
 assert number(lease['at']) and number(audit['observedTime']) and b['at']<=lease['at']<=audit['observedTime'] and number(audit['hostObservedAt']) and b['hostObservedAt']<=audit['hostObservedAt']
 assert f['nativeLost'] is False and f['contextSame']is True and f['receiverSame']is True
 assert d['canvas']==b['canvas'] and d['camera']==b['camera'] and scroll_scene(d)==b['scene']
 assert lease['held']==b['lock']['held'] and lease['pending']==[]

def card_scroll_measure(q,p):
 page=q.pid(p)
 z=p.evaluate("""async key=>{
 const q=window.__doricQA,l=await navigator.locks.query(),lockAt=performance.now(),g=q.geometry(),a=q.nativeAudit(),d=g.data,c=document.getElementById('doric-model');
 if(g.error||!d||!(c instanceof HTMLCanvasElement))throw Error('No current actual admitted source');
 const r=document.documentElement;
 return q.safe({url:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),raw:a.raw,writes:a.writes,authority:a.dom.authority,phase:a.dom.phase,graphics:a.dom.graphics,asset:a.dom.asset,view:a.dom.view,theme:a.dom.theme,
 viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],root:[r.clientWidth,r.scrollWidth,document.scrollingElement.scrollHeight],
 currentCanvas:c===document.querySelector('#doric-model')&&c.ownerDocument===document&&c.isConnected===true,
 canvas:d.canvas,camera:d.camera,scene:{sceneUUID:d.sceneUUID,owner:d.owner,anchor:d.anchor,groups:d.groups,history:d.history,artwork:d.artwork,objects:d.objects.map(o=>({uuid:o.uuid,parent:o.parent,matrix:o.matrix,world:o.world,effectiveVisible:o.effectiveVisible,geometry:o.geometry}))},
 lock:{at:lockAt,held:l.held.filter(x=>x.name===key),pending:l.pending.filter(x=>x.name===key)}})
 }""",KEY)
 z['page']=page;z['document']=q.documents[page];z['hostObservedAt']=time.monotonic();return z

def visual_case(q):
 p=q.open(seed=None);a=q.ready(p);assert a['raw']is None;roster=[]
 for theme in ['light','dark']:
  if theme=='dark':assert q.theme(p)=='dark'
  for asset in ['direct','history']:
   for view in ['whole','front','rear','left','right','top','cabinet']+(['card']if asset=='direct'else []):
    name=theme+'-'+asset+'-'+view;choose(q,p,asset,view);center(p,'#doric-model');before,g,rec=frame(q,p,name+'-pre',asset,view,True,grid=True,targets=view=='card');shot=q.shot(p,name,'#doric-model');after,h,post=frame(q,p,name+'-post',asset,view,True,grid=True,targets=view=='card')
    assert camera_equal(rec['replay'],post['replay']) and rec['replay']['support']==post['replay']['support'] and before['raw']==after['raw'] and before['writes']==after['writes'];box=shot['box'];assert [box['x'],box['y'],box['width'],box['height']]==[rec['replay']['rect'][k]for k in ['x','y','w','h']];assert before['dom']['theme']==after['dom']['theme']==theme;pixels=pixel_receipt(q,shot,rec['replay']['support'],theme);q.group('matched-original-source-'+name,before=before,after=after,pre=rec,post=post,image=shot,pixels=pixels);roster.append((theme,asset,view))
 assert len(roster)==30
 for theme in ['dark','light']:
  if theme=='light':assert q.theme(p)=='light'
  choose(q,p,'direct','card')
  for index in range(3):
   name=theme+'-card-'+str(index);prep0=card_scroll_measure(q,p);center(p,'#doric-model');prep1=card_scroll_measure(q,p);cardScroll={'before':prep0,'after':prep1}
   q.save('geometry/'+name+'-center-before-assert.json',cardScroll)
   before,g,rec=frame(q,p,name+'-on-pre','direct','card',True,grid=True,targets=True)
   retained=(q.out/rec['input']).read_bytes();assert SHA(retained)==rec['sha256'];rows=json.loads(retained);assert len(rows)==1;card_scroll_proof(cardScroll,rows[0])
   assert (0 if before['raw']is None else json.loads(before['raw'])['checkpoint']['index'])==index
   on=q.shot(p,name+'-on','#doric-model');after,g,post=frame(q,p,name+'-on-post','direct','card',True,grid=True,targets=True);assert camera_equal(rec['replay'],post['replay'])and before['raw']==after['raw']and before['writes']==after['writes'];artOn=native_art(q,p,name+'-native-on',post)
   q.click(p,'#doric-artwork');center(p,'#doric-model');offBefore,h,off=frame(q,p,name+'-off-pre','direct','card',True,grid=True,targets=True);offShot=q.shot(p,name+'-off','#doric-model');offAfter,h,offPost=frame(q,p,name+'-off-post','direct','card',True,grid=True,targets=True);artOff=native_art(q,p,name+'-native-off',offPost)
   assert camera_equal(rec['replay'],off['replay'])and camera_equal(off['replay'],offPost['replay'])and rec['replay']['illustration']==off['replay']['illustration'];assert all(z['raw']==before['raw']and z['writes']==before['writes']for z in [after,offBefore,offAfter]);assert artOn['native']['raw']==artOff['native']['raw'] and artOn['samples']==artOff['samples'] and artOn['sha256']==artOff['sha256'];assert artOn['native']['visible']is True and artOff['native']['visible']is False and artOn['native']['uuid']==artOff['native']['uuid'] and artOn['native']['textureUUID']==artOff['native']['textureUUID'] and artOn['native']['imageID']==artOff['native']['imageID']
   A=Image.open(q.out/on['viewportPath']).convert('RGB');B=Image.open(q.out/offShot['viewportPath']).convert('RGB');assert before['dom']['theme']==after['dom']['theme']==offBefore['dom']['theme']==offAfter['dom']['theme']==theme;exact_matte(A,on['box'],theme);exact_matte(B,offShot['box'],theme);samples=[]
   for v in rec['replay']['illustration']:
    xy=(math.floor(v['x']),math.floor(v['y']));aRGB=A.getpixel(xy);bRGB=B.getpixel(xy);samples.append({**v,'pixel':list(xy),'on':list(aRGB),'off':list(bRGB),'contrast':max(abs(a-b)for a,b in zip(aRGB,bRGB))})
   assert len(samples)==24 and sum(x['contrast']>=24 for x in samples)>=3
   q.group('native-detached-illustration-'+name,before=before,after=after,pre=rec,post=post,on=on,offBefore=offBefore,offAfter=offAfter,off=off,offPost=offPost,offShot=offShot,artOn=artOn,artOff=artOff,samples=samples,cardScroll=cardScroll)
   q.click(p,'#doric-artwork');q.trusted_action(p,'next')
 q.record('visual-final-card',q.raw(p));q.close(p)

def physical_phase(rows,a,expected,mod,id,hover=None,captures=()):
 physical=[e for e in rows if e['trusted'] is True and e['type'] in ('pointerdown','pointermove','pointerup','pointercancel')]
 assert physical==expected if hover is None else physical==expected or (len(physical)==len(expected)+1 and physical[1:]==expected and physical[0]['type']=='pointermove')
 if physical!=expected:
  h=physical[0];pointer(h,'pointermove',mod,a,id);assert h['primary'] is True and h['buttons']==0 and h['button']==-1 and [h['x'],h['y']]==list(hover)
 # Captures are actual separate observations, never selected as motion.
 seen=[]
 for e in rows:
  if e['trusted'] is True and e['type'] in ('gotpointercapture','lostpointercapture'):
   assert e['type'] in captures and e['type'] not in seen;seen.append(e['type']);pointer(e,e['type'],mod,a,id)
   assert set(e['captureMeta'])=={'eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'} and all(v is True for v in e['captureMeta'].values())
 return physical
def stationary_phase(rows,a,event,point,kind,mask,id,initial=False,captures=(),chord=False):
 pointer(event,kind,'mouse',a,id);assert event['primary'] is True and event['buttons']==mask and [event['x'],event['y']]==list(point)
 if kind in ('pointerdown','pointerup'):assert event['button']==0
 if chord and kind=='pointermove':assert mask in (3,1) and event['button']==2
 physical=physical_phase(rows,a,[event],'mouse',id,hover=point if initial else None,captures=captures)
 if chord:
  # Only this named native right-button press/release chord has no explicit
  # early capture release. Capture metadata is not a selected motion.
  for i,e in enumerate(rows):
   if e['trusted'] is True and e['type']=='gotpointercapture':assert kind=='pointermove' and mask==3 and i<rows.index(event) and e['at']<=event['at']
   if e['trusted'] is True and e['type']=='lostpointercapture':assert kind=='pointerup' and i>rows.index(event) and event['at']<=e['at']
 return physical

def post_terminal_hover(rows,a,event,point,id,terminalRows):
 pointer(event,'pointermove','mouse',a,id);assert event['primary'] is True and event['button']==-1 and event['buttons']==0 and [event['x'],event['y']]==[point[0]+1,point[1]]
 # The immediately preceding real terminal may have ordinary implicit loss
 # observed there or just before the next hover. Do not invent either event.
 prior=[e for e in terminalRows if e['trusted'] is True and e['type']=='lostpointercapture'];assert len(prior)<=1
 physical=physical_phase(rows,a,[event],'mouse',id,captures=() if prior else ('lostpointercapture',))
 for i,e in enumerate(rows):
  if e['trusted'] is True and e['type']=='lostpointercapture':assert i<rows.index(event) and e['at']<=event['at']
 return physical

def pointer_case(q):
 p=q.open(seed=None,touch=True);q.ready(p);cap=p.evaluate('()=>({maxTouchPoints:navigator.maxTouchPoints,dpr:devicePixelRatio})');assert type(cap['maxTouchPoints'])is int and cap['maxTouchPoints']==5 and cap['dpr']==1;q.save('native-software-touch-capability.json',cap);q.add_peer(p);assert q.lease(p)=={'distinct':True,'acquired':False,'name':None};choose(q,p,'direct','card');center(p,'#doric-model');a,g,rec=frame(q,p,'pointer-fixed-original','direct','card',True,targets=True);projectedCenter=next(z for z in rec['replay']['projected']if z['index']==1);x,y=round(projectedCenter['x']),round(projectedCenter['y']);assert projectedCenter['hit']['index']==1;points=[(x,y)];first,fg,fr=frame(q,p,'pointer-picked-native-ray','direct','card',True,points);original=fr['replay']['hits'][0]['hit'];assert original['index']==1 and original['action']=='next' and original['value']is None
 cdp=p.context.new_cdp_session(p)
 def touch(kind,points):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':X,'y':Y,'id':id}for id,X,Y in points]});
 def wait(kind,idx,n=1):p.wait_for_function('([k,i,n])=>window.__doricQA.events.slice(i).filter(e=>e.type===k&&e.trusted).length>=n',arg=[kind,idx,n],timeout=15000)
 def sample(name,fixed=False):return frame(q,p,name,'direct','card',fixed,points)
 def prefix(b,c,expected):rows=event_rows(b,c);actual=[z['type']for z in rows if z['type'] in ['pointerdown','pointermove','pointerup','pointercancel']and z['trusted'] is True];assert actual==expected,(expected,actual);return rows
 def case(name,second=False,pinch=False,aba=False):
  choose(q,p,'direct','card');center(p,'#doric-model');a,g,r=sample(name+'-before',True);n=len(a['events']);raw=a['raw'];touch('touchStart',[(1,x,y)]);wait('pointerdown',n);b,gb,rb=sample(name+'-primary');prefix(a,b,['pointerdown']);pd=next(e for e in event_rows(a,b)if e['type']=='pointerdown');pointer(pd,'pointerdown','touch',b);assert pd['primary'] is True and pd['button']==0 and pd['buttons']==1 and [pd['x'],pd['y']]==[x,y];id=pd['pointerId'];owner=native_state(q,p,id,x,y);assert same_source(rb['replay']['hits'][0]['hit'],original);assert b['raw']==raw and b['writes']==a['writes'] and (owner['url'],owner['timeOrigin'])==(b['url'],b['timeOrigin']) and owner['geometry']['ordinal']==gb['ordinal'];steps=[{'stage':'primary','audit':b,'frame':rb,'owner':owner}];cur=b;cg=gb;cr=rb;sid=None
  if second:
   touch('touchStart',[(1,x,y),(2,x+35,y+25)]);wait('pointerdown',len(cur['events']));c,gc,rc=sample(name+'-secondary');prefix(cur,c,['pointerdown']);ed=next(e for e in event_rows(cur,c)if e['type']=='pointerdown');pointer(ed,'pointerdown','touch',c);assert ed['primary']is False and ed['pointerId']!=id and [ed['x'],ed['y']]==[x+35,y+25];sid=ed['pointerId'];assert c['reads']==cur['reads'] and c['raw']==raw and c['writes']==a['writes'] and projection_equal(rc['replay'],cr['replay']);own=native_state(q,p,id,x,y);assert own['held']==owner['held'] and own['geometry']['ordinal']==gc['ordinal'];steps.append({'stage':'secondary','audit':c,'frame':rc,'event':ed,'owner':own});cur,cg,cr=c,gc,rc
  if pinch:
   touch('touchMove',[(1,x,y),(2,x+37,y+26)]);wait('pointermove',len(cur['events']));p.wait_for_function('z=>window.__doricQA.geometry().ordinal>z',arg=cg['ordinal'],timeout=15000);c,gc,rc=sample(name+'-pinch');prefix(cur,c,['pointermove']);moves=[e for e in event_rows(cur,c)if e['type']=='pointermove'and e['trusted']is True];assert len(moves)==1;pointer(moves[0],'pointermove','touch',c,sid);assert moves[0]['buttons']==1 and [moves[0]['x'],moves[0]['y']]==[x+37,y+26];assert not projection_equal(rc['replay'],r['replay']) and rc['replay']['camera']['zoom']>1 and gc['ordinal']==cg['ordinal']+1 and same_source(rc['replay']['hits'][0]['hit'],original) and c['raw']==raw and c['writes']==a['writes'];own=native_state(q,p,id,x,y);assert own['held']==owner['held'] and own['geometry']['ordinal']==gc['ordinal'];steps.append({'stage':'pinch','audit':c,'frame':rc,'event':moves[0],'owner':own});cur,cg,cr=c,gc,rc
  if aba:
   touch('touchMove',[(1,x,y),(2,x+35,y+25)]);wait('pointermove',len(cur['events']));p.wait_for_function('z=>window.__doricQA.geometry().ordinal>z',arg=cg['ordinal'],timeout=15000);c,gc,rc=sample(name+'-return');prefix(cur,c,['pointermove']);moves=[e for e in event_rows(cur,c)if e['type']=='pointermove'and e['trusted']is True];assert len(moves)==1;pointer(moves[0],'pointermove','touch',c,sid);assert [moves[0]['x'],moves[0]['y']]==[x+35,y+25] and projection_equal(rc['replay'],r['replay']) and gc['ordinal']==cg['ordinal']+1 and same_source(rc['replay']['hits'][0]['hit'],original) and c['raw']==raw and c['writes']==a['writes'];own=native_state(q,p,id,x,y);assert own['held']==owner['held'] and own['geometry']['ordinal']==gc['ordinal'];steps.append({'stage':'restored-projection','audit':c,'frame':rc,'event':moves[0],'owner':own});cur,cg,cr=c,gc,rc
  touch('touchEnd',[]);wait('pointerup',len(cur['events']),2 if second else 1);p.wait_for_function('n=>window.__doricQA.events.slice(n).filter(e=>e.type==="pointerup"&&e.trusted).length>=1',arg=len(cur['events']));p.evaluate('()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();c.port2.close();r()};c.port2.postMessage(null)})');d,gd,rd=sample(name+'-terminal');prefix(cur,d,['pointerup']*(2 if second else 1));ups=[e for e in event_rows(cur,d)if e['type']=='pointerup'and e['trusted']is True];assert len(ups)==(2 if second else 1) and {e['pointerId']for e in ups}==({id,sid}if second else{id});terminal_rows(ups,d,id,sid,x,y);assert all([e['x'],e['y']]==[x+(37 if pinch and not aba else 35),y+(26 if pinch and not aba else 25)]for e in ups if e['pointerId']==sid);primary=next(e for e in ups if e['pointerId']==id);pointer(primary,'pointerup','touch',d,id);assert primary['primary']is True;assert [primary['x'],primary['y']]==[x,y];assert not any(e['type']=='pointercancel'and e['trusted']for e in event_rows(a,d));
  if pinch:assert d['raw']==raw and d['writes']==a['writes'] and d['reads']==cur['reads'] and gd['ordinal']==cg['ordinal']
  else:
   old=[]if raw is None else json.loads(raw)['events'];assert json.loads(d['raw'])['events']==old+[{'action':'next','value':None}] and len(d['writes'])==len(a['writes'])+1
  own=native_state(q,p,id,x,y);assert own['held']==owner['held'] and own['geometry']['ordinal']==gd['ordinal'] and own['capture'] is False;q.record(name,d['raw']);q.group(name,before=a,initial=r,steps=steps,terminal=d,terminalFrame=rd,terminalOwner=own,terminalEvents=ups,source=original)
 for name,b,c,d in [('native-single-touch-original-source',False,False,False),('native-compatible-second-touch-no-projection',True,False,False),('native-pinch-retired-no-write',True,True,False),('native-exact-projection-ABA-retired',True,True,True)]:case(name,b,c,d)
 # Mouse, wheel, Control, capture loss and document touch terminal have their
 # own real native sequences, never synthetic success emulation.
 other_pointer(q,p,cdp,x,y,original,frame)
 for asset in ['direct','history']:
  choose(q,p,asset,'front');center(p,'#doric-model');a,g,r=frame(q,p,'static-'+asset+'-before',asset,'front',True);rect=r['replay']['rect'];pt=(round(rect['x']+rect['w']/2),round(rect['y']+rect['h']/2));a,g,r=frame(q,p,'static-'+asset+'-source',asset,'front',True,[pt]);hit=r['replay']['hits'][0]['hit'];assert hit and hit['action']is None and hit['asset']==asset
  p.mouse.move(*pt);p.mouse.down();p.wait_for_function('n=>window.__doricQA.events.slice(n).some(e=>e.type==="pointerdown"&&e.trusted)',arg=len(a['events']));b=q.audit(p);pd=next(e for e in event_rows(a,b)if e['type']=='pointerdown'and e['trusted']);pointer(pd,'pointerdown','mouse',b);p.mouse.up();p.wait_for_function('n=>window.__doricQA.events.slice(n).some(e=>e.type==="pointerup"&&e.trusted)',arg=len(b['events']));p.wait_for_function('v=>window.__doricQA.dom().values.feature.startsWith(v+" · original ")',arg=hit['name']);c,h,s=frame(q,p,'static-'+asset+'-terminal',asset,'front',True,[pt]);up=next(e for e in event_rows(b,c)if e['type']=='pointerup'and e['trusted']);pointer(up,'pointerup','mouse',c,pd['pointerId']);assert a['raw']==c['raw']and a['writes']==c['writes']and same_source(s['replay']['hits'][0]['hit'],hit);q.record('static-'+asset+'-no-write',c['raw']);q.group('native-original-static-'+asset+'-refusal',before=a,source=r,down=b,downEvent=pd,terminal=c,terminalFrame=s,terminalEvent=up)
 q.close(p)

def other_pointer(q,p,cdp,x,y,original,reader):
 def snap(n,fixed=False,pts=None):return reader(q,p,n,'direct','card',fixed,pts or [(x,y)])
 def wait(k,a,n=1):p.wait_for_function('([k,i,n])=>window.__doricQA.events.slice(i).filter(e=>e.type===k&&e.trusted).length>=n',arg=[k,len(a['events']),n],timeout=15000)
 def at_rest():choose(q,p,'direct','card');center(p,'#doric-model')
 at_rest();a,g,r=snap('mouse-pair-before',True);p.evaluate('()=>{const c=document.getElementById("doric-model");c.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:123,pointerType:"mouse",isPrimary:true,button:0,buttons:1}));c.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:123,pointerType:"mouse",isPrimary:true,button:0,buttons:0}))}');untrusted,h,s=snap('mouse-untrusted-unknown');assert untrusted['raw']==a['raw'] and untrusted['writes']==a['writes'] and untrusted['reads']==a['reads'] and camera_equal(r['replay'],s['replay']);assert [e['pointerId']for e in event_rows(a,untrusted)if e['trusted']is False and e['type']in ['pointerdown','pointerup']]==[123,123];unknownBefore=a;unknownInitial=r;unknownFrame=s
 for button,code in [('right',2),('middle',1)]:
  old=q.audit(p);p.mouse.move(x,y);p.mouse.down(button=button);wait('pointerdown',old);p.mouse.up(button=button);wait('pointerup',old);after=q.audit(p);events=[e for e in event_rows(old,after)if e['trusted']is True and e['type']in ['pointerdown','pointerup']];assert len(events)==2 and [e['button']for e in events]==[code,code];pointer(events[0],'pointerdown','mouse',after);pointer(events[1],'pointerup','mouse',after,events[0]['pointerId']);assert events[0]['primary']is events[1]['primary']is True and events[0]['buttons']==(2 if code==2 else 4) and events[1]['buttons']==0;assert after['raw']==old['raw'] and after['writes']==old['writes'];q.group('native-'+button+'-source-refusal',before=old,after=after,events=events)
 a,g,r=snap('mouse-pair-actual-before',True);p.mouse.move(x,y);p.mouse.down();wait('pointerdown',a);b,h,s=snap('mouse-pair-actual-down');down=next(e for e in event_rows(a,b)if e['type']=='pointerdown'and e['trusted']);pointer(down,'pointerdown','mouse',b);mid=down['pointerId'];assert down['button']==0 and down['buttons']==1 and down['primary']is True and same_source(s['replay']['hits'][0]['hit'],original);probe=native_state(q,p,mid,x,y)
 p.evaluate('([id,x,y])=>{document.dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerId:id,pointerType:"mouse",isPrimary:true,clientX:x+80,clientY:y,buttons:1}));document.dispatchEvent(new PointerEvent("pointerup",{bubbles:true,pointerId:id,pointerType:"mouse",isPrimary:true,clientX:x,clientY:y,button:0,buttons:0}))}',[mid,x,y]);c,j,t=snap('mouse-direct-doc-untrusted');assert c['raw']==b['raw']and c['writes']==b['writes']and c['reads']==b['reads']and camera_equal(s['replay'],t['replay']);assert [e['type']for e in event_rows(b,c)if e['trusted']is False and e['target']=='Document']==['pointermove','pointerup'];p.mouse.up();wait('pointerup',c);d,k,u=snap('mouse-pair-real-up');up=next(e for e in event_rows(c,d)if e['type']=='pointerup'and e['trusted']);pointer(up,'pointerup','mouse',d,mid);assert up['button']==up['buttons']==0 and up['primary']is True and [up['x'],up['y']]==[x,y];old=[]if a['raw'] is None else json.loads(a['raw'])['events'];assert json.loads(d['raw'])['events']==old+[{'action':'next','value':None}]and len(d['writes'])==len(a['writes'])+1;q.record('mouse-native-source-selection',d['raw']);q.group('native-mouse-pair-and-synthetic-owner-inert',before=a,initial=r,unknownBefore=unknownBefore,unknownInitial=unknownInitial,unknown=untrusted,unknownFrame=unknownFrame,down=b,downFrame=s,downEvent=down,owner=probe,synthetic=c,syntheticFrame=t,terminal=d,terminalFrame=u,terminalEvent=up,source=original)
 at_rest();a,g,r=snap('native-mouse-before',True);p.mouse.move(x,y);p.mouse.down();wait('pointerdown',a);b,h,s=snap('native-mouse-down');e=next(e for e in event_rows(a,b)if e['trusted']is True and e['type']=='pointerdown');pointer(e,'pointerdown','mouse',b);assert e['primary']is True and e['button']==0 and e['buttons']==1 and [e['x'],e['y']]==[x,y];id=e['pointerId'];assert same_source(s['replay']['hits'][0]['hit'],original);probe=native_state(q,p,id,x,y)
 # Distinct real bounded motion while held allows native got capture to be observed.
 p.mouse.move(x+1,y);wait('gotpointercapture',a);c,j,t=snap('native-mouse-got',pts=[(x+1,y)]);got=next(e for e in event_rows(b,c)if e['type']=='gotpointercapture'and e['trusted']);pointer(got,'gotpointercapture','mouse',c,id);assert all(v is True for v in got['captureMeta'].values());assert not any(e['type']=='pointerup'and e['trusted'] for e in event_rows(b,c));held=native_state(q,p,id,x+1,y);assert held['capture'] is True and held['held']==probe['held'];assert same_source(t['replay']['hits'][0]['hit'],original)
 # Real release of actual current native capture, then real movement and loss.
 release=p.evaluate('id=>{const c=document.getElementById("doric-model");const before=c.hasPointerCapture(id);if(before)c.releasePointerCapture(id);return {before,after:c.hasPointerCapture(id),id,at:performance.now()}}',id);assert release['id']==id and release['before']is True and release['after']is False and number(release['at'])
 p.mouse.move(x+2,y);wait('lostpointercapture',c);d,k,u=snap('native-mouse-lost',pts=[(x+2,y)]);lost=next(e for e in event_rows(c,d)if e['type']=='lostpointercapture'and e['trusted']);pointer(lost,'lostpointercapture','mouse',d,id);assert all(v is True for v in lost['captureMeta'].values());assert got['at']<=c['observedTime']<=release['at']<=lost['at'];assert not any(e['type']=='pointerup'and e['trusted']for e in event_rows(c,d));assert same_source(u['replay']['hits'][0]['hit'],original);after=native_state(q,p,id,x+2,y);assert after['capture'] is False and after['held']==held['held']
 p.mouse.up();wait('pointerup',d);f,l,v=snap('native-mouse-terminal',pts=[(x+2,y)]);up=next(e for e in event_rows(d,f)if e['type']=='pointerup'and e['trusted']);pointer(up,'pointerup','mouse',f,id);assert up['button']==up['buttons']==0 and lost['at']<=up['at'] and f['raw']==a['raw'] and f['writes']==a['writes'];q.record('mouse-lost-no-write',f['raw']);q.group('native-got-release-lost-before-up',before=a,down=b,downFrame=s,downEvent=next(z for z in event_rows(a,b)if z['type']=='pointerdown'and z['trusted']),got=c,gotFrame=t,gotEvent=got,leaseBefore=probe,leaseHeld=held,release=release,lost=d,lostFrame=u,lostEvent=lost,leaseAfter=after,terminal=f,terminalFrame=v,up=up,source=original)
 # Real native mixed held mask ABA at explicitly unchanged original source.
 at_rest();a,g,r=snap('native-chord-before',True);cdp.send('Input.dispatchMouseEvent',{'type':'mouseMoved','x':x,'y':y,'button':'none','buttons':0});cdp.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':x,'y':y,'button':'left','buttons':1,'clickCount':1});wait('pointerdown',a);b,h,s=snap('native-chord-primary');pd=next(e for e in event_rows(a,b)if e['trusted']and e['type']=='pointerdown');pointer(pd,'pointerdown','mouse',b);mid=pd['pointerId'];assert pd['button']==0 and pd['buttons']==1 and pd['primary']is True and same_source(s['replay']['hits'][0]['hit'],original);owner=native_state(q,p,mid,x,y)
 cdp.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':x,'y':y,'button':'right','buttons':3,'clickCount':1});p.wait_for_function('n=>window.__doricQA.events.slice(n).some(e=>e.type==="pointermove"&&e.trusted&&e.buttons===3)',arg=len(b['events']));c,j,t=snap('native-chord-three');three=[e for e in event_rows(b,c)if e['trusted']and e['type']=='pointermove'and e['buttons']==3];assert len(three)==1;pointer(three[0],'pointermove','mouse',c,mid);assert three[0]['primary']is True and [three[0]['x'],three[0]['y']]==[x,y]
 cdp.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':x,'y':y,'button':'right','buttons':1,'clickCount':1});p.wait_for_function('n=>window.__doricQA.events.slice(n).some(e=>e.type==="pointermove"&&e.trusted&&e.buttons===1)',arg=len(c['events']));d,l,u=snap('native-chord-one');one=[e for e in event_rows(c,d)if e['trusted']and e['type']=='pointermove'and e['buttons']==1];assert len(one)==1;pointer(one[0],'pointermove','mouse',d,mid);assert one[0]['primary']is True and [one[0]['x'],one[0]['y']]==[x,y]
 cdp.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':x,'y':y,'button':'left','buttons':0,'clickCount':1});wait('pointerup',d);f,m,v=snap('native-chord-terminal');up=[e for e in event_rows(d,f)if e['trusted']and e['type']=='pointerup'];assert len(up)==1;pointer(up[0],'pointerup','mouse',f,mid);assert up[0]['primary']is True and up[0]['button']==up[0]['buttons']==0 and [up[0]['x'],up[0]['y']]==[x,y]
 receipt={'before':a,'initial':r,'primary':b,'primaryFrame':s,'primaryEvent':pd,'owner':owner,'three':c,'threeFrame':t,'threeEvent':three[0],'one':d,'oneFrame':u,'oneEvent':one[0],'terminal':f,'terminalFrame':v,'terminalEvent':up[0],'source':original};q.save('native-chord-evidence-before-assert.json',receipt)
 for prev,curr,event,kind,mask,initial,allowed in [(a,b,pd,'pointerdown',1,True,()),(b,c,three[0],'pointermove',3,False,('gotpointercapture',)),(c,d,one[0],'pointermove',1,False,()),(d,f,up[0],'pointerup',0,False,('lostpointercapture',))]:stationary_phase(event_rows(prev,curr),curr,event,(x,y),kind,mask,mid,initial,allowed,chord=True)
 assert all(z['raw']==a['raw']and z['writes']==a['writes'] for z in [b,c,d,f])and b['reads']==c['reads']==d['reads']==f['reads'] and b['draws']==c['draws']==d['draws']==f['draws'];assert all(camera_equal(r['replay'],z['replay'])and same_source(z['replay']['hits'][0]['hit'],original)for z in [s,t,u,v]);q.record('native-mixed-mask-ABA-no-write',f['raw']);q.group('native-mixed-mask-ABA-retired',**receipt)
 p.mouse.move(x+1,y);p.wait_for_function('n=>window.__doricQA.events.slice(n).some(e=>e.type==="pointermove"&&e.trusted&&e.buttons===0)',arg=len(f['events']));hover=q.audit(p);row=next(e for e in event_rows(f,hover)if e['trusted']and e['type']=='pointermove'and e['buttons']==0);post_terminal_hover(event_rows(f,hover),hover,row,(x,y),mid,event_rows(d,f));assert hover['raw']==f['raw']and hover['writes']==f['writes']and hover['reads']==f['reads']and hover['draws']==f['draws'];q.group('native-unheld-post-terminal-inert',before=f,after=hover,event=row,scope='Actual native buttons0 hover after observed terminal; no claim about unobserved still-tracked vendor pointer')
 # Untrusted wheel and Control are explicit negatives, followed by genuine native keys/wheel.
 at_rest();a,g,r=snap('native-wheel-before',True);p.evaluate('()=>{const c=document.getElementById("doric-model");c.dispatchEvent(new WheelEvent("wheel",{deltaY:-100,bubbles:true,cancelable:true}));document.dispatchEvent(new KeyboardEvent("keydown",{key:"Control",bubbles:true}));document.dispatchEvent(new KeyboardEvent("keyup",{key:"Control",bubbles:true}))}');b,h,s=snap('synthetic-wheel-control');assert camera_equal(r['replay'],s['replay']) and b['raw']==a['raw'] and b['writes']==a['writes'] and b['reads']==a['reads'];assert [e['type']for e in event_rows(a,b)if e['trusted']is False and e['type']in ['wheel','keydown','keyup']]==['wheel','keydown','keyup'];p.mouse.move(x,y);p.keyboard.down('Control');wait('keydown',b);p.mouse.wheel(0,-100);wait('wheel',b);p.wait_for_function('z=>window.__doricQA.geometry().ordinal>z',arg=h['ordinal'],timeout=15000);p.keyboard.up('Control');wait('keyup',b);c,j,t=snap('genuine-control-wheel');events=[e for e in event_rows(b,c)if e['trusted']is True and e['type']in ['keydown','wheel','keyup']];keywheel(events,c);assert [e['type']for e in events]==['keydown','wheel','keyup'] and events[0]['key']==events[2]['key']=='Control' and events[1]['target']=='doric-model' and events[1]['targetIsCurrentCanvas'] is True and events[1]['ctrlKey'] is True and events[1]['deltaY']==-100 and all(number(e['at'])and e['currentWindow']is True and e['nativeLost']is False and (e['url'],e['timeOrigin'])==(c['url'],c['timeOrigin'])for e in events) and not projection_equal(r['replay'],t['replay']);assert c['raw']==a['raw'] and c['writes']==a['writes'];q.record('native-wheel-no-write',c['raw']);q.group('genuine-wheel-Control-and-untrusted-refusal',before=a,initial=r,synthetic=b,syntheticFrame=s,after=c,final=t,events=events)
 # Real touch outside canvas after explicit actual captured release; retain exact
 # native terminal target, including true Document when Chrome actually reports it.
 at_rest();a,g,r=snap('outside-touch-before',True);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':9}]});wait('pointerdown',a);b,h,s=snap('outside-touch-down');down=next(e for e in event_rows(a,b)if e['trusted']and e['type']=='pointerdown');pointer(down,'pointerdown','touch',b);tid=down['pointerId'];probe=native_state(q,p,tid,x,y)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+1,'y':y,'id':9}]});wait('gotpointercapture',a);c,j,t=snap('outside-touch-got',pts=[(x+1,y)]);ge=next(e for e in event_rows(b,c)if e['type']=='gotpointercapture'and e['trusted']);pointer(ge,'gotpointercapture','touch',c,tid);assert all(v is True for v in ge['captureMeta'].values());lp=native_state(q,p,tid,x+1,y);assert lp['capture'] is True and lp['held']==probe['held']
 release=p.evaluate('id=>{const c=document.getElementById("doric-model"),before=c.hasPointerCapture(id);if(before)c.releasePointerCapture(id);return {id,before,after:c.hasPointerCapture(id),at:performance.now()}}',tid);assert release['before'] is True and release['after'] is False
 # Real outside coordinate beyond viewport border is not an injected event or fake Document target.
 outside=(-8,y)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':outside[0],'y':outside[1],'id':9}]})
 wait('lostpointercapture',c);d=q.audit(p)
 rowsLost=event_rows(c,d)
 lostRows=[e for e in rowsLost if e['type']=='lostpointercapture'and e['trusted'] is True]
 moveRows=[e for e in rowsLost if e['type']=='pointermove'and e['trusted'] is True]
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 wait('pointerup',d)
 finalLease=p.evaluate("""async key=>{const l=await navigator.locks.query();return {url:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),held:l.held.filter(z=>z.name===key),pending:l.pending.filter(z=>z.name===key)}}""",KEY)
 f=q.audit(p);rowsTerminal=event_rows(d,f)
 upRows=[e for e in rowsTerminal if e['type']=='pointerup'and e['trusted'] is True]
 q.save('native-outside-evidence-before-assert.json',{'before':a,'source':r,'down':b,'downFrame':s,'downEvent':down,'got':c,'gotFrame':t,'gotEvent':ge,'leaseBefore':probe,'leaseHeld':lp,'release':release,'lost':d,'lostRows':lostRows,'outsideMoveRows':moveRows,'terminal':f,'terminalRows':upRows,'outside':list(outside),'terminalLease':finalLease})
 assert len(lostRows)==len(moveRows)==len(upRows)==1
 le=lostRows[0];move=moveRows[0];up=upRows[0]
 pointer(le,'lostpointercapture','touch',d,tid);assert all(v is True for v in le['captureMeta'].values())
 pointer(move,'pointermove','touch',d,tid,canvas=False);pointer(up,'pointerup','touch',f,tid,canvas=False)
 assert move['primary'] is up['primary'] is True and move['button']==-1 and move['buttons']==1 and up['button']==up['buttons']==0
 assert [move['x'],move['y']]==[up['x'],up['y']]==list(outside)==[-8,y]
 assert ge['at']<=c['observedTime']<=release['at']<=le['at']<=move['at']<=up['at'] and rowsLost.index(le)<rowsLost.index(move)
 assert release['id']==tid and release['before'] is True and release['after'] is False and number(release['at'])
 assert [down['x'],down['y']]==[x,y] and down['primary'] is True and down['button']==0 and down['buttons']==1
 assert same_source(r['replay']['hits'][0]['hit'],original) and same_source(s['replay']['hits'][0]['hit'],original) and same_source(t['replay']['hits'][0]['hit'],original)
 physical_phase(event_rows(a,b),b,[down],'touch',tid)
 rowsGot=event_rows(b,c);gotMoves=[e for e in rowsGot if e['trusted'] is True and e['type']=='pointermove']
 assert len(gotMoves)==1;pointer(gotMoves[0],'pointermove','touch',c,tid);assert gotMoves[0]['primary'] is True and gotMoves[0]['buttons']==1 and [gotMoves[0]['x'],gotMoves[0]['y']]==[x+1,y]
 physical_phase(rowsGot,c,gotMoves,'touch',tid,captures=('gotpointercapture',))
 assert rowsGot.index(ge)<rowsGot.index(gotMoves[0])
 physical_phase(rowsLost,d,[move],'touch',tid,captures=('lostpointercapture',))
 physical_phase(rowsTerminal,f,[up],'touch',tid)
 assert all(z['raw']==a['raw'] and z['writes']==a['writes'] and z['dom']['authority']=='true' and z['dom']['graphics']=='true' for z in (a,b,c,d,f))
 assert probe['held']==lp['held']==finalLease['held'] and not (probe['pending'] or lp['pending'] or finalLease['pending']) and lp['capture'] is True
 assert (finalLease['url'],finalLease['timeOrigin'])==(f['url'],f['timeOrigin']) and number(finalLease['at']) and up['outsideMeta']['delivery']['at']<=finalLease['at']<=f['observedTime']
 q.record('native-document-terminal-no-write',f['raw'])
 q.group('native-touch-canvas-leave-document-terminal',before=a,source=r,down=b,downFrame=s,downEvent=down,got=c,gotFrame=t,gotEvent=ge,leaseBefore=probe,leaseHeld=lp,release=release,lost=d,lostEvent=le,outsideMove=move,terminal=f,terminalEvent=up,outside=list(outside),terminalLease=finalLease)

from qa_narrow import narrow_case
