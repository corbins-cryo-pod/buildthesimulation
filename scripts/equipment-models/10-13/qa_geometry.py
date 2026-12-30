"""Native ordinary viewport, passive admitted source geometry and real pointer QA."""
import collections,hashlib,json,math,pathlib,subprocess,time
from PIL import Image
from playwright.sync_api import expect
SHA=lambda b:hashlib.sha256(b).hexdigest()
ROOT=pathlib.Path(__file__).resolve().parents[3]
def native_clock(v):return type(v)in(int,float)and math.isfinite(v)and v>=0
def native_count(v):return type(v)is int and 0<=v<=9007199254740991
def same_retained_draw(a,b):
 keys=['ordinal','drawBefore','drawAfter','currentDraws','startedAt','endedAt','lastDraw','nativeMatte'];assert json.dumps([a[k]for k in keys],sort_keys=True)==json.dumps([b[k]for k in keys],sort_keys=True)
def frame_clock(g,a=None):
 assert all(native_count(g[k])for k in ['drawBefore','drawAfter','currentDraws','ordinal'])
 assert 0<g['ordinal']<=g['drawAfter'] and g['drawBefore']<g['drawAfter']==g['currentDraws']
 clock=[g['startedAt'],g['endedAt'],g['at']];assert all(native_clock(v)for v in clock) and clock==sorted(clock)
 if a is not None:assert native_count(a['draws']) and a['draws']==g['currentDraws'] and native_clock(a['timeOrigin'])
def frame(q,p,label,asset,points=(),field=None,plan=None,visual=False):
 a=q.audit(p);geo=p.evaluate('()=>window.__ncQA.geometry()')
 return retain_frame(q,label,asset,a,geo,points,field,plan,visual)
def retain_frame(q,label,asset,a,geo,points=(),field=None,plan=None,visual=False):
 # Retain and independently prove the existing observed sample, including post
 # screenshot; no additional product read, native geometry sample or draw.
 state=json.loads(a['raw'])['checkpoint'] if a['raw'] is not None else {'bank':0,'channel':7,'yShiftUm':0}
 z={'geometry':geo,'asset':asset,'points':list(points),'field':field,'planSite':plan,'context':{'view':a['dom']['view'],'site':state['bank']*384+state['channel'],'shift':state['yShiftUm'],'fixed':field is not None,'visual':visual}}
 path=q.out/'geometry'/f'{label}.json';path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(z,ensure_ascii=True,separators=(',',':'))+'\n')
 q.save('geometry/'+label+'-audit.json',a)
 assert 'error'not in geo,(label,geo);assert a['dom']['asset']==asset and a['dom']['graphics']=='true' and a['dom']['authority']=='true';frame_clock(geo,a)
 # Independent actual native matrix/mesh/instance identity and entire scene nearest.
 cmd=['node',str(pathlib.Path(__file__).with_name('qa-geometry-check.mjs')),str(path)]
 proc=subprocess.run(cmd,cwd=ROOT,capture_output=True,text=True,timeout=60)
 q.save('geometry/'+label+'-offline.log.json',{'exit':proc.returncode,'stderr':proc.stderr,'stdout':proc.stdout});assert not proc.returncode,proc.stderr
 proof=json.loads(proc.stdout);q.save('geometry/'+label+'-proof.json',proof)
 assert geo['currentDraws']==a['draws']
 return {'path':str(path.relative_to(q.out)),'sha256':SHA(path.read_bytes()),'proof':proof,'audit':a}
def scroll_model(p):p.locator('#nc-model').scroll_into_view_if_needed()
def crop_view(q,p,label,rect):
 # One ordinary viewport, no locator/full-page screenshot/reflow/alignment.
 x,y,w,h=(rect[k]for k in ['x','y','w','h']);v=p.evaluate('()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio})');assert v['dpr']==1
 box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+h));assert 0<=box[0]<box[2]<=v['width'] and 0<=box[1]<box[3]<=v['height'],(box,v)
 shot=q.shot(p,label);im=Image.open(q.out/shot['path']).convert('RGB');assert im.size==(v['width'],v['height'])
 out=q.out/'images'/(label+'-crop.png');im.crop(box).save(out);b=out.read_bytes();crop=Image.open(out)
 return {'view':shot,'crop':{'path':str(out.relative_to(q.out)),'sha256':SHA(b),'size':list(crop.size)},'box':list(box),'viewport':v}
