"""QA-only read-only source-scene CDP inspection, separated from unpaused input."""
import json,math,traceback,hashlib,time,importlib.util,pathlib
from PIL import Image
POSES=['bench','front','inputs','rear','station'];PORTS=['AI'+str(i)for i in range(8)]
class Geometry:
 def __init__(self,qa,p):
  self.qa,self.p=qa,p;self.loc=qa.locator;self.cdp=p.context.new_cdp_session(p);self.cdp.send('Debugger.enable');self.fail=None;self.rows=[];self.resumes=[];self.installations=[];self.viewReceipts=[];self.supplementCenter=None;self.breakpoints={};self.cdp.on('Debugger.paused',self.paused)
 def install(self,name,loc):
  args={'url':self.qa.base+self.loc['path'],'lineNumber':loc['line'],'columnNumber':loc['column']};started=time.monotonic();r=self.cdp.send('Debugger.setBreakpointByUrl',args);completed=time.monotonic();self.breakpoints[r['breakpointId']]=name;self.installations.append({'name':name,'arguments':args,'requested':loc,'response':r,'startedAt':started,'completedAt':completed});self.qa.save('geometry-breakpoints.json',{'active':self.breakpoints,'last':r,'requested':loc})
 def enable(self):self.install('view',self.loc['view']['loc']);self.install('hit',self.loc['hitLoc'])
 def evaluate(self,f,expr):
  r=self.cdp.send('Debugger.evaluateOnCallFrame',{'callFrameId':f['callFrameId'],'expression':expr,'returnByValue':True,'silent':False});assert 'exceptionDetails'not in r,r;return r['result']['value']
 def view_expression(self):
  g,c,ctor,o=self.loc['rig'],self.loc['camera'],self.loc['rayCtor'],self.loc['view']['orbit']
  return """((g,c,ray,o)=>{
 const cv=document.getElementById('pc-model'),b=cv.getBoundingClientRect(),v=new c.position.constructor(),donor=g.root.children[0];c.updateMatrixWorld(true);g.root.updateMatrixWorld(true);
 const vis=m=>{for(let n=m;n;n=n.parent)if(!n.visible)return false;return true},part=n=>({name:n.name,uuid:n.uuid,position:n.position.toArray(),world:n.matrixWorld.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray(),visible:vis(n)}),p2=(x,y)=>[b.left+(x+1)*b.width/2,b.top+(1-y)*b.height/2];
 const ext=()=>[Infinity,Infinity,-Infinity,-Infinity],insert=(r,p)=>{r[0]=Math.min(r[0],p.x);r[1]=Math.min(r[1],p.y);r[2]=Math.max(r[2],p.x);r[3]=Math.max(r[3],p.y)},bounds={},planes={},whole=[Infinity,Infinity,-Infinity,-Infinity,Infinity,-Infinity],counts={meshes:0,triangles:0},fixedBounds={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};
 const target=(m,i)=>g.membership.byMesh.get(m)?.[i]??(m===g.source.rocker?'power_switch':m===g.source.steel?'signal_patch':'STATIC');
 g.root.traverse(m=>{if(!m.isMesh||!vis(m))return;counts.meshes++;const a=m.geometry.attributes.position,ix=m.geometry.index;counts.triangles+=ix.count/3;const mat=m.material.name,mb=ext();
 for(let i=0;i<ix.count/3;i++){const key=target(m,i),r=bounds[key]??=ext();for(let k=0;k<3;k++){v.fromBufferAttribute(a,ix.getX(3*i+k)).applyMatrix4(m.matrixWorld);if(g.membership.byMesh.has(m))for(let j=0;j<3;j++){fixedBounds.lo[j]=Math.min(fixedBounds.lo[j],v.getComponent(j));fixedBounds.hi[j]=Math.max(fixedBounds.hi[j],v.getComponent(j))}v.project(c);insert(r,v);insert(mb,v);insert(whole,v);whole[4]=Math.min(whole[4],v.z);whole[5]=Math.max(whole[5],v.z)}}
 if(['front','rear'].includes(mat))planes[mat]={mesh:part(m),material:mat,ndc:mb,textureUUID:m.material.map?.uuid??null,imageSize:[m.material.map?.image?.width??null,m.material.map?.image?.height??null],samples:[]};
 });
 const cast=(x,y)=>{if(x<b.left||x>b.right||y<b.top||y>b.bottom||document.elementFromPoint(x,y)!==cv)return null;ray.setFromCamera({x:2*(x-b.left)/b.width-1,y:1-2*(y-b.top)/b.height},c);const h=g.firstHit(ray);if(!h)return null;const nearest=ray.intersectObject(g.root,true).find(z=>vis(z.object));if(!nearest||nearest.faceIndex!==h.faceIndex||nearest.object.name!==h.object||nearest.distance!==h.distance)throw Error('source nearest identity mismatch');const m=nearest.object;return {...h,meshUUID:m.uuid,material:m.material.name,semantic:g.membership.byMesh.get(m)?.[h.faceIndex]??null,uv:nearest.uv?.toArray()??null,x,y}};
 const plans={};for(const [name,r] of Object.entries(bounds)){const [x0,y0]=p2(r[0],r[3]),[x1,y1]=p2(r[2],r[1]);const nx=Math.min(25,Math.max(8,Math.ceil((x1-x0)/2))),ny=Math.min(25,Math.max(8,Math.ceil((y1-y0)/2))),valid=h=>h&&(name==='STATIC'?!h.action:h.action&&h.source===name);
  const hits=[];for(let yi=0;yi<ny;yi++)for(let xi=0;xi<nx;xi++){const x=Math.round(x0+(xi+.5)*(x1-x0)/nx),y=Math.round(y0+(yi+.5)*(y1-y0)/ny),h=cast(x,y);if(valid(h))hits.push(h)}
  hits.sort((l,r)=>Math.abs(l.x-(x0+x1)/2)+Math.abs(l.y-(y0+y1)/2)-Math.abs(r.x-(x0+x1)/2)-Math.abs(r.y-(y0+y1)/2));
  for(const h of hits){const ns=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy])=>cast(h.x+dx,h.y+dy));if(ns.every(z=>valid(z)&&z.source===h.source&&z.action===h.action&&z.value===h.value)){plans[name]={...h,neighbours:ns};break}}
 }
 for(const q of Object.values(planes)){const r=q.ndc,[x0,y0]=p2(r[0],r[3]),[x1,y1]=p2(r[2],r[1]);q.css={x:x0,y:y0,w:x1-x0,h:y1-y0};for(let j=0;j<12;j++)for(let i=0;i<48;i++){const x=Math.floor(x0+(i+.5)*(x1-x0)/48)+.5,y=Math.floor(y0+(j+.5)*(y1-y0)/12)+.5,h=cast(x,y);if(h?.meshUUID===q.mesh.uuid)q.samples.push(h)}}
 const cross=[];for(let yi=0;yi<9;yi++)for(let xi=0;xi<19;xi++){const n=[-.15+xi*.035,-.28+yi*.035],[x,y]=p2(...n),X=Math.round(x),Y=Math.round(y),h=cast(X,Y),ns=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy])=>cast(X+dx,Y+dy));cross.push({ndc:n,hit:h,robust:!!h?.action&&ns.every(z=>z&&z.source===h.source&&z.action===h.action&&z.value===h.value),neighbours:ns})}
 const supplementCenter=SUPPLEMENT_CENTER,supplemental=[];
 if(supplementCenter!==null){const [cx,cy]=supplementCenter;if(!Number.isInteger(cx)||!Number.isInteger(cy))throw Error('noninteger supplement center');
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy,n=[2*(x-b.left)/b.width-1,1-2*(y-b.top)/b.height],h=cast(x,y),ns=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([u,v])=>cast(x+u,y+v));supplemental.push({ndc:n,x,y,hit:h,robust:!!h?.action&&ns.every(z=>z&&z.source===h.source&&z.action===h.action&&z.value===h.value),neighbours:ns});}
 }
 const flex=g.source.flex.geometry.attributes.position.array,normal=g.source.flex.geometry.attributes.normal.array,orig=g.source.originalFlex.attributes.position.array,origN=g.source.originalFlex.attributes.normal.array;
 return{camera:{position:c.position.toArray(),quaternion:c.quaternion.toArray(),matrixWorld:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),aspect:c.aspect,fov:c.fov,zoom:c.zoom,target:o.target.toArray()},rect:{x:b.x,y:b.y,w:b.width,h:b.height},bitmap:[cv.width,cv.height],dpr:devicePixelRatio,wholeNDC:whole,counts,membership:{counts:g.membership.counts,fixed:g.membership.fixedTriangles,static:g.membership.staticTriangles},fixedBounds,body:part(donor),originalChildren:donor.children.map(part),parts:Object.fromEntries(Object.entries(g.source).filter(([,n])=>n.isObject3D).map(([k,n])=>[k,part(n)])),flexExact:flex.length===orig.length&&flex.every((x,i)=>x===orig[i])&&normal.every((x,i)=>x===origN[i]),plans,planes,cross,supplementCenter,supplemental};
 })(RIG,CAM,new RAYCTOR(),ORBIT)""".replace('RIG',g).replace('CAM',c).replace('RAYCTOR',ctor).replace('ORBIT',o).replace('SUPPLEMENT_CENTER',json.dumps(self.supplementCenter,separators=(',',':')))
 def paused(self,event):
  resumeIndex=None
  try:
   names=[self.breakpoints[x]for x in event.get('hitBreakpoints',[])if x in self.breakpoints]
   if not names:return
   assert len(names)==1 and len(self.rows)<200;name=names[0];f=event['callFrames'][0]
   if name=='view':row=self.evaluate(f,self.view_expression())
   else:
    g,r=self.loc['rig'],self.loc['ray'];row=self.evaluate(f,"((g,r)=>({hit:g.firstHit(r),bodyUUID:g.root.children[0].uuid}))("+g+","+r+")")
   self.rows.append({'name':name,'location':f['location'],'url':f.get('url'),'hitBreakpoints':event['hitBreakpoints'],**row});resumeIndex=len(self.rows)-1;self.qa.pauses=self.rows;self.qa.save('geometry-pauses.json',self.rows)
  except Exception:self.fail=traceback.format_exc();self.qa.save('geometry-pause-error.json',self.fail)
  finally:
   started=time.monotonic();result=self.cdp.send('Debugger.resume');completed=time.monotonic()
   if resumeIndex is not None:
    self.resumes.append({'rowIndex':resumeIndex,'name':self.rows[resumeIndex]['name'],'startedAt':started,'completedAt':completed,'result':result});self.qa.save('geometry-resumes.json',self.resumes)
 def view(self,name):
  n=len(self.rows);self.p.locator('#pc-model').scroll_into_view_if_needed();self.qa.click(self.p,'[data-pc-view="'+name+'"]');self.p.locator('#pc-model').scroll_into_view_if_needed();assert not self.fail,self.fail
  rows=[x for x in self.rows[n:]if x['name']=='view'];assert len(rows)==1;z=rows[0];rect=self.p.locator('#pc-model').evaluate("e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}")
  assert rect==z['rect'] and z['dpr']==1 and z['camera']['fov']==35 and z['camera']['zoom']==1 and z['body']['scale']==[1,1,1]and len(z['originalChildren'])==46 and z['membership']['fixed']==12528 and z['membership']['static']==9752
  assert z['membership']['counts']=={**{x:{'steel':184,'cream':96,'gold':64}for x in PORTS},'USB_B':{'steel':12,'black':12}}
  assert all(math.isfinite(x)for x in z['wholeNDC']) and abs(z['camera']['aspect']-rect['w']/rect['h'])<.01
  assert all(abs((hi-lo)-v)<1e-6 for lo,hi,v in zip(z['fixedBounds']['lo'],z['fixedBounds']['hi'],[.483,.109,.363]))
  raw=self.qa.raw(self.p);state=json.loads(raw or 'null');usb=state['checkpoint']['usb'] if state else True
  rowIndex=next(i for i in range(n,len(self.rows))if self.rows[i] is z);self.viewReceipts.append({'view':name,'rowIndex':rowIndex,'rect':rect,'raw':raw,'observedAt':time.monotonic()})
  assert z['parts']['host']['visible'] is(name=='station')and z['parts']['usb']['visible'] is(name=='station'and usb)
  assert z['counts']==({'meshes':21 if usb else 20,'triangles':13468 if usb else 13268}if name=='station'else{'meshes':17,'triangles':13160})
  if name!='inputs':assert -1<=z['wholeNDC'][0]<=z['wholeNDC'][2]<=1 and -1<=z['wholeNDC'][1]<=z['wholeNDC'][3]<=1
  return z
 def action(self,view,name,action,value=None):
  plan=self.view(view);target=plan['plans'][name];assert (target['action'],target['value'])==(action,value);before=self.qa.audit(self.p);n=len(self.rows);rev=len(json.loads(before['raw'])['events'])if before['raw']else 0
  x,y=target['x'],target['y'];offset=len(before['events']);self.p.mouse.move(x,y)
  # Preserve the genuine pointer ledger before issuing native up. With a
  # Debugger hit pause, a combined click can return before its release event
  # is actually observed. No synthetic release, no operator/geometry edit.
  downSent=time.monotonic();self.p.mouse.down()
  self.p.wait_for_function("([n,x,y])=>window.__pcQA.events.slice(n).some(e=>e.type==='pointerdown'&&e.id==='pc-model'&&e.target==='pc-model'&&e.currentWindow&&e.trusted&&e.primary&&e.pointerType==='mouse'&&e.button===0&&e.buttons===1&&e.x===x&&e.y===y&&Number.isInteger(e.pointerId))",arg=[offset,x,y],timeout=30000)
  mid=self.qa.audit(self.p);downObserved=time.monotonic();down=[e for e in mid['events'][offset:]if e['type']=='pointerdown'and e['id']=='pc-model']
  assert not self.fail,self.fail;assert len(down)==1 and down[0]['trusted']and down[0]['target']=='pc-model'and down[0]['currentWindow']and down[0]['primary']and down[0]['pointerType']=='mouse'and down[0]['button']==0 and down[0]['buttons']==1 and (down[0]['x'],down[0]['y'])==(x,y)and type(down[0]['pointerId'])is int
  assert mid['raw']==before['raw']and mid['writes']==before['writes']and mid['dom']['motion']=='false'
  downRows=[(i,z)for i,z in enumerate(self.rows)if i>=n and z['name']=='hit'];assert len(downRows)==1;di,dh=downRows[0];assert dh['bodyUUID']==plan['body']['uuid']and (dh['hit']['source'],dh['hit']['action'],dh['hit']['value'])==(target['source'],action,value)
  downResumes=[r for r in self.resumes if r['rowIndex']==di];assert len(downResumes)==1 and downResumes[0]['result']=={}and downSent<=downResumes[0]['startedAt']<=downResumes[0]['completedAt']<=downObserved
  partial={'downSentAt':downSent,'downObservedAt':downObserved,'downEvent':down[0],'downHit':dh,'downResume':downResumes[0],'mid':mid};self.qa.save('source-ray-'+name+'-'+str(rev)+'-down.json',partial)
  pid=down[0]['pointerId'];midOffset=len(mid['events']);upSent=time.monotonic();self.p.mouse.up()
  self.p.wait_for_function("([n,x,y,id])=>window.__pcQA.events.slice(n).some(e=>e.type==='pointerup'&&e.id==='pc-model'&&e.target==='pc-model'&&e.currentWindow&&e.trusted&&e.primary&&e.pointerType==='mouse'&&e.button===0&&e.buttons===0&&e.x===x&&e.y===y&&e.pointerId===id)",arg=[midOffset,x,y,pid],timeout=30000)
  upObserved=time.monotonic()
  if action:self.p.wait_for_function("([r,a,v])=>{const z=JSON.parse(window.__pcQA.raw()||'null');return z?.events[r]?.action===a&&z.events[r].value===v&&window.__pcQA.dom().motion==='false'}",arg=[rev,action,value],timeout=90000)
  assert not self.fail,self.fail;after=self.qa.audit(self.p);afterObserved=time.monotonic();actual=[z for z in self.rows[n:]if z['name']=='hit'];events=[z for z in after['events'][offset:]if z['type']in ['pointerdown','pointerup']and z['id']=='pc-model'];resumes=[z for z in self.resumes if z['rowIndex']>=n]
  completion={**partial,'upSentAt':upSent,'upObservedAt':upObserved,'afterObservedAt':afterObserved,'upEvent':events[-1]if events else None,'resumes':resumes};r={'view':view,'target':target,'actual':actual,'before':before,'after':after,'events':events,'sourceView':plan,'eventCompletion':completion,'scope':'read-only CDP geometry pauses, actual native mouse actions; not unpaused timing'}
  self.qa.save('source-ray-'+name+'-'+str(rev)+'.json',r);assert [z['type']for z in events]==['pointerdown','pointerup']and events[0]==down[0]and events[0]['pointerId']==events[1]['pointerId']==pid and all(z['trusted']and z['primary']and z['button']==0 and z['target']=='pc-model'and z['currentWindow']and z['pointerType']=='mouse'and (z['x'],z['y'])==(x,y)for z in events)and [z['buttons']for z in events]==[1,0]and events[0]['at']<=events[1]['at']
  assert downObserved<=upSent<=upObserved<=afterObserved and len(actual)==(2 if action else 1)and all(z['bodyUUID']==plan['body']['uuid']and z['hit']and (z['hit']['source'],z['hit']['action'],z['hit']['value'])==(target['source'],action,value)for z in actual)
  assert len(resumes)==len(actual)and resumes[0]==downResumes[0]and all(z['name']=='hit'and z['result']=={}and z['startedAt']<=z['completedAt']for z in resumes)
  if action:assert upSent<=resumes[1]['startedAt']<=resumes[1]['completedAt']<=afterObserved and len(after['writes'])==len(before['writes'])+1;self.qa.record('source-'+name+'-'+str(rev+1),after['raw'])
  else:assert after['raw']==before['raw']and after['writes']==before['writes']and after['dom']['motion']=='false'
  self.qa.group('actual-source-ray-'+name+'-'+str(rev),receipt=r);return r
 def retain_pointer_ledger(self,label,preflush):
  # Use only already recorded current-document binding and source views.
  # No new native command, source read, render, view or input.
  pid=self.qa.pid(self.p);doc=self.qa.documents[pid];binding=preflush['final']['documentBinding']
  assert (pid,doc)==(preflush['page'],preflush['document'])==(binding['page'],binding['document']) and (self.qa.navigationPlans[pid][-1],self.qa.pwNavigations[pid][-1],self.qa.cdpNavigations[pid][-1])==(binding['plan'],binding['playwrightNavigation'],binding['cdpNavigation'])
  file='pointer-geometry-'+label+'.json';record={'label':label,'page':pid,'document':doc,'preflushGroup':preflush['group'],'preflushOrdinal':preflush['ordinal'],'binding':binding,'installations':self.installations,'rows':self.rows,'resumes':self.resumes,'viewReceipts':self.viewReceipts,'failure':self.fail,'recordedAt':time.monotonic()}
  self.qa.save(file,record);return {'ledger':file,'page':pid,'document':doc,'preflushGroup':preflush['group']}
 def close(self):
  started=time.monotonic();removed=[]
  for i in self.breakpoints:removed.append({'breakpointId':i,'result':self.cdp.send('Debugger.removeBreakpoint',{'breakpointId':i})})
  disabled=self.cdp.send('Debugger.disable');self.cdp.detach();return {'startedAt':started,'completedAt':time.monotonic(),'removed':removed,'disabled':disabled,'detached':True}
 def close_pointer_ledger(self,label,preflush):
  # Preserve the first document before detach; later Geometry objects write
  # ordinary global diagnostics independently, not over this exact ledger.
  evidence=None
  try:evidence=self.retain_pointer_ledger(label,preflush)
  finally:
   closed=self.close();file='pointer-geometry-'+label+'-detach.json';self.qa.save(file,closed)
  return {**evidence,'detach':file}
