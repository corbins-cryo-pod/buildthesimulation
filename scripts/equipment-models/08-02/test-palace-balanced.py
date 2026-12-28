"""Actual headful default Palace cold-start; no seeded storage or route.
Separate queryless desktop/narrow and read-only wedgeQA telemetry observations.
Run locally against complete production dist, never production backend.
"""
import argparse
import hashlib
import json
import math
import os
import struct
import zlib
from collections import Counter
from pathlib import Path
import shutil
import time
import traceback
from urllib.parse import urlsplit

PATH = '/simulations/crystal-palace/'
KEY = 'bts.instrument.08-02.session.v2'
SOURCE = '50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
ASSETS = {'palace-detail.glb', 'machines-grab.glb', 'forest-detail.glb', 'hall-reflections.hdr'}
GUEST = {'status':'Guest visit · Your changes stay in this visit.', 'signInHidden':False,
         'signOutHidden':True,'retryHidden':True,'useDraftHidden':True,'useSharedHidden':True,'ownerDraftKeys':[]}

# Exact authored neutral virtual coupon/empty programme, verified against the
# existing donor/session defaults and independently recorded initial Fast custody.
# These are expected fixture values, not a claim of a successful Balanced run.
NEUTRAL_COUPON = {'schema': 'bts.ks4523d-session.v2',
 'stationId': '08-02',
 'sampleId': 'package-fanout-01',
 'revision': 0,
 'padMap': {'schema': 'bts.wedge-pad-map.v1',
            'units': 'um',
            'coordinateFrame': 'package-local-z-up',
            'sampleId': 'package-fanout-01',
            'revision': 0,
            'history': [],
            'marginUm': 15,
            'pads': [{'id': 'PAD-A', 'netId': 'SENSE-1', 'centerUm': [0, 0, 0], 'sizeUm': [200, 180]},
                     {'id': 'PAD-B', 'netId': 'SENSE-1', 'centerUm': [500, 0, 0], 'sizeUm': [200, 180]}],
            'keepouts': [{'id': 'LID', 'minUm': [200, -50], 'maxUm': [300, 50], 'topUm': 115}]},
 'operations': [],
 'orientationWitnesses': [],
 'programWitnesses': [],
 'setup': {'power': False,
           'mounted': False,
           'ids': ['PAD-A', 'PAD-B'],
           'turnDeg': 90,
           'offset': [0, 0],
           'grossOffset': [0, 0],
           'apex': 160,
           'phase': 'reset',
           'panel': {'mode': 'semi',
                     'searchUm': [90, 90],
                     'channel': 0,
                     'resetHigh': False,
                     'light': False,
                     'clampOpen': False,
                     'stitchCount': 0,
                     'stitchPending': False},
           'manualDemand': 0,
           'optics': {'focusTick': 0, 'zoomTick': 0, 'pitchDeg': 0, 'yawDeg': 0, 'pivotLocked': True},
           'toolLifted': False},
 'events': []}
NEUTRAL_ACCESSORIES = {'schema': 'bts.palace-native-wedge-accessories.v1',
 'settings': {'focusTick': 0, 'zoomTick': 0, 'pitchDeg': 0, 'yawDeg': 0, 'pivotLocked': True},
 'toolProtected': False,
 'custody': 'Typed coupon station settings',
 'view': 'Source objective geometric inspection only; through-objective rendering and calibrated optics '
         'are not implemented in the Palace.',
 'observation': None}
EMPTY_PROGRAM = {'schema': 'bts.palace-native-wedge-program.v1',
 'status': 'editor',
 'available': True,
 'screen': {'config': {'schema': 'bts.ks4523d.program.v1',
                       'mode': 'standard',
                       'timeMode': None,
                       'tailMode': None,
                       'wires': [{'channels': [{'searchUm': 90,
                                                'powerHundredth': None,
                                                'timeTenth': None,
                                                'forceTenth': None},
                                               {'searchUm': 90,
                                                'powerHundredth': None,
                                                'timeTenth': None,
                                                'forceTenth': None}],
                                  'loopUm': 160,
                                  'tailTenth': None,
                                  'tearTenth': None}]},
            'cursor': {'screen': 'channel', 'wire': 0, 'channel': 0, 'field': 'powerHundredth'},
            'view': 'status',
            'dialog': None,
            'slot': 1,
            'sourceSlot': None},
 'memory': {'revision': 0, 'count': 0, 'slot': 1, 'slotRevision': None},
 'lcdRows': ['                    ',
             '                    ',
             '                    ',
             '                    '],
 'units': 'Source-informed raw display settings; no calibrated power, force, timing, weld quality or '
          'extra physical channels.',
 'custody': 'Instrument-owned memory, separate from the portable v2 workpiece. Read-only when another '
            'editor owns the station.'}
NEUTRAL_EVIDENCE = 'Inert virtual coupon. No measured assembly or evidence on the Phase III carrier.'
TEMP_ROW = [-5.591771887626027,-6.320887005019802,.34,.35,.71157,1.43,.9]

def safe_origin(origin):
    p=urlsplit(origin)
    return p.scheme=='http' and p.hostname in ('127.0.0.1','localhost','::1') and not (
        p.username or p.password or p.path or p.query or p.fragment)

def guest_response(method, url, expected, headers):
    if method!='GET': return 405, {'error':'Anonymous GET-only test fixture'}
    if url!=expected or headers.get('cookie') or headers.get('authorization'):
        return 403, {'error':'Anonymous GET-only test fixture'}
    return 200, {'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':int(time.time()*1000)}

def exact(a,b):
    return json.dumps(a,sort_keys=True,separators=(',',':'))==json.dumps(b,sort_keys=True,separators=(',',':'))

