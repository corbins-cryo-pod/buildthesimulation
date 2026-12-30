"""QA-only actual CDP source geometry inspection; never used in authority/timing cases."""
import json,math,pathlib,traceback
from PIL import Image
POSES=['bench','front','rear','side','work']
CONTACTS=['WE','WS','RE','CE']
class Geometry:
 def __init__(self,qa,p):
  self.qa,self.p=qa,p;self.loc=qa.locator;self.cdp=p.context.new_cdp_session(p);self.cdp.send('Debugger.enable');self.fail=None;self.rows=[];self.breakpoints={};self.cdp.on('Debugger.paused',self.paused)
 def install(self,name,loc):
  r=self.cdp.send('Debugger.setBreakpointByUrl',{'url':self.qa.base+self.loc['path'],'lineNumber':loc['line'],'columnNumber':loc['column']});self.breakpoints[r['breakpointId']]=name;self.qa.save('geometry-breakpoints.json',{'active':self.breakpoints,'last':r,'requested':loc})
 def enable(self):
  self.install('view',self.loc['view']['loc']);self.install('hit',self.loc['hitLoc'])
 def evaluate(self,frame,expression):
  r=self.cdp.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':expression,'returnByValue':True,'silent':False})
  if 'exceptionDetails'in r:raise AssertionError(r['exceptionDetails'])
  assert 'value'in r['result'];return r['result']['value']
 def view_expression(self):
  g,c,ctor,o=self.loc['rig'],self.loc['camera'],self.loc['rayCtor'],self.loc['view']['orbit']
  return """((g,c,ray,o)=>{const cv=document.getElementById('pc-model'),b=cv.getBoundingClientRect(),v=new c.position.constructor();c.updateMatrixWorld(true);g.root.updateMatrixWorld(true);
   const vis=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true},bounds=[Infinity,Infinity,-Infinity,-Infinity,Infinity,-Infinity],counts={meshes:0,vertices:0},nameUUID={},sources={},plans={},labels={},p2=(x,y)=>({x:(x+1)*b.width/2+b.x,y:(1-y)*b.height/2+b.y});
   const names=['housing','front_inscriptions','plug','trunk','rear_rocker','rear_power','front_db25','dummy_cell','port_WE','port_WS','port_RE','port_CE','lead_WE','lead_WS','lead_RE','lead_CE','Detached original tip WE','Detached original tip WS','Detached original tip RE','Detached original tip CE'];
   g.root.traverse(n=>{if(nameUUID[n.uuid])throw Error('Duplicate original UUID');nameUUID[n.uuid]=n});
   const project=n=>{const bb=[Infinity,Infinity,-Infinity,-Infinity];let mesh=0,verts=0;const materials=new Set();n.traverse(o=>{if(!o.isMesh||!vis(o))return;mesh++;const a=o.geometry.attributes.position,ix=o.geometry.index;let first=0,last=ix?ix.count:a.count;if(o.geometry.drawRange.count!==Infinity){first=Math.max(first,o.geometry.drawRange.start);last=Math.min(last,first+o.geometry.drawRange.count)}
     for(let k=first;k<last;k++){const i=ix?ix.getX(k):k;v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);verts++;bb[0]=Math.min(bb[0],v.x);bb[1]=Math.min(bb[1],v.y);bb[2]=Math.max(bb[2],v.x);bb[3]=Math.max(bb[3],v.y)}for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m.name)});if(!verts)return null;const a=p2(bb[0],bb[3]),z=p2(bb[2],bb[1]);return{uuid:n.uuid,name:n.name,world:n.matrixWorld.toArray(),visible:vis(n),mesh,verts,materials:[...materials],ndc:bb,css:{x:a.x,y:a.y,w:z.x-a.x,h:z.y-a.y}}};
   g.root.traverse(o=>{if(!o.isMesh||!vis(o))return;counts.meshes++;const a=o.geometry.attributes.position,ix=o.geometry.index;let first=0,last=ix?ix.count:a.count;if(o.geometry.drawRange.count!==Infinity){first=Math.max(first,o.geometry.drawRange.start);last=Math.min(last,first+o.geometry.drawRange.count)}for(let k=first;k<last;k++){const i=ix?ix.getX(k):k;v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);counts.vertices++;bounds[0]=Math.min(bounds[0],v.x);bounds[1]=Math.min(bounds[1],v.y);bounds[2]=Math.max(bounds[2],v.x);bounds[3]=Math.max(bounds[3],v.y);bounds[4]=Math.min(bounds[4],v.z);bounds[5]=Math.max(bounds[5],v.z)}});
   const cast=(x,y)=>{if(x<b.left||x>b.right||y<b.top||y>b.bottom||document.elementFromPoint(x,y)!==cv)return null;ray.setFromCamera({x:2*(x-b.left)/b.width-1,y:1-2*(y-b.top)/b.height},c);const h=g.firstHit(ray);if(!h)return null;const n=nameUUID[h.uuid],lineage=[];for(let a=n;a;a=a.parent)lineage.push(a.uuid);return {name:h.object,uuid:h.uuid,source:h.source,sourceUUID:h.sourceUUID,action:h.action,inferred:h.inferred,distance:h.distance,point:h.point.toArray(),x,y,lineage,material:n.material?.name??null}};
   for(const name of names){const n=g.root.getObjectByName(name);if(!n)continue;const q=project(n);if(!q)continue;sources[name]=q;const a=q.css,points=[];if(a.w<.25||a.h<.25)continue;
    // Deterministic source projected silhouette bounding grid; every point
    // goes through actual complete visible scene, never source-only raycast.
    const nx=Math.min(25,Math.max(7,Math.ceil(a.w/2))),ny=Math.min(25,Math.max(7,Math.ceil(a.h/2)));
    for(let yi=0;yi<ny;yi++)for(let xi=0;xi<nx;xi++){const X=Math.round(a.x+(xi+.5)*a.w/nx),Y=Math.round(a.y+(yi+.5)*a.h/ny),h=cast(X,Y);if(!h)continue;if(h.lineage.includes(q.uuid))points.push(h)}
    const candidates=points.sort((a,b)=>Math.abs(a.x-(q.css.x+q.css.w/2))+Math.abs(a.y-(q.css.y+q.css.h/2))-Math.abs(b.x-(q.css.x+q.css.w/2))-Math.abs(b.y-(q.css.y+q.css.h/2)));
    for(const h of candidates){const ns=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([x,y])=>cast(h.x+x,h.y+y));if(ns.every(z=>z&&z.uuid===h.uuid&&z.action===h.action)){plans[name]={...h,neighbours:ns,sourceProjectedUUID:q.uuid};break}}
   }
   const ins=g.model.getObjectByName('front_inscriptions'),cream=ins?.getObjectByName('Cube015'),navy=ins?.getObjectByName('Cube015_1'),ink=ins?.getObjectByName('Cube015_2');if(!cream?.isMesh||!navy?.isMesh||!ink?.isMesh||cream.material.name!=='cream'||navy.material.name!=='navy'||ink.material.name!=='ink'||cream.parent!==ins||navy.parent!==ins||ink.parent!==ins)throw Error('Exact authored front-inscription source glyph/backing identity absent');const inscriptionSource={parentUUID:ins.uuid,cream:{uuid:cream.uuid,material:cream.material.name,sourceNode:1,sourcePrimitive:0},navy:{uuid:navy.uuid,material:navy.material.name,sourceNode:1,sourcePrimitive:1},ink:{uuid:ink.uuid,material:ink.material.name,sourceNode:1,sourcePrimitive:2}};ins.traverse(n=>{if(![navy,ink].includes(n)||!vis(n))return;const v=project(n);if(!v)return;const a=v.css,samples=[],support=[];for(let y=0;y<19;y++)for(let x=0;x<29;x++){const X=a.x+(x+.5)*a.w/29,Y=a.y+(y+.5)*a.h/19,h=cast(X,Y);if(!h)continue;const row={...h,x:X-b.x,y:Y-b.y};if(h.uuid===n.uuid)samples.push(row);else if(h.lineage.includes(g.model.uuid)&&(!h.lineage.includes(ins.uuid)||h.uuid===cream.uuid&&h.material==='cream'))support.push(row)}labels[n.uuid]={...v,css:{x:a.x-b.x,y:a.y-b.y,w:a.w,h:a.h},samples,support}});
   const enclosure={names:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};for(const n of g.model.children)if(/^(housing|front_inscriptions|front_db25|rear_io|rear_power|rear_rocker|led_)/.test(n.name)){enclosure.names.push(n.name);n.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);for(let k=0;k<3;k++){enclosure.lo[k]=Math.min(enclosure.lo[k],v.getComponent(k));enclosure.hi[k]=Math.max(enclosure.hi[k],v.getComponent(k))}}})}enclosure.mm=enclosure.hi.map((x,i)=>(x-enclosure.lo[i])*1000);
   const part=n=>({uuid:n.uuid,world:n.matrixWorld.toArray(),position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray(),visible:vis(n),name:n.name});
   return {camera:{position:c.position.toArray(),quaternion:c.quaternion.toArray(),matrixWorld:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),aspect:c.aspect,fov:c.fov,zoom:c.zoom,target:o.target.toArray(),minDistance:o.minDistance,maxDistance:o.maxDistance},rect:{x:b.x,y:b.y,w:b.width,h:b.height},bitmap:[cv.width,cv.height],dpr:devicePixelRatio,wholeNDC:bounds,counts,sources,plans,labels,inscriptionSource,enclosure,body:part(g.model),originalChildren:g.model.children.map(part),plug:part(g.plug),rocker:part(g.rocker),leads:Object.fromEntries(Object.entries(g.leadRows).map(([k,r])=>[k,{source:part(r.source),tip:part(r.tip),port:part(r.port),curve:part(r.curve.m),receipt:r.receipt,tipDrawRange:r.tip.geometry.drawRange,tipIndexCount:r.tip.geometry.index.count,tipPositionCount:r.tip.geometry.attributes.position.count,tipSource:r.tip.userData.sourceUUID}]))};
  })(RIG,CAM,new RAYCTOR(),ORBIT)""".replace('RIG',g).replace('CAM',c).replace('RAYCTOR',ctor).replace('ORBIT',o)
 def paused(self,event):
  try:
   names=[self.breakpoints[x]for x in event.get('hitBreakpoints',[])if x in self.breakpoints]
   if not names:return
   assert len(names)==1 and len(self.rows)<300;name=names[0];f=event['callFrames'][0]
   base={'name':name,'location':f['location'],'url':f.get('url'),'hitBreakpoints':event['hitBreakpoints']}
   if name=='view':row=self.evaluate(f,self.view_expression())
   else:
    g,h=self.loc['rig'],self.loc['hit'];row=self.evaluate(f,"((g,h)=>({hit:h?{name:h.object,uuid:h.uuid,source:h.source,sourceUUID:h.sourceUUID,action:h.action,inferred:h.inferred,distance:h.distance,point:h.point.toArray()}:null,bodyUUID:g.model.uuid}))("+g+","+h+")")
   self.rows.append({**base,**row});self.qa.pauses=self.rows;self.qa.save('geometry-pauses.json',self.rows)
  except Exception:self.fail=traceback.format_exc();self.qa.save('geometry-pause-error.json',self.fail)
  finally:
   try:self.cdp.send('Debugger.resume')
   except Exception:pass
 def check(self):
  if self.fail:raise AssertionError(self.fail)
 def view(self,name):
  n=len(self.rows);self.p.locator('#pc-model').scroll_into_view_if_needed();self.qa.click(self.p,'[data-pc-view="'+name+'"]');self.p.locator('#pc-model').scroll_into_view_if_needed();self.check();rows=[x for x in self.rows[n:]if x['name']=='view'];assert len(rows)==1,(name,rows)
  row=rows[0];actualRect=self.p.locator('#pc-model').evaluate("e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}}");assert actualRect==row['rect'],('canvas position moved after observed source view',actualRect,row['rect']);assert row['dpr']==1 and row['camera']['fov']==35 and abs(row['camera']['aspect']-row['rect']['w']/row['rect']['h'])<.01 and row['body']['scale']==[1,1,1] and row['counts']['meshes']>=23 and row['counts']['vertices']>=19000*3
  assert all(math.isfinite(v)for v in row['wholeNDC']) and len(row['originalChildren'])==23
  for k,r in row['leads'].items():assert r['receipt']['source']=='lead_'+k and r['receipt']['tipTriangles']==52 and r['receipt']['cableTriangles']==152 and r['tipIndexCount']==156 and r['tipPositionCount']==174 and r['tipSource']==r['source']['uuid']
  return row
 def ray_action(self,view,want,action=None,reference=None):
  plan=self.view(view);assert want in plan['plans'],(view,want,list(plan['plans']));target=plan['plans'][want];assert target['action']==action if action is not None else target['action'] is None
  before=self.qa.audit(self.p);n=len(self.rows);rev=len(json.loads(before['raw'])['events'])if before['raw']else 0
  # Pointer position is measured from original camera/canvas and exact full-scene nearest receipt.
  self.p.mouse.click(target['x'],target['y'])
  if action is not None:self.p.wait_for_function("([n,a])=>{const r=window.__pcQA.raw();return r!==null&&JSON.parse(r).events[n]?.action===a&&window.__pcQA.dom().motion==='false'}",arg=[rev,'connector'if action=='cable'else action],timeout=90000)
  self.check();after=self.qa.audit(self.p);actual=[x for x in self.rows[n:]if x['name']=='hit'];real=[x for x in after['events'][len(before['events']):]if x['type']in('pointerdown','pointerup')and x['id']=='pc-model']
  receipt={'view':view,'planned':target,'actual':actual,'before':before,'after':after,'event':real,'sourceView':plan,'scope':'CDP read-only geometry case; not unpaused timing/performance'};self.qa.save('ray-'+want+'-'+str(rev)+'-preassert.json',receipt)
  assert len(actual)==1 and actual[0]['hit']['uuid']==target['uuid']and actual[0]['hit']['action']==action and actual[0]['hit']['sourceUUID']==target['sourceUUID'] and actual[0]['hit']['source']==target['source']
  assert [e['type']for e in real]==['pointerdown','pointerup']and real[0]['pointerId']==real[1]['pointerId']and all(e['trusted']and e['primary']and e['button']==0 and abs(e['x']-target['x'])<=1 and abs(e['y']-target['y'])<=1 for e in real)and [e['buttons']for e in real]==[1,0]
  if action is None:assert after['raw']==before['raw']and after['writes']==before['writes']
  else:assert len(json.loads(after['raw'])['events'])==rev+1 and len(after['writes'])==len(before['writes'])+1;self.qa.record('native-'+action+'-'+str(rev+1),after['raw'])
  if reference:assert actual[0]['hit']['sourceUUID']==reference
  self.qa.group('actual-native-source-'+want+'-'+str(rev),receipt=receipt);return receipt
 def close(self):
  for id in list(self.breakpoints):self.cdp.send('Debugger.removeBreakpoint',{'breakpointId':id})
  self.cdp.send('Debugger.disable');self.cdp.detach()