def visual_case(q):
 p=q.open(seed=None,size=(1440,1000));a=q.ready(p);baseline=a['raw']
 expected=[('shank','whole',.0135),('shank','side',.0135),('shank','site',.00014),('shank','tip',.00062),('assembly','whole',.092),('assembly','side',.092),('assembly','site',.00014),('history','whole',.42)]
 backdrops={}
 for mode in ['light','dark']:
  if mode=='dark':assert q.theme(p)=='dark'
  for asset,view,f in expected:
   q.click(p,f'[data-nc-asset="{asset}"]');q.click(p,f'[data-nc-view="{view}"]');p.wait_for_function('([a,v])=>{const d=window.__ncQA.dom();return d.asset===a&&d.view===v}',arg=[asset,view])
   scroll_model(p);name=f'{mode}-{asset}-{view}';d=q.audit(p)['dom']['canvas']['rect'];points=[[math.floor(d['x']+d['w']*x),math.floor(d['y']+d['h']*y)]for x in [.3,.5,.7]for y in [.3,.5,.7]]if asset=='history'else []
   before=frame(q,p,name,asset,points=points,field=f,plan=7 if view=='site' else None,visual=True)
   rect=before['proof']['canvas']['rect'];center=[rect['x']+rect['w']/2,rect['y']+rect['h']/2];owner=p.evaluate('([x,y])=>document.elementFromPoint(x,y)===document.getElementById("nc-model")',center)
   shot=crop_view(q,p,name,rect);after=q.audit(p);nativeAfter=p.evaluate('()=>window.__ncQA.geometry()');q.save('geometry/'+name+'-post.json',nativeAfter)
   im=Image.open(q.out/shot['crop']['path']).convert('RGB');pixels=collections.Counter(im.getdata());bg,num=pixels.most_common(1)[0];ink=sum(count for rgb,count in pixels.items()if max(abs(x-y)for x,y in zip(rgb,bg))>=24)
   spatial=spatial_pixels(im,shot['box'],before['proof'],bg)
   data={'image':shot,'spatial':spatial,'geometry':before,'after':after,'postNative':'geometry/'+name+'-post.json','owner':owner,'background':list(bg),'backgroundCount':num,'sourceInk24':ink,'uniqueColors':len(pixels),'mode':mode,'asset':asset,'view':view,'field':f};q.save('visual-'+name+'.json',data)
   assert owner and after['raw']==baseline==before['audit']['raw'] and after['writes']==before['audit']['writes']==[] and after['dom']['theme']==mode
   nativeBefore=json.loads((q.out/before['path']).read_text())['geometry']
   post=retain_frame(q,name+'-post-full',asset,after,nativeAfter,points,field=f,plan=7 if view=='site' else None,visual=True)
   data['postFrame']=post;q.save('visual-'+name+'.json',data)
   data['postCustody']=latest_visual_frame(nativeBefore,nativeAfter,before,post,after)
   data['nativeMatte']={'before':native_matte(nativeBefore,mode,bg),'after':native_matte(nativeAfter,mode,bg)};q.save('visual-'+name+'.json',data)
   assert len(pixels)>2 and ink>=8 and len(spatial)>=8
   if view=='site':
    z=before['proof']['rays'];assert len(z)==5 and all(r['nearest'] and r['nearest']['siteId']==7 and r['nearest']['sourceUUID']==before['proof']['planned']['sourceUUID']for r in z)
   if asset=='history':
    assert 'no selectable site IDs'in after['dom']['values']['source']
    ray=next(v for v in before['proof']['rays']if v['nearest']);assert ray['nearest']['siteId']is None
    x,y=ray['point'];assert p.evaluate('([x,y])=>document.elementFromPoint(x,y)===document.getElementById("nc-model")',[x,y]);n=len(after['events'])
    p.mouse.move(x,y);p.mouse.down();d=pointer_event(p,n,'pointerdown');p.mouse.up();u=pointer_event(p,n,'pointerup',d['pointerId']);end=q.audit(p);assert [d['x'],d['y']]==ray['point'] and end['raw']==baseline and end['writes']==[];data['historyStatic']={'ray':ray,'down':d,'up':u,'after':end}
   if asset=='shank'and view=='whole':
    css=p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim()");corners=[list(im.getpixel((int(im.width*x),int(im.height*y))))for x in [.03,.97]for y in [.03,.97]];backdrops[mode]={'css':css,'corners':corners};data['backdrop']=backdrops[mode]
   q.group('actual-fixed-'+name,**data)
 assert backdrops['light']['css']!=backdrops['dark']['css'] and max(sum(x)-sum(y)for x,y in zip(backdrops['light']['corners'],backdrops['dark']['corners']))>=60
 q.record('visual-no-write',baseline);q.close(p)
