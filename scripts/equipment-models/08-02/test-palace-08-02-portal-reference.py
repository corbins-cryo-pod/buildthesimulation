"""Evidence-only real static Inspect rays. Explicit Fast bootstraps the installed
route only to obtain its actual source-tag/control screen coordinates; normal
Move-mode hover identifies the current static owner after ending that route.
No power/start/move action, no real third-party network, no PDF/image copy.
"""
import argparse, hashlib, json, math, os, runpy, shutil, time, traceback
from copy import deepcopy
from pathlib import Path
from urllib.parse import urlsplit
from html.parser import HTMLParser

KTH='https://www.nanophys.kth.se/nanolab/bonder/bonder.html'
OEM='https://www.kns.com/software/'
PORTAL_BUTTON='Open manufacturer portal'
PORTAL_COPY='Access portal only · licensed manual copy unavailable'
PORTAL_STATUS='Manufacturer portal requested. Manual availability is unverified.'
EDITION='P/N 94500-000D-000-01, ver03/02'
MANUAL_RECORD='K&S 4500 Digital Series Manual Wire Bonders Operations and Maintenance Manual — manufacturer access portal'
CURRENT_CTA='manufacturer technical publications portal (manual availability unverified)'
PATHS={'json':'/simulations/crystal-palace/equipment/08-02.json','current':'/equipment-prototypes/08-02/current/index.html',
 'register':'/simulations/equipment/08-02/','simulator':'/simulations/equipment/08-02/simulator/'}
# Named current routes only; no historical wrapper or archival donor changes.
ARCHIVE_SCOPE='Historical public wrapper excluded; archival source-link rights remain a separate unresolved gate.'

SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
KEY='bts.instrument.08-02.session.v2'
OBSERVER=r"""
// Read-only actual CanvasTexture paint/upload and real default-framebuffer
// draw observation. Never invoke an app method, force a frame or alter GL.
// Keep original args, returns and exceptions; observation errors fail QA.
window.qaRefErrors=[];window.qaRefFrames=[];window.qaRefInputs=[];window.qaRefLosses=[];window.qaRefLatestPaint=null;
const refPaint=new WeakMap(),refTextures=new WeakMap(),refState=new WeakMap();
let refSerial=0,rafSerial=0,currentRAF=null;
const raf=window.requestAnimationFrame;
window.requestAnimationFrame=function(callback){return raf.call(this,function(time){
 const old=currentRAF;currentRAF={serial:++rafSerial,time};
 try{return callback.call(this,time);}finally{currentRAF=old;}
});};
window.addEventListener('webglcontextlost',e=>{if(e.isTrusted&&e.target.matches?.('.palace-stage > canvas'))qaRefLosses.push(performance.now());},true);
for(const type of ['pointerdown','keydown'])window.addEventListener(type,e=>{
 if(e.target.matches?.('.palace-stage > canvas')){
  const last=qaRefFrames.at(-1),box=e.target.getBoundingClientRect(),pointer=type==='pointerdown';
  qaRefInputs.push({type,trusted:e.isTrusted,active:navigator.userActivation.isActive,code:e.code??null,button:e.button??null,primary:e.isPrimary??null,
   time:performance.now(),timeOrigin:performance.timeOrigin,focused:document.activeElement===e.target,
   point:pointer?[e.clientX,e.clientY]:null,hitCanvas:pointer?document.elementFromPoint(e.clientX,e.clientY)===e.target:null,
   rect:[box.x,box.y,box.width,box.height],latestPaint:qaRefLatestPaint,
   frame:last?{serial:last.serial,header:last.header,actualRAF:last.actualRAF,modelView:last.modelView,projection:last.projection,
    viewport:last.viewport,drawingBuffer:last.drawingBuffer}:null});
 }
},true);
const fill=CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText=function(text,...args){
 const value=fill.call(this,text,...args);
 try{
  const c=this.canvas;if(c.width!==1800||c.height!==1240||typeof text!=='string')return value;
  if(text.startsWith('SIMULATION LABORATORY  /  EQUIPMENT REFERENCE  /  ')&&args[0]===55&&args[1]===65)
    {const p={serial:++refSerial,header:text,text:[]};refPaint.set(c,p);qaRefLatestPaint={serial:p.serial,header:p.header};}
  const row=refPaint.get(c);if(row&&row.text.length<128)row.text.push({text,x:args[0],y:args[1],font:this.font});
 }catch(e){qaRefErrors.push(String(e));}
 return value;
};
function state(gl){let s=refState.get(gl);if(!s){s={unit:0,bindings:new Map()};refState.set(gl,s);}return s;}
const W=WebGL2RenderingContext.prototype;
function hook(name,observe){const real=W[name];W[name]=function(...args){const value=real.apply(this,args);
 try{observe(this,args);}catch(e){qaRefErrors.push(name+': '+String(e));}return value;};}
hook('activeTexture',(gl,a)=>{state(gl).unit=a[0]-gl.TEXTURE0;});
hook('bindTexture',(gl,a)=>{if(a[0]===gl.TEXTURE_2D)state(gl).bindings.set(state(gl).unit,a[1]);});
function upload(gl,a){
 if(a[0]!==gl.TEXTURE_2D||a[1]!==0)return;
 const t=state(gl).bindings.get(state(gl).unit);if(!t)return;refTextures.delete(t);
 const canvas=a.find(x=>x instanceof HTMLCanvasElement&&refPaint.has(x));if(!canvas)return;
 const p=refPaint.get(canvas);refTextures.set(t,{serial:p.serial,header:p.header,text:p.text.map(x=>({...x})),width:canvas.width,height:canvas.height});
}
hook('texImage2D',upload);hook('texSubImage2D',upload);
const arr=(a,n)=>a?.length===n&&Array.from(a).every(Number.isFinite)?Array.from(a):null;
hook('drawElements',(gl,a)=>{
 if(!currentRAF||!gl.canvas.matches?.('.palace-stage > canvas')||a[0]!==gl.TRIANGLES||a[1]!==6||a[3]!==0)return;
 const s=state(gl);if(![...s.bindings.values()].some(t=>t&&refTextures.has(t)))return;
 if(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)!==null)return;
 const program=gl.getParameter(gl.CURRENT_PROGRAM),loc=program&&gl.getUniformLocation(program,'map');if(!loc)return;
 const t=s.bindings.get(gl.getUniform(program,loc)),paint=t&&refTextures.get(t);if(!paint)return;
 const matrix=n=>{const l=gl.getUniformLocation(program,n);return l?arr(gl.getUniform(program,l),16):null;};
 const row={...paint,actualRAF:{...currentRAF},drawTime:performance.now(),count:a[1],offset:a[3],
  viewport:arr(gl.getParameter(gl.VIEWPORT),4),modelView:matrix('modelViewMatrix'),projection:matrix('projectionMatrix'),
  drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],contextLost:gl.isContextLost()};
 if(!row.viewport||!row.modelView||!row.projection)return;
 qaRefFrames.push(row);if(qaRefFrames.length>128)qaRefFrames.shift();
});
"""
READ=r"""arg=>{const key=typeof arg==='string'?arg:arg.key,point=typeof arg==='string'?null:arg.point;const root=document.querySelector('[data-palace-vr]'),stage=root?.querySelector(':scope > .palace-stage'),c=stage?.querySelector(':scope > canvas'),gl=c?.getContext('webgl2');
 if(c&&gl&&!window.qaRefRenderer)window.qaRefRenderer={c,gl};
 const q=window.qaRefRenderer,p=c?.getBoundingClientRect(),read=k=>{try{return root?.dataset[k]?JSON.parse(root.dataset[k]):null}catch{return null}};
 const allStorage=Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]);
 return {url:location.href,raw:localStorage.getItem(key),storage:allStorage,browserNow:performance.now(),timeOrigin:performance.timeOrigin,
  hitCanvas:point?document.elementFromPoint(point[0],point[1])===c:null,
  losses:qaRefLosses,loss:gl?.isContextLost()??null,inert:stage?.inert??null,sameCanvas:!!q&&q.c===c,sameContext:!!q&&q.gl===gl,
  canvasConnected:c?.isConnected??null,documentHidden:document.hidden,loadingHidden:stage?.querySelector('.palace-loading')?.hidden??null,
  rect:p?[p.x,p.y,p.width,p.height]:null,buffer:c?[c.width,c.height]:null,viewport:[innerWidth,innerHeight],
  focused:document.activeElement===c,mode:root?.querySelector('.palace-target select')?.value??null,
  routeVisible:!!stage?.querySelector('.culture-strip:not([hidden])'),status:root?.querySelector('.palace-status')?.textContent??null,
  tooltip:stage?.querySelector('.palace-part-tooltip:not([hidden])')?.textContent??'',
  audit:read('wedgeAudit'),render:read('wedgeRender'),iframeCount:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
  guest:document.querySelector('[data-world-status]')?.textContent??null,
  frames:qaRefFrames.slice(-8),latestPaint:qaRefLatestPaint,inputs:qaRefInputs,observerErrors:qaRefErrors};}"""

