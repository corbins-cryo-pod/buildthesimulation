"""QA-only CDP geometry observation; no timing, authority or state substitution."""
import json,math,pathlib,traceback
from PIL import Image
from playwright.sync_api import expect
LABELS=['Identification_Nikon','Identification_ECLIPSE','Identification_Ts2-FL','StageMicrometer_identifier','Objective_inscription_0','Objective_inscription_1','Head_identification','Head_rear_label']
POSES=['whole','holder','turret','focus','stage','camera','tray']
MACRO_WHEEL=-1200
MACRO_SCALE=.95**12
# Pinned original POSES.holder target and exact Three r182 target-clamp
# order, not the nominal vector alone. Vector3.divideScalar(length||1)
# multiplies by its reciprocal; clampLength then multiplies by clamped length.
# OrbitControls cursor is zero, minTargetRadius=0, maxTargetRadius=Infinity.
HOLDER_TARGET_NOMINAL=[-.035,.203,0]
def holder_target_effective():
 x,y,z=HOLDER_TARGET_NOMINAL
 r=math.sqrt(x*x+y*y+z*z)
 q=1/(r or 1)
 scale=max(0,min(math.inf,r))
 return [(v*q)*scale for v in (x,y,z)]
class Geometry:
 def __init__(self,qa,p):
  self.qa,self.p=qa,p;self.loc=qa.locator;self.cdp=p.context.new_cdp_session(p);self.cdp.send('Debugger.enable');self.fail=None;self.rows=[];self.breakpoints={}
  self.cdp.on('Debugger.paused',self.paused)
 def install(self,name,loc):
  r=self.cdp.send('Debugger.setBreakpointByUrl',{'url':self.qa.base+self.loc['path'],'lineNumber':loc['line'],'columnNumber':loc['column']})
  self.breakpoints[r['breakpointId']]=name;self.qa.save('geometry-breakpoints.json',{'active':self.breakpoints,'last':r,'requested':loc})
 def enable(self):
  self.install('view',self.loc['view']['loc']);self.install('hit',self.loc['hitLoc'])
  for i,m in enumerate(self.loc['motion']):self.install('motion'+str(i),m['loc'])
 def evaluate(self,frame,expression):
  r=self.cdp.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':expression,'returnByValue':True,'silent':False})
  if 'exceptionDetails'in r:raise AssertionError(r['exceptionDetails'])
  if 'value'not in r['result']:raise AssertionError('CDP geometry value missing')
  return r['result']['value']
 def view_expression(self):
  g,c,ctor,o=self.loc['rig'],self.loc['camera'],self.loc['rayCtor'],self.loc['zoomSite']['orbit']
  return """((g,c,ray,o)=>{const cv=document.getElementById('mm-model'),b=cv.getBoundingClientRect(),v=new c.position.constructor();
   c.updateMatrixWorld(true);g.root.updateMatrixWorld(true);
   const vis=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true},bounds=[Infinity,Infinity,-Infinity,-Infinity,Infinity,-Infinity],labels={},counts={meshes:0,vertices:0},p2=(x,y)=>({x:(x+1)*b.width/2+b.x,y:(1-y)*b.height/2+b.y});
   const names=LABELS,head=g.model.getObjectByName('Head_identification'),back=g.model.getObjectByName('Head_rear_label');
   if(!head?.isMesh||!back?.isMesh||head.parent!==back.parent||head.parent.name!=='CameraSystem'||head.material.name!=='White ink'||back.material.name!=='Black anodized stage')throw Error('Exact authored head glyph/backing identity mismatch');
   const sourceBacking={glyph:{name:head.name,uuid:head.uuid,parentUUID:head.parent.uuid,parentName:head.parent.name,material:head.material.name,sourceNode:148,sourceMesh:124},backing:{name:back.name,uuid:back.uuid,parentUUID:back.parent.uuid,parentName:back.parent.name,material:back.material.name,sourceNode:149,sourceMesh:125}};
   g.root.traverse(o=>{if(!o.isMesh||!vis(o))return;counts.meshes++;const pos=o.geometry.attributes.position,bb=[Infinity,Infinity,-Infinity,-Infinity];
    for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(c);counts.vertices++;bounds[0]=Math.min(bounds[0],v.x);bounds[1]=Math.min(bounds[1],v.y);bounds[2]=Math.max(bounds[2],v.x);bounds[3]=Math.max(bounds[3],v.y);bounds[4]=Math.min(bounds[4],v.z);bounds[5]=Math.max(bounds[5],v.z);bb[0]=Math.min(bb[0],v.x);bb[1]=Math.min(bb[1],v.y);bb[2]=Math.max(bb[2],v.x);bb[3]=Math.max(bb[3],v.y)}
    if(names.includes(o.name)){const a=p2(bb[0],bb[3]),z=p2(bb[2],bb[1]);labels[o.name]={uuid:o.uuid,parentUUID:o.parent.uuid,ndc:bb,css:{x:a.x-b.x,y:a.y-b.y,w:z.x-a.x,h:z.y-a.y},samples:[],support:[]}}
   });
   const cast=(x,y)=>{if(x<b.left||x>b.right||y<b.top||y>b.bottom||document.elementFromPoint(x,y)!==cv)return null;
    ray.setFromCamera({x:2*(x-b.left)/b.width-1,y:1-2*(y-b.top)/b.height},c);const h=g.firstHit(ray);let rulerHit=false;const lineage=[];if(h)for(let n=h.object;n;n=n.parent){lineage.push(n.uuid);if(n===g.ruler)rulerHit=true}return h?{name:h.name,action:h.action,uuid:h.object.uuid,distance:h.distance,x,y,rulerHit,lineage,material:h.object.material?.name??null}:null};
   const plans={},hits={};for(let y=4;y<60;y++)for(let x=4;x<80;x++){const X=b.x+x*b.width/84,Y=b.y+y*b.height/64,h=cast(X,Y);if(!h||!h.action)continue;hits[h.action]=(hits[h.action]||0)+1;const key=h.action==='transfer'&&h.rulerHit?'ruler-transfer':h.action;if(plans[key]&&plans[h.action])continue;
    const neighbours=[[0,0],[-2,0],[2,0],[0,-2],[0,2]].map(([u,w])=>cast(X+u,Y+w));
    if(neighbours.every(z=>z&&z.action===h.action&&z.uuid===h.uuid)){if(!plans[key])plans[key]={...h,neighbours};if(!plans[h.action])plans[h.action]={...h,neighbours}}
   }
   for(const info of Object.values(labels)){const s=info.css;
    if(s.w<=0||s.h<=0||s.x<0||s.y<0||s.x+s.w>b.width||s.y+s.h>b.height)continue;
    // Source glyph mesh only, with native screenshot contrast against nearest
    // physical non-glyph support in the same authored source assembly.
    const nx=Math.min(29,Math.max(9,Math.ceil(s.w*devicePixelRatio))),ny=Math.min(19,Math.max(9,Math.ceil(s.h*devicePixelRatio)));
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const X=b.x+s.x+(x+.5)*s.w/nx,Y=b.y+s.y+(y+.5)*s.h/ny,h=cast(X,Y);if(!h)continue;const r={x:X-b.x,y:Y-b.y,name:h.name,uuid:h.uuid,distance:h.distance,lineage:h.lineage,material:h.material};if(h.uuid===info.uuid)info.samples.push(r);else if(h.lineage.includes(info.parentUUID)&&(!names.includes(h.name)||(info.uuid===head.uuid&&h.name===back.name&&h.uuid===back.uuid&&h.material==='Black anodized stage')))info.support.push(r)}
   }
   return {camera:{position:c.position.toArray(),quaternion:c.quaternion.toArray(),matrixWorld:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),aspect:c.aspect,fov:c.fov,zoom:c.zoom,target:o.target.toArray(),zoomSpeed:o.zoomSpeed,zoomToCursor:o.zoomToCursor,minDistance:o.minDistance,maxDistance:o.maxDistance},sourceBacking,rect:{x:b.x,y:b.y,w:b.width,h:b.height},bitmap:[cv.width,cv.height],dpr:devicePixelRatio,wholeNDC:bounds,counts,labels,plans,hits,ruler:{uuid:g.ruler.uuid,world:g.ruler.matrixWorld.toArray(),visible:g.ruler.visible,parent:g.ruler.parent.name},alternateVisible:g.alternate.visible,pose:g.sourcePose(),bodyUUID:g.model.uuid};
  })(RIG,CAM,new RAYCTOR(),ORBIT)""".replace('RIG',g).replace('CAM',c).replace('RAYCTOR',ctor).replace('ORBIT',o).replace('LABELS',json.dumps(LABELS))
 def paused(self,event):
  try:
   names=[self.breakpoints[x]for x in event.get('hitBreakpoints',[])if x in self.breakpoints]
   if not names:return
   assert len(names)==1 and len(self.rows)<500
   name=names[0];f=event['callFrames'][0];base={'name':name,'location':f['location'],'url':f.get('url'),'hitBreakpoints':event['hitBreakpoints']}
   if name in ('view','wheel'):row=self.evaluate(f,self.view_expression())
   elif name=='hit':
    g,h=self.loc['rig'],self.loc['hit'];row=self.evaluate(f,"((g,h)=>({hit:h?{name:h.name,uuid:h.object.uuid,action:h.action,mesh:h.object.isMesh,distance:h.distance,point:h.point.toArray()}:null,ruler:{uuid:g.ruler.uuid,world:g.ruler.matrixWorld.toArray()},pose:g.sourcePose()}))("+g+","+h+")")
   else:
    m=self.loc['motion'][int(name[-1])];g=self.loc['rig'];row=self.evaluate(f,"((g,points,progress)=>({points:points.map(p=>p.toArray()),progress,ruler:{uuid:g.ruler.uuid,position:g.ruler.position.toArray(),world:g.ruler.matrixWorld.toArray()},pose:g.sourcePose()}))("+g+","+m['points']+","+m['progress']+")")
   self.rows.append({**base,**row});self.qa.pauses=self.rows;self.qa.save('geometry-pauses.json',self.rows)
  except Exception:
   self.fail=traceback.format_exc();self.qa.save('geometry-pause-error.json',self.fail)
  finally:
   try:self.cdp.send('Debugger.resume')
   except Exception:pass
 def check(self):
  if self.fail:raise AssertionError(self.fail)
 def view(self,name):
  n=len(self.rows);self.p.locator('#mm-model').scroll_into_view_if_needed();self.qa.click(self.p,'[data-mm-view="'+name+'"]')
  self.p.wait_for_function("()=>document.getElementById('mm-model').dataset.ready==='true'")
  self.check();rows=[x for x in self.rows[n:]if x['name']=='view'];assert len(rows)==1,(name,rows)
  row=rows[0];assert row['dpr']==1 and row['camera']['fov']==35 and abs(row['camera']['aspect']-row['rect']['w']/row['rect']['h'])<.01
  assert not row['alternateVisible'] and row['ruler']['visible'] and row['counts']['meshes']>=120 and row['counts']['vertices']>10000
  assert all(math.isfinite(v)for v in row['wholeNDC'])
  return row
 def wheel_macro(self,baseline):
  # Fixed native wheel macro, not a per-model fit. Three r182 default
  # pixel-mode dolly scale=.95**abs(-1200*.01), unchanged original camera.
  p=self.p;qa=self.qa;before=qa.audit(p);camera=baseline['camera'];b=baseline['rect']
  assert camera['zoomSpeed']==1 and camera['zoomToCursor'] is False and camera['minDistance']==.055 and camera['maxDistance']==2.4 and camera['target']==holder_target_effective() and camera['zoom']==1
  n=len(self.rows);self.install('wheel',self.loc['zoomSite']['loc'])
  try:
   x=b['x']+b['w']/2;y=b['y']+b['h']/2;p.mouse.move(x,y);p.mouse.wheel(0,MACRO_WHEEL)
   p.wait_for_function("([n,e])=>window.__mmQA.draws>n&&window.__mmQA.events.slice(e).some(v=>v.type==='wheel'&&v.id==='mm-model'&&v.trusted)",arg=[before['draws'],len(before['events'])],timeout=90000);self.check()
  finally:
   for k,v in list(self.breakpoints.items()):
    if v=='wheel':self.cdp.send('Debugger.removeBreakpoint',{'breakpointId':k});del self.breakpoints[k]
  rows=[r for r in self.rows[n:]if r['name']=='wheel'];after=qa.audit(p);events=[e for e in after['events'][len(before['events']):]if e['type']=='wheel']
  receipt={'baseline':baseline,'observed':rows,'events':events,'before':before,'after':after,'declaredDeltaY':MACRO_WHEEL,'declaredScale':MACRO_SCALE,'nominalHolderTarget':HOLDER_TARGET_NOMINAL,'effectiveHolderTarget':holder_target_effective(),'declaredSource':'Three r182 native OrbitControls default wheel pixel-mode dolly, no adaptive fit','expectedPosition':[t+(v-t)*MACRO_SCALE for t,v in zip(camera['target'],camera['position'])]}
  qa.save('actual-native-wheel-'+after['dom']['theme']+'-preassert.json',receipt)
  assert len(rows)==1 and len(events)==1 and events[0]['trusted']and events[0]['id']=='mm-model'and events[0]['target']=='mm-model'and events[0]['currentWindow']and events[0]['deltaMode']==0 and events[0]['deltaX']==0 and events[0]['deltaY']==MACRO_WHEEL and not events[0]['ctrlKey']
  assert abs(events[0]['x']-x)<=1 and abs(events[0]['y']-y)<=1
  metric=rows[0];c=metric['camera'];assert max(abs(a-b)for a,b in zip(c['position'],receipt['expectedPosition']))<1e-9
  assert max(abs(a-b)for a,b in zip(c['quaternion'],camera['quaternion']))<1e-12
  assert all(c[k]==camera[k]for k in ['target','projection','aspect','fov','zoom','zoomSpeed','zoomToCursor','minDistance','maxDistance'])
  assert metric['bitmap']==baseline['bitmap']and metric['ruler']==baseline['ruler']and metric['sourceBacking']==baseline['sourceBacking']and metric['bodyUUID']==baseline['bodyUUID']and metric['pose']==baseline['pose']and not metric['alternateVisible']and metric['dpr']==1
  assert before['dom']['authority']==after['dom']['authority']=='true'and not after['dom']['canvas']['hidden'] and all(before[k]==after[k]for k in ['raw','writes','leases','sources'])
  return metric,receipt
 def ray_action(self,view,want,action=None,value=None):
  plan=self.view(view);key='ruler-transfer' if want=='transfer' else want;assert key in plan['plans'],(view,key,plan['hits'])
  target=plan['plans'][key];before=self.qa.audit(self.p);n=len(self.rows);raw=before['raw'];rev=len(json.loads(raw)['events'])if raw else 0
  self.p.mouse.click(target['x'],target['y'])
  if action is not None:
   self.p.wait_for_function("([n,a,v])=>{const r=window.__mmQA.raw();return r!==null&&JSON.parse(r).events[n]?.action===a&&JSON.parse(r).events[n]?.value===v}",arg=[rev,action,value],timeout=90000)
   if action in ('seat','return'):self.p.wait_for_function("a=>document.getElementById('mm-location').textContent===(a==='seat'?'Seated on source holder':'Parked on inert tray')",arg=action,timeout=90000)
  self.check();after=self.qa.audit(self.p);rows=self.rows[n:];actual=[x for x in rows if x['name']=='hit'];real=[x for x in after['events'][len(before['events']):]if x['type'] in ('pointerdown','pointerup') and x['id']=='mm-model'and x['trusted']]
  receipt={'view':view,'planned':target,'actual':actual,'before':before,'after':after,'event':real,'motion':[x for x in rows if x['name'].startswith('motion')],'sourceView':plan}
  self.qa.save('ray-'+want+'-'+str(rev)+'-preassert.json',receipt)
  assert len(actual)==1 and actual[0]['hit']['name']==target['name'] and actual[0]['hit']['uuid']==target['uuid'] and actual[0]['hit']['action']==want and actual[0]['hit']['mesh']
  assert [e['type']for e in real]==['pointerdown','pointerup'] and real[0]['pointerId'] is not None and real[0]['pointerId']==real[1]['pointerId'] and all(abs(e['x']-target['x'])<=1 and abs(e['y']-target['y'])<=1 for e in real)
  if want=='transfer':assert target['rulerHit']
  if action is None:assert after['raw']==raw and after['writes']==before['writes']
  else:assert len(json.loads(after['raw'])['events'])==rev+1 and len(after['writes'])==len(before['writes'])+1;self.qa.record('native-'+action+'-'+str(rev+1),after['raw'])
  self.qa.group('actual-native-source-'+want+'-'+str(rev),receipt=receipt)
  return receipt
 def static(self):
  plan=self.view('camera');b=plan['rect'];x=b['x']+b['w']/2;y=b['y']+b['h']/2;before=self.qa.audit(self.p);n=len(self.rows);self.p.mouse.click(x,y);self.check();after=self.qa.audit(self.p);rows=[r for r in self.rows[n:]if r['name']=='hit']
  r={'hits':rows,'before':before,'after':after,'view':plan};self.qa.save('static-refusal-preassert.json',r);assert len(rows)==1 and rows[0]['hit']and rows[0]['hit']['action'] is None and rows[0]['hit']['mesh'] and after['raw']==before['raw']and after['writes']==before['writes']
  real=[e for e in after['events'][len(before['events']):]if e['type'] in ('pointerdown','pointerup') and e['id']=='mm-model'and e['trusted']];assert [e['type']for e in real]==['pointerdown','pointerup'] and real[0]['pointerId'] is not None and real[0]['pointerId']==real[1]['pointerId'];r['events']=real;self.qa.group('actual-static-source-camera-refusal',receipt=r)
 def close(self):
  for id in list(self.breakpoints):self.cdp.send('Debugger.removeBreakpoint',{'breakpointId':id})
  self.cdp.send('Debugger.disable');self.cdp.detach()