def latest_visual_frame(pre,post,before,latest,after):
 # Both full independent source/camera proofs are required. Only the latest
 # actually retained frame is admissible; no inferred coincident render.
 frame_clock(pre,before['audit']);frame_clock(post,after)
 assert json.dumps(latest['audit'],sort_keys=True)==json.dumps(after,sort_keys=True) and after['dom']['graphics']==after['dom']['authority']=='true'
 assert (before['audit']['page'],before['audit']['document'],before['audit']['url'],before['audit']['timeOrigin'])==(after['page'],after['document'],after['url'],after['timeOrigin'])
 assert post['data']==pre['data'] and post['data']['camera']==before['proof']['camera'] and post['data']['canvas']['rect']==before['proof']['canvas']['rect']
 for f,r in [(pre,before),(post,latest)]:
  a=r['audit']['dom'];c=a['canvas'];v=f['data']['canvas'];p0=r['proof'];assert a['asset']==p0['asset'] and a['view']==p0['context']['view'] and a['graphics']==a['authority']=='true'
  assert c['hidden']is False and c['aria']is None and c['ready']=='true' and c['display']=='block' and c['visibility']=='visible' and v['owner']is v['connected']is True
  assert c['rect']==v['rect'] and c['bitmap']==v['bitmap'] and all(native_count(x)and x>0 for x in c['bitmap'])
 assert before['audit']['dom']['phase']==after['dom']['phase'] and before['audit']['dom']['theme']==after['dom']['theme']
 for frame in (pre,post):
  for k in ['sceneUUID','owner','anchor','groups','history','ring','objects','camera']:assert frame['lastDraw'][k]==frame['data'][k]
 assert native_count(before['proof']['ordinal']) and native_count(latest['proof']['ordinal']) and before['proof']['ordinal']==pre['ordinal'] and latest['proof']['ordinal']==post['ordinal']
 assert {k:v for k,v in before['proof'].items()if k!='ordinal'}=={k:v for k,v in latest['proof'].items()if k!='ordinal'}
 assert pre['at']<=post['at']
 if post['ordinal']==pre['ordinal']:
  same_retained_draw(pre,post)
  kind='same retained actual admitted draw'
 else:
  assert post['ordinal']==pre['ordinal']+1 and post['drawBefore']==pre['drawAfter'] and pre['at']<=post['startedAt']
  kind='one contiguous subsequently retained actual admitted draw'
 return {'kind':kind,'beforeOrdinal':pre['ordinal'],'postOrdinal':post['ordinal'],'beforeDrawAfter':pre['drawAfter'],'postDrawBefore':post['drawBefore'],'postDrawAfter':post['drawAfter'],'outerAfterDraws':after['draws']}
def native_matte(g,mode,bg):
 # Read inside the first actual GL draw, not renderer clear color after the
 # station/shared finally restores its prior value. RGB8 quantization is
 # compared to the actual native image and exact original/approved matte.
 m=g['nativeMatte'];rgba=m['rgba'];expected=[26,25,23] if mode=='dark' else [232,223,206]
 assert g['contextSame'] is True and g['nativeLost'] is False and m['sameContext'] is True and m['method'] in ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']
 frame_clock(g);assert native_count(m['drawOrdinal']) and m['drawOrdinal']==g['drawBefore']+1<=g['drawAfter'];clock=[g['startedAt'],m['at'],g['endedAt'],g['at']];assert all(native_clock(v)for v in clock) and clock==sorted(clock)
 assert len(rgba)==4 and all(type(v)in(int,float)and math.isfinite(v)and 0<=v<=1 for v in rgba) and rgba[3]==1 and [math.floor(v*255+.5)for v in rgba[:3]]==expected==list(bg)
 return m
