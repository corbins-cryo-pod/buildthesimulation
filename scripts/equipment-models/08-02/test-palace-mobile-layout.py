"""Evidence-only actual responsive layout gate. No operation, forced draw, or live tenant."""
import argparse, json, os, runpy, shutil, time, traceback, hashlib
from pathlib import Path
from urllib.parse import urlsplit,parse_qsl

WIDTHS=(320,360,390,414,480,481,620,621,687,688,720,721,1100)
MEASURE=r"""()=>{const root=document.querySelector('[data-palace-vr]'),stage=root?.querySelector(':scope > .palace-stage'),
 bar=stage?.querySelector(':scope > .culture-strip'),canvas=stage?.querySelector(':scope > canvas');
 const rect=e=>{if(!e)return null;const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom];};
 const shown=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
 const item=e=>{const range=document.createRange();range.selectNodeContents(e);
  const textRects=Array.from(range.getClientRects(),r=>[r.left,r.top,r.right,r.bottom]).filter(r=>r[2]>r[0]&&r[3]>r[1]);
  const r=rect(e),cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2;
  const hit=document.elementFromPoint(cx,cy),s=getComputedStyle(e);
  return {id:e.dataset.route??e.className??null,tag:e.tagName,hidden:e.hidden,eligible:!e.closest('[hidden]'),shown:shown(e),disabled:e.disabled??false,
   label:e.textContent.trim(),aria:e.getAttribute('aria-label'),rect:r,textRects,display:s.display,whiteSpace:s.whiteSpace,
   overflowX:s.overflowX,overflowY:s.overflowY,client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight,e.scrollLeft,e.scrollTop],
   hit:hit===e||e.contains(hit)};};
 const metric=e=>{if(!e)return null;const s=getComputedStyle(e),b=e.getBoundingClientRect(),px=k=>parseFloat(s[k])||0;
  return {rect:rect(e),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight,e.scrollLeft,e.scrollTop],
  display:s.display,grid:s.gridTemplateColumns,overflowX:s.overflowX,overflowY:s.overflowY,
  contentWidth:b.width-px('borderLeftWidth')-px('borderRightWidth')-px('paddingLeft')-px('paddingRight'),containerType:s.containerType,containerName:s.containerName};};
 return {viewport:[innerWidth,innerHeight],page:{client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,x:scrollX},
  root:metric(root),stage:metric(stage),canvas:metric(canvas),bar:metric(bar),
  title:bar?.querySelector('div')?item(bar.querySelector('div')):null,
  actions:Array.from(bar?.querySelectorAll('button')??[],item),
  holo:stage?.querySelector('.palace-hologram-open')?item(stage.querySelector('.palace-hologram-open')):null,
  lighting:stage?.querySelector('.palace-environment > summary')?item(stage.querySelector('.palace-environment > summary')):null,
  environment:metric(stage?.querySelector('.palace-environment')),
  workflow:metric(stage?.querySelector('.palace-workflow-panel')),
  workflowButtons:Array.from(stage?.querySelectorAll('.palace-workflow-panel button')??[],item),
  selects:Array.from(root?.querySelectorAll('.palace-actions select')??[],item)};}"""
CHECK_BUTTON=r"""e=>{const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);
 const t=Array.from(range.getClientRects(),q=>[q.left,q.top,q.right,q.bottom]).filter(q=>q[2]>q[0]&&q[3]>q[1]);
 const stage=e.closest('.palace-stage'),root=e.closest('[data-palace-vr]');
 const clip=[0,0,document.documentElement.clientWidth,document.documentElement.clientHeight],ancestors=[];
 const intersect=(q,x,y)=>{if(x){clip[0]=Math.max(clip[0],q[0]);clip[2]=Math.min(clip[2],q[2]);}
  if(y){clip[1]=Math.max(clip[1],q[1]);clip[3]=Math.min(clip[3],q[3]);}};
 for(let a=e.parentElement;a;a=a.parentElement){
   const b=a.getBoundingClientRect(),s=getComputedStyle(a),x=a===stage||a===root||s.overflowX!=='visible',
     y=a===stage||a===root||s.overflowY!=='visible';
   if(!x&&!y)continue;
   const q=[b.left+a.clientLeft,b.top+a.clientTop,b.left+a.clientLeft+a.clientWidth,b.top+a.clientTop+a.clientHeight];
   intersect(q,x,y);ancestors.push({tag:a.tagName,className:typeof a.className==='string'?a.className:null,clip:q,x,y});
 }
 const points=[];for(const [u,v] of [[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]]){
   const x=r.left+r.width*u,y=r.top+r.height*v,hit=document.elementFromPoint(x,y);
   points.push({x,y,matches:hit===e||e.contains(hit)});
 }
 return {rect:[r.left,r.top,r.right,r.bottom],textRects:t,clip,ancestors,points,focused:document.activeElement===e,
   hidden:!!e.closest('[hidden]'),disabled:e.disabled??false,shown:e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden',
   scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,
   pageX:scrollX,pageWidth:document.documentElement.scrollWidth,pageClient:document.documentElement.clientWidth,stageX:stage?.scrollLeft??null};}"""