def verify_motion(receipt,direction):
 rows=receipt['motion'];assert rows and len(rows)>=4
 ids={r['ruler']['uuid']for r in rows};assert len(ids)==1
 # Actual source native RAF interpolation contains exact end of every ordered
 # segment, even slow frames. Compare observed positions against source points.
 progress=[r['progress']for r in rows];assert progress[0]==0 and progress[-1]==1 and all(0<=x<=1 for x in progress)and all(a<=b for a,b in zip(progress,progress[1:]))
 assert all(any(abs(v-x)<1e-12 for v in progress)for x in [0,1/3,2/3,1])
 pts=rows[0]['points'];assert all(r['points']==pts for r in rows)
 for r in rows:
  t=r['progress'];step=min(2,math.floor(t*3));f=t*3-step;expected=[a+(b-a)*f for a,b in zip(pts[step],pts[step+1])]
  assert all(abs(x-y)<1e-9 for x,y in zip(expected,r['ruler']['position']))
 assert abs(pts[1][1]-max(pts[0][1],pts[3][1])-.035)<1e-10 and abs(pts[2][1]-pts[1][1])<1e-10
 assert (pts[0][0]<pts[3][0])==(direction=='seat')
 return {'uuid':next(iter(ids)),'points':pts,'frames':len(rows),'progress':progress}