def spatial_pixels(im,box,proof,bg):
 # Separately require actual visible source contrast at the independently cast
 # real source pixel-centred rays. No global image speck/texture OCR claim.
 assert proof['visual'] is not None;used=[]
 for r in proof['visual']['rays']:
  hit=r['nearest'];x,y=r['point'];ix,iy=math.floor(x)-box[0],math.floor(y)-box[1]
  if not hit or proof['context']['view']=='site'and hit['siteId']!=proof['context']['site']:continue
  assert 0<=ix<im.width and 0<=iy<im.height
  px=im.getpixel((ix,iy))
  if max(abs(a-b)for a,b in zip(px,bg))>=24:used.append({'point':[x,y],'nearest':hit,'pixel':list(px)})
 assert len({tuple(x['point'])for x in used})==len(used)
 return used
def healthy_pointer_receipt(e):
 assert e['id']==e['target']=='nc-model' and e['targetTag']=='CANVAS' and e['targetIsCurrentCanvas']is e['targetIsCanvas']is e['ownerDocument']is e['currentWindow']is e['trusted']is True and e['nativeLost']is False and type(e['pointerId'])is int and native_clock(e['at']) and native_clock(e['timeOrigin'])
 return e
def pointer_event(p,start,kind,ident=None,timeout=30000):
 args=[start,kind,ident]
 p.wait_for_function('([n,k,id])=>window.__ncQA.events.slice(n).some(e=>e.type===k&&e.trusted===true&&e.id==="nc-model"&&(id===null||e.pointerId===id))',arg=args,timeout=timeout)
 return healthy_pointer_receipt(p.evaluate('([n,k,id])=>window.__ncQA.events.slice(n).find(e=>e.type===k&&e.trusted===true&&e.id==="nc-model"&&(id===null||e.pointerId===id))',args))
def movement_event(p,start,ident,point,at):
 args=[start,ident,point,at]
 cond='([n,id,xy,at])=>window.__ncQA.events.slice(n).find(e=>e.type==="pointermove"&&e.trusted===true&&e.id==="nc-model"&&e.pointerId===id&&e.x===xy[0]&&e.y===xy[1]&&e.at>=at)'
 p.wait_for_function(cond,arg=args,timeout=30000);return healthy_pointer_receipt(p.evaluate(cond,args))
def probe(q,p,label,ident,point,asset='shank',expectedSite=7):
 # Actual no-draw lock/current ownership/probe, then independent source ray.
 p0=p.evaluate('async v=>window.__ncQA.captureProbe(v)',{'id':ident,'x':point[0],'y':point[1]})
 geometry=frame(q,p,label,asset,[point]);a=q.audit(p);current=json.loads((q.out/geometry['path']).read_text())['geometry'];previous=p0['geometry'];q.save('geometry/'+label+'-native-probe.json',previous);probePath=q.out/'geometry'/(label+'-native-probe.json');assert previous['ordinal']==current['ordinal'] and previous['data']==current['data'] and previous['currentDraws']==current['currentDraws'];data={'probe':{k:v for k,v in p0.items()if k!='geometry'},'geometry':geometry,'nativeProbe':{'path':str(probePath.relative_to(q.out)),'sha256':SHA(probePath.read_bytes())},'audit':a};q.save('pointer-'+label+'.json',data)
 assert p0['sameCanvas']is True and p0['pointOwned']is True and p0['ownerDocument']is True and p0['connected']is True and p0['nativeLost']is False and p0['canvasCount']==1 and len(p0['held'])==1 and not p0['pending']
 assert p0['held'][0]['name']=='bts.equipment.10-13.passive-custody.v1' and p0['held'][0]['mode']=='exclusive' and isinstance(p0['held'][0]['clientId'],str) and p0['held'][0]['clientId']
 assert p0['url']==a['url'] and p0['timeOrigin']==a['timeOrigin'] and native_clock(p0['at']) and native_clock(p0['timeOrigin']);frame_clock(previous,a);frame_clock(current,a);same_retained_draw(previous,current)
 ray=geometry['proof']['rays'][0]['nearest'];assert ray and ray['siteId']==expectedSite
 return data