def label_crops(qa,view,shot,theme,name):
 im=Image.open(qa.out/shot['path']).convert('RGB');w,h=im.size;css=view['rect'];rows={}
 for id,r in view['labels'].items():
  b=r['css'];samples=r['samples'];support=r['support'];x0=max(0,math.floor(b['x']*w/css['w']));y0=max(0,math.floor(b['y']*h/css['h']));x1=min(w,math.ceil((b['x']+b['w'])*w/css['w']));y1=min(h,math.ceil((b['y']+b['h'])*h/css['h']));
  if not samples or not support or x0>=x1 or y0>=y1:continue
  crop=im.crop((x0,y0,x1,y1));file=qa.out/'label-crops'/f'{theme}-{name}-{id}.png';file.parent.mkdir(parents=True,exist_ok=True);crop.save(file)
  def pixels(s):
   out=[]
   for v in s:
    xy=(math.floor(v['x']*w/css['w']),math.floor(v['y']*h/css['h']));
    if 0<=xy[0]<w and 0<=xy[1]<h:out.append({'sample':v,'xy':list(xy),'rgb':list(im.getpixel(xy))})
   return out
  own=pixels(samples);other=pixels(support);distinct={tuple(v['xy']):v for v in own};bg={tuple(v['xy']):v for v in other if tuple(v['xy'])not in distinct};pairs=[]
  for p in distinct.values():
   close=[v for v in bg.values()if max(abs(v['xy'][k]-p['xy'][k])for k in [0,1])<=max(3,math.ceil(b['h']/2))]
   if close:
    q=min(close,key=lambda v:(sum((p['xy'][k]-v['xy'][k])**2 for k in [0,1]),v['xy']));l=lambda x:sum(a*b for a,b in zip(x['rgb'],[.2126,.7152,.0722]));pairs.append({'glyph':p['xy'],'support':q['xy'],'contrast':abs(l(p)-l(q))})
  rows[id]={'sourceName':r['name'],'materials':r['materials'],'crop':str(file.relative_to(qa.out)),'sha256':__import__('hashlib').sha256(file.read_bytes()).hexdigest(),'cropRect':[x0,y0,x1,y1],'size':list(crop.size),'sourceImage':shot['path'],'sourceImageSHA256':shot['sha256'],'projectedPixelHeight':b['h']*h/css['h'],'own':own,'support':other,'distinctOwn':len(distinct),'distinctSupport':len(bg),'contrastPairs':pairs,'contrastAtLeast24':sum(p['contrast']>=24 for p in pairs),'qualification':'Actual original source front-inscription visible patch, geometric identity and local contrast, not OCR or measured legibility'}
 return rows