def label_crops(qa,view,shot,theme,name):
 im=Image.open(qa.out/shot['path']).convert('RGB');w,h=im.size;css=view['rect'];rows={}
 for label,r in view['labels'].items():
  box=r['css'];samples=r['samples']
  if not samples or box['w']<=0 or box['h']<=0:continue
  x0=max(0,math.floor(box['x']*w/css['w'])-2);y0=max(0,math.floor(box['y']*h/css['h'])-2)
  x1=min(w,math.ceil((box['x']+box['w'])*w/css['w'])+2);y1=min(h,math.ceil((box['y']+box['h'])*h/css['h'])+2)
  if x1<=x0 or y1<=y0:continue
  crop=im.crop((x0,y0,x1,y1));filename='label-crops/'+theme+'-'+name+'-'+label+'.png';f=qa.out/filename;f.parent.mkdir(parents=True,exist_ok=True);crop.save(f)
  def pixels(s):
   return [dict(sample=v,pixel=[min(w-1,max(0,int(v['x']*w/css['w']))),min(h-1,max(0,int(v['y']*h/css['h'])))])for v in s]
  own=pixels(samples);support=pixels(r['support'])
  for v in own+support:v['rgb']=list(im.getpixel(tuple(v['pixel'])))
  # Probe directly ray-identified original glyph mesh and nearby actual
  # support mesh pixels, not arbitrary colors from the bounding box.
  # This qualifies visible authored glyph contrast only, NOT OCR/readability.
  def luma(v):return (2126*v['rgb'][0]+7152*v['rgb'][1]+722*v['rgb'][2])/10000
  distinctOwn={tuple(v['pixel']):v for v in own};distinctSupport={tuple(v['pixel']):v for v in support if tuple(v['pixel'])not in distinctOwn}
  pairs=[]
  for x in distinctOwn.values():
   available=[v for v in distinctSupport.values()if max(abs(x['pixel'][k]-v['pixel'][k])for k in (0,1))<=max(3,math.ceil(box['h']*h/css['h']/2))]
   if available:
    y=min(available,key=lambda v:(sum((x['pixel'][k]-v['pixel'][k])**2 for k in (0,1)),v['pixel']))
    pairs.append({'glyph':x['pixel'],'support':y['pixel'],'contrast':abs(luma(x)-luma(y))})
  contrast=sum(x['contrast']>=24 for x in pairs)
  rows[label]={'crop':filename,'sha256':__import__('hashlib').sha256(f.read_bytes()).hexdigest(),'size':list(crop.size),'cropRect':[x0,y0,x1,y1],'sourceImage':shot['path'],'sourceImageSHA256':shot['sha256'],'projectedPixelHeight':box['h']*h/css['h'],'actualNearestSamples':samples,'actualNearestSupport':r['support'],'correspondingPixels':own,'supportPixels':support,'distinctGlyphPixels':len(distinctOwn),'distinctSupportPixels':len(distinctSupport),'contrastPairs':pairs,'contrastAtLeast24':contrast,'distinctCropColors':len(set(crop.getdata())),'qualification':'actual visible authored glyph mesh and nearby same-assembly support contrast, not text readability'}
 return rows