def view_capture(qa,p,g,name,theme):
 z=g.view(name);shot=qa.shot(p,theme+'-'+name);im=Image.open(qa.out/shot['path']).convert('RGB');b=z['rect'];coords=[math.ceil(b['x']),math.ceil(b['y']),math.floor(b['x']+b['w']),math.floor(b['y']+b['h'])];assert 0<=coords[0]<coords[2]<=im.width and 0<=coords[1]<coords[3]<=im.height
 crop=im.crop(coords);f=qa.out/'metric-native'/f'{theme}-{name}.png';f.parent.mkdir(exist_ok=True);crop.save(f);r={'pose':name,'theme':theme,'view':z,'viewport':shot,'crop':str(f.relative_to(qa.out)),'cropRect':coords,'cropSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'labels':[]}
 for key,q in z['planes'].items():
  if not q['samples']:continue
  assert q['textureUUID']and q['imageSize']==([1688,344]if key=='front'else[1680,336])
  pts=[{'sample':s,'pixel':[math.floor(s['x']),math.floor(s['y'])],'rgb':list(im.getpixel((math.floor(s['x']),math.floor(s['y']))))}for s in q['samples']]
  qualified=len(pts)>=8 and len({tuple(x['rgb'])for x in pts})>=3
  r['labels'].append({'side':key,'imageSize':q['imageSize'],'sourceMesh':q['mesh'],'sourceTexture':q['textureUUID'],'nativePixels':pts,'qualifies':qualified,'scope':'Actual source texture visible original plate, not OCR/whole-view lettering readability'})
 r['panelCSS']=p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()");r['backdropPixels']=[list(crop.getpixel((int(x*crop.width),int(y*crop.height))))for x in [.03,.97]for y in [.03,.97]]
 qa.group('actual-metric-'+theme+'-'+name,receipt=r);return r
def visual_case(qa):
 p=qa.open(seed=None);qa.ready(p);qa.flush(p,native_only='pre-geometry',final=False);g=Geometry(qa,p);g.enable()
 try:
  views={}
  for mode in ['light','dark']:
   if p.evaluate('document.documentElement.dataset.theme')!=mode:qa.theme(p)
   views[mode]={n:view_capture(qa,p,g,n,mode)for n in POSES}
  for name in POSES:
   l,d=[views[m][name]for m in ['light','dark']];assert l['view']['camera']==d['view']['camera'] and l['view']['body']==d['view']['body']and l['view']['parts']==d['view']['parts']and l['view']['wholeNDC']==d['view']['wholeNDC'] and l['cropSHA256']!=d['cropSHA256'] and l['panelCSS']!=d['panelCSS'] and max(sum(a)-sum(b)for a,b in zip(l['backdropPixels'],d['backdropPixels']))>=60
  assert all(any(x['side']==key and x['qualifies'] for x in views[mode][view]['labels'])for mode in views for key,view in [('front','front'),('rear','rear')])
  initial=g.view('front');assert initial['flexExact'];g.action('front','STATIC',None)
  before=g.view('inputs');g.action('inputs','signal_patch','connected');park=g.view('inputs');assert not park['flexExact'] and abs(park['parts']['steel']['position'][2]-before['parts']['steel']['position'][2]-.018)<1e-12
  maps=[]
  for k in range(8):
   g.action('inputs','AI'+str(k),'map',k);z=g.view('inputs');assert z['parts']['patch']['position']==[(k%4)*.0207,-.027 if k>=4 else 0,0]and z['parts']['steel']['position'][2]==.018;maps.append(z)
  g.action('rear','USB_B','usb');host=g.view('station');assert not host['parts']['usb']['visible']and host['parts']['host']['visible']
  rocker0=g.view('front');g.action('front','power_switch','power');rocker1=g.view('front');q=rocker1['parts']['rocker']['quaternion'];assert all(abs(x-y)<1e-12 for x,y in zip(q,[math.sin(-.06),0,0,math.cos(-.06)]))and rocker1['parts']['rocker']['position']!=rocker0['parts']['rocker']['position']
  g.action('inputs','AI0','map',0);g.action('inputs','signal_patch','connected');restore=g.view('inputs');assert restore['flexExact'] and restore['parts']['steel']['position']==before['parts']['steel']['position']and restore['parts']['patch']['position']==before['parts']['patch']['position']
  qa.group('actual-dry-source-motion-restoration',initial=initial,park=park,maps=maps,hostDisplay=host,rockerBefore=rocker0,rockerAfter=rocker1,restored=restore,sourceState=qa.audit(p));qa.record('visual-final',qa.raw(p))
 finally:g.close()
 qa.close(p)
def semantic(row):
 h=row['hit'];return (h['source'],h['action'],h['value'])if h and h['action'] else None
def coarse_pointer_pair(a,b):
 assert len(a['cross'])==len(b['cross'])==171 and a['rect']==b['rect']and a['body']==b['body']and not a['supplemental']and not b['supplemental']
 near=[];strict=[]
 for i,(x,y)in enumerate(zip(a['cross'],b['cross'])):
  assert x['ndc']==y['ndc']
  if semantic(x)and semantic(y)and semantic(x)!=semantic(y):
   assert (x['hit']['x'],x['hit']['y'])==(y['hit']['x'],y['hit']['y']);near.append((x,y))
   if x['robust']and y['robust']:strict.append((x,y))
 return (strict[0]if strict else None),near
def qualify_supplement(originalA,originalB,supplement):
 strict,near=coarse_pointer_pair(originalA,originalB);assert strict is None and near and supplement['anchor']==near[0]and supplement['radius']==4
 cx,cy=supplement['center'];assert [cx,cy]==[near[0][0]['hit']['x'],near[0][0]['hit']['y']]and type(cx)is int and type(cy)is int
 a,b=supplement['bench'],supplement['inputs']
 for old,new in [(originalA,a),(originalB,b)]:
  assert all(old[k]==new[k]for k in ['camera','rect','body','parts','membership','cross'])and new['supplementCenter']==[cx,cy]and len(new['supplemental'])==81
  for row,(x,y)in zip(new['supplemental'],[(cx+dx,cy+dy)for dy in range(-4,5)for dx in range(-4,5)]):
   assert (row['x'],row['y'])==(x,y)and len(row['neighbours'])==5 and row['neighbours'][0]==row['hit'];assert row['robust'] is (semantic(row)is not None and all(v and (v['source'],v['action'],v['value'])==semantic(row)for v in row['neighbours']))
   for v,(u,w)in zip(row['neighbours'],[(0,0),(-1,0),(1,0),(0,-1),(0,1)]):
    if v:assert (v['x'],v['y'])==(x+u,y+w)and v['meshUUID'] and type(v['faceIndex'])is int
 pairs=[(x,y)for x,y in zip(a['supplemental'],b['supplemental'])if x['robust']and y['robust']and semantic(x)!=semantic(y)]
 assert all(x['ndc']==y['ndc']and (x['x'],x['y'])==(y['x'],y['y'])for x,y in zip(a['supplemental'],b['supplemental']))
 return pairs[0]if pairs else None
def capture_native_event(e,kind,pid):
 # Capture metadata is native, NOT substituted motion coordinates.
 return (e['type']==kind and e['id']==e['target']=='pc-model'and e['currentWindow']is True and e['trusted']is True and e['primary']is True and e['pointerType']=='mouse'and type(e['pointerId'])is int and e['pointerId']==pid and e['nativeLost']is False and all(type(e[k])is int for k in ['button','buttons'])and all(type(e[k])in [int,float]and math.isfinite(e[k])for k in ['x','y','at'])and type(e.get('captureMeta'))is dict and set(e['captureMeta'])=={'eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'}and all(v is True for v in e['captureMeta'].values()))
def capture_motion_event(e,kind,pid,xy):
 return (e['type']==kind and e['id']==e['target']=='pc-model'and e['currentWindow']is True and e['trusted']is True and e['primary']is True and e['pointerType']=='mouse'and type(e['pointerId'])is int and e['pointerId']==pid and e['nativeLost']is False and all(type(e[k])is int for k in ['button','buttons'])and all(type(e[k])in (int,float)and math.isfinite(e[k])for k in ['x','y','at'])and (e['x'],e['y'])==tuple(xy)and e['button']==(-1 if kind=='pointermove'else 0)and e['buttons']==(0 if kind=='pointerup'else 1))
def capture_validator():
 spec=importlib.util.spec_from_file_location('capture_independent',pathlib.Path(__file__).with_name('validate-union.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def capture_lifecycle_case(qa,p,bench,accepted,source=None):
 V=capture_validator()
 if source is None:
  # These exact native Response bodies were retained by the already
  # completed pre-pointer native-only flush; no new HTTP request.
  source=V.native_geometry_source((qa.out/'native-bodies'/str(V.MODEL_SHA+'.bin')).read_bytes(),(qa.out/'native-bodies'/str(V.SOURCES[V.MANIFEST][1]+'.bin')).read_bytes())
 # Original source AI1 plan came from the already detached native ledger.
 # OrbitControls may genuinely rotate during held moves; do not claim
 # unchanged camera or loss-only causality.
 target=bench['plans']['AI1'];x,y=target['x'],target['y'];assert (target['source'],target['action'],target['value'])==('AI1','map',1)and type(x)is type(y)is int
 points={'down':[x,y],'pre-release-move':[x+1,y],'post-release-move':[x+2,y]};pid=None;lastPoint=points['down'];proof={'scope':'Unpaused actual software-native capture lifecycle; source AI1 initial read-only plan plus actual admitted inner render/current native camera and original full triangle re-derived rays at every phase, native capture metadata separate from motion, camera may legitimately move, unchanged raw not a loss-only causality claim.','target':target,'sourceView':bench,'points':points,'phases':[],'attempts':[],'failure':None,'release':None}
 def save():qa.save('pointer-capture-lifecycle.json',proof)
 def attempt(name,point):
  proof['attempts'].append({'name':name,'point':point,'at':time.monotonic()});save()
 def phase(name,point,audit=None,strict=True):
  started=time.monotonic();a=qa.audit(p)if audit is None else audit;probe=p.evaluate('a=>window.__pcQA.captureProbe(a)',{'id':pid,'x':point[0],'y':point[1]});row={'phase':name,'point':point,'startedAt':started,'completedAt':time.monotonic(),'audit':a,'native':probe};proof['phases'].append(row);save()
  if strict:
   assert all(a[k]==accepted[k]for k in ['raw','writes','sources','leases','contexts'])and len(a['writes'])==1 and a['dom']['authority']==a['dom']['graphics']=='true'and a['dom']['phase']=='ready'and a['dom']['motion']=='false'and a['dom']['contextLost']is False
   assert probe['id']==pid and (probe['x'],probe['y'])==tuple(point)and probe['canvasID']=='pc-model'and probe['sameCanvas']is probe['ownerDocument']is probe['connected']is probe['pointOwned']is True and probe['canvasCount']==1 and probe['rect']==bench['rect']and probe['dpr']==bench['dpr']and probe['bitmap']==bench['bitmap']and probe['nativeLost']is False
   assert len(probe['held'])==1 and probe['held'][0]['name']=='bts.equipment.10-02.passive-custody.v1'and probe['held'][0]['mode']=='exclusive'and isinstance(probe['held'][0]['clientId'],str)and probe['held'][0]['clientId'] and not probe['pending']
   assert probe['held']==proof['phases'][0]['native']['held']and probe['url']==proof['phases'][0]['native']['url']
   row['sourceRay']=V.verify_capture_geometry(probe,a,bench,point,source);save()
   if name=='before-down':
    assert probe['capture']is None
    assert row['sourceRay']['nearest']['meshUUID']==target['meshUUID']and row['sourceRay']['nearest']['faceIndex']==target['faceIndex']
   elif name in ['down-issued','before-got-wait','got-observed']:assert probe['capture']is True
   else:assert probe['capture']is False
   if len(proof['phases'])>1:
    old=proof['phases'][-2]['native']['geometry'];now=probe['geometry'];assert old['ordinal']<=now['ordinal']and old['at']<=now['at']and all(now['current'][k]==old['current'][k]for k in ['sceneUUID','sceneChildren','sceneMeshes','groupUUID','bodyUUID','bodyWorld','bodyChildren','meshes'])and now['current']['camera']['uuid']==old['current']['camera']['uuid']
    if now['current']['camera']!=old['current']['camera']:
     assert now['ordinal']>old['ordinal']and now['completedAt']>old['completedAt']
     previous=proof['phases'][-2]['audit']['events'];assert any(e['type']in ['pointerdown','pointermove','pointerup']and e['trusted']is e['primary']is e['currentWindow']is True and e['id']==e['target']=='pc-model'and type(e['pointerId'])is int and e['pointerId']==pid and old['at']<=e['at']<=now['completedAt']for e in a['events'][len(previous):])
    if now['ordinal']==old['ordinal']:assert now['lastDraw']==old['lastDraw']and now['completedAt']==old['completedAt']
  return row
 wait_capture="""([n,id,kind,x,y])=>{const rows=window.__pcQA.events.slice(n);return rows.some(e=>e.type===kind&&e.id==='pc-model'&&e.target==='pc-model'&&e.currentWindow&&e.trusted&&e.primary&&e.pointerType==='mouse'&&e.pointerId===id&&e.nativeLost===false&&e.captureMeta&&Object.values(e.captureMeta).every(v=>v===true))&&rows.some(e=>e.type==='pointermove'&&e.id==='pc-model'&&e.target==='pc-model'&&e.currentWindow&&e.trusted&&e.primary&&e.pointerType==='mouse'&&e.pointerId===id&&e.button===-1&&e.buttons===1&&e.x===x&&e.y===y&&e.nativeLost===false)}"""
 try:
  attempt('position-down',points['down']);p.mouse.move(*points['down']);before=phase('before-down',points['down']);start=len(before['audit']['events'])
  attempt('down',points['down']);p.mouse.down();a=qa.audit(p);downs=[e for e in a['events'][start:]if e['type']=='pointerdown'and e['id']=='pc-model'];pid=downs[0]['pointerId']if len(downs)==1 else None
  held=phase('down-issued',points['down'],a);assert len(downs)==1 and capture_motion_event(downs[0],'pointerdown',pid,points['down']);proof['pointerId']=pid;save()
  lastPoint=points['pre-release-move'];attempt('pre-release-move',lastPoint);p.mouse.move(*lastPoint);phase('before-got-wait',lastPoint)
  p.wait_for_function(wait_capture,arg=[start,pid,'gotpointercapture',*lastPoint],timeout=30000);got=phase('got-observed',lastPoint);es=got['audit']['events'][start:];gots=[e for e in es if capture_native_event(e,'gotpointercapture',pid)];moves=[e for e in es if capture_motion_event(e,'pointermove',pid,lastPoint)]
  assert len(gots)==len(moves)==1 and downs[0]['at']<=gots[0]['at']and downs[0]['at']<=moves[0]['at']and not any(e['type']=='pointerup'and e['pointerId']==pid for e in es)
  releaseOffset=len(got['audit']['events']);attempt('release',lastPoint)
  proof['release']=p.locator('#pc-model').evaluate("(e,id)=>{const before=e.hasPointerCapture(id);if(!before||e!==document.getElementById('pc-model')||e.ownerDocument!==document||!e.isConnected)throw Error('missing current native capture');e.releasePointerCapture(id);return {id,before,after:e.hasPointerCapture(id),sameCurrentCanvas:e===document.getElementById('pc-model'),ownerDocument:e.ownerDocument===document,connected:e.isConnected}}",pid);save()
  assert set(proof['release'])=={'id','before','after','sameCurrentCanvas','ownerDocument','connected'}and type(proof['release']['id'])is int and proof['release']['id']==pid and proof['release']['after']is False and all(proof['release'][k]is True for k in ['before','sameCurrentCanvas','ownerDocument','connected']);phase('released',lastPoint)
  lastPoint=points['post-release-move'];attempt('post-release-move',lastPoint);p.mouse.move(*lastPoint);phase('before-lost-wait',lastPoint)
  p.wait_for_function(wait_capture,arg=[releaseOffset,pid,'lostpointercapture',*lastPoint],timeout=30000);lost=phase('lost-observed',lastPoint);es=lost['audit']['events'][releaseOffset:];losses=[e for e in es if capture_native_event(e,'lostpointercapture',pid)];moves=[e for e in es if capture_motion_event(e,'pointermove',pid,lastPoint)]
  assert len(losses)==len(moves)==1 and gots[0]['at']<=losses[0]['at']and not any(e['type']=='pointerup'and e['pointerId']==pid for e in es)
  upOffset=len(lost['audit']['events']);attempt('up',lastPoint);p.mouse.up();phase('up-issued',lastPoint)
  p.wait_for_function("([n,id,x,y])=>window.__pcQA.events.slice(n).some(e=>e.type==='pointerup'&&e.id==='pc-model'&&e.target==='pc-model'&&e.currentWindow&&e.trusted&&e.primary&&e.pointerType==='mouse'&&e.pointerId===id&&e.button===0&&e.buttons===0&&e.x===x&&e.y===y&&e.nativeLost===false)",arg=[upOffset,pid,*lastPoint],timeout=30000);final=phase('up-observed',lastPoint);ups=[e for e in final['audit']['events'][upOffset:]if capture_motion_event(e,'pointerup',pid,lastPoint)]
  assert len(ups)==1 and losses[0]['at']<=ups[0]['at']and final['audit']['raw']==accepted['raw']and final['audit']['writes']==accepted['writes'];proof.update(down=downs[0],got=gots[0],lost=losses[0],up=ups[0]);save()
  return held['audit'],final['audit'],proof
 except Exception:
  proof['failure']=traceback.format_exc();save()
  try:phase('failure',lastPoint,strict=False)
  except Exception:proof['failureSnapshotError']=traceback.format_exc();save()
  raise
def pointer_case(qa):
 p=qa.open(seed=None);qa.ready(p);qa.flush(p,native_only='pre-pointer-geometry',final=False);preflush=qa.nativeOnlyReceipts[-1];g=Geometry(qa,p);g.enable()
 try:
  initial=g.view('bench');other=g.view('inputs');pair,near=coarse_pointer_pair(initial,other);supplement=None
  if pair is None:
   # Only the original strict-empty coarse grid can authorize the bounded
   # integer supplement. Choose the first actually actionable differing
   # coarse center in the existing fixed roster; do not invent a target.
   assert near;anchor=near[0];g.supplementCenter=[anchor[0]['hit']['x'],anchor[0]['hit']['y']]
   a=g.view('bench');b=g.view('inputs');g.supplementCenter=None
   supplement={'center':a['supplementCenter'],'radius':4,'anchor':anchor,'bench':a,'inputs':b};qa.save('pointer-supplement-planning.json',{'originalBench':initial,'originalInputs':other,'supplement':supplement})
   pair=qualify_supplement(initial,other,supplement);assert pair is not None
  bench=g.view('bench');assert initial['camera']==bench['camera'] and initial['rect']==bench['rect'];target=bench['plans']['AI4']
  assert all(initial[k]==bench[k]for k in ['body','parts','membership','cross'])and not bench['supplemental']
 finally:mouseLedger=g.close_pointer_ledger('mouse',preflush)
 def fresh():return qa.audit(p)
 p.locator('#pc-model').scroll_into_view_if_needed();qa.group('pointer-readonly-cdp-planning-detached',bench=bench,other=other,originalBench=initial,supplement=supplement,changedTarget=pair,geometryEvidence=mouseLedger,scope='read-only geometry setup; all subsequent native pointer events unpaused')
 before=fresh();p.evaluate("()=>{document.getElementById('pc-model').dispatchEvent(new PointerEvent('pointerdown',{pointerId:123,pointerType:'mouse',isPrimary:true,button:0,buttons:1,bubbles:true,clientX:10,clientY:10}))}")
 after=fresh();assert after['draws']==before['draws']and after['raw']==before['raw']and after['writes']==before['writes']and not qa.errors;qa.group('unpaused-unknown-synthetic-123-inert',before=before,after=after)
 before=fresh();p.mouse.click(target['x'],target['y'],button='right');p.keyboard.press('Escape');p.mouse.click(target['x'],target['y'],button='middle');p.keyboard.press('Escape');after=fresh();assert after['raw']is None and after['writes']==before['writes'];es=after['events'][len(before['events']):];assert {e['button']for e in es if e['trusted']and e['type']=='pointerdown'and e['id']=='pc-model'}=={1,2};qa.group('unpaused-real-right-aux-no-commit',before=before,after=after,events=es)
 before=fresh();x,y=pair[0]['hit']['x'],pair[0]['hit']['y'];p.mouse.move(x,y);p.mouse.down();p.locator('[data-pc-view="inputs"]').focus();p.keyboard.press('Enter');p.mouse.up();after=fresh();assert after['raw'] is None and not after['writes'];events=after['events'][len(before['events']):];assert any(e['trusted']and e['view']=='inputs'and e['type']=='click'for e in events)and any(e['trusted']and e['type']=='pointerup'and e['id']=='pc-model'for e in events);qa.group('unpaused-trusted-stale-view-no-commit',events=events,after=after)
 qa.click(p,'[data-pc-view="bench"]');p.locator('#pc-model').scroll_into_view_if_needed();rect=p.locator('#pc-model').evaluate('e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}');assert rect==bench['rect'];x,y=target['x'],target['y']
 p.mouse.move(x,y);p.mouse.down();held=fresh();pid=[e['pointerId']for e in held['events']if e['trusted']and e['id']=='pc-model'and e['type']=='pointerdown'][-1];assert p.locator('#pc-model').evaluate('(e,id)=>e.hasPointerCapture(id)',pid)
 p.evaluate("""([id,x,y])=>{const c=document.getElementById('pc-model');for(const type of ['pointermove','pointerup'])document.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'mouse',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,bubbles:true,clientX:x+50,clientY:y+30}));for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture'])c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'mouse',isPrimary:true,button:0,buttons:type==='pointerdown'?1:0,bubbles:true,clientX:x,clientY:y}))}""",[pid,x,y])
 fake=fresh();assert fake['draws']==held['draws']and fake['reads']==held['reads']and fake['raw']==held['raw']and fake['writes']==held['writes'];assert p.locator('#pc-model').evaluate('(e,id)=>e.hasPointerCapture(id)',pid);p.mouse.up();p.wait_for_function("()=>window.__pcQA.dom().motion==='false'&&JSON.parse(window.__pcQA.raw()||'null')?.checkpoint?.firstInput===4")
 accepted=fresh();assert len(accepted['writes'])==1 and json.loads(accepted['raw'])['events']==[{'action':'map','value':4}];qa.record('pointer-trusted-AI4',accepted['raw']);qa.group('unpaused-live-primary-synthetic-direct-doc-no-retirement',held=held,fake=fake,accepted=accepted)
 qa.click(p,'[data-pc-view="bench"]');p.locator('#pc-model').scroll_into_view_if_needed();rect=p.locator('#pc-model').evaluate('e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}');assert rect==bench['rect']
 held,final,loss=capture_lifecycle_case(qa,p,bench,accepted);qa.group('unpaused-real-lost-capture-no-commit',held=held,after=final,receipt=loss);qa.record('pointer-final',final['raw']);qa.close(p)
 p=qa.open(seed=None,touch=True);qa.ready(p);qa.flush(p,native_only='pre-touch-geometry',final=False);preflush=qa.nativeOnlyReceipts[-1];g=Geometry(qa,p);g.enable()
 try:touchView=g.view('inputs');w=touchView['plans']['AI4']
 finally:touchLedger=g.close_pointer_ledger('touch',preflush)
 cd=p.context.new_cdp_session(p);cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':w['x'],'y':w['y'],'id':1}]});p.wait_for_function("()=>window.__pcQA.events.some(x=>x.trusted&&x.type==='pointerdown'&&x.pointerType==='touch')");cd.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});p.wait_for_function("()=>window.__pcQA.events.some(x=>x.trusted&&x.type==='pointercancel'&&x.pointerType==='touch')");a=qa.audit(p);assert a['raw'] is None and not a['writes'];p.touchscreen.tap(w['x'],w['y']);p.wait_for_function("()=>window.__pcQA.dom().motion==='false'&&JSON.parse(window.__pcQA.raw()||'null')?.checkpoint?.firstInput===4");b=qa.audit(p);assert len(b['writes'])==1;qa.record('pointer-trusted-touch-after-cancel',b['raw']);qa.group('unpaused-native-touch-cancel-and-successor',before=a,after=b,planned=w,sourceView=touchView,geometryEvidence=touchLedger);cd.detach();qa.close(p)