def numeric(x):return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x)
def vector4(m,v):return [sum(m[i+4*k]*v[k] for k in range(4)) for i in range(4)]
def target(draw,x,y):
    # Actual rendered plane geometry is exactly 2.05m by 2.05*1240/1800,
    # with scale in the actual modelView matrix. No guessed camera/pose.
    if not isinstance(draw,dict) or not all(isinstance(draw.get(k),list) and len(draw[k])==n and all(numeric(v) for v in draw[k]) for k,n in [('modelView',16),('projection',16),('viewport',4),('drawingBuffer',2)]):return None
    if draw.get('width')!=1800 or draw.get('height')!=1240 or draw.get('count')!=6 or draw.get('offset')!=0 or draw.get('contextLost') is not False:return None
    if not (numeric(x) and numeric(y) and 0<x<1800 and 0<y<1240):return None
    p=[(x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0,1]
    clip=vector4(draw['projection'],vector4(draw['modelView'],p))
    if not all(numeric(v) for v in clip) or not clip[3]>0 or any(abs(v)>=clip[3] for v in clip[:3]):return None
    vx,vy,vw,vh=draw['viewport'];bw,bh=draw['drawingBuffer']
    if not (bw>0 and bh>0 and vx>=0 and vy>=0 and vw>0 and vh>0 and vx+vw<=bw and vy+vh<=bh):return None
    f=[(vx+(clip[0]/clip[3]+1)*vw/2)/bw,1-(vy+(clip[1]/clip[3]+1)*vh/2)/bh]
    return f if all(0<v<1 for v in f) else None
def paint_matches(draw,header,expected):
    return (isinstance(draw,dict) and draw.get('header')==header and type(draw.get('serial')) is int and draw['serial']>0
        and isinstance(draw.get('actualRAF'),dict) and type(draw['actualRAF'].get('serial')) is int and draw['actualRAF']['serial']>0
        and target(draw,900,620) is not None and all(any(t.get('text')==v for t in draw.get('text',[])) for v in expected))
# Compare the exact actually drawn source plane, not a stale screenshot.
# A later RAF may be healthy but must use identical projection, pose, texture
# paint serial and framebuffer. All observation is read-only.
def draw_identity(draw):
    if not isinstance(draw,dict) or target(draw,900,620) is None:return None
    return {k:draw[k] for k in ('serial','header','modelView','projection','viewport','drawingBuffer')}

def same_draw(a,b):
    x,y=draw_identity(a),draw_identity(b)
    return x is not None and y is not None and json.dumps(x,sort_keys=True)==json.dumps(y,sort_keys=True) and (
        type(a.get('actualRAF',{}).get('serial')) is int and type(b.get('actualRAF',{}).get('serial')) is int
        and b['actualRAF']['serial']>=a['actualRAF']['serial'])

def prepared_point(state,draw,x,y,pos):
    f=target(draw,x,y);rect=state.get('rect')
    return (f is not None and isinstance(rect,list) and len(rect)==4 and all(numeric(v) for v in rect)
        and rect[2]>0 and rect[3]>0 and state.get('hitCanvas') is True
        and len(pos)==2 and all(numeric(v) for v in pos)
        and all(abs(a-b)<=1e-7 for a,b in zip(pos,[rect[0]+rect[2]*f[0],rect[1]+rect[3]*f[1]])))

def popup_budget_ok(t):
    names=['armMonotonic','commandStartedMonotonic','commandReturnedMonotonic','popupObservedMonotonic','requestMonotonic','pageCreatedMonotonic']
    if not all(numeric(t.get(k)) for k in names) or not numeric(t.get('deadlineMonotonic')):return False
    a,c,d,p,r,e=[t[k] for k in names];end=t['deadlineMonotonic']
    return (abs(end-a-30)<=1e-7 and a<=c<=d<=p<=end and c<=r<=end and c<=e<=end)

def popup_input_ok(event,prepared,kind):
    before=prepared['before'];draw=prepared['draw'];identity=draw_identity(draw)
    frame=event.get('frame');paint=event.get('latestPaint')
    if not (identity and isinstance(frame,dict) and isinstance(paint,dict)
        and event.get('type')==kind and event.get('trusted') is True and event.get('active') is True
        and numeric(event.get('time')) and numeric(before.get('browserNow')) and event['time']>=before['browserNow']
        and numeric(event.get('timeOrigin')) and event['timeOrigin']==before.get('timeOrigin')
        and json.dumps({k:frame.get(k) for k in identity},sort_keys=True)==json.dumps(identity,sort_keys=True)
        and paint.get('serial')==identity['serial'] and paint.get('header')==identity['header']
        and type(frame.get('actualRAF',{}).get('serial')) is int and frame['actualRAF']['serial']>=draw['actualRAF']['serial']
        and event.get('rect')==before.get('rect')):return False
    if kind=='keydown':return event.get('code')=='Enter' and event.get('focused') is True
    point=event.get('point');pos=prepared.get('pos')
    # Browser reports integral CSS client coordinates; at most one pixel
    # quantization on each axis, in addition to exact source action/URL.
    return (event.get('button')==0 and event.get('primary') is True and event.get('hitCanvas') is True
        and isinstance(point,list) and len(point)==2 and pos is not None
        and all(numeric(v) and abs(v-w)<=1 for v,w in zip(point,pos)))

def baseline_contract():
    return runpy.run_path(str(Path(__file__).with_name('test-palace-balanced.py')))

INSTALLED_ROW=[9.26,2.0217,.34,.35,-.11921,1.43,.9]

def installed(q,prior):
    # Require exactly the audited physical owner row/table, complete neutral
    # typed session and bank, exact source plus actual current/rendered parity.
    exact=prior['exact']
    def vec(v,n):return isinstance(v,list) and len(v)==n and all(numeric(x) and abs(x)<1e6 for x in v)
    def positive_dims(v):return isinstance(v,list) and len(v)==2 and all(type(x) is int and x>0 for x in v)
    def source(z):
        if not isinstance(z,dict) or z.get('ready') is not True:return False
        cust=z.get('custody');p=z.get('pose');tag=z.get('sourceTagView')
        if not all(isinstance(x,dict) for x in (cust,p,tag)):return False
        placement=cust.get('placement')
        if not isinstance(placement,dict):return False
        row=placement.get('row')
        if not (set(placement)=={'kind','row','mode','tableId'} and placement.get('kind')=='native-phase-iii'
            and placement.get('mode')=='installed-owner' and placement.get('tableId')=='custom:25' and vec(row,7)
            and all(abs(a-b)<1e-6 for a,b in zip(row,INSTALLED_ROW)) and abs(row[5]-row[6]-.53)<1e-7):return False
        if not (set(cust)=={'schema','stationId','stationKey','modelSha256','placement','mode','isolatedFromPhaseIII','couponSession','accessories','program','evidence'}
            and cust.get('schema')=='bts.palace-native-wedge-custody.v1' and cust.get('stationId')=='08-02'
            and cust.get('stationKey')=='palace.bench.v1.08-02' and cust.get('modelSha256')==SOURCE
            and cust.get('mode')=='coupon' and cust.get('isolatedFromPhaseIII') is True
            and exact(cust.get('couponSession'),prior['NEUTRAL_COUPON']) and exact(cust.get('accessories'),prior['NEUTRAL_ACCESSORIES'])
            and exact(cust.get('program'),prior['EMPTY_PROGRAM']) and cust.get('evidence')==prior['NEUTRAL_EVIDENCE']):return False
        if not (p.get('visible') is True and p.get('readonly') is False and p.get('phase')=='reset'
            and all(p.get(k) is True for k in ('headReady','stageReady','grossReady','neutralHolder','accessoryReady','cycleReady'))
            and all(k in p and p[k] is None for k in ('holding','cycleOwner','dryMotionRefusal','dryProgramRefusal'))
            and p.get('toolProtected') is False and p.get('releaseReady') is False
            and exact(p.get('optics'),prior['NEUTRAL_ACCESSORIES']['settings'])
            and exact(p.get('renderedAccessories'),{'focusCarriageMm':0,'pitchDeg':0,'yawDeg':0,
                'knobTurnDeg':{'focusLeft':0,'focusRight':0,'zoomLeft':0,'zoomRight':0},
                'lifterLeverTurnDeg':0,'headHeightMm':6.6})):return False
        visual=p.get('visualSource')
        if not isinstance(visual,dict):return False
        identity=visual.get('identityPrint');lcd=visual.get('lcd')
        if not (isinstance(identity,dict) and identity.get('attachedToOriginal') is True
            and identity.get('sourceName')=='Enclosure • Muted porcelain enamel'
            and exact(identity.get('printedTriangles'),2) and exact(identity.get('indexedTriangles'),2448)
            and exact(identity.get('groups'),[{'start':0,'count':624,'materialIndex':0},{'start':624,'count':6,'materialIndex':1},{'start':630,'count':6714,'materialIndex':0}])
            and exact(identity.get('textureSize'),[1024,324]) and exact(identity.get('printRect'),[.149,.031,.261,.061])
            and isinstance(lcd,dict) and lcd.get('physicalDisplay') is True
            and exact(lcd.get('rows'),prior['EMPTY_PROGRAM']['lcdRows']) and exact(lcd.get('glyphs'),[])):return False
        samples=tag.get('samples')
        if not (exact(tag.get('sampled'),9) and exact(tag.get('visible'),9) and isinstance(samples,list) and len(samples)==9):return False
        for sample,uv in zip(samples,[[u,v] for u in (.1,.5,.9) for v in (.1,.5,.9)]):
            if not (isinstance(sample,dict) and exact(sample.get('uv'),uv) and sample.get('visible') is True
                and vec(sample.get('screen'),2) and all(0<x<1 for x in sample['screen'])):return False
        rays=z.get('worldRays');controls=z.get('controls')
        if not isinstance(rays,dict) or not isinstance(controls,dict):return False
        ray=rays.get('power');control=controls.get('power')
        return (isinstance(ray,dict) and ray.get('surface')=='Power_Rocker' and vec(ray.get('origin'),3)
            and vec(ray.get('direction'),3) and abs(sum(x*x for x in ray['direction'])-1)<1e-9
            and (ray['origin'][0]-row[0])**2+(ray['origin'][2]-row[1])**2<9
            and vec(control,2) and all(0<x<1 for x in control))
    z=q.get('audit');r=q.get('render')
    return (q.get('raw','missing') is None and q.get('routeVisible') is True and isinstance(r,dict)
        and source(z) and source(r.get('native')) and exact(z,r['native'])
        and r.get('profile')=='fast' and r.get('scenery')=='deferred' and exact(r.get('lightingLoaded'),False)
        and isinstance(r.get('assets'),list) and len(r['assets'])==2 and all(isinstance(x,str) for x in r['assets']) and set(r['assets'])=={'palace','machines'}
        and all(type(r.get(k)) is int and r[k]>0 for k in ('calls','triangles','geometries','textures','nearbyDetail'))
        and positive_dims(q.get('buffer')) and positive_dims(q.get('viewport'))
        and exact(r.get('drawingBuffer'),q['buffer']) and exact(r.get('viewport'),q['viewport']))

def pure():
    d={'width':1800,'height':1240,'count':6,'offset':0,'contextLost':False,'modelView':[1,0,0,0,0,1,0,0,0,0,1,0,0,0,-1.75,1],
       'projection':[.8437,0,0,0,0,1.5398,0,0,0,0,-1.0002,-1,0,0,-.09,0],'viewport':[0,0,1033,566],'drawingBuffer':[1033,566],
       'header':'SIMULATION LABORATORY  /  EQUIPMENT REFERENCE  /  08-02','serial':1,'actualRAF':{'serial':2},'text':[{'text':'Photos'}]}
    assert target(d,900,620)==[.5,.5] and paint_matches(d,d['header'],['Photos'])
    for change in [{'modelView':[0]*16},{'projection':[float('nan')]*16},{'viewport':[0,0,2000,566]},{'drawingBuffer':[0,566]},{'width':1024},{'offset':6},{'contextLost':True},{'serial':True},{'actualRAF':{'serial':False}},{'text':[]}]:
        assert not paint_matches({**d,**change},d['header'],['Photos']),change
    assert target(d,0,620) is None and target(d,1800,620) is None
    # Pure deliberately constructed structural case; actual source artifact is
    # additionally checked independently, never passed off as a new browser run.
    prior=baseline_contract()
    pose={'phase':'reset','visible':True,'readonly':False,'headReady':True,'stageReady':True,'grossReady':True,
        'neutralHolder':True,'accessoryReady':True,'cycleReady':True,'holding':None,'cycleOwner':None,
        'dryMotionRefusal':None,'dryProgramRefusal':None,'toolProtected':False,'releaseReady':False,
        'optics':prior['NEUTRAL_ACCESSORIES']['settings'],'renderedAccessories':{'focusCarriageMm':0,'pitchDeg':0,'yawDeg':0,
            'knobTurnDeg':{'focusLeft':0,'focusRight':0,'zoomLeft':0,'zoomRight':0},'lifterLeverTurnDeg':0,'headHeightMm':6.6},
        'visualSource':{'identityPrint':{'attachedToOriginal':True,'sourceName':'Enclosure • Muted porcelain enamel',
            'printedTriangles':2,'indexedTriangles':2448,'groups':[{'start':0,'count':624,'materialIndex':0},{'start':624,'count':6,'materialIndex':1},{'start':630,'count':6714,'materialIndex':0}],
            'textureSize':[1024,324],'printRect':[.149,.031,.261,.061]},
            'lcd':{'physicalDisplay':True,'rows':prior['EMPTY_PROGRAM']['lcdRows'],'glyphs':[]}}}
    native={'ready':True,'pose':pose,'custody':{'schema':'bts.palace-native-wedge-custody.v1','stationId':'08-02',
        'stationKey':'palace.bench.v1.08-02','modelSha256':SOURCE,'placement':{'kind':'native-phase-iii','row':INSTALLED_ROW,
            'mode':'installed-owner','tableId':'custom:25'},'mode':'coupon','isolatedFromPhaseIII':True,
        'couponSession':prior['NEUTRAL_COUPON'],'accessories':prior['NEUTRAL_ACCESSORIES'],'program':prior['EMPTY_PROGRAM'],
        'evidence':prior['NEUTRAL_EVIDENCE']},'sourceTagView':{'sampled':9,'visible':9,
        'samples':[{'uv':[u,v],'screen':[.4,.5],'visible':True} for u in (.1,.5,.9) for v in (.1,.5,.9)]},
        'worldRays':{'power':{'origin':[9.26,1.62,3.0],'direction':[0,0,-1],'surface':'Power_Rocker'}},
        'controls':{'power':[.4,.5]}}
    q={'raw':None,'routeVisible':True,'buffer':[1033,566],'viewport':[1100,800],'audit':deepcopy(native),
       'render':{'native':deepcopy(native),'profile':'fast','scenery':'deferred','lightingLoaded':False,'assets':['palace','machines'],
        'calls':449,'triangles':1006888,'geometries':780,'textures':64,'nearbyDetail':20,'drawingBuffer':[1033,566],'viewport':[1100,800]}}
    assert installed(q,prior)
    for path,value in [
        (('custody','placement','tableId'),'custom:7'),(('custody','placement','row'),[9.26,2.0417,.34,.35,-.11921,1.43,.9]),
        (('custody','placement','mode'),'temporary'),(('custody','couponSession','revision'),False),
        (('custody','couponSession','setup','power'),True),(('custody','couponSession','operations'),[{}]),
        (('custody','program','memory','revision'),1),(('custody','accessories','observation'),{}),
        (('custody','modelSha256'),'fake'),(('pose','holding'),'mouse'),(('pose','readonly'),True),
        (('pose','renderedAccessories','headHeightMm'),0),(('pose','visualSource','identityPrint','attachedToOriginal'),False),
        (('pose','visualSource','lcd','glyphs'),[{}]),(('sourceTagView','visible'),8),(('sourceTagView','sampled'),True),
        (('sourceTagView','samples'),[]),(('worldRays','power','surface'),'other'),(('controls','power'),[0.4,None])]:
        a=deepcopy(q)
        for n in (a['audit'],a['render']['native']):
            o=n
            for k in path[:-1]:o=o[k]
            o[path[-1]]=value
        assert not installed(a,prior),path
    for key,value in [('raw','not-null'),('routeVisible',False),('buffer',[1033,555]),('viewport',[True,800])]:
        assert not installed({**q,key:value},prior),key
    for key,value in [('profile','balanced'),('scenery','loaded'),('lightingLoaded',True),('calls',True),('assets',['palace','forest']),('nearbyDetail',0)]:
        assert not installed({**q,'render':{**q['render'],key:value}},prior),key
    a=deepcopy(q);a['render']['native']['controls']['power'][0]=.42;assert not installed(a,prior)
    # Constructed timing/identity negatives, not a new actual browser run.
    before={'browserNow':100,'timeOrigin':1000,'rect':[20,30,1000,600],'hitCanvas':True}
    pos=[520,330];prepared={'before':before,'draw':d,'pos':pos}
    assert prepared_point(before,d,900,620,pos) and same_draw(d,d)
    assert not prepared_point({**before,'hitCanvas':False},d,900,620,pos)
    assert not prepared_point({**before,'rect':[20,31,1000,600]},d,900,620,pos)
    assert not same_draw(d,{**d,'serial':2})
    frame={**draw_identity(d),'actualRAF':{'serial':3}}
    event={'type':'pointerdown','trusted':True,'active':True,'time':101,'timeOrigin':1000,
        'frame':frame,'latestPaint':{'serial':1,'header':d['header']},'rect':before['rect'],'point':pos,'button':0,'primary':True,'hitCanvas':True}
    assert popup_input_ok(event,prepared,'pointerdown')
    for change in [{'trusted':False},{'active':False},{'time':99},{'timeOrigin':2000},{'hitCanvas':False},{'point':[522,330]},
        {'latestPaint':{'serial':2,'header':d['header']}},{'frame':{**frame,'actualRAF':{'serial':1}}},
        {'frame':{**frame,'modelView':[0]*16}},{'rect':[20,31,1000,600]}]:
        assert not popup_input_ok({**event,**change},prepared,'pointerdown'),change
    key={**event,'type':'keydown','code':'Enter','focused':True}
    assert popup_input_ok(key,prepared,'keydown') and not popup_input_ok({**key,'focused':False},prepared,'keydown')
    timing={'armMonotonic':10,'deadlineMonotonic':40,'commandStartedMonotonic':11,'commandReturnedMonotonic':21,
        'popupObservedMonotonic':22,'requestMonotonic':20,'pageCreatedMonotonic':21}
    assert popup_budget_ok(timing)
    for change in [{'deadlineMonotonic':41},{'popupObservedMonotonic':40.001},{'requestMonotonic':41},
                   {'pageCreatedMonotonic':41},{'commandReturnedMonotonic':41},{'commandStartedMonotonic':9},{'requestMonotonic':None}]:
        assert not popup_budget_ok({**timing,**change}),change
    # The popup's initial blank document can already be DOMContentLoaded.
    # Require its exact target URL and original separate 30s load budget.
    # This AST check is not a claim of a new browser navigation.
    import ast
    methods=[n for n in ast.walk(ast.parse(Path(__file__).read_text())) if isinstance(n,ast.Call)
        and isinstance(n.func,ast.Attribute) and isinstance(n.func.value,ast.Name) and n.func.value.id=='tab']
    waits=[n for n in methods if n.func.attr in ('wait_for_url','wait_for_load_state')]
    assert len(waits)==1 and waits[0].func.attr=='wait_for_url' and ast.unparse(waits[0])=="tab.wait_for_url(expected, wait_until='domcontentloaded', timeout=30000)"
    assert '' not in (KTH,OEM) and 'about:blank' not in (KTH,OEM)
    origin='http://127.0.0.1:4321'
    row={'id':'08-02','schema':'bts.simulation-laboratory.equipment.v1','media':[],
      'photos':[{'url':KTH,'title':'KTH AlbaNova installed Kulicke & Soffa 4523D photograph','publisher':'KTH Royal Institute of Technology, AlbaNova NanoFabLab','imageOrigin':'facility-photograph','rights':'Link only. Permission to copy, cache, embed or redistribute this material was not established.'}],
      'handbooks':[{'title':MANUAL_RECORD,'edition':EDITION,'publisher':'Kulicke & Soffa','url':OEM,'kind':'manufacturer-guide-resource',
       'rights':'Licensed reading copy unavailable. Manufacturer access portal only; copying, embedding or redistribution is not authorized.',
       'scope':'Specific manual availability via the portal is unverified'}]}
    labels={'current':CURRENT_CTA,'register':MANUAL_RECORD,'simulator':'Manufacturer technical publications portal (manual availability unverified)'}
    receipts={key:{'url':origin+path,'status':200,'contentType':'application/json' if key=='json' else 'text/html',
       'body':json.dumps(row) if key=='json' else '<p>Licensed reading copy unavailable.</p><a href="'+OEM+'">'+labels[key]+'</a>'}
       for key,path in PATHS.items()}
    assert current_sources_ok(receipts,origin)
    for key,field,value in [('json','status',True),('json','url',origin+'/other'),('json','body','{}'),('current','contentType','application/pdf'),
      ('current','body',receipts['current']['body'].replace(OEM,OEM+'#page=25')),('current','body',receipts['current']['body'].replace(CURRENT_CTA,'Read manual PDF')),
      ('current','body',receipts['current']['body']+'<img src="data:image/png;base64,AA">'),
      ('register','body',receipts['register']['body']+'<img src="'+KTH+'">'),
      ('simulator','body',receipts['simulator']['body']+'<a href="https://unverified.example/">device.report</a>')]:
        bad=deepcopy(receipts);bad[key][field]=value;assert not current_sources_ok(bad,origin),(key,field)
    for field,value in [('url',OEM+'#page=25'),('kind','operator-manual'),('edition','other'),('rights','unknown')]:
        bad=deepcopy(receipts);r=deepcopy(row);r['handbooks'][0][field]=value;bad['json']['body']=json.dumps(r);assert not current_sources_ok(bad,origin),field
    bad=deepcopy(receipts);r=deepcopy(row);r['media']=[{'kind':'pdf'}];bad['json']['body']=json.dumps(r);assert not current_sources_ok(bad,origin)
    print('Pure actual-draw projection and strict installed-neutral predicates passed; no actual browser claim.')

class LinkAudit(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.links=[];self.media=[];self.start=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a':self.start.append([a.get('href'),[]])
        if tag in ('img','iframe','object','embed','source','video','audio'):
            self.media.extend(str(a[k]) for k in ('src','data','srcset','poster') if k in a and a[k] is not None)
    def handle_endtag(self,tag):
        if tag=='a' and self.start:
            href,text=self.start.pop();self.links.append((href,' '.join(''.join(text).split())))
    def handle_data(self,data):
        if self.start:self.start[-1][1].append(data)

def current_sources_ok(receipts,origin):
    if not isinstance(receipts,dict) or set(receipts)!=set(PATHS):return False
    for key,path in PATHS.items():
        r=receipts[key]
        if not isinstance(r,dict) or r.get('url')!=origin+path or type(r.get('status')) is not int or r['status']!=200 or not isinstance(r.get('body'),str):return False
        if any(x in r['body'].lower() for x in ('apachepersonal.miun.se','device.report')):return False
        mime=r.get('contentType','')
        if not isinstance(mime,str) or not mime.startswith('application/json' if key=='json' else 'text/html'):return False
    try:row=json.loads(receipts['json']['body'])
    except (ValueError,TypeError):return False
    if not isinstance(row,dict) or row.get('id')!='08-02' or row.get('schema')!='bts.simulation-laboratory.equipment.v1' or row.get('media')!=[]:return False
    docs=row.get('handbooks');photos=row.get('photos')
    if not isinstance(docs,list) or len(docs)!=1 or not isinstance(docs[0],dict) or not isinstance(photos,list) or len(photos)!=1 or not isinstance(photos[0],dict):return False
    d=docs[0];p=photos[0]
    if not (d.get('title')==MANUAL_RECORD and d.get('edition')==EDITION and d.get('publisher')=='Kulicke & Soffa'
        and d.get('url')==OEM and d.get('kind')=='manufacturer-guide-resource'
        and d.get('rights')=='Licensed reading copy unavailable. Manufacturer access portal only; copying, embedding or redistribution is not authorized.'
        and isinstance(d.get('scope'),str) and 'Specific manual availability via the portal is unverified' in d['scope']
        and p.get('url')==KTH and p.get('title')=='KTH AlbaNova installed Kulicke & Soffa 4523D photograph' and p.get('publisher')=='KTH Royal Institute of Technology, AlbaNova NanoFabLab' and p.get('imageOrigin')=='facility-photograph'
        and p.get('rights')=='Link only. Permission to copy, cache, embed or redistribute this material was not established.'
        and not any('assetUrl' in x for x in (d,p))):return False
    required={'current':CURRENT_CTA,'register':MANUAL_RECORD,'simulator':'Manufacturer technical publications portal (manual availability unverified)'}
    for key,label in required.items():
        raw=receipts[key]['body'];parsed=LinkAudit();parsed.feed(raw);parsed.close()
        portal=[x for x in parsed.links if x[0]==OEM]
        if portal!=[(OEM,label)]:return False
        if any(href and href.startswith(OEM) and href!=OEM for href,_ in parsed.links):return False
        if any(any(v in u.lower() for v in ('nanophys.kth.se','apachepersonal.miun.se','device.report','/equipment-reference/crystal-palace/08-02-')) for u in parsed.media):return False
        if key=='current' and any(u.lower().startswith(('data:image/','http:','https:','//')) for u in parsed.media):return False
        if 'reading copy unavailable' not in raw.lower() and 'licensed manual copy unavailable' not in raw.lower():return False
    return True

READ_CURRENT=r"""
async paths=>{
 const out={};
 for(const [key,path] of Object.entries(paths)){
  const url=new URL(path,location.origin);
  if(url.origin!==location.origin)throw Error('Nonlocal audit path');
  const r=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error'});
  out[key]={url:r.url,status:r.status,contentType:r.headers.get('content-type'),body:await r.text()};
 }
 return out;
}
"""

def main(a):
    from playwright.sync_api import sync_playwright
    prior=baseline_contract()
    origin=a.base.rstrip('/');assert prior['safe_origin'](origin)
    url=origin+'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1&wedgePlacement=installed'
    world=origin+'/api/palace/world';out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'scope':'Actual explicit Fast installed entry only to identify static owner; then route ended, actual physical Inspect. No active-rig handbook, real media, Quest, performance or operation. Current named paths only; historical archival rights remain unresolved.','states':{},'actions':[],'requests':[],'external':[],'fixture':[],'errors':[],'warnings':[],'pageEvents':[],'responses':[],'failedRequests':[],'popupTimings':[]}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2))
    save()
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium');assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        c=b.new_context(viewport={'width':1100,'height':800},device_scale_factor=1,service_workers='block')
        armed=None;armedDeadline=None
        def attach_page(p):
            # Context-level creation listener installed before the first page;
            # includes every popup, even before expected navigation completes.
            result['pageEvents'].append({'kind':'created','url':p.url,'atMonotonic':time.monotonic()})
            p.on('close',lambda:result['pageEvents'].append({'kind':'closed','url':p.url,'atMonotonic':time.monotonic()}))
        def failed(r):
            row={'url':r.url,'method':r.method,'failure':r.failure}
            result['failedRequests'].append(row);result['errors'].append({'kind':'requestfailed',**row})
        def response(r):
            row={'url':r.url,'status':r.status};result['responses'].append(row)
            if r.status>=400:result['errors'].append({'kind':'response',**row})
        def console(m):
            row={'url':m.page.url if m.page else None,'message':m.text}
            if m.type=='error':result['errors'].append({'kind':'console',**row})
            elif m.type=='warning':result['warnings'].append(row)
        c.on('page',attach_page)
        c.on('weberror',lambda e:result['errors'].append({'kind':'weberror','url':e.page.url if e.page else None,'error':str(e.error)}))
        c.on('request',lambda r:result['requests'].append({'url':r.url,'method':r.method,'resourceType':r.resource_type}))
        c.on('requestfailed',failed);c.on('response',response);c.on('console',console)
        page=c.new_page();page.set_default_timeout(180000)
        def route(r):
            req=r.request;headers=req.all_headers();u=req.url
            if u==world:
                status,body=prior['guest_response'](req.method,u,world,headers);result['fixture'].append({'method':req.method,'url':u,'status':status,'cookie':bool(headers.get('cookie')),'authorization':bool(headers.get('authorization'))})
                r.fulfill(status=status,headers={'Content-Type':'application/json','Cache-Control':'no-store'},body=json.dumps(body));return
            if u.startswith(origin+'/') and req.method=='GET':r.continue_();return
            row={'url':u,'method':req.method,'navigation':req.is_navigation_request(),'resourceType':req.resource_type,'armed':armed,'atMonotonic':time.monotonic(),'deadlineMonotonic':armedDeadline,'referer':headers.get('referer'),'cookie':bool(headers.get('cookie')),'authorization':bool(headers.get('authorization'))}
            result['external'].append(row);save()
            if armed in (KTH,OEM) and armedDeadline is not None and row['atMonotonic']<=armedDeadline and u==armed and req.method=='GET' and req.is_navigation_request() and req.resource_type=='document' and not row['referer'] and not row['cookie'] and not row['authorization']:
                # Deliberate real popup navigation intercepted before actual network.
                r.fulfill(status=200,content_type='text/html',headers={'Cache-Control':'no-store'},body='<!doctype html><title>Inert intercepted source</title><link rel="icon" href="data:,"><p>QA intercept: no external request sent.</p>');return
            r.abort('blockedbyclient')
        c.route('**/*',route)
        page.add_init_script(OBSERVER)
        started=time.monotonic();bound=False
        def state(point=None):return page.evaluate(READ,KEY if point is None else {'key':KEY,'point':point})
        def clean(q):
            assert not result['errors'] and not q['observerErrors'] and not q['losses'] and q['loss'] is False and q['inert'] is False and q['documentHidden'] is False,q
            assert q['raw'] is None and q['iframeCount']==0 and q['guest']==prior['GUEST']['status'],q
            assert not [k for k,v in q['storage'] if k.startswith('palace.owner-draft.') or k.startswith('palace.furniture-studio.')],q
            if bound:assert q['sameCanvas'] is True and q['sameContext'] is True and q['canvasConnected'] is True,q
        def wait(label,pred,seconds=180):
            deadline=time.monotonic()+seconds;last=None
            while time.monotonic()<deadline:
                last=state()
                if last['loadingHidden'] is True or last['losses'] or last['loss'] is True:clean(last)
                if pred(last):clean(last);result['states'][label]=last;save();return last
                page.wait_for_timeout(200)
            result['states'][label+'-timeout']=last;save();raise AssertionError('Bounded '+label+' unavailable')
        def pixel(f):
            canvas=page.locator('.palace-stage > canvas');canvas.scroll_into_view_if_needed()
            r=canvas.bounding_box();assert r and r['width']>0 and r['height']>0
            x,y=r['x']+r['width']*f[0],r['y']+r['height']*f[1]
            assert page.evaluate('([x,y])=>document.elementFromPoint(x,y)===document.querySelector(".palace-stage > canvas")',[x,y]),(f,r)
            return x,y
        def shot(name):clean(state());page.screenshot(path=str(out/(name+'.png')),full_page=False,timeout=60000);clean(state())
        def latest_draw(q):
            f=q['frames'][-1] if q['frames'] else None;p=q.get('latestPaint')
            return f if f and p and f['serial']==p['serial'] and f['header']==p['header'] and f['drawingBuffer']==q['buffer'] else None
        def draw_wait(label,header,expected,after=0):
            q=wait(label,lambda q:paint_matches(latest_draw(q),header,expected) and latest_draw(q)['serial']>after)
            return latest_draw(q)
        def portal_draw_ok(draw):
            texts=[t.get('text') for t in draw.get('text',[])]
            return OEM in texts and PORTAL_COPY in texts and PORTAL_BUTTON in texts and not any(
                isinstance(t,str) and (t.startswith(OEM+'#') or t in ('READ HERE','Reading copy','Open source (separate tab)') or 'apachepersonal.miun.se' in t.lower() or 'device.report' in t.lower()) for t in texts)
        def prepare_draw(draw,x,y,kind):
            before=state();clean(before);latest=latest_draw(before)
            assert latest and latest['serial']==draw['serial'] and latest['header']==draw['header'] and latest['actualRAF']['serial']>=draw['actualRAF']['serial'],(kind,draw,latest)
            draw=latest;f=target(draw,x,y);assert f,(kind,draw)
            pos=pixel(f);result['actions'].append({'kind':kind,'paintSerial':draw['serial'],'actualRAF':draw['actualRAF'],'uvPixels':[x,y],'actualScreen':f,'pixel':pos});save()
            return {'draw':draw,'pos':pos,'uv':[x,y]}
        def click_draw(draw,x,y,kind):
            prepared=prepare_draw(draw,x,y,kind)
            page.mouse.click(*prepared['pos'])
        def prepare_source_pointer(draw,x,y,kind):
            # All potentially slow read-only geometry/DOM work is outside the
            # actual 30s action budget. Recheck once, not a retry/fallback.
            prepared=prepare_draw(draw,x,y,kind)
            before=state(prepared['pos']);clean(before);latest=latest_draw(before)
            assert same_draw(prepared['draw'],latest) and prepared_point(before,latest,x,y,prepared['pos'])
            return {**prepared,'draw':latest,'before':before}
        def prepare_source_keyboard(draw,header,expected):
            before=state();clean(before);latest=latest_draw(before)
            assert before['focused'] is True and same_draw(draw,latest) and paint_matches(latest,header,expected)
            return {'draw':latest,'before':before}
        def text_anchor(draw,value):
            rows=[t for t in draw['text'] if t['text']==value];assert len(rows)==1,(value,rows);return rows[0]
        def click_tab(draw,value):
            t=text_anchor(draw,value);click_draw(draw,t['x']+130,t['y']-12,'tab:'+value)
        def click_row(draw,value):
            t=text_anchor(draw,value);click_draw(draw,t['x']+200,t['y']-24,'row:'+value)
        def popup_action(expected,prepared,action,kind):
            nonlocal armed,armedDeadline
            # Prepared state and actual paint/position were captured outside
            # the popup timer. The ONLY command within it is one genuine
            # pointer click or Enter, never an extra JS/DOM action.
            before=prepared['before'];clean(before);count=len(result['external']);n=len(before['inputs']);pageCount=len(result['pageEvents'])
            timing={'expected':expected,'kind':kind,'budgetSeconds':30,'preparedBrowserNow':before['browserNow'],
                'timeOrigin':before['timeOrigin'],'paintSerial':prepared['draw']['serial'],
                'actualRAF':prepared['draw']['actualRAF'],'preparedPos':prepared.get('pos'),'verified':False}
            result['popupTimings'].append(timing);save()
            start=time.monotonic();armed=expected;armedDeadline=start+30
            timing.update(armMonotonic=start,deadlineMonotonic=armedDeadline)
            try:
                with c.expect_page(timeout=30000) as pop:
                    timing['commandStartedMonotonic']=time.monotonic();action();timing['commandReturnedMonotonic']=time.monotonic()
                tab=pop.value;timing['popupObservedMonotonic']=time.monotonic()
                tab.wait_for_url(expected,wait_until='domcontentloaded',timeout=30000)
                assert tab.url==expected,(tab.url,expected)
                assert tab.evaluate('()=>window.opener===null && document.title==="Inert intercepted source"')
                assert len(result['external'])==count+1 and result['external'][-1]['armed']==expected
                assert result['external'][-1]['url']==expected
                created=[e for e in result['pageEvents'][pageCount:] if e['kind']=='created']
                assert len(created)==1,created
                timing['pageCreatedMonotonic']=created[0]['atMonotonic'];timing['requestMonotonic']=result['external'][-1]['atMonotonic']
                assert popup_budget_ok(timing),timing
                result['actions'].append({'kind':kind,'expected':expected,'actualTab':tab.url,'openerNull':True,'intercepted':True});save()
                tab.close();page.bring_to_front()
            finally:
                armed=None;armedDeadline=None;timing['disarmedMonotonic']=time.monotonic();save()
            q=state();clean(q);events=q['inputs'][n:]
            matched=[e for e in events if e['type']==kind and e['trusted'] is True and e['active'] is True]
            assert len(matched)==1 and (matched[0]['button']==0 and matched[0]['primary'] is True if kind=='pointerdown' else matched[0]['code']=='Enter'),events
            assert popup_input_ok(matched[0],prepared,kind),(matched,prepared)
            timing['actualInput']=matched[0];timing['verified']=True;save()
            assert len(c.pages)==1 and not result['failedRequests']
            assert q['storage']==before['storage'] and q['url']==before['url'] and not q['routeVisible']
        try:
            page.goto(url,wait_until='domcontentloaded',timeout=300000)
            q=wait('actual-installed-neutral-tag',lambda q:installed(q,prior));bound=True;clean(q);shot('01-installed-source-tag')
            assert not result['external']
            # Actual same-origin built source payloads, explicit read-only.
            # Store only digests/observed matches, never raw legacy content.
            bound_before=q;receipts=page.evaluate(READ_CURRENT,PATHS)
            ok=current_sources_ok(receipts,origin)
            result['publication']={'verified':ok,'scope':ARCHIVE_SCOPE,'receipts':{k:{name:r.get(name) for name in ('url','status','contentType')}|{'sha256':hashlib.sha256(r['body'].encode()).hexdigest()} for k,r in receipts.items()}}
            save();assert ok,result['publication']
            after=state();clean(after)
            assert after['storage']==bound_before['storage'] and after['url']==bound_before['url'] and not result['external']
            native=q['audit'];fractions=[native['controls'][n] for n in ('gross','collar','power','semi','mouse','keySave','focusLeft','toolLifter') if n in native['controls']]
            page.locator('.palace-target select').select_option('station')
            q=wait('actual-static-room-after-route',lambda q:not q['routeVisible'] and q['audit'] is None and isinstance(q['render'],dict) and q['render'].get('native') is None and q['render'].get('calls',0)>0)
            assert q['mode']=='station' and 'route=bond' not in urlsplit(q['url']).query
            hit=None
            for f in fractions:
                pos=pixel(f);page.mouse.move(*pos);deadline=time.monotonic()+4
                while time.monotonic()<deadline:
                    s=state();clean(s)
                    if s['tooltip'].split('\n')[0]=='Manual wedge bonder':hit={'fraction':f,'pixel':pos,'tooltip':s['tooltip']};break
                    page.wait_for_timeout(150)
                if hit:break
            assert hit,'No actual current visible whole-machine tooltip for 08-02; refuse blind click.'
            result['actualStaticHit']=hit;shot('02-actual-static-owner-hover')
            page.locator('.palace-target select').select_option('inspect')
            q=wait('actual-inspect-mode',lambda q:q['mode']=='inspect' and not q['routeVisible'] and q['audit'] is None)
            static_storage=q['storage'];static_url=q['url'];page.mouse.click(*pixel(hit['fraction']))
            header='SIMULATION LABORATORY  /  EQUIPMENT REFERENCE  /  08-02'
            draw=draw_wait('actual-overview-draw',header,['Instrument','Photos','Documentation'])
            assert 'Equipment reference: Manual wedge bonder' in state()['status'];shot('03-reference-overview')
            click_tab(draw,'Photos');photos=draw_wait('actual-photo-citation-draw',header,['KTH photographs · installed 4523D'],draw['serial'])
            click_row(photos,'KTH photographs · installed 4523D')
            photo=draw_wait('actual-photo-detail-draw',header,[KTH,'Link only · no local image or handbook copy','Open source (separate tab)'],photos['serial'])
            assert not result['external'];shot('04-photo-link-only')
            # Actual source button in rendered plane; trusted pointer activation.
            t=text_anchor(photo,'Open source (separate tab)')
            prepared=prepare_source_pointer(photo,t['x']+280,t['y']-16,'KTH source pointer')
            popup_action(KTH,prepared,lambda:page.mouse.click(*prepared['pos']),'pointerdown')
            p=draw_wait('actual-photo-source-status',header,[KTH,'Link only · no local image or handbook copy'],photo['serial'])
            click_tab(p,'Back');lst=draw_wait('actual-photo-list-return',header,['Photos','Documentation'],p['serial'])
            click_tab(lst,'Documentation')
            docs=draw_wait('actual-manual-topic-index',header,['Model and limits','Head and chassis','Mouse and right panel','Keypad parameters','Program and memory'],lst['serial'])
            shot('05-manual-topic-index')
            # Actual pagination to remaining topics and back, no external request.
            click_tab(docs,'Next');d2=draw_wait('actual-manual-topic-next',header,['Tools, optics and ribbon feed','Standard 4523D operation','Mechanical and electrical reference'],docs['serial'])
            click_tab(d2,'Previous');docs=draw_wait('actual-manual-topic-previous',header,['Model and limits'],d2['serial'])
            click_row(docs,'Model and limits')
            manual=draw_wait('actual-manufacturer-portal-link',header,[OEM,PORTAL_COPY,PORTAL_BUTTON,'Kulicke & Soffa · '+EDITION],docs['serial'])
            assert portal_draw_ok(manual);shot('06-manufacturer-portal-link-only')
            # Genuine click on blank existing panel resets keyboard focus only;
            # three ordinary ArrowRight events choose Close, Back, source.
            click_draw(manual,1550,900,'blank panel keyboard focus')
            assert state()['focused'] is True
            for _ in range(3):page.keyboard.press('ArrowRight')
            # Existing three keyboard moves changed the same painted
            # reference panel. Wait for that actual draw, before arming.
            expected=[OEM,PORTAL_COPY,PORTAL_BUTTON,'Kulicke & Soffa · '+EDITION]
            keyed=draw_wait('actual-manual-keyboard-source-draw',header,expected,manual['serial'])
            assert portal_draw_ok(keyed);prepared=prepare_source_keyboard(keyed,header,expected)
            popup_action(OEM,prepared,lambda:page.keyboard.press('Enter'),'keydown')
            p=draw_wait('actual-manual-source-status',header,[OEM,PORTAL_COPY,PORTAL_STATUS],manual['serial'])
            page.keyboard.press('Escape')
            q=wait('actual-reference-close',lambda q:'Reference closed.' in q['status'] and q['focused'] is True)
            assert q['url']==static_url and q['storage']==static_storage and not q['routeVisible'] and q['audit'] is None
            # One separate actual generic neighbor, never click without a
            # real whole-station tooltip. This observes existing panel access,
            # not a claim that all 198 other devices have been tested.
            previous_serial=p['serial']
            page.locator('.palace-target select').select_option('station')
            wait('static-neighbor-hover-mode',lambda q:q['mode']=='station' and not q['routeVisible'])
            other=None
            for f in [[x,y] for y in (.35,.5,.65) for x in (.2,.32,.68,.8)]:
                canvas=page.locator('.palace-stage > canvas');canvas.scroll_into_view_if_needed();r=canvas.bounding_box();assert r
                pos=(r['x']+r['width']*f[0],r['y']+r['height']*f[1])
                if not page.evaluate('([x,y])=>document.elementFromPoint(x,y)===document.querySelector(".palace-stage > canvas")',list(pos)):continue
                page.mouse.move(*pos);deadline=time.monotonic()+3
                while time.monotonic()<deadline:
                    s=state();clean(s);name=s['tooltip'].split('\n')[0]
                    if name and name!='Manual wedge bonder':other={'fraction':f,'label':name,'tooltip':s['tooltip']};break
                    page.wait_for_timeout(150)
                if other:break
            assert other,'No genuine other static station hover; generic actual observation unverified.'
            result['actualNeighborHit']=other
            page.locator('.palace-target select').select_option('inspect')
            wait('other-inspect-mode',lambda q:q['mode']=='inspect' and not q['routeVisible'])
            page.mouse.click(*pixel(other['fraction']))
            q=wait('actual-generic-neighbor-reference',lambda q: bool(latest_draw(q)) and latest_draw(q)['serial']>previous_serial and latest_draw(q)['header']!=header
              and all(any(t.get('text')==v for t in latest_draw(q)['text']) for v in ('Instrument','Photos','Documentation')))
            generic=latest_draw(q);assert generic['header'].startswith('SIMULATION LABORATORY  /  EQUIPMENT REFERENCE  /  ')
            assert 'Equipment reference: '+other['label'] in q['status']
            click_tab(generic,'Documentation')
            g=draw_wait('actual-generic-document-list',generic['header'],['Instrument','Photos','Documentation'],generic['serial'])
            assert not any(t['text'] in ('Open source (separate tab)',PORTAL_BUTTON) for t in g['text']);shot('07-existing-generic-reference')
            page.keyboard.press('Escape');q=wait('actual-generic-close',lambda q:'Reference closed.' in q['status'] and q['focused'] is True)
            assert q['storage']==static_storage and q['url']==static_url and not q['routeVisible'] and q['audit'] is None
            assert len(result['popupTimings'])==2 and all(t['verified'] is True for t in result['popupTimings'])
            assert len(result['external'])==2 and result['fixture']==[{'method':'GET','url':world,'status':200,'cookie':False,'authorization':False}]
            assert not [r for r in result['requests'] if '/equipment-reference/crystal-palace/08-02-' in r['url']]
            assert result['publication']['verified'] is True
            for path in PATHS.values():
                assert any(r['url']==origin+path and r['method']=='GET' and r['resourceType']=='fetch' for r in result['requests'])
                assert any(r['url']==origin+path and r['status']==200 for r in result['responses'])
            assert [r['url'] for r in result['external']]==[KTH,OEM]
            assert all(r['url'] not in (KTH,OEM) for r in result['requests'] if r['resourceType']!='document')
            assert all(r['method']=='GET' and (r['url'].startswith(origin+'/') or r['url'] in (KTH,OEM)) for r in result['requests'])
            assert not result['errors'] and not result['warnings'] and not result['failedRequests'];clean(q)
            assert [e['kind'] for e in result['pageEvents']].count('created')==3 and [e['kind'] for e in result['pageEvents']].count('closed')==2
            assert all(sum(r['url']==u and r['status']==200 for r in result['responses'])==1 for u in (KTH,OEM))
            result['verified']=True
        except BaseException:
            result['failure']=traceback.format_exc()
            try:result['lastState']=state()
            except Exception as e:result['diagnosticError']=str(e)
            raise
        finally:
            result['elapsedSeconds']=time.monotonic()-started;save();c.close();b.close()
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--artifacts');p.add_argument('--pure',action='store_true');a=p.parse_args()
    if a.pure:pure()
    else:assert a.artifacts;main(a)
