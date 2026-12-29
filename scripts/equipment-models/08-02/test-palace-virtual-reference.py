"""Prospective isolated Fast desktop virtual read-only source reader QA; no actual run yet.
Actual trusted mode arm and source nameplate/Close pairs, real coupon/bank and fresh deliberate rocker.
No forced render/camera, source popup, physical XR or complete visibility claim.
"""
import argparse, hashlib, io, json, math, os, re, time, traceback
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image, ImageChops, ImageDraw
from playwright.sync_api import sync_playwright
KEY='bts.instrument.08-02.session.v2'; BENCH='palace.foundry.1'
BASE='/simulations/crystal-palace/'; QUERY='?route=bond&stop=4&graphics=fast&wedgePlacement=installed&wedgeQA=1&wedgeVirtualReferenceQA=1'
ROW=[9.26,2.0217,.34,.35,-0.11920999999999982,1.4300000000000002,.9]; SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
OEM='https://www.kns.com/software/'; KTH='https://www.nanophys.kth.se/nanolab/bonder/bonder.html'
VIEW={'width':1100,'height':800}
def finite(x):return type(x) in (int,float) and math.isfinite(x)
def look_candidates(rect,view,dx):
    # Lower field geometry only; actual DOM hit-testing is still mandatory.
    if not isinstance(rect,list) or len(rect)!=4 or not all(finite(x) for x in rect) or min(rect[2:])<=0 or not isinstance(view,list) or len(view)!=2 or not all(type(x) is int and x>0 for x in view) or type(dx) is not int or not 2<=abs(dx)<450:return []
    x,y,w,h=rect;out=[]
    for fy in (.93,.89,.85,.81):
      for fx in (.72,.66,.82,.58,.9):
        a=[x+w*fx,y+h*fy];b=[a[0]+dx,a[1]];mid=[(a[0]+b[0])/2,a[1]]
        if all(max(x+15,15)<q[0]<min(x+w-15,view[0]-15) and max(y+15,15)<q[1]<min(y+h-15,view[1]-15) for q in (a,mid,b)):out.append([a,mid,b])
    return out
def intended_look_events(events,start,end):
    downs=[(i,e) for i,e in enumerate(events) if e.get('type')=='pointerdown']
    ups=[(i,e) for i,e in enumerate(events) if e.get('type')=='pointerup']
    if len(downs)!=1 or len(ups)!=1 or downs[0][0]>=ups[0][0]:return False
    i,a=downs[0];j,b=ups[0]
    def point(e,p):return all(finite(e.get(k)) and abs(e[k]-v)<=2 for k,v in zip(('x','y'),p))
    if not all(e.get('trusted') is True and e.get('canvas') is True and e.get('button')==0 and e.get('primary') is True for e in (a,b)) or type(a.get('pointerId')) is not int or a['pointerId']!=b.get('pointerId') or not point(a,start) or not point(b,end):return False
    moves=[e for e in events[i+1:j] if e.get('type')=='pointermove']
    return len(moves)==1 and moves[0].get('trusted') is True and moves[0].get('canvas') is True and moves[0].get('primary') is True and moves[0].get('pointerId')==a['pointerId'] and moves[0].get('buttons')==1 and point(moves[0],end)
def camera_yaw(w):
    return math.atan2(w[8],w[10])
def camera_yaw_delta(before,after):
    yw=camera_yaw(after)-camera_yaw(before)
    return math.atan2(math.sin(yw),math.cos(yw))
def diagnostics_clear(result):
    return isinstance(result,dict) and isinstance(result.get('errors'),list) and isinstance(result.get('warnings'),list) and result['errors']==[] and result['warnings']==[]
def project(p,w,m):
    if not all(finite(x) for x in p+w+m):return None
    d=[p[i]-w[12+i] for i in range(3)]; v=[sum(d[j]*w[i*4+j] for j in range(3)) for i in range(3)]+[1]
    c=[sum(m[j*4+i]*v[j] for j in range(4)) for i in range(4)]
    return [c[i]/c[3] for i in range(3)] if c[3]>0 else None
def matrix(row,scaled=False):
    x,z,_,_,yaw,_,y=row;c,s=math.cos(yaw),math.sin(yaw);a=yaw+.50
    v=[math.cos(a),0,-math.sin(a),0,0,1,0,0,math.sin(a),0,math.cos(a),0,x-.70*c+.40*s,y+.49,z+.70*s+.40*c,1]
    return [x*(.50/2.05) if scaled and i<12 else x for i,x in enumerate(v)]
def corners(m,width,height,w,p):
    return [project([m[12+i]+x*m[i]+y*m[4+i] for i in range(3)],w,p) for x in (-width/2,width/2) for y in (-height/2,height/2)]
def box(points,r,view):
    if not isinstance(points,list) or not isinstance(r,list) or len(r)!=4 or not all(finite(x) for x in r) or min(r[2:])<=0 or not isinstance(view,list) or len(view)!=2 or not all(type(x) is int and x>0 for x in view):return None
    if len(points)!=4 or not all(isinstance(p,list) and len(p)==3 and all(finite(v) and -1<v<1 for v in p) for p in points):return None
    x,y,w,h=r; pts=[(x+(p[0]+1)*w/2,y+(1-p[1])*h/2) for p in points]
    b=[math.ceil(min(p[0] for p in pts)),math.ceil(min(p[1] for p in pts)),math.floor(max(p[0] for p in pts)),math.floor(max(p[1] for p in pts))]
    return b if b[0]>=0 and b[1]>=0 and b[2]<=view[0] and b[3]<=view[1] and b[2]-b[0]>=100 and b[3]-b[1]>=60 else None
TYPO_LINES=(('08-02 · K&S 4523D',55,240,150,700,1690,'#dbc395'),('MANUAL WEDGE BONDER',55,375,128,400,1690,'#f7ebd5'),
    ('VIRTUAL · READ-ONLY',55,510,140,400,1690,'#f7ebd5'),('CLEARANCE UNKNOWN',55,645,140,400,1690,'#f7ebd5'),('NO LICENSED COPY',55,780,150,400,1690,'#dbc395'),
    ('K&S PORTAL',55,930,135,400,1000,'#dbc395'),('KTH GALLERY',55,1095,140,400,1000,'#dbc395'),('CLOSE',1140,1060,150,650,565,'#f7ebd5'))