PANE_WITNESS=r"""()=>{const stage=document.querySelector('.palace-stage'),bar=stage.querySelector(':scope > .culture-strip'),pane=stage.querySelector(':scope > .palace-workflow-panel'),canvas=stage.querySelector(':scope > canvas');
 const rect=e=>{if(!e)return null;const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom];};
 const shown=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
 const actions=Array.from(bar.querySelectorAll(':scope > button'),e=>({id:e.dataset.route,eligible:!e.hidden,shown:shown(e),disabled:e.disabled,rect:rect(e)}));
 const a=document.activeElement,active=a===canvas?'canvas':a?.closest('.culture-strip')?'route:'+a.dataset.route:a?.closest('.palace-workflow-panel')?'pane:'+(a.getAttribute('aria-label')??a.textContent.trim()):'other';
 const r=rect(canvas),b=rect(bar),p=rect(pane),points=[],root=stage.closest('[data-palace-vr]'),sr=rect(stage),rr=rect(root);
 const x1=Math.max(0,r[0],sr[0]+stage.clientLeft,rr[0]+root.clientLeft),
   x2=Math.min(document.documentElement.clientWidth,r[2],sr[0]+stage.clientLeft+stage.clientWidth,rr[0]+root.clientLeft+root.clientWidth);
 if(shown(pane)&&r&&b&&p){
   const y1=Math.max(0,r[1],b[3]),y2=Math.min(document.documentElement.clientHeight,r[3],p[1]);
   if(x2>x1&&y2>y1)for(const [u,v] of [[.25,.25],[.5,.5],[.75,.75],[.25,.75],[.75,.25]]){
     const x=x1+(x2-x1)*u,y=y1+(y2-y1)*v;points.push({x,y,canvas:document.elementFromPoint(x,y)===canvas});
   }
 }
 const check=(""" + CHECK_BUTTON + r""");
 const toggle=bar.querySelector(':scope > button[data-route="controls"]');
 const focusedRoute=a?.closest('.culture-strip')&&a!==toggle?check(a):null;
 return {actions,active,pane:shown(pane),paneRect:p,barRect:b,canvasRect:r,canvasVisibleX:[x1,x2],points,
  toggle:check(toggle),focusedRoute,url:location.href,routeTitle:bar.querySelector('b')?.textContent??null,
  iframeCount:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
  viewport:[document.documentElement.clientWidth,document.documentElement.clientHeight]};}"""

def toggle_ok(q):
    x=q['toggle'];r=x['rect'];actions=[a for a in q['actions'] if a['id']=='controls']
    return (len(actions)==1 and actions[0]['eligible'] is True and actions[0]['shown'] is True and actions[0]['disabled'] is False
        and actions[0]['rect']==r and label_ok(x) and x['disabled'] is False and r[2]-r[0]>=43 and r[3]-r[1]>=43
        and x['scrollWidth']<=x['clientWidth']+1 and x['scrollHeight']<=x['clientHeight']+1)

def horizontal_canvas_ok(q):
    c=q['canvasRect'];x=q['canvasVisibleX']
    return c[2]>c[0] and 0<=x[0]<x[1]<=q['viewport'][0] and x[1]-x[0]>=.99*(c[2]-c[0]) and c[0]<=x[0]<x[1]<=c[2]

def collapsed_ok(q,expected):
    a=q['actions'];c=q['canvasRect'];b=q['barRect'];p=q['paneRect']
    if not q['pane'] or not all(isinstance(x,list) and len(x)==4 for x in (c,b,p)):return False
    if [x['id'] for x in a if x['eligible']]!=expected or [x['id'] for x in a if x['shown']]!=['controls']:return False
    control=next(x for x in a if x['id']=='controls')
    if control['disabled'] or control['rect'][2]-control['rect'][0]<43 or control['rect'][3]-control['rect'][1]<43:return False
    top=max(0,c[1],b[3]);bottom=min(q['viewport'][1],c[3],p[1])
    return (toggle_ok(q) and horizontal_canvas_ok(q) and bottom-top>=.35*(c[3]-c[1]) and len(q['points'])==5
      and len({(x['x'],x['y']) for x in q['points']})==5
      and all(x['canvas'] is True and top<=x['y']<=bottom and max(0,c[0])<=x['x']<=min(c[2],q['viewport'][0]) for x in q['points']))

def expanded_ok(q,expected):
    return toggle_ok(q) and horizontal_canvas_ok(q) and [x['id'] for x in q['actions'] if x['eligible']]==expected and [x['id'] for x in q['actions'] if x['shown']]==expected

def contained(a,b,eps=1):
    return len(a)==len(b)==4 and a[0]>=b[0]-eps and a[1]>=b[1]-eps and a[2]<=b[2]+eps and a[3]<=b[3]+eps

def overlap(a,b):
    return min(a[2],b[2])-max(a[0],b[0])>1 and min(a[3],b[3])-max(a[1],b[1])>1

def horizontal_inside(a,b,eps=.25):
    return a[0]>=b[0]-eps and a[2]<=b[2]+eps and a[2]>a[0]

def rect_hit(p,r):
    return r[0]<=p['x']<=r[2] and r[1]<=p['y']<=r[3] and p['matches'] is True

def label_ok(x):
    r=x['rect'];clip=x['clip']
    return (x['shown'] is True and x['hidden'] is False and contained(r,clip,.25)
        and bool(x['textRects']) and all(contained(t,r,.25) and contained(t,clip,.25) for t in x['textRects'])
        and len(x['points'])==5 and len({(p['x'],p['y']) for p in x['points']})==5
        and all(rect_hit(p,r) and rect_hit(p,clip) for p in x['points']))

def button_ok(x):
    r=x['rect'];clip=x['clip']
    return (label_ok(x) and r[2]-r[0]>=44-1 and r[3]-r[1]>=44-1
      and (x['disabled'] is True or x['focused'] is True)
      and x['scrollWidth']<=x['clientWidth']+1 and x['scrollHeight']<=x['clientHeight']+1)