def label_qualified(x):
 return bool(x and x['projectedPixelHeight']>=6 and x['distinctGlyphPixels']>=2 and x['distinctSupportPixels']>=2 and x['contrastAtLeast24']>=2 and x['distinctCropColors']>2)
def visual_case(qa):
 p=qa.open(seed=None);qa.ready(p);qa.flush(p);g=Geometry(qa,p);g.enable()
 try:
  g.static()
  # Operator points at true original visible source holder/slide/tray;
  # the planned ray is read-only and actual trusted pointerup is separate.
  seat=g.ray_action('tray','transfer','seat');first=verify_motion(seat,'seat')
  focus=g.ray_action('focus','focus');assert focus['after']['dom']['values']['selection']=='Source fine focus selected'
  f0=focus['sourceView']['pose'];qa.trusted_action(p,'focus',1);f1=g.view('focus')['pose'];qa.trusted_action(p,'focus',-1);f2=g.view('focus')['pose']
  stage=g.ray_action('stage','stage');assert stage['after']['dom']['values']['selection']=='Source stage dial selected'
  s0=stage['sourceView']['pose'];qa.trusted_action(p,'stageX',10);sx=g.view('stage')['pose'];qa.trusted_action(p,'stageX',-10);s1=g.view('stage')['pose']
  qa.trusted_action(p,'stageY',10);sy=g.view('stage')['pose'];qa.trusted_action(p,'stageY',-10);s2=g.view('stage')['pose']
  qa.trusted_action(p,'capture');index=g.ray_action('turret','index','index');o0=index['sourceView']['pose'];o1=g.view('turret')['pose'];qa.trusted_action(p,'capture')
  metric={'focusBaseline':f0,'focusPlus':f1,'focusRestored':f2,'stageBaseline':s0,'stageXPlus':sx,'stageXRestored':s1,'stageYPlus':sy,'stageYRestored':s2,'indexBefore':o0,'indexAfter':o1}
  qa.save('native-mechanism-metric-preassert.json',metric)
  assert abs(f1['focus'][13]-f0['focus'][13]-0.5e-6)<1e-12 and f1['knobs'][0]!=f0['knobs'][0]and f1['knobs'][1]!=f0['knobs'][1]and f0==f2
  assert abs(sx['carrier'][12]-s0['carrier'][12]+10e-6)<1e-12 and abs(sx['ruler'][12]-s0['ruler'][12]+10e-6)<1e-12 and s0==s1
  assert abs(sy['carrier'][14]-s1['carrier'][14]-10e-6)<1e-12 and abs(sy['ruler'][14]-s1['ruler'][14]-10e-6)<1e-12 and s1==s2
  t=-2*math.pi/5;co,si=math.cos(t),math.sin(t);rot=[co,0,-si,0,0,1,0,0,si,0,co,0,0,0,0,1]
  expected=[sum(o0['turret'][row+4*k]*rot[k+4*col] for k in range(4))for col in range(4)for row in range(4)]
  assert max(abs(a-b)for a,b in zip(expected,o1['turret']))<1e-9 and o0['ruler']==o1['ruler']
  qa.group('native-source-index-focus-stage-metric',receipt=metric)
  ten=qa.actual_raster(p,'mm-ten');twenty=qa.actual_raster(p,'mm-twenty')
  # Same field and focus are restored, and the existing solver's local
  # deterministic images match the original source expected matched raster.
  expected=qa.seeds['records']['matched']['frames'];assert [ten['sha256'],twenty['sha256']]==[x['pixelSHA256']for x in expected]
  qa.group('source-native-optical-and-motion',seat=first,raster=[ten,twenty],index=index['actual'][0])
  matched={};all_labels={};backdrops={}
  for theme in ['light','dark']:
   if p.evaluate('document.documentElement.dataset.theme')!=theme:
    d=qa.audit(p)['draws'];qa.theme(p);p.wait_for_function('n=>window.__mmQA.draws>n',arg=d)
   for name in POSES:
    metric=g.view(name);img=qa.shot(p,theme+'-'+name,'#mm-model');after=qa.audit(p);labels=label_crops(qa,metric,img,theme,name);all_labels[(theme,name)]=labels
    q={'metric':metric,'image':img,'labels':labels,'after':after,'backdrop':qa.backdrop(p,img)}
    qa.save('metric-'+theme+'-'+name+'.json',q)
    # Scientific, authority and true source identity immediately strict.
    assert metric['ruler']['uuid']==first['uuid'] and after['dom']['authority']=='true' and not after['dom']['canvas']['hidden']
    if name=='whole' and not (max(map(abs,metric['wholeNDC'][:4]))<.99 and -1<metric['wholeNDC'][4]<metric['wholeNDC'][5]<1):qa.visual_failures.append({'theme':theme,'pose':name,'reason':'visible original whole body bounds clipped','bounds':metric['wholeNDC']})
    if theme=='light':
     matched[name]=metric;backdrops[name]=q['backdrop']
    else:
     left=matched[name]
     assert metric['camera']==left['camera'] and metric['bitmap']==left['bitmap']and metric['ruler']['world']==left['ruler']['world']and metric['bodyUUID']==left['bodyUUID']
     if backdrops[name]['css']==q['backdrop']['css']:qa.visual_failures.append({'theme':theme,'pose':name,'reason':'unchanged canvas theme CSS','light':backdrops[name],'dark':q['backdrop']})
     if name=='whole':
      try:qa.palette_compare(backdrops[name],q['backdrop'])
      except AssertionError:qa.visual_failures.append({'theme':theme,'pose':name,'reason':'unchanged/insufficient actual canvas theme pixels','light':backdrops[name],'dark':q['backdrop']})
    qa.group('actual-fixed-metric-'+theme+'-'+name,receipt=q)
  # Original 14 fixed captures remain exact. The failed original ruler
  # size is reported, not relabeled as passed or replaced by auto-fit.
  for theme in ['light','dark']:
   original=[all_labels[(theme,n)].get('StageMicrometer_identifier')for n in ['holder','tray']]
   qa.group('actual-original-ruler-label-scale-'+theme,original=[{'pose':n,'projectedPixelHeight':x['projectedPixelHeight']if x else None,'originalQualified':label_qualified(x)}for n,x in zip(['holder','tray'],original)],scope='original fixed view; not claimed readable; separate explicit zoom macro')
   head=all_labels[(theme,'camera')].get('Head_identification')
   if not label_qualified(head):qa.visual_failures.append({'theme':theme,'label':'Head_identification','reason':'actual authored glyph/backing patch lacks strict native contrast (not readability)','candidates':[head]if head else []})
  macroMatched=None
  for theme in ['light','dark']:
   if p.evaluate('document.documentElement.dataset.theme')!=theme:
    d=qa.audit(p)['draws'];qa.theme(p);p.wait_for_function('n=>window.__mmQA.draws>n',arg=d)
   fixed=g.view('holder');assert fixed['camera']==matched['holder']['camera']and fixed['ruler']==matched['holder']['ruler']and fixed['pose']==matched['holder']['pose']
   metric,wheel=g.wheel_macro(fixed)
   if macroMatched is None:macroMatched=metric
   else:assert metric['camera']==macroMatched['camera']and metric['ruler']==macroMatched['ruler']and metric['bitmap']==macroMatched['bitmap']and metric['pose']==macroMatched['pose']
   img=qa.shot(p,theme+'-holder-native-wheel-macro','#mm-model');labels=label_crops(qa,metric,img,theme,'holder-native-wheel-macro');after=qa.audit(p)
   actual={'metric':metric,'image':img,'labels':labels,'wheel':wheel,'after':after,'scope':'supplemental same declared native wheel macro; original 14 untouched; not whole view or text readability'}
   qa.save('metric-'+theme+'-holder-native-wheel-macro.json',actual)
   assert all(after[k]==wheel['before'][k]for k in ['raw','writes','leases','sources']) and after['dom']['authority']=='true'
   if not label_qualified(labels.get('StageMicrometer_identifier')):qa.visual_failures.append({'theme':theme,'label':'StageMicrometer_identifier','reason':'supplemental actual native wheel glyph/support does not meet original contrast/height threshold','candidates':[labels.get('StageMicrometer_identifier')]})
   restored=g.view('holder');assert restored['camera']==fixed['camera']and restored['ruler']==fixed['ruler']and restored['pose']==fixed['pose']
   actual['restored']=restored;qa.group('actual-supplemental-native-wheel-'+theme,receipt=actual)
  # Return by source holder or actual slide. Use known holder pose.
  returned=g.ray_action('holder','transfer','return');last=verify_motion(returned,'return')
  assert first['uuid']==last['uuid']
  qa.group('native-same-original-ruler-return',seat=first,returned=last,final=g.view('tray'))
  qa.record('visual-final',qa.raw(p));qa.save('visual-failures.json',qa.visual_failures)
 finally:g.close()
 qa.close(p)