TYPO_ROW_KEYS={'text','baseline','maxWidth','font','colour','width','left','right','ascent','descent'}
def typography_boxes(d):
    t=d.get('typography');world=d.get('cameraWorld');model=d.get('matrixWorld');projection=d.get('cameraProjection');rect=d.get('cssRect')
    if not isinstance(t,dict) or set(t)!={'contentSerial','textureVersion','lines'} or type(t['contentSerial']) is not int or t['contentSerial']<1 or type(t['textureVersion']) is not int or t['textureVersion']!=d.get('textureVersion'):return None
    if not isinstance(t['lines'],list) or len(t['lines'])!=8 or not all(isinstance(a,list) and len(a)==16 and all(finite(x) for x in a) for a in (world,model,projection)) or not isinstance(rect,list) or len(rect)!=4 or not all(finite(x) for x in rect) or min(rect[2:])<=0:return None
    x,y,w,h=rect;out=[]
    def css(u,v):
        z=[(u/1800-.5)*2.05,(.5-v/1240)*2.05*1240/1800,0,1]
        q=[sum(model[j*4+i]*z[j] for j in range(4)) for i in range(3)];ndc=project(q,world,projection)
        if ndc is None or not all(finite(a) and -1<a<1 for a in ndc):return None
        return [x+(ndc[0]+1)*w/2,y+(1-ndc[1])*h/2]
    for row,(label,x0,baseline,size,weight,maxwidth,colour) in zip(t['lines'],TYPO_LINES):
        if not isinstance(row,dict) or set(row)!=TYPO_ROW_KEYS or row['text']!=label or row['baseline']!=[x0,baseline] or type(row['maxWidth']) is not int or row['maxWidth']!=maxwidth or row['colour']!=colour:return None
        prefix=r'(?:700|bold) ' if weight==700 else '650 ' if weight==650 else r'(?:(?:400|normal) )?'
        if not isinstance(row['font'],str) or re.fullmatch(prefix+str(size)+r'px system-ui, sans-serif',row['font']) is None:return None
        if not all(finite(row[k]) for k in ('width','left','right','ascent','descent')) or not 0<row['width']<=maxwidth or row['ascent']<=0 or row['descent']<0:return None
        l,top,r,bottom=x0-row['left'],baseline-row['ascent'],x0+row['right'],baseline+row['descent']
        if not 10<=l<r<=1790 or not 90<=top<bottom<=1230:return None
        poly=[css(u,v) for u,v in ((l,top),(r,top),(r,bottom),(l,bottom))]
        if any(q is None for q in poly):return None
        height=min(poly[3][1]-poly[0][1],poly[2][1]-poly[1][1])
        if height<12:return None
        clip=[min(q[0] for q in poly),min(q[1] for q in poly),max(q[0] for q in poly),max(q[1] for q in poly)]
        if not x<=clip[0]<clip[2]<=x+w or not y<=clip[1]<clip[3]<=y+h:return None
        # Only observed ink-extent boxes and sampled DOM hit ownership;
        # not a full scene occlusion or OCR claim.
        samples=[[sum(p[0] for p in poly)/4,sum(p[1] for p in poly)/4]]
        samples.extend([[.85*p[0]+.15*samples[0][0],.85*p[1]+.15*samples[0][1]] for p in poly])
        out.append({'text':label,'inkTexture':[l,top,r,bottom],'polygon':poly,'clip':clip,'minHeightCSS':height,'samples':samples})
    return out

def close_box(d):
    try:
      mat,w,p,r=(d[k] for k in ('matrixWorld','cameraWorld','cameraProjection','cssRect'))
      def css(u,v):
        q=[(u/1800-.5)*2.05,(.5-v/1240)*2.05*1240/1800,0,1]
        z=[sum(mat[j*4+i]*q[j] for j in range(4)) for i in range(3)];n=project(z,w,p)
        if n is None or not all(finite(v) and -1<v<1 for v in n):raise ValueError()
        return [r[0]+(n[0]+1)*r[2]/2,r[1]+(1-n[1])*r[3]/2]
      poly=[css(u,v) for u,v in ((1100,800),(1745,800),(1745,1220),(1100,1220))]
      width=min(poly[1][0]-poly[0][0],poly[2][0]-poly[3][0]);height=min(poly[3][1]-poly[0][1],poly[2][1]-poly[1][1])
      if width<44 or height<44:return None
      center=[sum(q[i] for q in poly)/4 for i in range(2)]
      return {'text':'Close actual target','polygon':poly,'clip':[min(q[0] for q in poly),min(q[1] for q in poly),max(q[0] for q in poly),max(q[1] for q in poly)],'samples':[center,*[[.85*q[i]+.15*center[i] for i in range(2)] for q in poly]],'width':width,'height':height}
    except (KeyError,ValueError,TypeError,IndexError):return None
def badge_ok(b,rect,view,phase):
    if not isinstance(b,dict) or set(b)!={'count','role','live','stageParent','pointerEvents','display','visibility','opacity','text','rect','stage'}:return False
    label={'armed':'ARMED','active':'ACTIVE','closed':'CLOSED','fresh-down':'FRESH INPUT','complete':'COMPLETE','failed':'RETIRED'}.get(phase)
    if label is None or type(b['count']) is not int or b['count']!=1 or b['role']!='status' or b['live']!='polite' or b['stageParent'] is not True or b['pointerEvents']!='none' or b['display']=='none' or b['visibility']!='visible' or b['opacity']!='1' or b['text']!='QA EVIDENCE\nREAD-ONLY · '+label:return False
    if not all(isinstance(q,list) and len(q)==4 and all(finite(v) for v in q) for q in (b['rect'],b['stage'],rect)) or not isinstance(view,list) or len(view)!=2 or not all(finite(v) for v in view):return False
    l,t,r,bt=b['rect'];sl,st,sr,sb=b['stage'];x,y,w,h=rect
    return max(0,sl,x)<=l<r<=min(view[0],sr,x+w) and max(0,st,y)<=t<bt<=min(view[1],sb,y+h) and r-l>=100 and bt-t>=25
def typography_dom_ok(obs,boxes,rect,view):
    if not isinstance(obs,dict) or obs.get('rect')!=rect or obs.get('view')!=view or obs.get('sameContent') is not True or obs.get('fontsLoaded') is not True:return False
    overlays=obs.get('overlays');hits=obs.get('hits');badge=obs.get('badge')
    if not badge_ok(badge,rect,view,'active') or not isinstance(overlays,list) or overlays.count(badge['rect'])!=1 or not isinstance(hits,list) or len(hits)!=len(boxes):return False
    for row,hit in zip(boxes,hits):
        if not isinstance(hit,list) or len(hit)!=5 or any(x is not True for x in hit):return False
        l,t,r,b=row['clip']
        if not 0<=l<r<=view[0] or not 0<=t<b<=view[1]:return False
        for o in overlays:
            if not isinstance(o,list) or len(o)!=4 or not all(finite(a) for a in o) or not o[0]<o[2] or not o[1]<o[3]:return False
            if l<o[2] and r>o[0] and t<o[3] and b>o[1]:return False
    return True

def typography_pixels(before,after,boxes):
    # Actual screenshots, no resampling or extra camera/renderer draw. A
    # changed bright structure in each ink region is not semantic OCR.
    rows=[]
    for row in boxes:
        l,t,r,b=row['clip'];rect=[math.floor(l),math.floor(t),math.ceil(r),math.ceil(b)]
        a=before.crop(rect);z=after.crop(rect);mask=Image.new('1',z.size);ImageDraw.Draw(mask).polygon([(p[0]-rect[0],p[1]-rect[1]) for p in row['polygon']],fill=1)
        bright=dark=total=0;ys=set();xs=set()
        for yy in range(z.height):
            for xx in range(z.width):
                if not mask.getpixel((xx,yy)):continue
                total+=1;rgb=z.getpixel((xx,yy));old=a.getpixel((xx,yy))
                if all(abs(c-v)<=20 for c,v in zip(rgb,(42,39,34))):dark+=1
                if rgb!=old and any(all(abs(c-v)<=35 for c,v in zip(rgb,tone)) for tone in ((247,235,213),(219,195,149))):bright+=1;ys.add(yy);xs.add(xx)
        rows.append({'text':row['text'],'rect':rect,'polygonPixels':total,'changedBright':bright,'dark':dark,'brightRows':len(ys),'brightColumns':len(xs),'structure':total>0 and bright>=max(10,.01*total) and dark>=.20*total and len(ys)>=4 and len(xs)>=10})
    return rows