def model_ok(d):
    if not isinstance(d,dict):return False
    placement=d.get('placement',{})
    if not isinstance(placement,dict):return False
    row=placement.get('row')
    return (d.get('schema')=='bts.palace-native-wedge-custody.v1' and d.get('stationId')=='08-02'
        and d.get('stationKey')=='palace.bench.v1.08-02' and d.get('modelSha256')==SOURCE
        and set(placement)=={'kind','row'} and placement.get('kind')=='native-phase-iii'
        and isinstance(row,list) and len(row)==7 and all(type(a) in (int,float) and abs(a-b)<1e-6 for a,b in zip(row,TEMP_ROW))
        and row[2:4]==[.34,.35] and abs(row[5]-row[6]-.53)<1e-7
        and d.get('mode')=='coupon' and d.get('isolatedFromPhaseIII') is True
        and exact(d.get('couponSession'),NEUTRAL_COUPON)
        and exact(d.get('accessories'),NEUTRAL_ACCESSORIES)
        and exact(d.get('program'),EMPTY_PROGRAM) and d.get('evidence')==NEUTRAL_EVIDENCE
        and set(d)=={'schema','stationId','stationKey','modelSha256','placement','mode','isolatedFromPhaseIII','couponSession','accessories','program','evidence'})

def source_ok(q):
    if not isinstance(q,dict) or q.get('ready') is not True or not model_ok(q.get('custody')):return False
    p=q.get('pose',{});ray=q.get('worldRays',{}).get('power',{});control=q.get('controls',{}).get('power')
    tag=p.get('visualSource',{}).get('identityPrint',{})
    def vec(v,n):return isinstance(v,list) and len(v)==n and all(type(x) in (int,float) and abs(x)<1e6 for x in v)
    return (p.get('visible') is True and p.get('readonly') is False and p.get('phase')=='reset'
        and p.get('holding','missing') is None and p.get('cycleOwner','missing') is None
        and all(p.get(k) is True for k in ('headReady','stageReady','grossReady','neutralHolder','accessoryReady','cycleReady'))
        and p.get('toolProtected') is False and p.get('releaseReady') is False
        and p.get('dryMotionRefusal','missing') is None and p.get('dryProgramRefusal','missing') is None
        and exact(p.get('optics'),NEUTRAL_ACCESSORIES['settings'])
        and exact(p.get('renderedAccessories'),{'focusCarriageMm':0,'pitchDeg':0,'yawDeg':0,
            'knobTurnDeg':{'focusLeft':0,'focusRight':0,'zoomLeft':0,'zoomRight':0},
            'lifterLeverTurnDeg':0,'headHeightMm':6.6})
        and tag.get('attachedToOriginal') is True and tag.get('sourceName')=='Enclosure • Muted porcelain enamel'
        and ray.get('surface')=='Power_Rocker' and vec(ray.get('origin'),3) and vec(ray.get('direction'),3)
        and abs(sum(v*v for v in ray['direction'])-1)<1e-9
        and vec(control,2) and all(0<=v<=1 for v in control)
        and (ray['origin'][0]-TEMP_ROW[0])**2+(ray['origin'][2]-TEMP_ROW[1])**2<9)

def render_ok(r, viewport, canvas):
    return (isinstance(r,dict) and r.get('profile')=='balanced' and r.get('scenery')=='loaded'
        and set(r.get('assets',[]))=={'palace','machines','forest'} and r.get('lightingLoaded') is True
        and all(type(r.get(k)) is int and r[k]>0 for k in ('calls','triangles','geometries','textures'))
        and type(r.get('nearbyDetail')) is int and r['nearbyDetail']>=0
        and r.get('viewport')==viewport and r.get('drawingBuffer')==canvas
        and all(type(x) is int and x>0 for x in viewport+canvas))

def capture_geometry(s, require_viewport=True):
    # Full-screen browser compositor capture, validated against the same
    # attached physical canvas, not a guessed rectangle or a hidden render.
    b=s.get('captureBounds')
    if not isinstance(b,dict) or b.get('attached') is not True:return None
    def rect(v):
        return (isinstance(v,list) and len(v)==4 and
                all(type(x) in (int,float) and math.isfinite(x) for x in v) and v[2]>0 and v[3]>0)
    root,stage,canvas=(b.get(k) for k in ('root','stage','canvas'))
    vp=s.get('viewport');buffer=s.get('canvas')
    if not all(rect(r) for r in (root,stage,canvas)):return None
    if not all(isinstance(v,list) and len(v)==2 and all(type(x) is int and x>0 for x in v) for v in (vp,buffer)):return None
    if abs(canvas[2]-buffer[0])>2 or abs(canvas[3]-buffer[1])>2:return None
    scroll=b.get('scroll')
    if not isinstance(scroll,list) or len(scroll)!=2 or not all(type(x) in (int,float) and math.isfinite(x) for x in scroll):return None
    # Measure actual clipping, not a requirement that CSS border-box bounds
    # are exactly contained. The 390px Bond4 route has an actual 2px canvas
    # overhang, still >99% within its attached root/stage and viewport.
    def intersect(*rectangles):
        x=max(r[0] for r in rectangles);y=max(r[1] for r in rectangles)
        right=min(r[0]+r[2] for r in rectangles);bottom=min(r[1]+r[3] for r in rectangles)
        return [x,y,max(0,right-x),max(0,bottom-y)]
    w,h=canvas[2:]
    stage_root=intersect(canvas,stage,root)
    stage_fraction=stage_root[2]*stage_root[3]/(w*h)
    if stage_fraction<.99:return None
    intersection=intersect(stage_root,[0,0,*vp])
    ix,iy,iw,ih=intersection;ax,ay=ix+iw,iy+ih
    fraction=iw*ih/(w*h)
    result={'intersection':intersection,'fraction':fraction,
            'stageRootIntersection':stage_root,'stageRootFraction':stage_fraction}
    if not require_viewport:return result
    if fraction<.99:return None
    points=b.get('points')
    if not isinstance(points,list) or len(points)<240 or len(points)>480:return None
    # CAPTURE_SAMPLE hit-tests actual browser pixel centers at px+.5,py+.5.
    # Require those same sampled pixel centers inside the measured clipping.
    if any(not isinstance(q,list) or len(q)!=2 or any(type(v) is not int for v in q) or
           not (ix<=q[0]+.5<ax and iy<=q[1]+.5<ay) for q in points):return None
    if len({tuple(q) for q in points})!=len(points):return None
    return dict(result,points=points)