def horizontal_ok(s):
    root,stage,canvas=s['root'],s['stage'],s['canvas']
    bar=s.get('bar')
    return (s['page']['scroll']<=s['page']['client']+1 and abs(s['page']['x'])<=1
            and all(x['scroll'][0]<=x['client'][0]+1 and abs(x['scroll'][2])<=1 for x in (root,stage))
            and horizontal_inside(root['rect'],[0,0,s['page']['client'],1]) and horizontal_inside(stage['rect'],root['rect'])
            and contained(canvas['rect'],stage['rect'],.25)
            and (not bar or bar['display']=='none' or horizontal_inside(bar['rect'],stage['rect']))
            and all(horizontal_inside(x['rect'],root['rect']) for x in s.get('selects',[]) if x['shown']))


def pure():
    # Exact scoped source delta on the evidence branch, not a claim of
    # real CSS layout at the new boundary. Preserve all prior CSS bytes.
    css=(Path(__file__).resolve().parents[3]/'src/lib/crystal-palace/palace-vr.css').read_bytes()
    polish_css=b'\n/* When the existing instrument pane is explicitly visible, retain its\n    existing route Controls toggle and give the physical machine more space.\n    A focused alternate route action defers collapse, including on resize. */\n@media (max-width:480px) {\n  [data-palace-vr] > .palace-stage.route-active:not(.palace-study):has(> .palace-workflow-panel:not([hidden])) > .culture-strip:not([hidden]):has(> button[data-route=controls]:not([hidden])):not(:has(:focus:not([data-route=controls]))) {\n    left:auto;right:4px;width:auto;display:flex;min-height:44px;max-height:none;overflow:visible;\n  }\n  [data-palace-vr] > .palace-stage.route-active:not(.palace-study):has(> .palace-workflow-panel:not([hidden])) > .culture-strip:not([hidden]):has(> button[data-route=controls]:not([hidden])):not(:has(:focus:not([data-route=controls]))) > :not([data-route=controls]) {\n    display:none;\n  }\n  [data-palace-vr] > .palace-stage.route-active:not(.palace-study):has(> .palace-workflow-panel:not([hidden])) > .culture-strip:not([hidden]):has(> button[data-route=controls]:not([hidden])):not(:has(:focus:not([data-route=controls]))) > button[data-route=controls] {\n    min-width:44px;min-height:44px;\n  }\n}\n\n/* Select the existing compact route grid by actual stage content width\n   within the bounded touch/desktop viewport band. Above it the old row stays. */\n@media (min-width:481px) and (max-width:720px) {\n  [data-palace-vr] > .palace-stage:not(.palace-study) {\n    container-name:palace-route;container-type:inline-size;\n  }\n  @container palace-route (max-width:620px) {\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip:not([hidden]) {\n      left:4px;right:4px;top:4px;width:auto;transform:none;\n      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;\n      max-height:min(42%,15rem);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;\n    }\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip > div {\n      grid-column:1/-1;grid-row:1;min-width:0;padding:7px 8px;order:0;\n    }\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip > div > :is(b,span) {\n      white-space:normal;overflow-wrap:anywhere;overflow:visible;text-overflow:clip;\n    }\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip button {\n      min-width:44px;min-height:44px;padding:6px 8px;white-space:normal;\n      overflow-wrap:anywhere;border:0;border-top:1px solid #758476;border-right:1px solid #758476;\n    }\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip > :is([data-route=cycle],[data-device-link]):not([hidden]) {\n      display:block;\n    }\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip .probe-drive:not([hidden]) {\n      grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));\n    }\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip .probe-drive [data-route=automatic] {min-width:44px;}\n    [data-palace-vr] > .palace-stage:not(.palace-study) > .culture-strip .probe-drive output {\n      grid-column:1/-1;overflow-wrap:anywhere;\n    }\n  }\n}\n'
    assert css.endswith(polish_css)
    css=css[:-len(polish_css)]
    appended_css=b'\n/* Inherited compact toolbar breakpoint: contain only below-canvas labels\n   and their selects; preserve their horizontal flex row and the route grid\n   remains narrow-screen only. */\n@media (min-width:481px) and (max-width:620px) {\n  [data-palace-vr]:has(> .palace-stage:not(.palace-study)) > .palace-actions > :is(.palace-destination,.palace-target) {\n    flex:1 1 100%;min-width:0;max-width:100%;\n  }\n  [data-palace-vr]:has(> .palace-stage:not(.palace-study)) > .palace-actions > :is(.palace-destination,.palace-target) > select {\n    flex:1 1 0;min-width:0;max-width:100%;box-sizing:border-box;\n  }\n}\n'
    assert css.endswith(appended_css)
    assert hashlib.sha256(css[:-len(appended_css)]).hexdigest()=='c58ca195ac13ceb938b3bd6eb9ebd9de6978aeb2ffe95bcd47b522a54a6861f2'
    # The actual healthy width481 cold artifact is still a strict failure
    # until real browser evidence proves containment. No tolerance widening.
    actual481={'page':{'scroll':469,'client':466,'x':0},
      'root':{'scroll':[444,1972,0,0],'client':[416,1972],'rect':[25,297.96875,441,2269.6875]},
      'stage':{'scroll':[414,530,0,0],'client':[414,530],'rect':[25,297.96875,441,829.6875]},
      'canvas':{'rect':[26,298.96875,440,828.6875]},
      'selects':[{'shown':True,'rect':[108.640625,1347.1875,469.390625,1391.1875]},
                 {'shown':True,'rect':[130.828125,1397.578125,420.609375,1441.578125]}]}
    assert not horizontal_ok(actual481)
    bounded={**actual481,'page':{**actual481['page'],'scroll':466},
      'root':{**actual481['root'],'scroll':[416,1972,0,0]},
      'selects':[{'shown':True,'rect':[108.640625,1347.1875,441,1391.1875]},actual481['selects'][1]]}
    assert horizontal_ok(bounded)  # hypothetical geometry only
    for edge in (441.5,469.390625):
        assert not horizontal_ok({**bounded,'selects':[{'shown':True,'rect':[108.640625,1347.1875,edge,1391.1875]}]})
    good=dict(rect=[0,0,60,44],textRects=[[2,2,58,20]],clip=[0,0,60,44],
              points=[{'x':x,'y':y,'matches':True} for x,y in [(30,22),(12,9),(48,9),(12,35),(48,35)]],
              focused=True,hidden=False,disabled=False,shown=True,scrollWidth=60,clientWidth=60,scrollHeight=44,clientHeight=44)
    assert button_ok(good) and label_ok(good)
    for change in [dict(hidden=True),dict(focused=False),dict(rect=[0,0,60,32]),dict(textRects=[[-2,2,58,20]]),
      dict(scrollWidth=80),dict(rect=[0,-20,60,44]),dict(clip=[0,15,60,44]),
      dict(points=[{**p,'matches':False} if i==2 else p for i,p in enumerate(good['points'])]),
      dict(points=[good['points'][0]]*5)]:
        assert not button_ok({**good,**change})
    assert overlap([0,0,50,50],[25,25,60,60]) and not overlap([0,0,50,50],[50,0,60,50])
    m={'page':{'scroll':390,'client':390,'x':0},'root':{'scroll':[325,800,0,0],'client':[325,800],'rect':[25,0,350,800]},
       'stage':{'scroll':[323,530,0,0],'client':[323,530],'rect':[25,0,350,532]},'canvas':{'rect':[26,1,349,531]}}
    assert horizontal_ok(m)
    assert not horizontal_ok({**m,'page':{'scroll':400,'client':390,'x':0}})
    assert not horizontal_ok({**m,'canvas':{'rect':[23,1,346,531]}})
    assert not horizontal_ok({**m,'root':{**m['root'],'rect':[25,0,348,800]},'stage':{**m['stage'],'rect':[24,0,349,532]}})
    assert not horizontal_ok({**m,'bar':{'rect':[20,0,350,100],'display':'grid'}})
    # Exact first failed Test action from each dc953 mobile artifact.
    # Keep those observed boundary negatives. Centered positives below are
    # hypothetical translated fixture geometry only, not new browser evidence.
    measured={320: {'rect': [31, 338.703125, 145, 382.703125],
           'clip': [31, 161.953125, 259, 381.953125],
           'textRects': [[78.46875, 354.703125, 96.53125, 367.703125]],
           'points': [{'x': 88, 'y': 360.703125, 'matches': True},
                      {'x': 53.8, 'y': 347.503125, 'matches': True},
                      {'x': 122.2, 'y': 347.503125, 'matches': True},
                      {'x': 53.8, 'y': 373.903125, 'matches': True},
                      {'x': 122.2, 'y': 373.903125, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 113,
           'clientWidth': 113,
           'scrollHeight': 43,
           'clientHeight': 43},
     360: {'rect': [31, 338.703125, 165, 382.703125],
           'clip': [31, 161.953125, 299, 381.953125],
           'textRects': [[88.46875, 354.703125, 106.53125, 367.703125]],
           'points': [{'x': 98, 'y': 360.703125, 'matches': True},
                      {'x': 57.8, 'y': 347.503125, 'matches': True},
                      {'x': 138.2, 'y': 347.503125, 'matches': True},
                      {'x': 57.8, 'y': 373.903125, 'matches': True},
                      {'x': 138.2, 'y': 373.903125, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 133,
           'clientWidth': 133,
           'scrollHeight': 43,
           'clientHeight': 43},
     390: {'rect': [31, 338.71875, 180, 382.71875],
           'clip': [31, 161.96875, 329, 381.96875],
           'textRects': [[95.96875, 354.71875, 114.03125, 367.71875]],
           'points': [{'x': 105.5, 'y': 360.71875, 'matches': True},
                      {'x': 60.8, 'y': 347.51875, 'matches': True},
                      {'x': 150.2, 'y': 347.51875, 'matches': True},
                      {'x': 60.8, 'y': 373.91875, 'matches': True},
                      {'x': 150.2, 'y': 373.91875, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 148,
           'clientWidth': 148,
           'scrollHeight': 43,
           'clientHeight': 43},
     414: {'rect': [31, 338.71875, 192, 382.71875],
           'clip': [31, 161.96875, 353, 381.96875],
           'textRects': [[101.96875, 354.71875, 120.03125, 367.71875]],
           'points': [{'x': 111.5, 'y': 360.71875, 'matches': True},
                      {'x': 63.2, 'y': 347.51875, 'matches': True},
                      {'x': 159.8, 'y': 347.51875, 'matches': True},
                      {'x': 63.2, 'y': 373.91875, 'matches': True},
                      {'x': 159.8, 'y': 373.91875, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 160,
           'clientWidth': 160,
           'scrollHeight': 43,
           'clientHeight': 43},
     480: {'rect': [31, 338.71875, 225, 382.71875],
           'clip': [31, 161.96875, 419, 381.96875],
           'textRects': [[118.46875, 354.71875, 136.53125, 367.71875]],
           'points': [{'x': 128, 'y': 360.71875, 'matches': True},
                      {'x': 69.80000000000001, 'y': 347.51875, 'matches': True},
                      {'x': 186.20000000000002, 'y': 347.51875, 'matches': True},
                      {'x': 69.80000000000001, 'y': 373.91875, 'matches': True},
                      {'x': 186.20000000000002, 'y': 373.91875, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 193,
           'clientWidth': 193,
           'scrollHeight': 43,
           'clientHeight': 43}}
    for width,q in measured.items():
        assert q['rect'][3]-q['clip'][3]==.75 and all(p['matches'] is True for p in q['points'])
        assert not label_ok(q) and not button_ok(q),width
        assert all(contained(t,q['rect'],.25) and contained(t,q['clip'],.25) for t in q['textRects'])
        dy=(q['clip'][1]+q['clip'][3]-q['rect'][1]-q['rect'][3])/2
        def shift(r):return [r[0],r[1]+dy,r[2],r[3]+dy]
        centered={**q,'rect':shift(q['rect']),'textRects':[shift(t) for t in q['textRects']],
                  'points':[{**v,'y':v['y']+dy} for v in q['points']]}
        assert button_ok(centered),width
        assert not button_ok({**centered,'points':[{**v,'matches':False} if i==4 else v for i,v in enumerate(centered['points'])]}),width
    # Exact first failed pane action from each 4dc20 mobile artifact.
    # The hypothetical centered geometry is not a new browser observation.
    measured_pane={320: {'rect': [45, 692.21875, 245, 741.71875],
           'clip': [33, 468.21875, 257, 741.21875],
           'textRects': [[55, 699.21875, 202.921875, 715.21875], [55, 717.96875, 85.609375, 733.96875]],
           'points': [{'x': 145, 'y': 716.96875, 'matches': True},
                      {'x': 85, 'y': 702.11875, 'matches': True},
                      {'x': 205, 'y': 702.11875, 'matches': True},
                      {'x': 85, 'y': 731.81875, 'matches': True},
                      {'x': 205, 'y': 731.81875, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 198,
           'clientWidth': 198,
           'scrollHeight': 48,
           'clientHeight': 48},
     360: {'rect': [45, 697.71875, 285, 741.71875],
           'clip': [33, 468.21875, 297, 741.21875],
           'textRects': [[55, 711.34375, 157.296875, 727.34375]],
           'points': [{'x': 165, 'y': 719.71875, 'matches': True},
                      {'x': 93, 'y': 706.51875, 'matches': True},
                      {'x': 237, 'y': 706.51875, 'matches': True},
                      {'x': 93, 'y': 732.91875, 'matches': True},
                      {'x': 237, 'y': 732.91875, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 238,
           'clientWidth': 238,
           'scrollHeight': 42,
           'clientHeight': 42},
     390: {'rect': [45, 697.734375, 315, 741.734375],
           'clip': [33, 468.234375, 327, 741.234375],
           'textRects': [[55, 711.359375, 186.03125, 727.359375]],
           'points': [{'x': 180, 'y': 719.734375, 'matches': True},
                      {'x': 99, 'y': 706.534375, 'matches': True},
                      {'x': 261, 'y': 706.534375, 'matches': True},
                      {'x': 99, 'y': 732.934375, 'matches': True},
                      {'x': 261, 'y': 732.934375, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 268,
           'clientWidth': 268,
           'scrollHeight': 42,
           'clientHeight': 42},
     414: {'rect': [45, 697.734375, 339, 741.734375],
           'clip': [33, 468.234375, 351, 741.234375],
           'textRects': [[55, 711.359375, 186.03125, 727.359375]],
           'points': [{'x': 192, 'y': 719.734375, 'matches': True},
                      {'x': 103.80000000000001, 'y': 706.534375, 'matches': True},
                      {'x': 280.20000000000005, 'y': 706.534375, 'matches': True},
                      {'x': 103.80000000000001, 'y': 732.934375, 'matches': True},
                      {'x': 280.20000000000005, 'y': 732.934375, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 292,
           'clientWidth': 292,
           'scrollHeight': 42,
           'clientHeight': 42},
     480: {'rect': [45, 697.984375, 405, 741.984375],
           'clip': [33, 468.234375, 417, 741.234375],
           'textRects': [[55, 711.609375, 186.03125, 727.609375]],
           'points': [{'x': 225, 'y': 719.984375, 'matches': True},
                      {'x': 117, 'y': 706.784375, 'matches': True},
                      {'x': 333, 'y': 706.784375, 'matches': True},
                      {'x': 117, 'y': 733.184375, 'matches': True},
                      {'x': 333, 'y': 733.184375, 'matches': True}],
           'focused': True,
           'hidden': False,
           'disabled': False,
           'shown': True,
           'scrollWidth': 358,
           'clientWidth': 358,
           'scrollHeight': 42,
           'clientHeight': 42}}
    for width,q in measured_pane.items():
        assert q['rect'][3]-q['clip'][3] in (.5,.75) and all(v['matches'] is True for v in q['points'])
        assert not label_ok(q) and not button_ok(q),width
        assert all(contained(t,q['rect'],.25) and contained(t,q['clip'],.25) for t in q['textRects'])
        dy=(q['clip'][1]+q['clip'][3]-q['rect'][1]-q['rect'][3])/2
        def shift_pane(r):return [r[0],r[1]+dy,r[2],r[3]+dy]
        centered={**q,'rect':shift_pane(q['rect']),'textRects':[shift_pane(t) for t in q['textRects']],
                  'points':[{**v,'y':v['y']+dy} for v in q['points']]}
        assert button_ok(centered),width
        assert not button_ok({**centered,'points':[{**v,'matches':False} if i==4 else v for i,v in enumerate(centered['points'])]}),width
    # Current measured 390 layout with a 22px gap must fail the new geometric
    # witness. A hypothetical compact toggle geometry is a unit fixture only.
    ids=['back','controls','exit']
    old={'pane':True,'canvasRect':[26,218.96875,349,748.6875],
         'barRect':[30,222.96875,345,445.4375],'paneRect':[32,467.234375,343,742.6875],
         'viewport':[375,844],'actions':[{'id':i,'eligible':True,'shown':i=='controls',
            'disabled':False,'rect':[270,223,340,269]} for i in ids],
         'canvasVisibleX':[26,349],
         'toggle':{**good,'rect':[270,223,340,269],'clip':[270,223,340,269],
            'textRects':[[280,235,330,251]],'points':[{'x':x,'y':y,'matches':True} for x,y in [(305,246),(284,232),(326,232),(284,260),(326,260)]],
            'clientWidth':68,'scrollWidth':68,'clientHeight':44,'scrollHeight':44},
         'points':[{'x':75+i*30,'y':450,'canvas':True} for i in range(5)]}
    assert not collapsed_ok(old,ids)
    compact={**old,'barRect':[270,223,340,269],
        'points':[{'x':75+i*30,'y':310+i*20,'canvas':True} for i in range(5)]}
    assert collapsed_ok(compact,ids)
    assert not collapsed_ok({**compact,'points':[dict(x,canvas=False) if i==2 else x for i,x in enumerate(compact['points'])]},ids)
    assert not collapsed_ok({**compact,'actions':[dict(x,shown=True) for x in compact['actions']]},ids)
    assert expanded_ok({**compact,'actions':[dict(x,shown=True) for x in compact['actions']]},ids)
    assert not collapsed_ok({**compact,'canvasVisibleX':[130,140]},ids)
    assert not collapsed_ok({**compact,'toggle':{**compact['toggle'],'points':[dict(v,matches=False) for v in compact['toggle']['points']]}},ids)
    assert not collapsed_ok({**compact,'toggle':{**compact['toggle'],'clip':[270,223,340,268]}},ids)
    assert not collapsed_ok({**compact,'canvasRect':[-315,0,10,530],'canvasVisibleX':[0,10]},ids)
    assert not collapsed_ok({**compact,'canvasRect':[-315,0,10,530],'canvasVisibleX':[-315,10]},ids)
    assert not collapsed_ok({**compact,'actions':[dict(a,rect=[800,0,844,44]) if a['id']=='controls' else a for a in compact['actions']]},ids)
    print('Pure layout predicates passed; no actual browser or visual claim.')

def main(a):
    from playwright.sync_api import sync_playwright
    prior=runpy.run_path(str(Path(__file__).with_name('test-palace-balanced.py')))
    origin=a.base.rstrip('/');assert prior['safe_origin'](origin)
    out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    url=origin+'/simulations/crystal-palace/';world=origin+'/api/palace/world'
    width=a.width;viewport={'width':width,'height':844 if width<=481 else 800}
    result={'verified':False,'focusScope':'Programmatic focus after ordinary scroll, not a verified keyboard Tab sequence.','scope':'Actual read-only default Balanced DOM/CSS walkthrough on loopback; no GPU, Quest or operation claim',
       'width':width,'viewport':viewport,'measurements':{},'controls':{},'requests':[],'errors':[],'warnings':[],'fixture':[]}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2))
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    save()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        c=b.new_context(viewport=viewport,device_scale_factor=1,accept_downloads=True);page=c.new_page()
        def guest(route):
            req=route.request;h=req.all_headers();status,body=prior['guest_response'](req.method,req.url,world,h)
            result['fixture'].append({'method':req.method,'url':req.url,'status':status,'cookie':bool(h.get('cookie')),'authorization':bool(h.get('authorization'))})
            route.fulfill(status=status,headers={'Content-Type':'application/json','Cache-Control':'no-store'},body=json.dumps(body))
        c.route(world,guest)
        page.on('request',lambda r:result['requests'].append({'method':r.method,'url':r.url}))
        page.on('requestfailed',lambda r:result['errors'].append(str(r.failure)))
        page.on('response',lambda r:result['errors'].append('HTTP '+str(r.status)+' '+r.url) if r.status>=400 else None)
        page.on('pageerror',lambda e:result['errors'].append(str(e)))
        page.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else result['warnings'].append(m.text) if m.type=='warning' else None)
        page.add_init_script("""window.btsBalancedLosses=0;window.addEventListener('webglcontextlost',e=>{if(e.isTrusted&&e.target.matches?.('.palace-stage > canvas'))window.btsBalancedLosses++;},true)""")
        started=time.monotonic();key=prior['KEY'];renderer_bound=False
        def state():return page.evaluate(prior['SAMPLE'],key)
        def clean(s):
            assert s['raw'] is None and s['losses']==0 and s['contextLost'] is False and s['stageInert'] is False and not s['documentHidden'],s
            assert s['guest']==prior['GUEST'],s
            assert (s['sameCanvas'] is True and s['sameContext'] is True) if renderer_bound else (s['sameCanvas'] is None and s['sameContext'] is None),s
            assert not result['errors'] and 'graphics' not in dict(parse_qsl(urlsplit(s['url']).query))
        def stage(label,predicate):
            deadline=time.monotonic()+300
            while time.monotonic()<deadline:
                s=state();result['lastState']=s
                if s['losses'] or s['contextLost'] is True or s['stageInert'] is True or renderer_bound and (s['sameCanvas'] is not True or s['sameContext'] is not True):raise AssertionError('Actual context interrupted')
                if predicate(s):clean(s);save();return
                page.wait_for_timeout(250)
            raise AssertionError('Bounded stage deadline: '+label)
        def measure(label):
            q=page.evaluate(MEASURE);result['measurements'][label]=q;save();return q
        def screenshot(label):
            clean(state());page.screenshot(path=str(out/(label+'.png')),full_page=False,timeout=60000);clean(state())
        def check_buttons(selector,label,min_touch=True):
            observed=[];found=page.locator(selector)
            assert found.count()>0
            for i in range(found.count()):
                ctl=found.nth(i)
                # Normal user scroll/focus; no button action or hidden control.
                if label in ('route','workflow'):
                    # Center each actual scrollable action once; nearest
                    # alignment left measured .5–.75px edges under scrollports.
                    # Focus must not shift the centered scroll position.
                    ctl.evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
                    if not ctl.is_disabled():ctl.evaluate("e=>e.focus({preventScroll:true})")
                else:
                    ctl.evaluate("e=>e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})")
                    if not ctl.is_disabled():ctl.focus()
                q=ctl.evaluate(CHECK_BUTTON);observed.append(q);result['controls'][label]=observed;save()
                if min_touch:
                    assert button_ok(q),q
                    assert q['pageWidth']<=q['pageClient']+1 and abs(q['pageX'])<=1 and (q['stageX'] is None or abs(q['stageX'])<=1),q
            clean(state())
        def export(label):
            with page.expect_download(timeout=300000) as d:page.locator('.culture-strip [data-route="wedgeExport"]').click(timeout=300000)
            assert d.value.suggested_filename=='08-02-coupon-custody.json'
            x=json.loads(d.value.path().read_text());assert prior['model_ok'](x)
            raw=d.value.path().read_bytes()
            assert type(x['couponSession']['revision']) is int and x['couponSession']['revision']==0
            assert type(x['program']['memory']['revision']) is int and type(x['program']['memory']['count']) is int
            (out/(label+'.json')).write_bytes(raw);clean(state());return raw
        try:
            page.goto(url,wait_until='domcontentloaded',timeout=300000)
            def ready(s):return s['loadingHidden'] is True and s['locationEnabled'] and s['instrument'] and s['garden'] and s['guest']==prior['GUEST']
            stage('queryless',lambda s:ready(s) and s['url']==url and not s['controlVisible'] and s['routeTitle'] is None)
            page.evaluate("""()=>{const canvas=document.querySelector('.palace-stage > canvas'),gl=canvas.getContext('webgl2');
                window.btsBalancedRenderer={canvas,gl};}""")
            renderer_bound=True;clean(state())
            page.locator('.palace-stage').scroll_into_view_if_needed(timeout=300000)
            cold=measure('cold');screenshot('cold');assert horizontal_ok(cold),cold
            assert cold['holo']['shown'] and cold['lighting']['shown'] and not overlap(cold['holo']['rect'],cold['lighting']['rect']),cold
            assert all(horizontal_inside(x['rect'],cold['root']['rect']) for x in cold['selects'] if x['shown']),cold
            if width<=480:check_buttons('.palace-hologram-open, .palace-environment > summary','cold-overlays')
            page.locator('.palace-environment > summary').click(timeout=300000)
            weather=measure('lighting-open');screenshot('lighting-open');assert horizontal_ok(weather),weather
            assert contained(weather['environment']['rect'],weather['stage']['rect'])
            if width<=480:check_buttons('.palace-environment > summary','lighting-summary')
            page.locator('.palace-environment > summary').click(timeout=300000)
            select=page.locator('.palace-destination select');value=select.locator('optgroup[label="Instrument register"] option[data-bench="08-02"]').get_attribute('value');assert value
            select.select_option(value=value,timeout=300000)
            def native(s):return ready(s) and s['url']==url+'?route=bond&stop=4' and s['controlVisible'] and s['exportVisible'] and 'metric 4523D / temporary visit' in (s['routeTitle'] or '') and not s['iframeCount']
            stage('native-editor',lambda s:native(s) and page.locator('.culture-strip [data-route="wedgeProgramExport"]').is_visible())
            route=measure('native');screenshot('native');assert horizontal_ok(route),route
            stage_width=route['stage']['contentWidth']
            assert isinstance(stage_width,(int,float)) and stage_width>0
            if 481<=width<=720:
                assert route['stage']['containerType']=='inline-size' and route['stage']['containerName']=='palace-route',route
            else:
                assert route['stage']['containerType']=='normal' and route['stage']['containerName']=='none',route
            compact_route=width<=480 or 481<=width<=720 and stage_width<=620
            if width<=480 or width>720:
                assert route['bar']['display']==('grid' if width<=480 else 'flex'),route
            assert route['bar']['display']==('grid' if compact_route else 'flex'),route
            result['routeLayoutScope']={'actualStageContentWidth':stage_width,'containerType':route['stage']['containerType'],'compact':compact_route}
            assert all(not x['shown'] for x in route['actions'] if not x['eligible']),route
            if width>480 and not compact_route:result['desktopScope']='Inherited flex and page/stage horizontal geometry only; not every desktop toolbar label or touch target qualified.'
            if 480<width<=620:result['belowCanvasScope']='Compact destination/target labels and select containment; route grid checked only when actual stage content width <=620, pane geometry only.'
            elif 621<=width<=720:result['belowCanvasScope']='Inherited below-canvas layout; route grid checked only when actual stage content width <=620, pane geometry only.'
            elif width>720:result['belowCanvasScope']='Inherited below-canvas layout and route toolbar; geometry-only boundary observation.'
            if compact_route:
                assert all(x['shown'] for x in route['actions'] if x['eligible']),route
                visible=[x for x in route['actions'] if x['shown']]
                assert all(not overlap(x['rect'],y['rect']) for i,x in enumerate(visible) for y in visible[i+1:]),route
                assert route['bar']['scroll'][0]<=route['bar']['client'][0]+1 and route['bar']['scroll'][2]==0
                assert route['title']['textRects'] and all(contained(x,route['title']['rect']) for x in route['title']['textRects'])
                assert horizontal_inside(route['title']['rect'],route['bar']['rect'])
                title=page.locator('.culture-strip > div').first;title.evaluate("e=>e.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})")
                title_obs=title.evaluate(CHECK_BUTTON);result['controls']['route-title']=title_obs;save();assert label_ok(title_obs),title_obs
                check_buttons('.culture-strip > button:not([hidden]), .culture-strip > .probe-drive:not([hidden]) button:not([hidden])','route')
            toggle=page.locator('.culture-strip [data-route="controls"]')
            route_ids=[x['id'] for x in route['actions'] if x['eligible']]
            toggle.click(timeout=300000)
            page.get_by_role('button',name='Seat inert coupon',exact=True).wait_for(state='visible',timeout=300000)
            pane=measure('controls-open');screenshot('controls-open');assert horizontal_ok(pane),pane
            def pane_witness(label,expanded=False):
                if expanded:
                    # One normal scroll to inspect the now-expanded existing
                    # toggle; keep the actual focus established by the action.
                    toggle.evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
                q=page.evaluate(PANE_WITNESS);s=state()
                result.setdefault('paneWitnesses',{})[label]={'layout':q,'state':s};save();clean(s)
                assert q['url']==s['url']==url+'?route=bond&stop=4' and q['routeTitle']==s['routeTitle'] and 'metric 4523D / temporary visit' in q['routeTitle'],q
                assert q['iframeCount']==s['iframeCount']==0 and s['controlVisible'] is True
                assert s['exportVisible'] is expanded and toggle_ok(q) and horizontal_canvas_ok(q),q
                return q
            if width<=480:
                q=pane_witness('opened');assert collapsed_ok(q,route_ids) and q['active']=='canvas',q
                # The source click deliberately returns focus to the actual
                # canvas. Establish the keyboard starting point explicitly;
                # only the following real Tab/Shift-Tab are keyboard evidence.
                result['keyboardFocusScope']='Existing Controls received programmatic focus once after actual opening; subsequent Tab and Shift-Tab are real key events.'
                toggle.evaluate("e=>e.focus({preventScroll:true})")
                q=pane_witness('keyboard-start');assert collapsed_ok(q,route_ids) and q['active']=='route:controls',q
                page.keyboard.press('Tab');q=pane_witness('tab-close');assert collapsed_ok(q,route_ids) and q['active']=='pane:Close instrument controls',q
                page.keyboard.press('Shift+Tab');q=pane_witness('shift-tab-toggle');assert collapsed_ok(q,route_ids) and q['active']=='route:controls',q
                if width==390:
                    # Actual normal viewport resize: a different focused route
                    # action must stay visible when the small CSS rule returns.
                    page.set_viewport_size({'width':721,'height':844})
                    other=page.locator('.culture-strip [data-route="wedgeExport"]')
                    other.evaluate("e=>e.focus({preventScroll:true})")
                    page.set_viewport_size(viewport)
                    q=pane_witness('resize-deferred',expanded=True);assert q['pane'] and expanded_ok(q,route_ids) and q['active']=='route:wedgeExport' and label_ok(q['focusedRoute']),q
                    toggle.evaluate("e=>e.focus({preventScroll:true})")
                    q=pane_witness('resize-safe-collapse');assert collapsed_ok(q,route_ids) and q['active']=='route:controls',q
                check_buttons('.palace-workflow-panel button:not([hidden])','workflow')
                toggle.click(timeout=300000)
                q=pane_witness('toggle-closed',expanded=True);assert not q['pane'] and expanded_ok(q,route_ids) and q['active']=='canvas',q
                toggle.click(timeout=300000)
                q=pane_witness('toggle-reopened');assert collapsed_ok(q,route_ids) and q['active']=='canvas',q
            page.get_by_role('button',name='Close instrument controls',exact=True).click(timeout=300000)
            if width<=480:
                q=pane_witness('pane-closed',expanded=True);assert not q['pane'] and expanded_ok(q,route_ids) and q['active']=='canvas',q
                screenshot('controls-closed')
            first=export('native-entry-custody')
            garden=select.locator('optgroup[label="Garden paths"] option').filter(has_text='Garden · fern bank').get_attribute('value');assert garden
            select.select_option(value=garden,timeout=300000);stage('garden',lambda s:ready(s) and s['status']=='At Garden · fern bank.' and not s['controlVisible'])
            garden_layout=measure('garden');screenshot('garden');assert horizontal_ok(garden_layout)
            select.select_option(value=value,timeout=300000);stage('native-return',native)
            assert export('native-return-custody')==first
            final=measure('native-return');screenshot('native-return');assert horizontal_ok(final)
            assert result['fixture']==[{'method':'GET','url':world,'status':200,'cookie':False,'authorization':False}]
            assert all(r['method']=='GET' and r['url'].startswith(origin+'/') for r in result['requests'])
            assert not result['errors'] and not result['warnings'];clean(state());result['verified']=True
        except BaseException:
            result['failure']=traceback.format_exc()
            try:result['lastState']=state();result['failureLayout']=page.evaluate(MEASURE)
            except Exception as e:result['diagnosticError']=str(e)
            raise
        finally:
            result['elapsedSeconds']=time.monotonic()-started;save();c.close();b.close()

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--artifacts');p.add_argument('--width',type=int,choices=WIDTHS);p.add_argument('--pure',action='store_true');a=p.parse_args()
    if a.pure:pure()
    else:
        assert a.artifacts and a.width
        main(a)