DRAW_KEYS={'frameId','nodeId','geometryId','materialId','textureId','textureVersion','texturePixels','typography','matrixWorld','cameraWorld','cameraProjection','cornersNdc','cssRect','buffer','canvas','viewport','sourceDrawObserved','completeScene','renderedVisibilityVerified','inputAuthority','operationQualified','nonphysical','clearanceCurrent'}
def draw_ok(d,v,r,buffer,world,projection):
    if not isinstance(d,dict) or set(d)!=DRAW_KEYS or not isinstance(world,list) or len(world)!=16 or not isinstance(projection,list) or len(projection)!=16 or not all(finite(x) for x in world+projection) or not isinstance(buffer,list) or len(buffer)!=2 or not all(type(x) is int and x>0 for x in buffer):return False
    if not isinstance(d,dict) or not all(d.get(k) is False for k in ('completeScene','renderedVisibilityVerified','inputAuthority','operationQualified')) or d.get('sourceDrawObserved') is not True or d.get('nonphysical') is not True or d.get('clearanceCurrent') is not False:return False
    if not all(type(d.get(k)) is int and d[k]>0 for k in ('frameId','nodeId','geometryId','materialId','textureId','textureVersion')):return False
    if d.get('texturePixels')!=[1800,1240] or d.get('cameraWorld')!=world or d.get('cameraProjection')!=projection:return False
    if d.get('cssRect')!=r or d.get('canvas')!=buffer or d.get('buffer')!=buffer or d.get('viewport')!=[0,0,*buffer]:return False
    m=d.get('matrixWorld');p=d.get('cornersNdc')
    if not isinstance(m,list) or len(m)!=16 or not all(finite(x) for x in m) or any(abs(a-b)>1e-9 for a,b in zip(m,matrix(ROW,True))):return False
    q=corners(m,2.05,2.05*1240/1800,world,projection)
    return box(p,r,v) is not None and box(q,r,v) is not None and all(abs(a-b)<=1e-9 for x,y in zip(p,q) for a,b in zip(x,y)) and typography_boxes(d) is not None and close_box(d) is not None