def same_capture(before,current):
    # Render counters may legitimately progress while the room streams. All
    # geometry, identity, viewport, route and custody guards remain exact.
    keys=('captureBounds','canvas','viewport','url','routeTitle','raw')
    return (all(before.get(k)==current.get(k) for k in keys)
        and current.get('sameCanvas') is True and current.get('sameContext') is True
        and current.get('visible') is True and current.get('contextLost') is False
        and type(current.get('losses')) is int and current['losses']==0
        and current.get('stageInert') is False and current.get('documentHidden') is False
        and current.get('loadingHidden') is True and current.get('raw','missing') is None
        and capture_geometry(current) is not None)

def capture_pixels(data, viewport, points):
    # Chrome PNG is 8-bit RGB/RGBA and non-interlaced. Decode actual viewport
    # bytes using stdlib only (CI installs no image package). Fail closed on
    # unsupported/corrupt assets or unexpected dimensions; never sample page
    # text or overlay pixels as a substitute for visible canvas content.
    assert data[:8]==b'\x89PNG\r\n\x1a\n','Not a PNG screenshot'
    pos=8;header=None;compressed=[];ended=False;palette_seen=False;idat_closed=False
    while pos+12<=len(data):
        n=struct.unpack_from('>I',data,pos)[0];kind=data[pos+4:pos+8];end=pos+8+n
        assert end+4<=len(data),'Truncated screenshot chunk'
        chunk=data[pos+8:end]
        assert zlib.crc32(kind+chunk)&0xffffffff==struct.unpack_from('>I',data,end)[0],'Screenshot CRC'
        assert all(65<=v<=90 or 97<=v<=122 for v in kind) and 65<=kind[2]<=90,'Invalid PNG chunk type'
        assert header is not None or kind==b'IHDR','IHDR must be first'
        if kind==b'IHDR':
            assert pos==8,'IHDR must be first and unique'
            assert header is None and len(chunk)==13
            header=struct.unpack('>IIBBBBB',chunk)
        elif kind==b'PLTE':
            # Optional palette for supported truecolor PNG, strictly before
            # image data, one to 256 complete RGB triples.
            assert not palette_seen and not compressed and 0<n<=768 and n%3==0,'Malformed optional PNG palette'
            palette_seen=True
        elif kind==b'IDAT':
            assert not idat_closed,'IDAT must be contiguous'
            compressed.append(chunk)
        elif kind==b'IEND':
            assert compressed,'IEND must follow image data'
            assert n==0;ended=True;pos=end+4;break
        else:
            assert 97<=kind[0]<=122,'Unsupported critical PNG chunk'
        if compressed and kind!=b'IDAT':idat_closed=True
        pos=end+4
    assert header and compressed and ended and pos==len(data),'Incomplete screenshot'
    width,height,bits,color,compression,filtering,interlace=header
    assert [width,height]==viewport and bits==8 and color in (2,6) and (compression,filtering,interlace)==(0,0,0),header
    channels=3 if color==2 else 4;stride=width*channels
    decoder=zlib.decompressobj();size=(stride+1)*height
    raw=decoder.decompress(b''.join(compressed),size+1)
    assert len(raw)==size and decoder.eof and not decoder.unused_data and not decoder.unconsumed_tail,'Malformed PNG image data'
    wanted={}
    for x,y in points:
        assert 0<=x<width and 0<=y<height
        wanted.setdefault(y,[]).append(x)
    previous=bytearray(stride);palette=Counter()
    for y in range(height):
        start=y*(stride+1);mode=raw[start];row=bytearray(raw[start+1:start+1+stride])
        assert mode in (0,1,2,3,4),'Unsupported PNG filter'
        if mode:
            for i in range(stride):
                a=row[i-channels] if i>=channels else 0
                b=previous[i];c=previous[i-channels] if i>=channels else 0
                if mode==1:predict=a
                elif mode==2:predict=b
                elif mode==3:predict=(a+b)//2
                else:
                    p=a+b-c;pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
                    predict=a if pa<=pb and pa<=pc else b if pb<=pc else c
                row[i]=(row[i]+predict)&255
        for x in wanted.get(y,()):
            i=x*channels
            if channels==4:assert row[i+3]==255,'Unexpected transparent viewport'
            palette[tuple(row[i+j]//16 for j in range(3))]+=1
        previous=row
    assert sum(palette.values())==len(points) and palette
    return {'dimensions':[width,height],'sampledCanvasPixels':len(points),
            'quantizedColors':len(palette),'dominantFraction':max(palette.values())/len(points)}

def nonblank(metrics):
    # A flat/near-flat viewport with a few labels cannot establish a rendered
    # 3-D scene. Colors are sampled only at actual unobscured canvas points.
    return metrics['quantizedColors']>=6 and metrics['dominantFraction']<=.95

def capture_self_test():
    from copy import deepcopy
    # Test the exact evidence predicates on synthetic rectangles/PNG rows;
    # these are parser regressions only, never a substitute for actual browser.
    points=[[x,y] for y in range(20,220,10) for x in range(20,260,10)]
    b={'attached':True,'root':[2,3,300,400],'stage':[9,10,282,254],
       'canvas':[10,11,280,252],'scroll':[0,50],'points':points}
    state={'captureBounds':b,'canvas':[280,252],'viewport':[320,420],'url':'test',
           'routeTitle':None,'raw':None,'visible':True,'sameCanvas':True,'sameContext':True,
           'contextLost':False,'losses':0,'stageInert':False,'documentHidden':False,'loadingHidden':True}
    assert capture_geometry(state) and same_capture(state,deepcopy(state))
    for k,v in [('attached',False),('root',[0,0,0,0]),('stage',[20,20,2,2]),
                ('canvas',[0,11,280,252]),('canvas',[10,11,float('nan'),252]),
                ('canvas',[10,11,999,252]),('scroll',[0,float('inf')]),('points',points[:239]),
                ('points',points[:-1]+[points[0]]),('points',points[:-1]+[[319,419]]),
                ('points',points[:-1]+[[20.1,20]])]:
        bad=deepcopy(state);bad['captureBounds'][k]=v;assert not capture_geometry(bad)
    off=deepcopy(state)
    for k in ('root','stage','canvas'):off['captureBounds'][k][1]+=500
    assert capture_geometry(off,False)['fraction']==0 and not capture_geometry(off)
    # Exact current narrow route CSS witness from de25d measured browser
    # artifact (actual tests independently inspect its original 399 hits).
    # These scripted points are pure geometry tests, not a new browser run.
    narrow=deepcopy(state);narrow['viewport']=[390,844];narrow['canvas']=[323,530]
    narrow['captureBounds']={'attached':True,'root':[25,148.96875,325,2348.828125],
        'stage':[25,148.96875,325,531.71875],'canvas':[23,149.96875,323,529.71875],
        'scroll':[0,313],'points':[[x,y] for y in range(236,636,20) for x in range(45,325,12)]}
    good=capture_geometry(narrow)
    assert good and good['stageRootIntersection']==[25,149.96875,321,529.71875]
    assert good['intersection']==good['stageRootIntersection'] and good['fraction']==good['stageRootFraction']==321/323
    assert same_capture(narrow,deepcopy(narrow))
    for key,rect in [('stage',[27,148.96875,325,531.71875]),('root',[27,148.96875,325,2348.828125]),
                     ('canvas',[21,149.96875,323,529.71875]),('stage',[25,148.96875,3,531.71875])]:
        bad=deepcopy(narrow);bad['captureBounds'][key]=rect;assert not capture_geometry(bad,False) and not capture_geometry(bad)
    clipped=deepcopy(narrow);clipped['viewport']=[340,844]
    assert capture_geometry(clipped,False)['fraction']<.99 and not capture_geometry(clipped)
    covered=deepcopy(narrow);covered['captureBounds']['points']=covered['captureBounds']['points'][:239]
    assert not capture_geometry(covered)
    outside=deepcopy(narrow);outside['captureBounds']['points'][-1]=[24,236]
    assert not capture_geometry(outside)
    for k,v in [('contextLost',True),('losses',1),('stageInert',True),('visible',False),
                ('sameCanvas',False),('sameContext',False),('documentHidden',True),
                ('loadingHidden',False),('raw','unexpected'),('url','changed'),
                ('routeTitle','changed'),('viewport',[321,420])]:
        bad=deepcopy(state);bad[k]=v;assert not same_capture(state,bad)
    changed=deepcopy(state);changed['captureBounds']['scroll']=[0,51]
    assert not same_capture(state,changed)
    def png(width,height,channels=3,blank=False):
        # Independently encode every filter (0–4) for explicit decoder tests.
        def chunk(kind,body):
            return struct.pack('>I',len(body))+kind+body+struct.pack('>I',zlib.crc32(kind+body)&0xffffffff)
        rows=[];prev=[0]*(width*channels)
        for y in range(height):
            row=[val for x in range(width) for val in ((17,17,17) if blank else ((x*31)%256,(y*47)%256,((x+y)*19)%256)) + ((255,) if channels==4 else ())]
            mode=y%5;filtered=bytearray([mode])
            for i,v in enumerate(row):
                a=row[i-channels] if i>=channels else 0;b=prev[i];c=prev[i-channels] if i>=channels else 0
                if mode==0:predict=0
                elif mode==1:predict=a
                elif mode==2:predict=b
                elif mode==3:predict=(a+b)//2
                else:
                    target=a+b-c
                    # Select the nearest from ordered left/up/upper-left.
                    predict=min((a,b,c),key=lambda q:abs(q-target))
                filtered.append((v-predict)%256)
            rows.append(filtered);prev=row
        return (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',width,height,8,2 if channels==3 else 6,0,0,0))
                +chunk(b'IDAT',zlib.compress(b''.join(rows)))+chunk(b'IEND',b''))
    probes=[[x,y] for y in range(10) for x in range(10)]
    for channels in (3,4):
        data=png(10,10,channels);m=capture_pixels(data,[10,10],probes)
        expected=Counter(((x*31)%256//16,(y*47)%256//16,((x+y)*19)%256//16) for x,y in probes)
        assert m=={'dimensions':[10,10],'sampledCanvasPixels':100,'quantizedColors':len(expected),'dominantFraction':max(expected.values())/100}
        assert nonblank(m) and not nonblank(capture_pixels(png(10,10,channels,True),[10,10],probes))
    data=png(10,10)
    for bad,viewport in ((data[:-3],[10,10]),(data[:-16]+b'bad data bytes!!',[10,10]),
                         (data,[11,10]),(b'not a PNG',[10,10])):
        try:capture_pixels(bad,viewport,probes)
        except (AssertionError,zlib.error,struct.error):pass
        else:raise AssertionError('Accepted corrupt or mismatched screenshot')
    # CRC-valid malformed *diverse* screenshots must not pass the nonblank
    # gate. Verify required ordering, unknown critical chunks and optional
    # truecolor palette handling separately from pixel decode.
    def chunk(kind,body):
        return struct.pack('>I',len(body))+kind+body+struct.pack('>I',zlib.crc32(kind+body)&0xffffffff)
    offset=8;original=[]
    while offset<len(data):
        n=struct.unpack_from('>I',data,offset)[0]
        original.append(data[offset:offset+n+12]);offset+=n+12
    sig=data[:8];ihdr,idat,iend=original;payload=idat[8:-4]
    half=len(payload)//2;first=chunk(b'IDAT',payload[:half]);second=chunk(b'IDAT',payload[half:])
    pal=chunk(b'PLTE',b'\x10\x20\x30');text=chunk(b'tEXt',b'Comment\x00fixture')
    for valid in (sig+ihdr+pal+first+second+iend,sig+ihdr+text+idat+text+iend):
        assert nonblank(capture_pixels(valid,[10,10],probes))
    malformed=(sig+idat+ihdr+iend,sig+ihdr+ihdr+idat+iend,
               sig+ihdr+first+text+second+iend,sig+ihdr+chunk(b'ABCD',b'')+idat+iend,
               sig+ihdr+idat+iend+text,sig+ihdr+idat+pal+iend,
               sig+ihdr+pal+pal+idat+iend,sig+ihdr+chunk(b'PLTE',b'12')+idat+iend,
               sig+ihdr+chunk(b'aBcd',b'')+idat+iend,sig+ihdr+iend+idat)
    for invalid in malformed:
        try:capture_pixels(invalid,[10,10],probes)
        except (AssertionError,zlib.error,struct.error):pass
        else:raise AssertionError('Accepted invalid PNG chunk structure')
    print('Pure viewport/PNG/capture continuity predicates passed; not browser evidence.')

def self_test():
    from copy import deepcopy
    assert safe_origin('http://127.0.0.1:4321')
    for s in ('https://localhost','http://example.com','http://localhost/a','http://u@localhost','http://localhost?q=1'):
        assert not safe_origin(s)
    u='http://127.0.0.1:4321/api/palace/world'
    assert guest_response('GET',u,u,{})[0]==200
    for m in ('POST','PUT','PATCH','DELETE'):
        assert guest_response(m,u,u,{})[0]==405
    for h in ({'cookie':'x'},{'authorization':'x'}):
        assert guest_response('GET',u,u,h)[0]==403
    assert guest_response('GET',u+'?x',u,{})[0]==403
    r={'profile':'balanced','scenery':'loaded','assets':['palace','machines','forest'],'lightingLoaded':True,
       'calls':1,'triangles':2,'geometries':3,'textures':4,'nearbyDetail':5,'viewport':[1100,800],'drawingBuffer':[1033,566]}
    assert render_ok(r,[1100,800],[1033,566])
    for k,v in [('profile','fast'),('lightingLoaded',False),('assets',['palace','machines']),('triangles',0),('viewport',[1,2])]:
        q=deepcopy(r);q[k]=v;assert not render_ok(q,[1100,800],[1033,566])
    d={'schema':'bts.palace-native-wedge-custody.v1','stationId':'08-02','stationKey':'palace.bench.v1.08-02','modelSha256':SOURCE,
       'placement':{'kind':'native-phase-iii','row':TEMP_ROW},'mode':'coupon','isolatedFromPhaseIII':True,
       'couponSession':NEUTRAL_COUPON,'accessories':NEUTRAL_ACCESSORIES,'program':EMPTY_PROGRAM,'evidence':NEUTRAL_EVIDENCE}
    assert model_ok(d)
    for k,v in [('revision',1),('events',[{}]),('operations',[{}]),('programWitnesses',[{'calibrated':True}]),('orientationWitnesses',[{}])]:
        q=deepcopy(d);q['couponSession'][k]=v;assert not model_ok(q)
    q=deepcopy(d);q['placement']['row'][0]+=1;assert not model_ok(q)
    q=deepcopy(d);q['placement']['tableId']='custom:25';assert not model_ok(q)
    q=deepcopy(d);q['couponSession']['setup']['turnDeg']=0;assert not model_ok(q)
    q=deepcopy(d);q['program']['memory']['count']=1;assert not model_ok(q)
    q=deepcopy(d);q['program']['memory']['revision']=1;assert not model_ok(q)
    q=deepcopy(d);q['program']['memory']['slotRevision']=1;assert not model_ok(q)
    q=deepcopy(d);q['couponSession']['revision']=False;assert not model_ok(q)
    pose={'visible':True,'readonly':False,'phase':'reset','holding':None,'cycleOwner':None,
          'headReady':True,'stageReady':True,'grossReady':True,'neutralHolder':True,'accessoryReady':True,'cycleReady':True,
          'toolProtected':False,'releaseReady':False,'dryMotionRefusal':None,'dryProgramRefusal':None,
          'optics':NEUTRAL_ACCESSORIES['settings'],
          'renderedAccessories':{'focusCarriageMm':0,'pitchDeg':0,'yawDeg':0,
            'knobTurnDeg':{'focusLeft':0,'focusRight':0,'zoomLeft':0,'zoomRight':0},'lifterLeverTurnDeg':0,'headHeightMm':6.6},
          'visualSource':{'identityPrint':{'sourceName':'Enclosure • Muted porcelain enamel','attachedToOriginal':True}}}
    q={'ready':True,'custody':d,'pose':pose,'controls':{'power':[.4,.5]},'worldRays':{'power':{
       'surface':'Power_Rocker','origin':[-4.886506404674654,1.62,-5.502962437252477],
       'direction':[-.7249167367431344,-.46647005048505297,-.5068544335311247]}}}
    assert source_ok(q)
    for k in ('grossReady','neutralHolder','accessoryReady','cycleReady','headReady','stageReady'):
        bad=deepcopy(q);bad['pose'][k]=False;assert not source_ok(bad)
    for k,v in [('toolProtected',True),('releaseReady',True),('dryMotionRefusal',{}),('dryProgramRefusal',{})]:
        bad=deepcopy(q);bad['pose'][k]=v;assert not source_ok(bad)
    for direction in ([0,0,0],[2,0,0],[.1,.1,.1]):
        bad=deepcopy(q);bad['worldRays']['power']['direction']=direction;assert not source_ok(bad)
    bad=deepcopy(q);bad['pose']['optics']['focusTick']=1;assert not source_ok(bad)
    bad=deepcopy(q);bad['pose']['renderedAccessories']['knobTurnDeg']['zoomLeft']=10;assert not source_ok(bad)
    print('Pure fixture predicates passed; this is not browser evidence.')
    capture_self_test()

SAMPLE = """key=>{const stage=document.querySelector('.palace-stage'),c=stage?.querySelector('canvas'),
  load=stage?.querySelector('.palace-loading'),menu=document.querySelector('.palace-destination select'),
  root=document.querySelector('[data-wedge-render]'),gl=c?.getContext('webgl2');
  const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
  const q=s=>document.querySelector(s),isHidden=s=>q(s)?.hidden??null;
  return {url:location.href,status:q('.palace-status')?.textContent,loadingHidden:load?.hidden??null,
    sameCanvas:window.btsBalancedRenderer?window.btsBalancedRenderer.canvas===c:null,
    sameContext:window.btsBalancedRenderer?window.btsBalancedRenderer.gl===gl:null,
    contextLost:gl?gl.isContextLost():null,losses:window.btsBalancedLosses,stageInert:stage?.inert??null,
    visible:vis(c),documentHidden:document.hidden,canvas:c?[c.width,c.height]:null,viewport:[innerWidth,innerHeight],
    locationEnabled:!!menu&&!menu.disabled&&vis(menu),
    garden:menu?.querySelector('optgroup[label="Garden paths"] option')?.textContent??null,
    instrument:menu?.querySelector('optgroup[label="Instrument register"] option[data-bench="08-02"]')?.textContent??null,
    retryVisible:vis(q('.palace-retry')),sceneryVisible:vis(q('.palace-scenery')),
    menuEnabled:!!q('.palace-command-enter')&&!q('.palace-command-enter').disabled,
    controlVisible:vis(q('.culture-strip [data-route="controls"]')),
    exportVisible:vis(q('.culture-strip [data-route="wedgeExport"]')),
    routeTitle:q('.culture-strip b')?.textContent??null,
    iframeCount:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
    raw:localStorage.getItem(key),
    guest:{status:q('[data-world-status]')?.textContent,signInHidden:isHidden('[data-lab-signin]'),
      signOutHidden:isHidden('[data-signout]'),retryHidden:isHidden('[data-world-retry]'),
      useDraftHidden:isHidden('[data-use-draft]'),useSharedHidden:isHidden('[data-use-shared]'),
      ownerDraftKeys:Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.v1.'))},
    render:root?.dataset.wedgeRender?JSON.parse(root.dataset.wedgeRender):null,
    audit:root?.dataset.wedgeAudit?JSON.parse(root.dataset.wedgeAudit):null};}"""

# Capture-only DOM observation: avoid repeatedly hit-testing hundreds of
# points during normal startup telemetry. All state, bounds and hit points
# originate in one read-only browser evaluation.
CAPTURE_SAMPLE = """key=>{const s=(""" + SAMPLE + """)(key);
  const root=document.querySelector('[data-palace-vr]'),stage=root?.querySelector('.palace-stage'),
    canvas=stage?.querySelector(':scope > canvas');
  const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
  const bounds={root:box(root),stage:box(stage),canvas:box(canvas),scroll:[scrollX,scrollY],
    attached:!!canvas&&canvas.isConnected&&canvas.parentElement===stage&&root.contains(stage)&&
      canvas===window.btsBalancedRenderer?.canvas,points:[]};
  if(bounds.canvas){const [x,y,w,h]=bounds.canvas;
    for(let j=0;j<20;j++)for(let i=0;i<24;i++){
      const px=Math.floor(x+w*(.05+.9*(i+.5)/24)),py=Math.floor(y+h*(.05+.9*(j+.5)/20));
      if(px>=0&&py>=0&&px<innerWidth&&py<innerHeight&&document.elementFromPoint(px+.5,py+.5)===canvas)
        bounds.points.push([px,py]);
    }
  }
  s.captureBounds=bounds;return s;
}"""

def main(args):
    from playwright.sync_api import sync_playwright
    origin=args.base.rstrip('/')
    assert safe_origin(origin), 'Loopback HTTP only'
    out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
    viewport={'width':390,'height':844} if args.mode=='narrow' else {'width':1100,'height':800}
    diagnostic=args.mode=='telemetry'
    url=origin+PATH+('?wedgeQA=1' if diagnostic else '')
    expected_query={'wedgeQA':['1']} if diagnostic else {}
    from urllib.parse import parse_qs
    world=origin+'/api/palace/world'
    results={'verified':False,'mode':args.mode,'entryURL':url,'viewport':viewport,
        'budgetPerStageSeconds':args.stage_seconds,'softwareGL':True,'physicalQuest':False,
        'qualification':'Loopback static build, anonymous GET-only guest fixture; no live backend or owner, no instrument operation or physical measurement.',
        'timings':{},'samples':{},'requests':[],'responses':[],'fixture':[],'errors':[],'warnings':[]}
    started=time.monotonic()
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('google-chrome-stable') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1','System Chrome and BTS_HEADFUL=1 required'
    def save():
        (out/'result.json').write_text(json.dumps(results,indent=2))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,headless=False,args=[
            '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        context=browser.new_context(viewport=viewport,device_scale_factor=1,accept_downloads=True)
        page=context.new_page()
        def fixture(route):
            req=route.request; headers=req.all_headers()
            status,body=guest_response(req.method,req.url,world,headers)
            results['fixture'].append({'method':req.method,'url':req.url,'status':status,'cookie':bool(headers.get('cookie')),
                                       'authorization':bool(headers.get('authorization')),'body':body})
            route.fulfill(status=status,headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body=json.dumps(body))
        context.route(world,fixture)
        page.on('request',lambda req:results['requests'].append({'url':req.url,'method':req.method,'sec':time.monotonic()-started}))
        page.on('response',lambda r:results['responses'].append({'url':r.url,'status':r.status,'sec':time.monotonic()-started}))
        page.on('requestfailed',lambda r:results['errors'].append({'kind':'requestfailed','url':r.url,'error':r.failure}))
        page.on('pageerror',lambda e:results['errors'].append({'kind':'pageerror','message':str(e)}))
        def console(m):
            if m.type=='error': results['errors'].append({'kind':'console','message':m.text})
            elif m.type=='warning': results['warnings'].append(m.text)
        page.on('console',console)
        page.add_init_script("""window.btsBalancedLosses=0;
          window.addEventListener('webglcontextlost',e=>{if(e.isTrusted&&e.target.matches?.('.palace-stage > canvas'))window.btsBalancedLosses++;},true);""")
        def sample():return page.evaluate(SAMPLE,KEY)
        def clean(s):
            assert s['losses']==0 and s['contextLost'] is False and s['stageInert'] is False and not s['documentHidden'],s
            assert not s['retryVisible'] and not s['sceneryVisible'],s
            assert s['raw'] is None,'Fresh read-only visit must not write instrument bytes'
            assert (s['sameCanvas'] is None and s['sameContext'] is None) or (s['sameCanvas'] is True and s['sameContext'] is True),s
            assert 'graphics' not in parse_qs(urlsplit(s['url']).query),s['url']
            assert not results['errors'],results['errors']
            assert not [r for r in results['responses'] if r['status']>=400],results['responses']
        def stage(label,pred,deadline=None):
            begin=time.monotonic();end=deadline or begin+args.stage_seconds
            while time.monotonic()<end:
                s=sample();results['samples'][label]=s
                if s['losses'] or s['contextLost'] is True or s['stageInert'] is True or s['retryVisible'] or s['raw'] is not None or s['sameCanvas'] is False or s['sameContext'] is False:
                    raise AssertionError('Actual interrupted/failed startup: '+str(s))
                if pred(s) and time.monotonic()<=end:
                    clean(s)
                    results['timings'][label]={'stageSeconds':time.monotonic()-begin,'sinceNavigationSeconds':time.monotonic()-started}
                    save();return s
                page.wait_for_timeout(250)
            raise AssertionError('Stage deadline exceeded: '+label)
        def asset_success():
            return ASSETS.issubset({urlsplit(r['url']).path.rsplit('/',1)[-1] for r in results['responses'] if 200<=r['status']<300 and r['url'].startswith(origin+'/models/crystal-palace-vr/') and urlsplit(r['url']).path in {'/models/crystal-palace-vr/'+a for a in ASSETS}})
        def ready(s):
            return (s['loadingHidden'] is True and s['visible'] and s['locationEnabled'] and s['menuEnabled']
                and s['garden'] and s['instrument'] and s['guest']==GUEST and asset_success()
                and (not diagnostic or render_ok(s['render'],s['viewport'],s['canvas'])))
        def cold_ready(s):
            # Initial queryless/QA visit must remain the requested lobby.
            # The generic ready() is intentionally also used in the garden.
            return (s['url']==url and s['routeTitle'] is None and s['controlVisible'] is False
                and s['exportVisible'] is False and s['iframeCount']==0 and ready(s)
                and (not diagnostic or (s['audit'] is None and s['render'].get('native') is None)))
        def expect_route(s):
            q=parse_qs(urlsplit(s['url']).query)
            return (q==dict(expected_query,route=['bond'],stop=['4']) and s['controlVisible'] and s['exportVisible']
                and s['iframeCount']==0 and 'metric 4523D / temporary visit' in (s['routeTitle'] or '')
                and (not diagnostic or (render_ok(s['render'],s['viewport'],s['canvas'])
                     and source_ok(s['audit']) and source_ok(s['render'].get('native'))
                     and s['render']['nearbyDetail']>0 and s['audit']['custody']==s['render']['native']['custody'])))
        def painted(label,predicate):
            # Two genuine browser RAF callbacks after route/DOM readiness;
            # no synthetic events, rendering or application calls. Capture
            # witness only; downstream await still checks exact live state.
            before=sample();clean(before);assert predicate(before),before
            after=page.evaluate("""ms=>new Promise(resolve=>{
                const timer=setTimeout(()=>resolve(null),ms);
                requestAnimationFrame(a=>requestAnimationFrame(b=>{clearTimeout(timer);resolve([a,b]);}));
            })""",args.stage_seconds*1000)
            assert after and after[1]>after[0],after
            s=sample();clean(s);assert s['sameCanvas'] is True and s['sameContext'] is True and predicate(s),s
            results['samples'][label]=s;results['timings'][label]={'rafTimestampsMs':after,'sinceNavigationSeconds':time.monotonic()-started}
            save()
        def capture(label,predicate):
            # One real viewport screenshot per stage. Locator.screenshot in
            # Python Playwright 1.57.0 loses its explicit timeout inside
            # _with_element, and redundantly waits for element stability.
            # Use the compositor once after independently witnessing stable
            # visible geometry and genuine frames; keep the same stage cap.
            begin=time.monotonic();deadline=begin+args.stage_seconds
            evidence=results.setdefault('captures',{}).setdefault(label,{})
            def remaining():
                ms=int((deadline-time.monotonic())*1000)
                assert ms>0,'Capture stage deadline exceeded: '+label
                return ms
            def frame_pair():
                stamps=page.evaluate("""ms=>new Promise(resolve=>{
                    const timer=setTimeout(()=>resolve(null),ms);
                    requestAnimationFrame(a=>requestAnimationFrame(b=>{clearTimeout(timer);resolve([a,b]);}));
                })""",remaining())
                assert stamps and len(stamps)==2 and stamps[1]>stamps[0],stamps
                remaining();return stamps
            def snapshot(label):
                state=page.evaluate(CAPTURE_SAMPLE,KEY)
                evidence[label]=state;save()
                clean(state);assert state['sameCanvas'] is True and state['sameContext'] is True and predicate(state),state
                remaining();return state
            try:
                initial=snapshot('initial')
                geometry=capture_geometry(initial,False);assert geometry is not None,initial
                evidence['scrolled']=geometry['fraction']<.99
                if evidence['scrolled']:
                    # Ordinary viewport navigation only, no scene/renderer call.
                    page.evaluate("""()=>document.querySelector('.palace-stage > canvas').scrollIntoView(
                      {block:'center',inline:'nearest',behavior:'instant'})""")
                beforeFrames=snapshot('beforeFrames')
                evidence['preFrames']=frame_pair()
                before=snapshot('before')
                bounds=capture_geometry(before);assert bounds is not None,before
                # Bounds must agree across actual rendered frames, not merely
                # two consecutive synchronous DOM evaluations.
                assert same_capture(beforeFrames,before),before
                evidence['geometry']=bounds;save()
                screenshot_started=time.monotonic()
                data=page.screenshot(path=str(out/f'{label}.png'),full_page=False,
                    animations='allow',caret='initial',scale='css',timeout=remaining())
                evidence['screenshotSeconds']=time.monotonic()-screenshot_started
                evidence['screenshotSHA256']=hashlib.sha256(data).hexdigest()
                evidence['captureSeconds']=time.monotonic()-begin;remaining()
                immediate=snapshot('afterCapture')
                assert same_capture(before,immediate),immediate
                evidence['pixels']=capture_pixels(data,before['viewport'],bounds['points']);save()
                assert nonblank(evidence['pixels']),('Blank/near-flat real canvas capture',evidence['pixels'])
                evidence['postFrames']=frame_pair()
                final=snapshot('afterFrames')
                assert same_capture(before,final),final
                remaining();evidence['verified']=True;save()
            except BaseException:
                evidence['verified']=False;evidence['failure']=traceback.format_exc();save()
                # A stalled screenshot might conceal a real context loss.
                # Record one direct last observation, without retrying or
                # claiming it proves the preceding interval was healthy.
                try:evidence['failureHealth']=page.evaluate(CAPTURE_SAMPLE,KEY)
                except Exception as error:evidence['failureHealthError']=str(error)
                save();raise
        def export(label):
            before=sample()['raw']
            with page.expect_download(timeout=args.stage_seconds*1000) as download:
                page.locator('.culture-strip [data-route="wedgeExport"]').click(timeout=args.stage_seconds*1000)
            file=download.value
            assert file.suggested_filename=='08-02-coupon-custody.json',file.suggested_filename
            d=json.loads(file.path().read_text())
            assert model_ok(d),d
            assert before is None and sample()['raw'] is None,'Read-only export changed instrument store'
            (out/f'{label}-custody.json').write_text(json.dumps(d,indent=2))
            return d
        try:
            save();started=time.monotonic()
            page.goto(url,wait_until='domcontentloaded',timeout=args.stage_seconds*1000)
            assert page.url==url,page.url
            stage('first-visible-ready-frame',cold_ready,started+args.stage_seconds)
            assert page.url==url,page.url
            assert sample()['raw'] is None
            page.evaluate("""()=>{const canvas=document.querySelector('.palace-stage > canvas'),gl=canvas.getContext('webgl2');
                window.btsBalancedRenderer={canvas,gl};}""")
            painted('first-visible-frame-confirmed',cold_ready)
            capture('cold-default',cold_ready)
            clean(sample())
            select=page.locator('.palace-destination select')
            option=select.locator('optgroup[label="Instrument register"] option[data-bench="08-02"]')
            assert option.count()==1 and '08-02' in option.inner_text()
            value=option.get_attribute('value'); assert value
            select.select_option(value=value,timeout=args.stage_seconds*1000)
            stage('native-entry',expect_route)
            # Bank-export becoming visible witnesses the actual active native handle,
            # unlike route-strip markup alone which precedes asset acquisition.
            stage('native-editor',lambda s:expect_route(s) and page.locator('.culture-strip [data-route="wedgeProgramExport"]').is_visible())
            page.locator('.culture-strip [data-route="controls"]').click(timeout=args.stage_seconds*1000)
            page.get_by_role('button',name='Seat inert coupon',exact=True).wait_for(state='visible',timeout=args.stage_seconds*1000)
            page.screenshot(path=str(out/'native-controls.png'),timeout=args.stage_seconds*1000)
            page.get_by_role('button',name='Close instrument controls',exact=True).click(timeout=args.stage_seconds*1000)
            painted('native-entry-confirmed',expect_route)
            first=export('native-entry')
            capture('native-entry',expect_route)
            garden=select.locator('optgroup[label="Garden paths"] option').filter(has_text='Garden · fern bank')
            assert garden.count()==1
            garden_value=garden.get_attribute('value');assert garden_value
            select.select_option(value=garden_value,timeout=args.stage_seconds*1000)
            def garden_ready(s):return (parse_qs(urlsplit(s['url']).query)==expected_query and
                  s['status']=='At Garden · fern bank.' and not s['controlVisible'] and ready(s)
                  and (not diagnostic or (s['audit'] is None and s['render'].get('native') is None)))
            stage('garden-visit',garden_ready)
            painted('garden-frame-confirmed',garden_ready)
            capture('garden',garden_ready)
            select.select_option(value=value,timeout=args.stage_seconds*1000)
            stage('native-return',expect_route)
            stage('native-return-editor',lambda s:expect_route(s) and page.locator('.culture-strip [data-route="wedgeProgramExport"]').is_visible())
            painted('native-return-confirmed',expect_route)
            assert export('native-return')==first,'Read-only visit changed native custody'
            capture('native-return',expect_route)
            clean(sample())
            assert asset_success()
            assert len(results['fixture'])==1 and results['fixture'][0]['status']==200 and not results['fixture'][0]['cookie'] and not results['fixture'][0]['authorization']
            api=[r for r in results['requests'] if urlsplit(r['url']).path.startswith('/api/palace/')]
            assert [(r['url'],r['method']) for r in api]==[(world,'GET')],api
            assert sample()['guest']==GUEST
            assert not [w for w in results['warnings'] if w.startswith(('Palace lighting','Palace machines','Palace forest','Palace walkthrough','Palace exterior','Palace canopy shadows'))],results['warnings']
            results['verified']=True
        except BaseException:
            results['failure']=traceback.format_exc()
            save()
            try: page.screenshot(path=str(out/'failure.png'),timeout=20000)
            except Exception as e: results['failureScreenshotError']=str(e)
            raise
        finally:
            results['totalSeconds']=time.monotonic()-started
            save();context.close();browser.close()

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--base',default='http://127.0.0.1:4321')
    p.add_argument('--artifacts')
    p.add_argument('--mode',choices=['desktop','narrow','telemetry'],default='desktop')
    p.add_argument('--stage-seconds',type=int,choices=[180,300],default=180)
    p.add_argument('--self-test',action='store_true')
    a=p.parse_args()
    if a.self_test:self_test()
    else:
        if not a.artifacts:p.error('--artifacts required')
        main(a)