def visual_case(qa):
 p=qa.open(seed=None);qa.ready(p);qa.flush(p,native_only='pre-geometry',final=False);g=Geometry(qa,p);g.enable()
 try:
  initial={name:g.view(name)for name in POSES};body=initial['bench']['body']['uuid'];assert all(x['body']['uuid']==body for x in initial.values())
  def choose(want):
   return next(name for name in POSES if want in initial[name]['plans'])
  g.ray_action(choose('housing'),'housing',None)
  # Actual primary native source actions in the source-geometry observation case.
  for k in CONTACTS:
   name='lead_'+k;receipt=g.ray_action(choose(name),name,'lead:'+k);initial['work']=g.view('work');r=initial['work']['leads'][k];assert r['source']['visible']is False and r['tip']['visible']is True and r['curve']['visible'] is True and r['tipSource']==r['source']['uuid'];assert r['tip']['position'][0]==r['source']['position'][0] and r['tip']['position'][2]==r['source']['position'][2] and abs(r['tip']['position'][1]-r['source']['position'][1]-.018)<1e-12
   tip='Detached original tip '+k;view=next((n for n in ['work','bench','side','front','rear'] if tip in g.view(n)['plans']),None);assert view is not None;g.ray_action(view,tip,'lead:'+k,reference=r['source']['uuid']);r2=g.view('work')['leads'][k];assert r2['source']==r['source']|{'visible':True} and not r2['tip']['visible']and not r2['curve']['visible']and r2['source']['uuid']==r['source']['uuid'];qa.group('same-source-tip-original-virtual-18mm-'+k,detached=r,reseated=r2)
  q=g.ray_action(choose('plug'),'plug','cable');before=q['sourceView']['plug'];after=g.view(q['view'])['plug'];assert after['uuid']==before['uuid']and after['position'][:2]==before['position'][:2] and abs(after['position'][2]-before['position'][2]-.025)<1e-12;qa.group('same-source-plug-virtual-25mm',before=before,after=after)
  g.ray_action(q['view'],'plug','cable',reference=before['uuid']);r=g.ray_action(choose('rear_rocker'),'rear_rocker','power');q=g.view(r['view'])['rocker'];assert q['uuid']==r['sourceView']['rocker']['uuid'] and q['quaternion']!=r['sourceView']['rocker']['quaternion'];g.ray_action(r['view'],'rear_rocker','power',reference=q['uuid'])
  # Matched ordinary source camera compositions: no model fitting, no projection substitution.
  matched={};backdrops={};all_labels={};raw=qa.raw(p)
  nominal=[90,190,270];authored=[90.02960295419172,190.00823999755852,273.3780361147393]
  for theme in ['light','dark']:
   if p.evaluate('document.documentElement.dataset.theme')!=theme:
    d=qa.audit(p)['draws'];qa.theme(p);p.wait_for_function('n=>window.__pcQA.draws>n',arg=d)
   for name in POSES:
    metric=g.view(name);img=qa.shot(p,theme+'-'+name,'#pc-model');after=qa.audit(p);labels=label_crops(qa,metric,img,theme,name);bg=qa.backdrop(p,img);receipt={'metric':metric,'image':img,'labels':labels,'after':after,'backdrop':bg};qa.save('metric-'+theme+'-'+name+'.json',receipt)
    assert len(metric['enclosure']['names'])==10 and all(abs(a-b)<1e-6 for a,b in zip(metric['enclosure']['mm'],authored))and all(abs(a-b)<=3.5 for a,b in zip(metric['enclosure']['mm'],nominal))
    assert metric['body']['uuid']==body and after['raw']==raw and after['dom']['authority']=='true'and not after['dom']['canvas']['hidden'];all_labels[(theme,name)]=labels
    if name=='bench' and not(max(map(abs,metric['wholeNDC'][:4]))<.99 and -1<metric['wholeNDC'][4]<metric['wholeNDC'][5]<1):qa.visual_failures.append({'theme':theme,'pose':name,'reason':'fixed ordinary whole scene projected clipping','bounds':metric['wholeNDC']})
    if theme=='light':matched[name]=metric;backdrops[name]=bg
    else:
     old=matched[name];assert all(old[k]==metric[k]for k in ['camera','bitmap','body','originalChildren','plug','rocker','leads','wholeNDC','counts','enclosure','inscriptionSource']);qa.palette_compare(backdrops[name],bg)
    qa.group('matched-source-metric-'+theme+'-'+name,receipt=receipt)
  for theme in ['light','dark']:
   candidates=[x for name in POSES for x in all_labels[(theme,name)].values()if x['materials']in [['ink'],['navy']] and x['projectedPixelHeight']>=6 and x['distinctOwn']>=2 and x['distinctSupport']>=2 and x['contrastAtLeast24']>=2]
   if not candidates:qa.visual_failures.append({'theme':theme,'reason':'no source front-inscription native projected/contrast patch qualified; no readability claim'})
  # Separate actual unpaused primary / auxiliary / chord check at the original
  # source rocker, after read-only CDP plan and full debugger removal. No fake input.
  v=g.view('rear');target=v['plans']['rear_rocker'];g.close();g=None;p.locator('#pc-model').scroll_into_view_if_needed();b=qa.audit(p);start=len(b['events']);x,y=target['x'],target['y'];assert p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id',[x,y])=='pc-model'
  negatives=[]
  for button,num,mask in [('right',2,2),('middle',1,4)]:
   before=qa.audit(p);p.mouse.click(x,y,button=button);p.wait_for_timeout(30);after=qa.audit(p);events=[e for e in after['events'][len(before['events']):]if e['type']in ['pointerdown','pointerup']and e['id']=='pc-model'];assert len(events)==2 and all(e['trusted']and e['primary']and e['button']==num for e in events) and [e['buttons']for e in events]==[mask,0] and after['raw']==before['raw']and after['writes']==before['writes'];negatives.append({'button':button,'before':before,'after':after,'events':events})
  before=qa.audit(p);p.mouse.move(x,y);p.mouse.down(button='right');p.mouse.down(button='left');p.mouse.up(button='left');p.mouse.up(button='right');p.wait_for_timeout(50);a=qa.audit(p);negative=[e for e in a['events'][len(before['events']):]if e['type']in ['pointerdown','pointerup','mousedown','mouseup']and e['id']=='pc-model'];assert all(e['trusted']for e in negative)and any(e['type']=='mousedown'and e['button']==0 and e['buttons']==3 for e in negative)and any(e['type']=='mouseup'and e['button']==0 and e['buttons']==2 for e in negative) and a['raw']==b['raw']and a['writes']==b['writes'];qa.group('unpaused-native-right-aux-chord-source-refusal',target=target,before=b,after=a,individual=negatives,chord=negative,image=qa.shot(p,'unpaused-aux-refusal','#pc-model'))
  p.mouse.click(x,y);rev=len(json.loads(a['raw'])['events']);p.wait_for_function("n=>JSON.parse(window.__pcQA.raw()).events[n]?.action==='power'",arg=rev);end=qa.audit(p);events=[e for e in end['events'][len(a['events']):]if e['type']in ['pointerdown','pointerup']and e['id']=='pc-model'];assert len(end['writes'])==len(a['writes'])+1 and len(events)==2 and all(e['trusted']and e['primary']and e['button']==0 for e in events)and [e['buttons']for e in events]==[1,0];qa.record('unpaused-primary-power',end['raw']);qa.group('unpaused-native-primary-exact-source-positive',planned=target,before=a,after=end,event=events,image=qa.shot(p,'unpaused-primary-power','#pc-model'))
 finally:
  if g:g.close()
 qa.close(p)
 # Fresh actual software touch context: native two-pointer negative plus one
 # native primary positive. CDP Input events are emulated, not physical touch.
 p=qa.open(seed=None,touch=True);qa.ready(p);g=Geometry(qa,p);g.enable()
 try:
  v=g.view('rear');target=v['plans']['rear_rocker'];static=v['plans']['housing']
 finally:g.close()
 qa.flush(p,native_only='pre-touch',final=False);before=qa.audit(p);assert abs(target['x']-static['x'])+abs(target['y']-static['y'])>8;cdp=p.context.new_cdp_session(p)
 pts=[{'x':static['x'],'y':static['y'],'id':1},{'x':target['x'],'y':target['y'],'id':2}];
 try:
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pts[:1]});cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pts});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 finally:cdp.detach()
 p.wait_for_timeout(50);after=qa.audit(p);events=[e for e in after['events'][len(before['events']):]if e['type']in ['pointerdown','pointerup','pointercancel']and e['id']=='pc-model'];assert after['raw'] is None and not after['writes'] and all(e['trusted']and e['pointerType']=='touch'for e in events);other=[e for e in events if e['type']=='pointerdown'and e['primary']is False and abs(e['x']-target['x'])<=1 and abs(e['y']-target['y'])<=1];assert len(other)==1 and any(e['pointerId']==other[0]['pointerId']and e['type']in ['pointerup','pointercancel']for e in events);qa.group('unpaused-native-software-nonprimary-touch-refusal',before=before,after=after,target=target,static=static,events=events,image=qa.shot(p,'unpaused-nonprimary-touch-refusal','#pc-model'))
 # Restore exact original named camera through ordinary source control after
 # touch recognizer, then genuine native primary emulated tap.
 qa.click(p,'[data-pc-view="rear"]');p.locator('#pc-model').scroll_into_view_if_needed();assert p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id',[target['x'],target['y']])=='pc-model';a=qa.audit(p);p.touchscreen.tap(target['x'],target['y']);p.wait_for_function("()=>JSON.parse(window.__pcQA.raw()).events[0]?.action==='power'");b=qa.audit(p);ev=[e for e in b['events'][len(a['events']):]if e['type']in ['pointerdown','pointerup']and e['id']=='pc-model'];assert len(ev)==2 and all(e['trusted']and e['primary']and e['pointerType']=='touch'and e['button']==0 for e in ev) and [e['buttons']for e in ev]==[1,0]and len(b['writes'])==1;qa.record('unpaused-primary-emulated-touch-power',b['raw']);qa.group('unpaused-native-software-primary-touch-positive',target=target,before=a,after=b,events=ev,image=qa.shot(p,'unpaused-primary-touch-power','#pc-model'));qa.close(p)