def pure():
    w=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,2,1];m=[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-.1,0]
    assert project([0,0,0],w,m)==[0.,0.,.95] and project([0,0,3],w,m) is None
    assert box([[-.5,-.5,0],[-.5,.5,0],[.5,-.5,0],[.5,.5,0]],[0,0,800,600],[800,600])==[200,150,600,450]
    assert box([[0,0,0]]*4,[0,0,800,600],[800,600]) is None
    assert abs(matrix(ROW)[12]-8.517396830445898)<1e-9
    from copy import deepcopy
    t=matrix(ROW)[12:15];world=[1,0,0,0,0,1,0,0,0,0,1,0,t[0],t[1],t[2]+1.5,1]
    rect=[0,0,1100,800];buf=[1100,800];model=matrix(ROW,True)
    d={'frameId':1,'nodeId':2,'geometryId':3,'materialId':4,'textureId':5,'textureVersion':2,'texturePixels':[1800,1240],
       'matrixWorld':model,'cameraWorld':world,'cameraProjection':m,'cornersNdc':corners(model,2.05,2.05*1240/1800,world,m),
       'cssRect':rect,'buffer':buf,'canvas':buf,'viewport':[0,0,*buf],'sourceDrawObserved':True,
       'completeScene':False,'renderedVisibilityVerified':False,'inputAuthority':False,'operationQualified':False,'nonphysical':True,'clearanceCurrent':False}
    # Actual archived 8371 camera/matrix and hypothetical well-formed text
    # metrics; pure matcher only, not an actual new paint.
    world=[0.9486708235174331,0,-0.31626518715589796,0,-0.15152918519986144,0.8777490490893227,-0.45452779107053043,0,0.2776014672861461,0.4791206599832548,0.8326949132412116,0,9.131557920712657,1.62,3.094035130576418,1]
    m=[0.843720783658329,0,0,0,0,1.5398649638145827,0,0,0,0,-1.0002143086759296,-1,0,0,-0.09000964389041682,0]
    rect=[26,117.484375,1033,566];buf=[1033,566];view=[1100,800]
    d.update(cameraWorld=world,cameraProjection=m,cornersNdc=corners(model,2.05,2.05*1240/1800,world,m),cssRect=rect,buffer=buf,canvas=buf,viewport=[0,0,*buf],typography={'contentSerial':2,'textureVersion':2,'lines':[{'text':label,'baseline':[x0,baseline],'maxWidth':maxwidth,'font':str(weight)+' '+str(size)+'px system-ui, sans-serif','colour':colour,'width':min(1500,maxwidth-10),'left':-5,'right':min(1500,maxwidth-10),'ascent':.74*size,'descent':2} for label,x0,baseline,size,weight,maxwidth,colour in TYPO_LINES]})
    assert draw_ok(d,view,rect,buf,world,m) and close_box(d)['width']>=44 and close_box(d)['height']>=44
    assert close_box({**d,'cssRect':[0,0,200,100]}) is None and close_box({**d,'matrixWorld':[float('nan')]*16}) is None
    boxes=typography_boxes(d);assert len(boxes)==8 and min(a['minHeightCSS'] for a in boxes)>=12
    badge={'count':1,'role':'status','live':'polite','stageParent':True,'pointerEvents':'none','display':'block','visibility':'visible','opacity':'1','text':'QA EVIDENCE\nREAD-ONLY · ACTIVE','rect':[34,125,170,165],'stage':[25,117,1059,684]}
    dom={'rect':rect,'view':view,'sameContent':True,'fontsLoaded':True,'badge':badge,'overlays':[[183,128,903,198],badge['rect']],'hits':[[True]*5 for _ in boxes]};assert typography_dom_ok(dom,boxes,rect,view)
    for k,v in [('rect',[34,825,170,865]),('rect',[24,125,160,165]),('count',2),('role','button'),('stageParent',False),('pointerEvents','auto'),('visibility','hidden'),('opacity','0'),('text','QA EVIDENCE')]:
      assert not badge_ok({**badge,k:v},rect,view,'active')
    assert not typography_dom_ok({**dom,'overlays':[[183,128,903,198]]},boxes,rect,view)
    overlap={**badge,'rect':boxes[0]['clip']};assert not typography_dom_ok({**dom,'badge':overlap,'overlays':[[183,128,903,198],overlap['rect']]},boxes,rect,view)
    for key,value in [('sameContent',False),('fontsLoaded',False),('hits',[[False]*5 for _ in boxes]),('overlays',[[0,0,1100,800]])]:assert not typography_dom_ok({**dom,key:value},boxes,rect,view)
    target=close_box(d);combined=boxes+[target];both={**dom,'hits':[[True]*5 for _ in combined]};assert typography_dom_ok(both,combined,rect,view)
    assert not typography_dom_ok({**both,'hits':both['hits'][:-1]+[[True,True,True,True,False]]},combined,rect,view)
    for key,value in [('text','wrong'),('font','1px serif'),('width',1691),('ascent',10),('ascent',float('nan')),('descent',-1),('right',1900),('baseline',[55,241])]:
      bad=deepcopy(d);bad['typography']['lines'][0][key]=value;assert typography_boxes(bad) is None
    bad=deepcopy(d);bad['typography']['textureVersion']=1;assert typography_boxes(bad) is None
    black=Image.new('RGB',view,(42,39,34));paint=black.copy()
    for row in boxes:
      l,t,r,b=row['clip'];ImageDraw.Draw(paint).polygon(row['polygon'],fill=(42,39,34));ImageDraw.Draw(paint).line([tuple(row['polygon'][0]),tuple(row['polygon'][2])],fill=(247,235,213),width=2)
    assert all(a['structure'] for a in typography_pixels(black,paint,boxes));assert not any(a['structure'] for a in typography_pixels(black,black,boxes))
    for k,v in [('nodeId',True),('frameId',0),('textureVersion',False),('sourceDrawObserved',1),('operationQualified',True),('completeScene',True),
      ('texturePixels',[1800,1239]),('cameraWorld',[0]*16),('matrixWorld',[float('nan')]*16),('cornersNdc',None),('viewport',[0,0,1100,799]),('cssRect',[0,0,1100,799]),('buffer',[1100,799])]:
      bad=deepcopy(d);bad[k]=v;assert not draw_ok(bad,view,rect,buf,world,m),k
    bad=deepcopy(d);bad['unexpected']=1;assert not draw_ok(bad,view,rect,buf,world,m)
    bad=deepcopy(d);del bad['frameId'];assert not draw_ok(bad,view,rect,buf,world,m)
    # A warning either before an observation or during final closure must
    # invalidate the same strict receipt, without filtering its diagnostic.
    diag={'errors':[],'warnings':[]};assert diagnostics_clear(diag)
    diag['warnings'].append({'console':'late warning'});assert not diagnostics_clear(diag)
    for bad in ({'errors':[]},{'errors':[],'warnings':None},{'errors':[{}],'warnings':[]},{'errors':[],'warnings':[{}]}):assert not diagnostics_clear(bad)
    # Actual failed artifact geometry; lower candidates avoid the known
    # toolbar band but require live DOM hit-tests before any real movement.
    candidates=look_candidates([26,117.484375,1033,566],[1100,800],-147)
    assert candidates and all(p[1]>198 for path in candidates for p in path)
    assert look_candidates([26,117.484375,80,566],[1100,800],-147)==[]
    assert look_candidates([26,117.484375,1033,566],[1100,800],True)==[]
    start,_,end=candidates[0]
    ev=[{'type':'pointerdown','trusted':True,'canvas':True,'button':0,'primary':True,'pointerId':7,'x':start[0],'y':start[1]},
        {'type':'pointermove','trusted':True,'canvas':True,'buttons':1,'primary':True,'pointerId':7,'x':end[0],'y':end[1]},
        {'type':'pointerup','trusted':True,'canvas':True,'button':0,'primary':True,'pointerId':7,'x':end[0],'y':end[1]}]
    assert intended_look_events(ev,start,end)
    for i,k,val in ((0,'canvas',False),(1,'buttons',0),(1,'trusted',False),(2,'pointerId',8),(2,'x',end[0]+8)):
      bad=deepcopy(ev);bad[i][k]=val;assert not intended_look_events(bad,start,end)
    assert not intended_look_events([ev[0],ev[2]],start,end)
    assert not intended_look_events([ev[0],ev[1],ev[1],ev[2]],start,end)
    # Runtime-shaped cameraWorld matrices, including the signed wrap.
    def view_yaw(a):return [math.cos(a),0,-math.sin(a),0,0,1,0,0,math.sin(a),0,math.cos(a),0,8.5,1.7,2.4,1]
    before=view_yaw(.7);after=view_yaw(.7+.441)
    assert abs(camera_yaw(before)-.7)<1e-12 and abs(camera_yaw_delta(before,after)-.441)<1e-12
    assert abs(camera_yaw_delta(view_yaw(3.1),view_yaw(-3.0))-(2*math.pi-6.1))<1e-12
    assert abs(camera_yaw_delta(view_yaw(-3.1),view_yaw(3.0))+(2*math.pi-6.1))<1e-12
    print('Pure authored projection/crop, strict receipt, diagnostics and bounded ordinary-look checks passed (no render).')