def pointer_case(q):
 p=q.open(seed=None);q.ready(p);scroll_model(p)
 plan=frame(q,p,'pointer-plan','shank',field=.00014,plan=7);rows=plan['proof']['rays'];assert len(rows)==5 and all(x['nearest'] and x['nearest']['siteId']==7 for x in rows)
 x,y=plan['proof']['planned']['centre'];owner=probe(q,p,'pointer-before',None,[x,y]);start=len(owner['audit']['events'])
 # Genuine click on exact current original source site; no synthetic site selector.
 p.mouse.move(x,y);p.mouse.down();down=pointer_event(p,start,'pointerdown');ident=down['pointerId'];assert down['primary']is True and down['pointerType']=='mouse' and down['button']==0 and down['buttons']==1
 held=probe(q,p,'pointer-positive-held',ident,[x,y])
 syntheticBefore=q.audit(p);p.evaluate('''id=>{const c=document.getElementById('nc-model');for(const node of [c,document])for(const t of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])for(const [i,mod]of [[id,'mouse'],[id,'pen'],[123,'touch']])node.dispatchEvent(new PointerEvent(t,{pointerId:i,pointerType:mod,isPrimary:true,button:0,buttons:1,bubbles:true}))}''',ident)
 syntheticAfter=q.audit(p);assert all(syntheticAfter[k]==syntheticBefore[k]for k in ['raw','reads','draws','writes'])
 p.mouse.up();up=pointer_event(p,start,'pointerup',ident)
 p.wait_for_function('()=>{const r=window.__ncQA.raw();return r!==null&&JSON.parse(r).events.at(-1)?.action==="site"}')
 a=q.audit(p);assert json.loads(a['raw'])['events']==[{'action':'site','value':7}] and len(a['writes'])==1 and up['pointerType']=='mouse' and up['primary']is True and up['button']==0 and up['buttons']==0
 q.record('positive-source-click',a['raw']);q.group('native-original-site-click',plan=plan,before=owner,held=held,syntheticBefore=syntheticBefore,syntheticAfter=syntheticAfter,down=down,up=up,audit=a)
 # Synthetic direct canvas and document unknown/active IDs are inert, no extra native draw/write.
 pre=q.audit(p);p.evaluate('''()=>{const c=document.getElementById('nc-model');for(const t of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){c.dispatchEvent(new PointerEvent(t,{pointerId:123,pointerType:'mouse',isPrimary:true,button:0,buttons:1,bubbles:true}));document.dispatchEvent(new PointerEvent(t,{pointerId:123,pointerType:'mouse',isPrimary:true,button:0,buttons:1,bubbles:true}))}}''');post=q.audit(p);assert post['raw']==pre['raw'] and post['writes']==pre['writes'] and post['draws']==pre['draws'] and post['reads']==pre['reads'];q.group('synthetic-unknown-owner-inert',before=pre,after=post)
 # Actual right and aux clicks on the same original source are not source actions.
 pre=probe(q,p,'right-aux-before',None,[x,y]);n=len(pre['audit']['events'])
 for button in ['right','middle']:
  p.mouse.click(x,y,button=button)
 after=q.audit(p);real=[e for e in after['events'][n:]if e['trusted']is True and e['id']=='nc-model'and e['type']in ['pointerdown','pointerup']]
 assert all(healthy_pointer_receipt(e)for e in real);assert [(e['type'],e['button'])for e in real]==[('pointerdown',2),('pointerup',2),('pointerdown',1),('pointerup',1)]and after['raw']==pre['audit']['raw']and after['writes']==pre['audit']['writes'];q.group('native-right-aux-inert',before=pre,after=after,events=real)
 # Explicit actual view ABA while real pointer is held. Use genuine keyboard
 # activation of existing controls, not fake DOM click or source state setting.
 scroll_model(p);before=probe(q,p,'pointer-aba-before',None,[x,y]);start=len(before['audit']['events']);p.mouse.move(x,y);p.mouse.down();d=pointer_event(p,start,'pointerdown')
 steps=[]
 for asset,view,field in [('assembly','whole',.092),('shank','site',.00014)]:
  n=len(q.audit(p)['events']);p.locator(f'[data-nc-asset="{asset}"]').focus();p.keyboard.press('Enter');p.wait_for_function('([a,v])=>{const d=window.__ncQA.dom();return d.asset===a&&d.view===v}',arg=[asset,view])
  a=q.audit(p);ev=[e for e in a['events'][n:]if e['type']=='click'and e['trusted']is True and e['asset']==asset and e['targetTag']=='BUTTON'];keys=[e for e in a['events'][n:]if e['type']=='keydown'and e['trusted']is True and e['asset']==asset and e['targetTag']=='BUTTON'];assert len(ev)==len(keys)==1 and all(e['targetIsOriginalAsset']is True and e['ownerDocument']is True and e['currentWindow']is True and e['nativeLost']is False for e in ev+keys) and keys[0]['key']=='Enter' and all(native_clock(e[k])for e in ev+keys+[d]for k in ['at','timeOrigin']) and d['at']<=keys[0]['at']<=ev[0]['at']
  native=p.evaluate('async v=>window.__ncQA.captureProbe(v)',{'id':d['pointerId'],'x':x,'y':y});step=frame(q,p,'pointer-aba-'+asset,asset,field=field,plan=7 if view=='site' else None,points=[] if view=='site' else [[x,y]])
  geo=native.pop('geometry');path='geometry/pointer-aba-'+asset+'-native-probe.json';q.save(path,geo)
  current=json.loads((q.out/step['path']).read_text())['geometry'];frame_clock(geo,step['audit']);frame_clock(current,step['audit']);same_retained_draw(geo,current);assert geo['ordinal']==current['ordinal'] and geo['data']==current['data'] and geo['currentDraws']==current['currentDraws'] and all(native_clock(v)for v in [native['at'],native['timeOrigin']]) and geo['endedAt']<=geo['at']<=native['at']<=current['at']
  assert native['sameCanvas']is native['pointOwned']is native['ownerDocument']is native['connected']is True and native['nativeLost']is False and native['canvasID']=='nc-model' and native['canvasCount']==1 and native['held']==before['probe']['held'] and not native['pending'] and type(native['id'])is int and native['id']==d['pointerId'] and native['capture']is True
  assert step['audit']['raw']==before['audit']['raw'] and step['audit']['writes']==before['audit']['writes'] and step['audit']['dom']['authority']=='true' and step['proof']['context']['view']==view and step['proof']['field']==field
  steps.append({'asset':asset,'event':ev[0],'keyEvent':keys[0],'frame':step,'probe':native,'nativeProbe':{'path':path,'sha256':SHA((q.out/path).read_bytes())}});q.save('pointer-aba-steps.json',steps)
 # Preserve actual source view restored through genuine source operator.
 scroll_model(p);aba=probe(q,p,'pointer-aba-restored',d['pointerId'],[x,y]);p.mouse.up();u=pointer_event(p,start,'pointerup',d['pointerId']);after=q.audit(p)
 assert after['raw']==before['audit']['raw'] and after['writes']==before['audit']['writes'];q.group('explicit-real-view-ABA-no-action',before=before,steps=steps,restored=aba,down=d,up=u,after=after)
 # Existing real viewport resize and restoration while trusted pointer held.
 before=probe(q,p,'pointer-layout-before',None,[x,y]);start=len(before['audit']['events'])
 p.mouse.move(x,y);p.mouse.down();d=pointer_event(p,start,'pointerdown');sz=p.viewport_size
 p.set_viewport_size({'width':1100,'height':sz['height']});p.wait_for_function('([w,d,n])=>innerWidth===w&&window.__ncQA.draws>d&&window.__ncQA.viewportEvents.slice(n).some(e=>e.trusted===true&&e.inner[0]===w)',arg=[1100,before['audit']['draws'],len(before['audit']['viewportEvents'])])
 midReceipt=frame(q,p,'pointer-layout-intermediate','shank',field=.00014);mid=json.loads((q.out/midReceipt['path']).read_text())['geometry'];assert mid['data']['canvas']['bitmap']!=before['geometry']['proof']['canvas']['bitmap'] or mid['data']['canvas']['rect']!=before['geometry']['proof']['canvas']['rect']
 p.set_viewport_size(sz);p.wait_for_function('([w,d,n])=>innerWidth===w&&window.__ncQA.draws>d&&window.__ncQA.viewportEvents.slice(n).some(e=>e.trusted===true&&e.inner[0]===w)',arg=[sz['width'],mid['currentDraws'],len(midReceipt['audit']['viewportEvents'])]);scroll_model(p)
 restored=probe(q,p,'pointer-layout-restored',d['pointerId'],[x,y]);p.mouse.up();u=pointer_event(p,start,'pointerup',d['pointerId']);after=q.audit(p)
 assert after['raw']==before['audit']['raw'] and after['writes']==before['audit']['writes'];q.group('observed-real-layout-ABA-no-action',before=before,intermediate=midReceipt,viewportPlan={'initial':[sz['width'],sz['height']],'intermediate':[1100,sz['height']]},restored=restored,down=d,up=u,after=after)
 # Real native got must precede release. Distinct real one-pixel moves and
 # current actual source rays while held. Preserve every phase immediately.
 scroll_model(p);initial=probe(q,p,'capture-initial',None,[x,y]);start=len(initial['audit']['events']);p.mouse.move(x,y);p.mouse.down();d=pointer_event(p,start,'pointerdown');ident=d['pointerId']
 down=probe(q,p,'capture-down',ident,[x,y]);p.mouse.move(x+1,y);got=pointer_event(p,start,'gotpointercapture',ident);move1=movement_event(p,start,ident,[x+1,y],got['at']);moving=probe(q,p,'capture-got',ident,[x+1,y])
 assert got['primary']is True and got['pointerType']=='mouse' and all(v is True for v in got['captureMeta'].values()) and moving['probe']['capture']is True
 release=p.evaluate('id=>{const c=document.getElementById("nc-model"),before=c.hasPointerCapture(id);c.releasePointerCapture(id);return {before,after:c.hasPointerCapture(id),at:performance.now()}}',ident);assert release['before']is True and release['after']is False
 q.save('capture-release.json',release);p.mouse.move(x+2,y);lost=pointer_event(p,start,'lostpointercapture',ident);move2=movement_event(p,start,ident,[x+2,y],lost['at']);lostPhase=probe(q,p,'capture-lost',ident,[x+2,y]);assert lost['primary']is True and all(v is True for v in lost['captureMeta'].values()) and lostPhase['probe']['capture']is False
 p.mouse.up();u=pointer_event(p,start,'pointerup',ident);after=q.audit(p);assert d['at']<=got['at']<=release['at']<=lost['at']<=u['at'] and after['raw']==initial['audit']['raw'] and after['writes']==initial['audit']['writes'];q.group('real-got-release-lost-before-up',initial=initial,down=down,downEvent=d,got=got,move1=move1,moving=moving,release=release,lost=lost,move2=move2,lostPhase=lostPhase,up=u,after=after)
 q.record('pointer-after-negative',after['raw']);q.close(p)
 p=q.open(seed=None,touch=True);q.ready(p);scroll_model(p);tp=frame(q,p,'touch-plan','shank',field=.00014,plan=7);x,y=tp['proof']['planned']['centre'];assert all(z['nearest'] and z['nearest']['siteId']==7 for z in tp['proof']['rays'])
 c=p.context.new_cdp_session(p);before=probe(q,p,'touch-before',None,[x,y]);n=len(before['audit']['events'])
 c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]});d=pointer_event(p,n,'pointerdown');assert d['pointerType']=='touch' and d['primary']is True
 held=probe(q,p,'touch-held',d['pointerId'],[x,y]);c.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});cancel=pointer_event(p,n,'pointercancel',d['pointerId']);z=q.audit(p);assert cancel['pointerType']=='touch' and not z['writes'] and z['raw']is None
 n=len(z['events']);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':2}]});d2=pointer_event(p,n,'pointerdown');held2=probe(q,p,'touch-successor-held',d2['pointerId'],[x,y]);c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});u=pointer_event(p,n,'pointerup',d2['pointerId']);p.wait_for_function('()=>window.__ncQA.raw()!==null')
 a=q.audit(p);assert json.loads(a['raw'])['events']==[{'action':'site','value':7}] and len(a['writes'])==1 and d2['pointerType']==u['pointerType']=='touch' and d2['primary']is True and u['primary']is True
 c.detach();q.record('touch-successor-site7',a['raw']);q.group('native-touch-cancel-and-successor',plan=tp,before=before,held=held,down=d,cancel=cancel,afterCancel=z,successorDown=d2,successorHeld=held2,up=u,audit=a);q.close(p)
def narrow_case(q):
 # Implemented separately by ordinary viewport native text/coverage verifier.
 from qa_narrow import narrow_case as actual
 actual(q)