INIT=r"""(()=>{
 const writes=[],events=[],loss=[];let c0=null,g0=null;
 const badgeRead=()=>{const q=[...document.querySelectorAll('[data-wedge-virtual-reference-badge]')],e=q[0],stage=document.querySelector('.palace-stage');if(!e||!stage)return null;const b=e.getBoundingClientRect(),s=stage.getBoundingClientRect(),css=getComputedStyle(e);return {count:q.length,role:e.getAttribute('role'),live:e.getAttribute('aria-live'),stageParent:e.parentElement===stage,pointerEvents:css.pointerEvents,display:css.display,visibility:css.visibility,opacity:css.opacity,text:e.textContent,rect:[b.left,b.top,b.right,b.bottom],stage:[s.left,s.top,s.right,s.bottom]};};
 for(const kind of ['setItem','removeItem','clear']){
  const original=Storage.prototype[kind];Storage.prototype[kind]=function(...a){const x=Reflect.apply(original,this,a);if(this===localStorage)writes.push({kind,key:kind==='clear'?null:String(a[0]),time:performance.now()});return x;};
 }
 for(const type of ['pointerdown','pointermove','pointerup','click','keydown'])window.addEventListener(type,e=>events.push({type,trusted:e.isTrusted,canvas:e.target?.matches?.('.palace-stage > canvas')===true,route:e.target?.closest?.('[data-route]')?.dataset.route??null,tag:e.target?.tagName??null,label:e.target?.closest?.('button')?.getAttribute('aria-label')??e.target?.closest?.('button')?.textContent?.trim()??null,button:e.button??null,buttons:e.buttons??null,pointerId:e.pointerId??null,primary:e.isPrimary??null,x:e.clientX??null,y:e.clientY??null,code:e.code??null,alt:e.altKey??null,shift:e.shiftKey??null,ctrl:e.ctrlKey??null,meta:e.metaKey??null,time:performance.now()}),true);
 document.addEventListener('webglcontextlost',e=>{if(e.target?.matches?.('.palace-stage > canvas'))loss.push({trusted:e.isTrusted,time:performance.now()});},true);
 globalThis.activeReferenceEvidenceRead=()=>{
  const root=document.querySelector('[data-wedge-virtual-reference-audit]'),c=document.querySelector('.palace-stage > canvas');
  const get=k=>root?.dataset[k]?JSON.parse(root.dataset[k]):null,q=get('wedgeAudit'),g=(q?.ready||g0)?c?.getContext('webgl2'):null;
  if(g&&!g0){g0=g;c0=c;}const r=c?.getBoundingClientRect();
  return {url:location.href,hidden:document.hidden,qa:get('wedgeVirtualReferenceAudit'),audit:q,render:get('wedgeRender'),raw:localStorage.getItem('bts.instrument.08-02.session.v2'),bench:localStorage.getItem('palace.foundry.1'),writes:writes.slice(),events:events.slice(),loss:loss.slice(),
   lost:g?.isContextLost()??null,same:!!g0&&g===g0&&c===c0,rect:r?[r.left,r.top,r.width,r.height]:null,buffer:g?[g.drawingBufferWidth,g.drawingBufferHeight]:null,view:[innerWidth,innerHeight],dpr:devicePixelRatio,
   visible:document.querySelector('.culture-strip')?.hidden===false,title:document.querySelector('.culture-strip b')?.textContent??null,guest:document.querySelector('[data-world-status]')?.textContent??null,draft:Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.v1.')),status:document.querySelector('.palace-status')?.textContent??null,badge:badgeRead(),focused:document.activeElement===c,iframes:document.querySelectorAll('iframe[data-instrument="08-02"]').length};
 };
})();"""
def run(a):
    origin=a.base.rstrip('/');u=urlsplit(origin);assert u.scheme=='http' and u.hostname=='127.0.0.1' and u.port and not(u.path or u.query or u.fragment or u.username or u.password)
    url=origin+BASE+QUERY;world=origin+'/api/palace/world';out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'scope':'isolated actual Fast desktop virtual read-only source reader; known blockers only','errors':[],'warnings':[],'world':[],'actions':[],'requests':[],'responses':[],'screenshots':[],'source':None,'cleanup':[]}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2))
    with sync_playwright() as pw:
      assert os.environ.get('BTS_HEADFUL')=='1'
      b=pw.chromium.launch(executable_path=os.environ['CHROME_BIN'],headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
      c=b.new_context(viewport=VIEW,device_scale_factor=1,reduced_motion='reduce',service_workers='block')
      p=None;candidate_pass=False
      def gate(route):
        req=route.request;h=req.all_headers()
        if req.url==world:
          row={'url':req.url,'method':req.method,'cookie':bool(h.get('cookie')),'auth':bool(h.get('authorization'))};result['world'].append(row)
          if req.method=='GET' and not row['cookie'] and not row['auth']:
            route.fulfill(status=200,content_type='application/json',body=json.dumps({'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':int(time.time()*1000)}));return
        elif req.url.startswith(origin+'/') and req.method=='GET' and not urlsplit(req.url).path.startswith('/api/palace/'):route.continue_();return
        result['errors'].append({'blocked':req.url,'method':req.method});route.abort()
      def watch(page):
        page.on('pageerror',lambda e:result['errors'].append({'pageerror':str(e)}))
        page.on('console',lambda m:result['errors' if m.type=='error' else 'warnings'].append({'console':m.text}) if m.type in ('error','warning') else None)
      def finished(req):
        if req.url==origin+BASE+'equipment/08-02.json':
          try:
            r=req.response();result['source']={'status':r.status,'body':r.json(),'sha256':hashlib.sha256(r.body()).hexdigest()}
          except Exception as exc:result['errors'].append({'sourceResponse':str(exc)})
      c.route('**/*',gate);c.on('page',watch);c.add_init_script(INIT);c.on('requestfinished',finished)
      c.on('request',lambda r:result['requests'].append({'url':r.url,'method':r.method}))
      c.on('response',lambda r:result['responses'].append({'url':r.url,'status':r.status}))
      c.on('response',lambda r:result['errors'].append({'http':r.url,'status':r.status}) if r.status>=400 else None)
      c.on('requestfailed',lambda r:result['errors'].append({'failed':r.url,'error':r.failure}))
      try:
        assert b.version.split('.')[0]=='159';result['browserVersion']=b.version
        p=c.new_page();p.set_default_timeout(30000);r=p.goto(url,wait_until='domcontentloaded',timeout=180000);assert r and r.status==200
        root=p.locator('[data-wedge-virtual-reference-audit]');canvas=p.locator('.palace-stage > canvas')
        def read():return p.evaluate('activeReferenceEvidenceRead()')
        def healthy(s):
          assert s['url']==url and not s['hidden'] and s['loss']==[] and s['lost'] is False and s['same'] and s['dpr']==1 and s['iframes']==0 and s['visible'] and 'INSTALLED owner 4523D' in s['title'] and s['guest']=='Guest visit · Your changes stay in this visit.' and s['draft']==[] and diagnostics_clear(result);return s
        def wait(label,pred,seconds=180):
          end=time.monotonic()+seconds;last=None
          while time.monotonic()<end:
            last=read()
            if last['loss'] or last['lost'] is True or not diagnostics_clear(result):raise AssertionError(label)
            if pred(last) and time.monotonic()<=end:return healthy(last)
            p.wait_for_timeout(250)
          result['last']=last;save();raise AssertionError('timed out '+label)
        def audit(s):return s.get('audit') or {}
        def custody(s):return audit(s).get('custody') or {}
        def runstate(s):return custody(s).get('couponSession') or {}
        def program(s):return custody(s).get('program') or {}
        def ready(s):
          q=audit(s);d=custody(s);v=q.get('pose') or {};r=s.get('render') or {}
          return q.get('ready') is True and v.get('visible') is True and v.get('readonly') is False and d.get('modelSha256')==SOURCE and d.get('mode')=='coupon' and d.get('placement',{}).get('mode')=='installed-owner' and d['placement'].get('tableId')=='custom:25' and d['placement']['row']==ROW and r.get('profile')=='fast' and r.get('scenery')=='deferred' and (r.get('native') or {}).get('custody')==d
        initial=wait('actual installed coupon ready',ready);assert initial['raw'] is None;canvas.scroll_into_view_if_needed()
        def pose(s,phase,flag='cycleReady',holding=None):
          q=audit(s).get('pose') or {};return runstate(s).get('setup',{}).get('phase')==phase and q.get('phase')==phase and q.get(flag) is True and 'holding' in q and q['holding']==holding
        def trusted_canvas(ev,kind,point=None):
          hits=[e for e in ev if e.get('type')==kind and e.get('trusted') is True and e.get('canvas') is True and e.get('button')==0]
          return len(hits)==1 and (point is None or all(finite(hits[0][k]) and abs(hits[0][k]-v)<=2 for k,v in zip(('x','y'),point)))
        def trusted_button(ev,route=None,label=None):
          return len([e for e in ev if e.get('type')=='click' and e.get('trusted') is True and (e.get('route')==route if route else e.get('label')==label)])==1
        def act(name,fn,expected):
          before=healthy(read());start=time.monotonic();fn();after=healthy(read());ev=after['events'][len(before['events']):]
          result['actions'].append({'name':name,'elapsed':time.monotonic()-start,'events':ev});save()
          assert time.monotonic()-start<=30 and expected(ev),name
        def capture(name,check):
          before=healthy(read());check(before);t=time.monotonic();png=p.screenshot(path=str(out/(name+'.png')),timeout=60000);elapsed=time.monotonic()-t
          after=healthy(read());check(after);assert elapsed<=60 and before['rect']==after['rect'] and before['buffer']==after['buffer']
          im=Image.open(io.BytesIO(png));assert list(im.size)==before['view'] and len(png)>0
          result['screenshots'].append({'name':name,'sha256':hashlib.sha256(png).hexdigest(),'elapsed':elapsed,'viewport':list(im.size),'before':before,'after':after});save()
          return png,after
        def xy(k):
          s=wait('actual source ray '+k,lambda s:bool(audit(s).get('controls',{}).get(k)));x,y=audit(s)['controls'][k];r=s['rect'];return r[0]+x*r[2],r[1]+y*r[3]
        def physical(k):point=xy(k);act('physical '+k,lambda:p.mouse.click(*point),lambda e:trusted_canvas(e,'pointerdown',point) and trusted_canvas(e,'pointerup',point))
        def setup(name):
          act('open setup',lambda:p.locator('.culture-strip [data-route="controls"]').click(),lambda e:trusted_button(e,route='controls'))
          act(name,lambda:p.get_by_role('button',name=name,exact=True).click(),lambda e:trusted_button(e,label=name))
          act('close setup',lambda:p.get_by_role('button',name='Close instrument controls',exact=True).click(),lambda e:trusted_button(e,label='Close instrument controls'))
        physical('power');wait('power',lambda s:runstate(s).get('setup',{}).get('power') is True)
        setup('Seat inert coupon');wait('seat',lambda s:runstate(s).get('setup',{}).get('mounted') is True and pose(s,'reset'))
        setup('Align first coupon pad');wait('aim1',lambda s:pose(s,'reset'))
        point=xy('semi');act('first press',lambda:(p.mouse.move(*point),p.mouse.down()),lambda e:trusted_canvas(e,'pointerdown',point));wait('search1',lambda s:pose(s,'search1','releaseReady','mouse'));act('first release',p.mouse.up,lambda e:trusted_canvas(e,'pointerup',point));wait('loop',lambda s:pose(s,'loop','headReady'))
        setup('Align second coupon pad');wait('aim2',lambda s:pose(s,'loop'));point=xy('semi');act('second press',lambda:(p.mouse.move(*point),p.mouse.down()),lambda e:trusted_canvas(e,'pointerdown',point));wait('search2',lambda s:pose(s,'search2','releaseReady','mouse'));act('second release',p.mouse.up,lambda e:trusted_canvas(e,'pointerup',point));wait('accepted r1',lambda s:runstate(s).get('revision')==1 and pose(s,'reset'))
        physical('keySave');wait('SAVE actual prompt',lambda s:program(s).get('screen',{}).get('dialog')=='save');physical('enter')
        seeded=wait('actual bank r1',lambda s:runstate(s).get('revision')==1 and program(s).get('memory',{}).get('revision')==1 and pose(s,'reset'))
        raw=seeded['raw'];z=json.loads(raw);assert z['schema']=='bts.ks4523d.station.v1' and z['activeRun']==runstate(seeded) and z['programBank']['revision']==1 and len(z['activeRun']['operations'])==1
        def status():return read()['qa']
        v=status()['view'];assert v and status()['outerEligible'];w=v['cameraWorld'];t=matrix(ROW)[12:15];eye=w[12:15]
        delta=math.atan2(math.sin(math.atan2(eye[0]-t[0],eye[2]-t[2])-math.atan2(w[8],w[10])),math.cos(math.atan2(eye[0]-t[0],eye[2]-t[2])-math.atan2(w[8],w[10])))
        dx=round(-delta*.55/.003)
        expected=None
        if abs(dx)>=2:
          prelook=healthy(read());paths=look_candidates(prelook['rect'],prelook['view'],dx);assert paths
          # Live exact canvas and current DOM ownership of both endpoints
          # and path midpoint, before issuing any genuine pointer action.
          plan=p.evaluate("""a=>{const c=document.querySelector('.palace-stage > canvas'),r=c?.getBoundingClientRect(),actual=r?[r.left,r.top,r.width,r.height]:null;
           if(!c?.isConnected||!actual||actual.some((v,i)=>v!==a.rect[i]))return null;
           const overlays=[...document.querySelectorAll('.culture-strip,.palace-workflow-panel')].filter(e=>!e.hidden).map(e=>{const q=e.getBoundingClientRect();return [q.left,q.top,q.width,q.height]});
           const sampled=a.paths.map(path=>({path,hits:path.map(([x,y])=>{const hit=document.elementFromPoint(x,y);return {canvas:hit===c,tag:hit?.tagName??null,route:hit?.closest?.('[data-route]')?.dataset.route??null};})}));
           const selected=sampled.find(q=>q.hits.every(h=>h.canvas===true));return {rect:actual,overlays,sampled,selected:selected??null};}""",{'rect':prelook['rect'],'paths':paths})
          result['lookPlan']=plan;save();assert plan and plan['selected'],'No actual unobstructed DOM canvas path; look not attempted'
          start,_,end=plan['selected']['path'];assert all(h['canvas'] is True for h in plan['selected']['hits'])
          act('one ordinary deliberate look',lambda:(p.mouse.move(*start),p.mouse.down(),p.mouse.move(*end,steps=1),p.mouse.up()),lambda e:intended_look_events(e,start,end))
          actual_events=result['actions'][-1]['events'];down=next(e for e in actual_events if e['type']=='pointerdown');up=next(e for e in actual_events if e['type']=='pointerup')
          expected=-.003*(up['x']-down['x']);result['lookMotion']={'expectedYawDeltaRad':expected,'before':v,'after':None};save()
          assert healthy(read())['raw']==raw
        def actual_look_state():
          current=status();observed=current['view']
          if expected is None:return current['outerEligible']
          if not observed:return False
          actual=camera_yaw_delta(w,observed['cameraWorld'])
          result['lookMotion'].update(actualYawDeltaRad=actual,after=observed)
          return current['outerEligible'] and abs(actual-expected)<1e-8 and all(abs(observed['cameraWorld'][i]-w[i])<1e-8 for i in (12,13,14))
        # Same original bounded readiness wait, no new motion, retry or
        # timeout; wait for the actual ordinary rendered camera update.
        oriented=wait('actual current source tag + exact ordinary look + QA outer readiness',lambda s:ready(s) and audit(s).get('sourceTagView',{}).get('visible')==9 and actual_look_state())
        save()
        assert oriented['raw']==raw and audit(oriented).get('controls',{}).get('power');v=status()['view'];assert box(corners(matrix(ROW),.50,.50*1240/1800,v['cameraWorld'],v['cameraProjection']),oriented['rect'],oriented['view'])
        def locks():return p.evaluate("async()=>{const q=await navigator.locks.query();return q.held.filter(x=>x.name==='bts.instrument.08-02.session.v2');}")
        lease=locks();assert len(lease)==1 and lease[0]['mode']=='exclusive'
        def before_check(s):assert s['raw']==raw and status()['view']==v and ready(s)
        beforePNG,before=capture('before-virtual',before_check)
        mark=len(before['writes']);bench=before['bench']
        def unchanged(s):
          assert s['raw']==raw and s['bench']==bench and not [x for x in s['writes'][mark:] if x['key'] in (KEY,BENCH,None)]
        # The explicit evidence arm is itself a genuine focused chord, never
        # a programmatic open or an action on the instrument. A real miss on
        # the actual rocker while armed must not fall through to the machine.
        assert before['focused'] is True and before['badge'] is None
        act('trusted explicit virtual reference QA arm',lambda:p.keyboard.press('Alt+Shift+r'),lambda e:len([x for x in e if x['type']=='keydown' and x['trusted'] is True and x['canvas'] is True and x['code']=='KeyR' and x['alt'] is True and x['shift'] is True and x['ctrl'] is False and x['meta'] is False])==1)
        armed=wait('actual visible read-only mode arm only',lambda s:s.get('qa',{}).get('phase')=='armed' and badge_ok(s.get('badge'),s['rect'],s['view'],'armed') and 'read-only evidence' in s.get('status',''));unchanged(armed);assert armed['qa']['edges']==[] and armed['qa']['draws']==[] and not armed['qa']['privateEpochAvailable']
        px,py=audit(oriented)['controls']['power'];r=armed['rect'];power=(r[0]+px*r[2],r[1]+py*r[3])
        act('armed actual rocker miss consumed',lambda:p.mouse.click(*power),lambda e:trusted_canvas(e,'pointerdown',power) and trusted_canvas(e,'pointerup',power));miss=healthy(read());unchanged(miss);assert miss['qa']['phase']=='armed' and [x['accepted'] for x in miss['qa']['edges']]==[False,False]
        tag=audit(oriented)['sourceTagView'];assert tag['sampled']==tag['visible']==9
        # Off the shared source triangle diagonal, one actual observed ray,
        # not a guessed pose or retry. Keep the visible source witness exact.
        choices=[x for x in tag['samples'] if x['uv']==[.1,.5] and x['visible'] is True];assert len(choices)==1
        sample=choices[0];assert len(sample['screen'])==2 and all(finite(v) and 0<v<1 for v in sample['screen']);pt=[r[0]+sample['screen'][0]*r[2],r[1]+sample['screen'][1]*r[3]]
        assert p.evaluate('p=>document.elementFromPoint(...p)===document.querySelector(".palace-stage > canvas")',pt)
        act('trusted actual source nameplate pair',lambda:p.mouse.click(*pt),lambda e:trusted_canvas(e,'pointerdown',pt) and trusted_canvas(e,'pointerup',pt))
        active=wait('four actual normal plane draws',lambda s:(s.get('qa') or {}).get('phase')=='active' and len(s['qa']['draws'])>=4,90);unchanged(active)
        qr=active['qa'];o=qr['observation'];assert o['valid'] and o['panelIdentityCurrent'] and not o['geometryValid'] and o['contentReady'] and o['nonphysical'] and not o['clearanceCurrent'] and not o['completeScene'] and not o['inputAuthority'] and qr['sameRendererContext'] and active['audit'] is None
        pair=qr['edges'][-2:];assert [x['phase'] for x in pair]==['pointerdown','pointerup'] and all(x['kind']=='nameplate' and x['accepted'] is True and type(x['face']) is int and x['face']>=0 for x in pair) and pair[0]['face']==pair[1]['face'] and pair[0]['point']==pair[1]['point']
        ds=qr['draws'];assert 4<=len(ds)<=6 and [d['frameId'] for d in ds]==list(range(1,len(ds)+1))
        assert all(draw_ok(d,active['view'],active['rect'],active['buffer'],v['cameraWorld'],v['cameraProjection']) for d in ds)
        assert all(all(d[k]==ds[0][k] for k in ('nodeId','geometryId','materialId','textureId','textureVersion','matrixWorld')) for d in ds)
        crop=box(ds[-1]['cornersNdc'],ds[-1]['cssRect'],active['view']);assert crop and before['rect']==active['rect'] and before['buffer']==active['buffer']
        px,py=audit(oriented)['controls']['power'];r=active['rect'];power=(r[0]+px*r[2],r[1]+py*r[3])
        assert not (crop[0]<=power[0]<=crop[2] and crop[1]<=power[1]<=crop[3]),'physical power surface must remain separate from fixed plane'
        act('actual parked rocker attempt blocked by virtual QA',lambda:p.mouse.click(*power),lambda e:trusted_canvas(e,'pointerdown',power) and trusted_canvas(e,'pointerup',power))
        point=tuple(typography_boxes(ds[-1])[0]['samples'][0])
        act('non-Close virtual pane pointer',lambda:p.mouse.click(*point),lambda e:trusted_canvas(e,'pointerdown',point) and trusted_canvas(e,'pointerup',point))
        act('blocked virtual key',lambda:p.keyboard.press('Enter'),lambda e:len([x for x in e if x.get('type')=='keydown' and x.get('trusted') is True and x.get('code')=='Enter' and x.get('canvas') is True])==1)
        typography_observations=[]
        def modal_check(s):
          unchanged(s);assert s['qa']['phase']=='active' and s['qa']['observation']['valid'] and s['qa']['sameRendererContext'] and locks()==lease and s['rect']==before['rect'] and s['buffer']==before['buffer']
          d=s['qa']['draws'][-1];boxes=typography_boxes(d);assert boxes;target=close_box(d);assert target
          obs=p.evaluate("""a=>{const c=document.querySelector('.palace-stage > canvas'),root=document.querySelector('[data-wedge-virtual-reference-audit]'),r=c?.getBoundingClientRect(),q=JSON.parse(root.dataset.wedgeVirtualReferenceAudit),d=q.draws.at(-1);
            const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),keys=['nodeId','geometryId','materialId','textureId','textureVersion','typography','matrixWorld','cameraWorld','cameraProjection','cssRect','buffer'];
            const overlays=[...document.querySelectorAll('.culture-strip,.palace-workflow-panel,[data-wedge-virtual-reference-badge]')].filter(e=>{const p=getComputedStyle(e),b=e.getBoundingClientRect();return !e.hidden&&p.display!=='none'&&p.visibility!=='hidden'&&b.width>0&&b.height>0;}).map(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];});
            return {rect:r?[r.left,r.top,r.width,r.height]:null,view:[innerWidth,innerHeight],sameContent:q.phase==='active'&&q.observation?.valid===true&&keys.every(k=>eq(d[k],a.draw[k])),fontsLoaded:document.fonts.status==='loaded',badge:activeReferenceEvidenceRead().badge,overlays,hits:a.boxes.map(b=>b.samples.map(([x,y])=>document.elementFromPoint(x,y)===c))};}""",{'draw':d,'boxes':boxes+[target]})
          typography_observations.append({'frameId':d['frameId'],'boxes':boxes,'target':target,'dom':obs});result['typographyObservations']=typography_observations;save()
          assert obs['badge']==s['badge'] and typography_dom_ok(obs,boxes+[target],s['rect'],s['view'])
        png,after=capture('virtual-in-world',modal_check)
        latest=after['qa']['draws'];assert 4<=len(latest)<=6 and all(draw_ok(d,after['view'],after['rect'],after['buffer'],v['cameraWorld'],v['cameraProjection']) for d in latest)
        assert all(all(d[k]==ds[0][k] for k in ('nodeId','geometryId','materialId','textureId','textureVersion','matrixWorld')) for d in latest)
        a0=Image.open(io.BytesIO(beforePNG)).convert('RGB').crop(crop);a1=Image.open(io.BytesIO(png)).convert('RGB').crop(crop);n=a1.width*a1.height
        changed=sum(k for k,rgb in ImageChops.difference(a0,a1).getcolors(n) if rgb!=(0,0,0));colors=a1.getcolors(n);assert len(colors)>=16 and changed>.10*n
        charcoal=sum(k for k,(r,g,b) in colors if abs(r-42)<=15 and abs(g-39)<=15 and abs(b-34)<=15);tan=sum(k for k,(r,g,b) in colors if abs(r-247)<=35 and abs(g-235)<=35 and abs(b-213)<=35)
        assert charcoal>.08*n and tan>.001*n;a1.save(out/'actual-virtual-crop.png')
        assert len(typography_observations)==2 and typography_observations[0]['boxes']==typography_observations[1]['boxes'] and typography_observations[0]['dom']==typography_observations[1]['dom']
        pixel_rows=typography_pixels(Image.open(io.BytesIO(beforePNG)).convert('RGB'),Image.open(io.BytesIO(png)).convert('RGB'),typography_observations[-1]['boxes']);result['typographyPixels']=pixel_rows;save()
        actual=Image.open(io.BytesIO(png)).convert('RGB')
        for i,row in enumerate(pixel_rows):actual.crop(row['rect']).save(out/f'typography-line-{i+1}.png')
        assert all(a['structure'] for a in pixel_rows),'Each actual projected ink region must contain changed bright structure and charcoal; this does not prove OCR or legibility'
        result['active']=after;result['pixels']={'crop':crop,'changed':changed,'total':n,'nearCharcoal':charcoal,'nearTan':tan,'scope':'actual crop, not full occlusion or text accuracy'};result['lease']=lease;save()
        target=typography_observations[-1]['target'];point=target['samples'][0]
        assert p.evaluate('p=>document.elementFromPoint(...p)===document.querySelector(".palace-stage > canvas")',point)
        act('trusted actual projected Close pair',lambda:p.mouse.click(*point),lambda e:trusted_canvas(e,'pointerdown',point) and trusted_canvas(e,'pointerup',point))
        s=wait('same-token ordinary Close',lambda s:s.get('qa',{}).get('phase')=='closed');unchanged(s);q=s['qa'];panel=q['closedPanel'];assert panel['mode']=='static-closed' and panel['visible'] is False and panel['nodeId']==ds[0]['nodeId'] and panel['textureId']==ds[0]['textureId'] and q['privateEpochAvailable'] is True and q['sameRendererContext'] and locks()==lease and len(c.pages)==1
        assert q['edges'][-2:]==[{'phase':'pointerdown','kind':'close','accepted':True},{'phase':'pointerup','kind':'close','accepted':True}]
        def closed_check(s):
          assert badge_ok(s['badge'],s['rect'],s['view'],'closed') and s['qa']['phase']=='closed' and s['qa']['closedPanel']==panel and s['qa']['privateEpochAvailable'] is True and s['qa']['sameRendererContext'] and s['raw']==raw and s['bench']==bench and locks()==lease
          assert not [x for x in s['writes'][mark:] if x['key'] in (KEY,None)]
        _,postClose=capture('virtual-closed-restored',closed_check)
        # One new deliberate actual rocker down/up after the original modal
        # has closed; the private fresh epoch is never exposed to this test.
        act('deliberate fresh actual rocker after Close',lambda:p.mouse.click(*power),lambda e:trusted_canvas(e,'pointerdown',power) and trusted_canvas(e,'pointerup',power))
        final=wait('fresh actual power off',lambda s:s.get('qa',{}).get('phase')=='complete' and runstate(s).get('setup',{}).get('power') is False);afterRun=json.loads(final['raw']);assert afterRun['activeRun']['revision']==1 and afterRun['activeRun']['operations']==z['activeRun']['operations'] and afterRun['programBank']==z['programBank'] and final['qa']['sameRendererContext'] and final['qa']['privateEpochAvailable'] is False and badge_ok(final['badge'],final['rect'],final['view'],'complete') and locks()==lease
        assert final['qa']['edges'][-2]=={'phase':'pointerdown','kind':'fresh-rocker','accepted':True} and {k:v for k,v in final['qa']['edges'][-1].items() if k!='dispatcherHandled'}=={'phase':'pointerup','kind':'fresh-rocker','accepted':True} and type(final['qa']['edges'][-1]['dispatcherHandled']) is bool
        assert len([x for x in final['writes'][mark:] if x['key']==KEY])==1
        result['freshOrdinary']=final;save()
        result['postCloseAmbientIdenticalBenchWrites']=[x for x in postClose['writes'][len(s['writes']):] if x['key']==BENCH]
        assert result['world']==[{'url':world,'method':'GET','cookie':False,'auth':False}] and diagnostics_clear(result)
        sr=result['source'];assert sr and sr['status']==200;body=sr['body'];assert body['id']=='08-02' and body['media']==[] and [r['url'] for r in body['handbooks']]==[OEM] and [r['url'] for r in body['photos']]==[KTH] and 'Licensed reading copy unavailable' in body['handbooks'][0]['rights'] and not re.search(r'apachepersonal\.miun\.se|device\.report',json.dumps(body))
        result['closed']=s;result['postClose']=postClose;candidate_pass=True;save()
      except Exception:
        result['failure']=traceback.format_exc();save()
        if p and not p.is_closed():
          try:result['last']=p.evaluate('activeReferenceEvidenceRead()');save()
          except Exception as e:result['lastError']=str(e);save()
          try:p.screenshot(path=str(out/'failure.png'),timeout=20000)
          except Exception as e:result['screenshotError']=str(e);save()
        raise
      finally:
        for name,obj in (('context',c),('browser',b)):
          try:obj.close();result['cleanup'].append({'name':name,'ok':True})
          except Exception as exc:result['cleanup'].append({'name':name,'ok':False,'error':str(exc)});result['errors'].append({'cleanup':name,'error':str(exc)})
        result['verified']=bool(candidate_pass and diagnostics_clear(result) and result['cleanup']==[{'name':'context','ok':True},{'name':'browser','ok':True}]);save()
      assert result['verified'],{'errors':result['errors'],'warnings':result['warnings']}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--artifacts');p.add_argument('--pure',action='store_true');a=p.parse_args()
 if a.pure:pure()
 else:assert a.artifacts;run(a)
