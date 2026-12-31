#!/usr/bin/env python3
"""Independent actual case proof. Inputs are retained native events, not producer pass booleans."""
import argparse,base64,collections,hashlib,io,json,math,pathlib,re,subprocess,urllib.parse
from PIL import Image
KEY='bts.12-02.inert-reticle-journal.v1';ENTRY='/equipment-prototypes/12-02/current/'
CASES=['normal','pointer','consent','custody','gl','integrity','visual_direct','visual_history','narrow_320','narrow_390','narrow_768','lifecycle']
ROOT=pathlib.Path(__file__).resolve().parents[3]
def H(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_text())
def number(x):return type(x)in(int,float)and math.isfinite(x)and x>=0
def integer(x):return type(x)is int and 0<=x<=9007199254740991
def exact(a,b):
 if type(a)is not type(b):return False
 if type(a)is dict:return set(a)==set(b)and all(exact(v,b[k])for k,v in a.items())
 if type(a)is list:return len(a)==len(b)and all(exact(x,y)for x,y in zip(a,b))
 return a==b
def body(p,r):
 b=(p/r['file']).read_bytes();assert len(b)==r['bytes']and H(b)==r['sha256'];return b
def native_events(a,b):
 assert (a['url'],a['timeOrigin'])==(b['url'],b['timeOrigin']) and number(a['at'])and number(b['at'])and a['at']<=b['at']
 assert exact(a['events'],b['events'][:len(a['events'])]);rows=b['events'][len(a['events']):];prior=a['at'];ids=[x['id']for x in a['events']]
 for e in rows:
  assert integer(e['id'])and (not ids or e['id']>ids[-1]);ids.append(e['id']);assert e['url']==a['url']and e['timeOrigin']==a['timeOrigin'] and e['currentWindow']is True and type(e['trusted'])is bool and number(e['eventTime'])and number(e['at'])and e['eventTime']<=e['at'] and prior<=e['at']<=b['at'];prior=e['at']
 return rows
def same(a,b):
 assert a['raw']==b['raw']and exact(a['writes'],b['writes']);return native_events(a,b)
def exclusive(a):
 l=a['lease'];assert a['dom']['authority']=='true'and a['dom']['graphics']=='true'and type(l['held'])is list and len(l['held'])==1 and l['pending']==[]
 v=l['held'][0];assert v['name']==KEY and v['mode']=='exclusive'and type(v['clientId'])is str and v['clientId'];return v
def action(a,b,kind,value):
 rows=native_events(a,b);assert exclusive(a)==exclusive(b);base=[]if a['raw']is None else json.loads(a['raw'])['events'];assert exact(json.loads(b['raw'])['events'],base+[{'action':kind,'value':value}])
 assert len(b['writes'])==len(a['writes'])+1 and exact(a['writes'],b['writes'][:-1]);w=b['writes'][-1];assert w['prior']==a['raw']and w['raw']==b['raw']and w['error']is None and number(w['at'])and a['at']<=w['at']<=b['at'];return rows,w
def exact_model_frame_number(a,b):
 # Node JSON.stringify writes JavaScript -0 as 0. Accept only numeric zero
 # representations at the cross-decoder frame boundary, not booleans/other values.
 if type(a)is not type(b):return type(a)in (int,float) and type(b)in (int,float) and a==b==0
 if type(a)is dict:return set(a)==set(b)and all(exact_model_frame_number(v,b[k])for k,v in a.items())
 if type(a)is list:return len(a)==len(b)and all(exact_model_frame_number(x,y)for x,y in zip(a,b))
 return exact(a,b)
def current_frame(a,b,model=False):
 assert all((exact_model_frame_number if model and k=='camera' else exact)(a[k],b[k])for k in ('url','timeOrigin','camera','scene','canvas','host','theme','contextLost')) and integer(a['draw'])and integer(b['draw'])and a['draw']<=b['draw'] and number(a['at'])and number(b['at'])and a['at']<=b['at'];return True
def source_tap(g,model):
 a,b=g['before'],g['after'];h0=g['approach'];aa,ab=h0['before'],h0['after'];approach=same(aa,ab);assert exact(ab,a)and exact(approach,h0['events']);assert exclusive(aa)==exclusive(ab) and len(approach)==1;hover=approach[0];assert hover['trusted']is hover['primary']is hover['canvas']is hover['owner']is True and hover['type']=='pointermove'and hover['pointerType']=='mouse'and hover['target']=='ti2-model'and hover['tag']=='CANVAS'and integer(hover['pointerId'])and hover['buttons']==0 and type(hover['buttons'])is int and hover['button']==-1 and type(hover['button'])is int and exact([hover['x'],hover['y']],g['point']);assert current_frame(aa['frame'],hover['frame'])and current_frame(hover['frame'],ab['frame']);hs=[h0['issueNs'],h0['returnedNs'],h0['observedNs'],*[g['drivers'][k]for k in ('downIssueNs','downReturnNs','upIssueNs','upReturnNs','observedNs')]];assert all(integer(x)for x in hs) and hs==sorted(hs);rows,w=action(a,b,g['action'],None);assert exact(rows,g['events']);r=[x for x in rows if x['trusted']and x['type']in ['pointerdown','pointermove','pointerup','pointercancel']];assert [x['type']for x in r]==['pointerdown','pointerup'];p,q=r
 for x,mask in [(p,1),(q,0)]:assert x['primary']is True and x['canvas']is x['owner']is True and x['tag']=='CANVAS'and x['target']=='ti2-model'and x['pointerType']=='mouse'and integer(x['pointerId'])and integer(x['buttons'])and x['buttons']==mask and integer(x['button'])and x['button']==0 and exact([x['x'],x['y']],g['point']) and x['frame']['canvas']['same']is True
 assert p['pointerId']==q['pointerId']==hover['pointerId']and p['at']<=q['at']<=w['at'];assert g['hit']['action']==g['action'];m=model[g['geometry']];assert m['asset']=='direct' and m['view']==('reticle' if g['geometry']=='before-Sealed_reticle' else 'controls') and m['theme']==a['dom']['theme'] and m['whole']is False;h=m['hits'][-1];assert m['raw']==aa['raw']==a['raw'] and exact(h['point'],g['point']) and h['uuid']==g['hit']['sourceUUID']and h['source']==g['hit']['originalName']and h['action']==g['action'] and h['asset']==g['hit']['asset']=='direct' and all(exact(h[k],g['hit'][k])for k in ('world','nodeIndex','primitive','faceIndex','distance'))
 assert current_frame(aa['frame'],m['frame'],model=True) and current_frame(m['frame'],hover['frame'],model=True) and current_frame(a['frame'],p['frame']) and current_frame(p['frame'],q['frame']);return True
def visual_geometry(g,model):
 a=g['audit'];exclusive(a);m=model[g['geometry']];parts=g['name'].split('-');assert len(parts)==4 and parts[0]=='visual';theme,asset,view=parts[1:];assert g['geometry']=='-'.join(parts[1:]) and m['raw']==a['raw'] and m['asset']==a['dom']['asset']==asset and m['view']==a['dom']['view']==view and m['theme']==a['dom']['theme']==theme and m['whole']is (view in ('whole','front','rear','side','top'));assert a['frame']['canvas']['same']is True and len(m['hits'])==9 and any(z is not None for z in m['hits']);s=g['shot'];assert current_frame(a['frame'],m['frame'],model=True) and current_frame(m['frame'],s['before'],model=True) and current_frame(s['before'],s['after']);assert s['rawBefore']==s['rawAfter']==a['raw'] and exact(s['writesBefore'],a['writes'])and exact(s['writesAfter'],a['writes'])and exact(s['leaseBefore'],a['lease'])and exact(s['leaseAfter'],a['lease']) and s['authorityBefore']==s['authorityAfter']==a['dom']['authority']
def image(p,s):
 b=(p/s['file']).read_bytes();assert H(b)==s['sha256'];im=Image.open(io.BytesIO(b));assert im.format=='PNG'and im.size==(s['viewport']['width'],s['viewport']['height']);return im.convert('RGB')
def pixel_canvas(p,g,model):
 visual_geometry(g,model);im=image(p,g['shot']);f=g['audit']['frame'];x,y,w,h=f['canvas']['rect'];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height;assert f['canvas']['dpr']==1
 matte=(48,47,45)if g['audit']['dom']['theme']=='dark'else(232,223,206);corners=[im.getpixel((math.floor(x+w*u),math.floor(y+h*v)))for u,v in [(.02,.02),(.02,.98),(.98,.02),(.98,.98)]]
 if model[g['geometry']]['whole']:assert corners.count(matte)>=2,(g['name'],corners,matte)
 # Genuine native screenshot has contrasted source body, do not infer exact ID from color.
 points=im.crop((math.ceil(x),math.ceil(y),math.floor(x+w),math.floor(y+h)));contrast=sum(1 for pix in points.getdata()if max(abs(a-b)for a,b in zip(pix,matte))>=24);assert contrast>max(50,int(w*h*.005));return contrast
def shot_state(g):
 a,s=g['audit'],g['shot'];exclusive(a);assert current_frame(a['frame'],s['before'])and current_frame(s['before'],s['after']) and s['rawBefore']==s['rawAfter']==a['raw'] and exact(s['writesBefore'],a['writes'])and exact(s['writesAfter'],a['writes'])and exact(s['leaseBefore'],a['lease'])and exact(s['leaseAfter'],a['lease'])and s['authorityBefore']==s['authorityAfter']==a['dom']['authority'];return a
def text_proof(p,g):
 im=image(p,g['shot']);m=g['measurement'];assert m['root'][0]==m['root'][1]and m['scroll'][0]==0 and m['viewport']==[im.width,im.height]and m['text'].strip()
 for z in [{'rect':m['rect'],'text':m['text'],'font':m['font']},*m['rows']]:
  x,y,w,h=z['rect'];assert all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,w,h])and 0<=x<x+w<=im.width and 0<=y<y+h<=im.height and z['text'].strip()and z['font']
  crop=im.crop((math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+h)));colors=crop.getcolors(crop.width*crop.height);assert colors and len(colors)>=2 and max(max(c)-min(c)for _,c in colors)>=0
  dominant=max(colors,key=lambda v:v[0])[1];ink=sum(n for n,c in colors if max(abs(a-b)for a,b in zip(c,dominant))>=24);assert ink>=2,(z['text'],ink)
 glyphs=m['glyphs'];assert type(glyphs)is list and glyphs
 # Compare original visible innerText non-space codepoints against actual native Range roster, not a self-reported count.
 expected=''.join(x for x in m['text'] if not x.isspace()); observed=''.join(z['text']for z in glyphs);assert observed==expected,(g['name'],observed,expected)
 for z in glyphs:
  assert type(z['text'])is str and len(z['text'])==1 and not z['text'].isspace()and type(z['disabled'])is bool and z['opacity']==('0.52' if z['disabled'] else '1') and type(z['font'])is str and z['font'] and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',z['size']) and float(z['size'][:-2])>0
  col=re.fullmatch(r'rgb\(([0-9]+), ([0-9]+), ([0-9]+)\)',z['color']);assert col is not None;ink=tuple(map(int,col.groups()));assert all(0<=c<=255 for c in ink)
  if z['disabled']:
   assert z['parent'] in ('BUTTON','INPUT','SELECT');bg=re.fullmatch(r'rgb\(([0-9]+), ([0-9]+), ([0-9]+)\)',z['backdrop']);assert bg is not None;rgb=tuple(map(int,bg.groups()));assert all(0<=c<=255 for c in rgb);ink=tuple(round(.52*c+.48*v)for c,v in zip(ink,rgb))
  x,y,w,h=z['rect'];assert all(type(v)in(int,float)and math.isfinite(v)for v in z['rect'])and 0<=x<x+w<=im.width and 0<=y<y+h<=im.height
  crop=im.crop((math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+h)));pcs=crop.getcolors(crop.width*crop.height);assert pcs
  count=sum(n for n,c in pcs if max(abs(a-b)for a,b in zip(c,ink))<=30);contrast=sum(n for n,c in pcs if max(abs(a-b)for a,b in zip(c,ink))>=45)
  assert count>=2 and contrast>=2,(g['name'],z['text'],count,contrast)
def raster_proof(p,r,raw_results):
 b=(p/r['file']).read_bytes();assert H(b)==r['sha256']and len(b)==400*256*4;assert all(v==255 for v in b[3::4])
 raw=raw_results[r['raw']];assert type(r['measured'])is bool and r['measured']is raw['state']['measured'] and r['measured']==(raw['report']['result'] is not None);gray=bytes(b[i]for i in range(0,len(b),4))
 if not r['measured']:assert H(gray)==raw['rasterSHA']and b[0::4]==b[1::4]==b[2::4]
 if 'png'in r:
  data=body(p,r['png']);im=Image.open(io.BytesIO(data));assert im.format=='PNG'and im.size==(400,256);rgb=im.convert('RGB').tobytes();assert rgb[0::3]==rgb[1::3]==rgb[2::3]and H(rgb[0::3])==raw['rasterSHA']
 if r['measured']:
  assert raw['state']['measured']is True and raw['report']['result'] is not None and 'png'in r
  result=raw['report']['result'];y=result['row'];peaks=result['peakColumnsPx'];assert type(y)is int and 0<=y<256 and type(peaks)is list and len(peaks)>=2 and all(type(x)in(int,float)and math.isfinite(x)and 0<=x<400 for x in peaks)
  marked=0;support={k:set()for k in peaks};tan=(167,109,52)
  for i in range(400*256):
   if b[4*i:4*i+3]!=rgb[3*i:3*i+3]:
    x,v=i%400,i//400;near=[k for k in peaks if abs(x-k)<=2];assert abs(v-y)<=9 and len(near)==1,(x,v,peaks,y)
    base=rgb[3*i];observed=tuple(b[4*i:4*i+3]);dv=[k-base for k in tan];ov=[k-base for k in observed];a=sum(x*z for x,z in zip(dv,ov))/sum(x*x for x in dv);assert 0<a<=1.02 and max(abs(z-a*x)for x,z in zip(dv,ov))<=2,(x,v,observed,base,a)
    if a>=.25:support[near[0]].add(v)
    marked+=1
  assert marked>0 and all(len(rows)>=8 for rows in support.values()),support

def path_of(url,base):
 assert url.startswith(base+'/');u=urllib.parse.urlparse(url);path=urllib.parse.unquote(u.path);return path+'index.html'if path.endswith('/')else path
PAGE_ROSTERS={'normal':['normal'],'pointer':['pointer'],'consent':['consent'],'custody':['writer','competing','peer','corrupt-reopen'],'gl':['gl','gl-explicit-reopen'],'integrity':['poison','verified-reopen'],'lifecycle':['lifecycle-origin','lifecycle-reopen'],**{n:['visual']for n in CASES if n.startswith(('visual_','narrow_'))}}
STATIC_ROUTES=[ENTRY,ENTRY+'app.mjs?viewer-theme=1',ENTRY+'session.mjs',ENTRY+'rig.mjs',ENTRY+'pointer.mjs','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/scripts/viewer-theme.js?viewer-theme=1','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css',ENTRY+'station.css','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf']
SOURCE_ROUTES=['/equipment/12-02/nikon-ti2-optical.glb','/simulations/crystal-palace/working-models/12-02.glb.gz','/equipment/12-02/reticle.mjs','/equipment/12-02/vr-station.json','/equipment/12-02/reference-plan.json','/equipment/12-02/example-pitch.json','/equipment/12-02/verification.json','/equipment/12-02/references.json']
FAV={'/favicon.ico','/favicon-16.png','/favicon-32.png'}
def favicon_roster(label,path,rows):
 # Two independent navigations share one main frame in lifecycle-origin;
 # known favicon duplication is permitted only once per actual loader.
 assert path in FAV and rows and all(type(r['loader'])is str and r['loader'] and type(r['frame'])is str and r['frame'] and r['document'] in (ENTRY,'/qa-peer.html') for r in rows)
 if len(rows)==1:return True
 assert label=='lifecycle-origin'and path in FAV and len(rows)==2
 assert len({r['loader']for r in rows})==2 and len({r['frame']for r in rows})==1
 assert {r['document']for r in rows}=={ENTRY,'/qa-peer.html'}
 return True
def route_roster(label,paths,fav=None):
 expected=(['/qa-peer.html']if label=='peer' else [x for x in STATIC_ROUTES if not x.startswith('/fonts/')]+SOURCE_ROUTES[:1]if label=='poison' else STATIC_ROUTES+SOURCE_ROUTES+(['/qa-peer.html']if label=='lifecycle-origin'else[]))
 c=collections.Counter(paths);required=collections.Counter(expected)
 assert not required-c,(label,'missing exact source/native route',required-c)
 extra=c-required
 # The served document has the same viewer stylesheet twice. Native browser
 # can share it or request twice; no other route can duplicate. Favicons are
 # named optional exact original binary bodies, never unverified glue requests.
 assert all((name in FAV and (count==1 or fav is not None and len(fav.get(name,[]))==count and favicon_roster(label,name,fav[name])))or(name=='/styles/viewer-theme.css'and count==1 and label!='peer')or(label=='poison'and name.startswith('/fonts/')and name in STATIC_ROUTES and count==1)for name,count in extra.items()),(label,'unexpected route',extra)
 return True
def audit_join(value,pages):
 if isinstance(value,dict):
  if all(k in value for k in ('url','timeOrigin','raw','writes','events','lease','dom')):
   eligible=[a for a in pages if a.get('url')==value['url'] and exact(a.get('timeOrigin'),value['timeOrigin'])]
   eligible=[a for a in eligible if a.get('page')==value.get('page')];assert len(eligible)==1,(value['url'],value['timeOrigin'],len(eligible));a=eligible[0];assert number(value['at'])and value['at']<=a['at'] and exact(value['events'],a['events'][:len(value['events'])])and exact(value['writes'],a['writes'][:len(value['writes'])])
   return
  for v in value.values():audit_join(v,pages)
 elif isinstance(value,list):
  for v in value:audit_join(v,pages)
ORBIT_ROUTE='/vendor/three/OrbitControls.js'
def native_orbit_body(path,raw,full_length,encoding=None,cdp=False):
 if path!=ORBIT_ROUTE:return raw
 source=(ROOT/'public/vendor/three/OrbitControls.js').read_bytes()
 assert len(source)==38797 and H(source)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'
 assert source.startswith(b'\xef\xbb\xbf') and full_length==str(len(source))
 if cdp:assert encoding is False
 assert raw==source[3:] and H(raw)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
 return source
def network_proof(p,base,published,server,case=None,groups=None):
 page_rows=read(p/'network.json');ordinary=[];total=0;blob_count=0
 assert page_rows and len({x['label']for x in page_rows})==len(page_rows);assert [x['label']for x in page_rows]==(PAGE_ROSTERS[case]if case is not None else ['peer'])
 for n in page_rows:
  assert not n['errors'];assert not [x for x in n['console']if x['type']=='error' and not (n['label']=='poison'and 'Failed to load resource'in x['text'])],n['console']
  cdp=n['cdp'];assert all(integer(x['atNs'])for x in cdp);events=collections.defaultdict(list)
  for e in cdp:
   if e['kind'].startswith('Network.'):events[e['value']['requestId']].append(e)
  dl=n.get('downloads',[]);wanted_dl=['#ti2-image-out','#ti2-image-out','#ti2-report','#ti2-image-out','#ti2-report','#ti2-download']if n['label']=='normal'else ['#ti2-download']if n['label']=='corrupt-reopen'else []
  assert [z['selector']for z in dl]==wanted_dl and len({z['url']for z in dl})==len(dl)
  known_dl={z['url']:z for z in dl};assert all(download_proof(p,z,z['selector'])for z in dl)
  nw=[];fav=collections.defaultdict(list);nb={x['id']:x for x in n['nativeBodies']};pw={x['id']:x for x in n['pwBodies']}
  docs=[x for x in cdp if x['kind']=='Page.frameNavigated'and 'parentId'not in x['value']['frame']]
  scripts={x['scriptId']:x for x in n['scripts']};blob_urls=[]
  for id,rows in events.items():
   start=[x for x in rows if x['kind']=='Network.requestWillBeSent'];resp=[x for x in rows if x['kind']=='Network.responseReceived'];done=[x for x in rows if x['kind']=='Network.loadingFinished'];fail=[x for x in rows if x['kind']=='Network.loadingFailed']
   starts=[x['value']['request']['url']for x in start]
   if len(starts)==1 and starts[0]in known_dl:
    # Actual local download may be handled by Chromium outside an ordinary
    # HTTP body; only the exact independently retained native Download URL
    # + exact Blob bytes may use this narrowly typed receipt path.
    k=known_dl[starts[0]];a=start[0]['value'];assert a['request']['method']=='GET'and len(resp)<=1 and len(done)+len(fail)==1 and all(x['kind']!='Network.requestServedFromCache'for x in rows)
    if resp:assert resp[0]['value']['response']['url']==k['url']and resp[0]['value']['response']['status']==200
    if fail:assert fail[0]['value']['errorText']=='net::ERR_ABORTED'
    if id in nb and 'error'not in nb[id]:assert body(p,nb[id])==body(p,k)
    continue
   assert len(start)==len(resp)==len(done)==1 and not fail and not any(x['kind']=='Network.requestServedFromCache'for x in rows),(n['label'],id,[x['kind']for x in rows])
   a,b,c=[x[0]['value']for x in [start,resp,done]];url=a['request']['url'];assert a['request']['method']=='GET'and b['response']['url']==url and b['response']['status']==200
   assert start[0]['atNs']<=resp[0]['atNs']<=done[0]['atNs'] and all(number(x['timestamp'])for x in [a,b,c])and a['timestamp']<=b['timestamp'] and a['timestamp']<=c['timestamp']
   if url.startswith('blob:'+base):
    blob_urls.append((url,id,done[0]['atNs']));continue
   assert url.startswith(base+'/');pth=path_of(url,base);assert a['frameId']==b['frameId'] and a['loaderId']==b['loaderId'];d=[v for v in docs if v['value']['frame']['id']==a['frameId'] and v['value']['frame']['loaderId']==a['loaderId']];assert len(d)==1 and (start[0]['atNs']<=d[0]['atNs']<=done[0]['atNs'] if a['type']=='Document' else d[0]['atNs']<=start[0]['atNs'])
   assert a['type']==b['type'];tim=b['response']['timing'];assert number(tim['requestTime'])and number(tim['receiveHeadersStart'])and number(tim['receiveHeadersEnd'])and a['timestamp']<=tim['requestTime']<=tim['requestTime']+tim['receiveHeadersStart']/1000<=tim['requestTime']+tim['receiveHeadersEnd']/1000<=c['timestamp'] and tim['requestTime']+tim['receiveHeadersEnd']/1000<=b['timestamp']
   extra=[x['value']for x in rows if x['kind']=='Network.responseReceivedExtraInfo'];reqx=[x['value']for x in rows if x['kind']=='Network.requestWillBeSentExtraInfo'];assert len(reqx)==len(extra)==1 and type(extra[0]['statusCode'])is int and extra[0]['statusCode']==200
   def headers(d):
    assert type(d)is dict and all(type(k)is type(v)is str for k,v in d.items());z={k.lower():v for k,v in d.items()};assert len(z)==len(d);return z
   h=headers(extra[0]['headers']);rh=headers(b['response']['headers']);qh=headers(reqx[0]['headers']);headers(a['request']['headers']);assert 'content-type'in h and 'content-length'in h and h['content-type']==rh['content-type'] and h['content-length']==rh['content-length'] and qh
   assert integer(nb[id]['observedNs'])and done[0]['atNs']<=nb[id]['observedNs'];bb=body(p,nb[id]);bb=native_orbit_body(pth,bb,h['content-length'],nb[id].get('encoding'),cdp=True);assert re.fullmatch(r'[0-9]+',h['content-length']) and int(h['content-length'])==len(bb) and b['response']['mimeType']==h['content-type'].split(';')[0]
   if pth=='/qa-peer.html':assert bb==b'<!doctype html><html><title>Independent same-origin peer</title></html>'
   else:
    ref=published[pth[1:]]
    if n['label']=='poison'and pth=='/equipment/12-02/nikon-ti2-optical.glb':
     source=(ROOT/'public'/pth[1:]).read_bytes();assert bb==bytes([source[0]^1])+source[1:]
    else:assert len(bb)==ref['bytes']and H(bb)==ref['sha256']
   if pth in FAV:
    assert a['type']=='Other'and a['documentURL']==d[0]['value']['frame']['url']
    fav[pth].append({'loader':a['loaderId'],'frame':a['frameId'],'document':a['documentURL'][len(base):]})
   kind=b['type'];nw.append((url,kind,len(bb),H(bb),h['content-type']));ordinary.append((url[len(base):],len(bb),H(bb),h['content-type']))
  # PW actual body equivalents; native-only favicon genuine native Other must have complete body and server type.
  by=collections.defaultdict(list)
  for x in n['pw']:by[x['id']].append(x)
  pwrows=[];pwblob=[]
  for id,rows in by.items():
   if rows[0]['kind']=='request'and rows[0]['url']in known_dl:
    k=known_dl[rows[0]['url']];assert rows[0]['method']=='GET' and rows[0]['frameMain']is rows[0]['frameParentNull']is rows[0]['framePageSame']is True and [x['kind']for x in rows] in (['request','response','finished'],['request','response','failed'],['request','failed'])
    if rows[-1]['kind']=='failed':assert rows[-1]['failure']=='net::ERR_ABORTED'
    if len(rows)==3:assert rows[1]['url']==k['url']and rows[1]['status']==200
    if id in pw and 'error'not in pw[id]:assert pw[id]['sameRequest']is True and body(p,pw[id])==body(p,k)
    continue
   assert [x['kind']for x in rows]==['request','response','finished'];a,b,c=rows;assert all(integer(x['atNs'])for x in rows)and a['atNs']<=b['atNs']<=c['atNs'] and a['url']==b['url'] and a['method']=='GET'and type(b['status'])is int and b['status']==200 and a['frameMain']is a['frameParentNull']is a['framePageSame']is True
   if a['url'].startswith('blob:'+base):pwblob.append((a['url'],id,c['atNs']));continue
   assert integer(pw[id]['observedNs'])and c['atNs']<=pw[id]['observedNs'];bb=body(p,pw[id]);assert pw[id]['sameRequest']is True
   if path_of(a['url'],base)==ORBIT_ROUTE:
    assert b['headers']['content-type']=='text/javascript; charset=utf-8'
    bb=native_orbit_body(ORBIT_ROUTE,bb,b['headers']['content-length'])
   pwrows.append((a['url'],a['type'].lower(),len(bb),H(bb),b['headers']['content-type']))
  native=collections.Counter((u,t.lower(),s,h,m)for u,t,s,h,m in nw);actual=collections.Counter(pwrows);delta=native-actual;assert not actual-native
  for (u,t,s,h,m),count in delta.items():
   fp=urllib.parse.urlparse(u).path;assert fp in FAV and t=='other'and count<=len(fav[fp])and favicon_roster(n['label'],fp,fav[fp])
  # Blob source native ScriptParsed is current default execution context, exact source body and actual URL lifecycle.
  audit=n['finalAudit'];blobs=[x for z in [*n.get('priorAudits',[]),audit]for x in z['blobs']if x['type']=='text/javascript'];module=[x['value']for x in cdp if x['kind']=='Debugger.scriptParsed'and x['value'].get('url','').startswith('blob:'+base)]
  if n['label'] not in ('peer','poison'):
   assert len(blobs)==len(module)==len(scripts)==1;v=module[0];r=blobs[0];record=next(x for x in cdp if x['kind']=='Debugger.scriptParsed'and x['value']['scriptId']==v['scriptId']);assert integer(scripts[v['scriptId']]['observedNs'])and record['atNs']<=scripts[v['scriptId']]['observedNs'];src=body(p,scripts[v['scriptId']]);expected=(ROOT/'public/equipment/12-02/reticle.mjs').read_bytes();assert src==expected and r['sha256']==H(expected)and r['text'].encode()==expected and r['size']==len(expected) and r['url']==v['url'] and r['created']<=r['revoked']
   assert v['isModule']is True and number(r['created'])and number(r['revoked'])
   ctx=[x for x in cdp if x['kind']=='Runtime.executionContextCreated'and x['value']['context']['id']==v['executionContextId']];assert len(ctx)==1;cv=ctx[0]['value']['context'];assert cv['auxData']['isDefault']is True and cv['origin']==base and ctx[0]['atNs']<=record['atNs'] and any(d['value']['frame']['id']==cv['auxData']['frameId'] and d['value']['frame']['url'].startswith(base+ENTRY) and d['atNs']<=record['atNs'] for d in docs)
   for z in cdp:
    if z['kind']=='Runtime.executionContextDestroyed'and z['value']['executionContextId']==v['executionContextId']:assert record['atNs']<=z['atNs'] and scripts[v['scriptId']]['observedNs']<=z['atNs']
   assert len(blob_urls)<=1 and len(pwblob)<=1 and all(z[0]==v['url']for z in [*blob_urls,*pwblob])
   for _,id,finish in blob_urls:
    x=nb[id];assert 'error'not in x and integer(x['observedNs'])and finish<=x['observedNs'] and body(p,x)==expected
   for _,id,finish in pwblob:
    x=pw[id];assert 'error'not in x and x['sameRequest']is True and integer(x['observedNs'])and finish<=x['observedNs'] and body(p,x)==expected
   assert [x for x in nw if path_of(x[0],base)=='/equipment/12-02/reticle.mjs'] and sum(path_of(x[0],base)=='/equipment/12-02/reticle.mjs'for x in nw)==1
   blob_count+=1
  else:assert not blobs and not module and not scripts and not blob_urls and not pwblob
  paths=[u[len(base):]for u,*_ in nw];label=n['label'];assert all(favicon_roster(label,k,v)for k,v in fav.items());assert route_roster(label,paths,fav)
  wantdocs=['/qa-peer.html']if label=='peer'else [ENTRY]+(['/qa-peer.html']if label=='lifecycle-origin'else [])
  gotdocs=[d['value']['frame']['url'][len(base):]for d in docs if d['value']['frame']['url'].startswith(base+'/')];assert gotdocs==wantdocs
  got_source=[path for path in paths if path in SOURCE_ROUTES];assert got_source==([]if label=='peer'else SOURCE_ROUTES[:1]if label=='poison'else SOURCE_ROUTES)
  for u,t,*_ in nw:
   path=u[len(base):];kind=t.lower();expected_kind='document'if path in (ENTRY,'/qa-peer.html')else 'fetch'if path in SOURCE_ROUTES else 'font'if path.startswith('/fonts/')else 'stylesheet'if path.endswith('.css')else 'other'if path in FAV else 'script';assert kind==expected_kind,(label,path,kind,expected_kind)
  total+=len(nw)
 sr=collections.Counter((v['url'],v['bytes'],v['sha256'],v['mime'])for v in server if v.get('status')==200);assert all(v.get('status')==200 and 'error'not in v and v['startNs']<=v['headerNs']<=v['finishNs']for v in server);assert sr==collections.Counter(ordinary),(sr-collections.Counter(ordinary),collections.Counter(ordinary)-sr)
 if groups is not None:
  def source_downloads(v):
   if isinstance(v,dict):
    if all(k in v for k in ('selector','blob','url','file','before','after')):return [v]
    return [x for q in v.values()for x in source_downloads(q)]
   if isinstance(v,list):return [x for q in v for x in source_downloads(q)]
   return []
  expected=source_downloads(groups);actual=[x for n in page_rows for x in n.get('downloads',[])];assert len(expected)==len(actual) and len({x['url']for x in expected})==len(expected) and all(exact(x,next(y for y in actual if y['url']==x['url']))for x in expected)
  audits=[a for n in page_rows for a in [*n.get('priorAudits',[]),n['finalAudit']] if isinstance(a,dict)];audit_join(groups,audits)
 return {'ordinary':total,'sourceBlobs':blob_count}
def verify_publication(root):
 rows=read(root/'published.json');out={}
 for r in rows:
  raw=(ROOT/'public'/r['path']).read_bytes();srv=(root/r['name']).read_bytes();assert len(raw)==r['sourceBytes']and H(raw)==r['sourceSHA'] and len(srv)==r['bytes']and H(srv)==r['sha256'];path=r['path']
  if path=='vendor/three/three.module.js':
   insertion=b';globalThis.BTSViewer?.attach(this);';assert srv.count(insertion)==1 and len(srv)==len(raw)+36 and srv.replace(insertion,b'',1)==raw
  elif path=='equipment-prototypes/12-02/current/index.html':
   want=re.sub(rb'(<script\b[^>]*?\bsrc\s*=\s*)(["\'])([^"\'?]+\.m?js)\2',lambda m:m[0] if m[3].startswith((b'/vendor/',b'https://',b'http://',b'//')) else m[1]+m[2]+m[3]+b'?viewer-theme=1'+m[2],raw)
   want=want.replace(b'<head>',b'<head><link rel="stylesheet" href="/styles/viewer-theme.css"><script src="/scripts/viewer-theme.js"></script>',1);assert want==srv
  elif path=='styles/technical-publication.css':assert (len(srv),H(srv))==(7033,'11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')and srv[-len(raw):]==raw
  else:assert raw==srv
  assert path not in out;out[path]=r
 assert len(out)==29;return out
def native_click_rows(rows,owner,tag='BUTTON'):
 picks=[e for e in rows if e['type']=='click'and e['target']==owner];assert len(picks)==1
 e=picks[0];assert e['trusted']is e['owner']is e['currentWindow']is True and e['tag']==tag;return e
def download_proof(p,r,selector):
 a,b=r['before'],r['after'];rows=same(a,b);assert r['selector']==selector and a['page']==b['page'] and r['raw']==a['raw']==b['raw'];click=native_click_rows(rows,selector[1:])
 raw=body(p,r);blob=r['blob'];assert r['url']==blob['url']and r['url'].startswith('blob:'+urllib.parse.urlparse(a['url']).scheme+'://'+urllib.parse.urlparse(a['url']).netloc+'/') and blob['sha256']==H(raw) and blob['size']==len(raw) and number(blob['created'])and click['at']<=blob['created']<=b['at'];matches=[z for z in b['blobs']if z['url']==r['url']];assert len(matches)==1 and exact(matches[0],blob) and not any(z['url']==r['url']for z in a['blobs'])
 if selector=='#ti2-image-out':assert r['name']=='12-02-original-synthetic-raster.png' and blob['type']=='image/png'
 elif selector=='#ti2-report':
  rev=json.loads(r['raw'])['checkpoint']['measurementRevision'];assert r['name']==f'12-02-synthetic-diagnostic-r{rev}.json' and blob['type']=='application/json'
 elif selector=='#ti2-download':
  assert (r['name'],blob['type'])in (('12-02-inert-reticle-journal.json','application/json'),('12-02-unvalidated-exact.utf16le','application/octet-stream'))
 else:raise AssertionError(selector)
 return True
def chooser_proof(p,z):
 a,b=z['before'],z['after'];rows=native_events(a,b);f=z['input'];payload=body(p,f)
 assert f['bytes']==len(payload)and type(f['name'])is str and f['name'] and f['sha256']==H(payload);click=native_click_rows(rows,'ti2-file','INPUT')
 v=[e for e in rows if e['type']in ('input','change')and e['target']=='ti2-file'];assert [e['type']for e in v]==['input','change']
 for e in v:
  c=e['chooser'];assert e['trusted']is e['currentWindow']is e['owner']is True and e['tag']=='INPUT'and c['actualFile']is True and integer(c['id'])and c['id']>0 and c['name']==f['name']and type(c['size'])is int and c['size']==len(payload)and c['sha256']==H(payload) and number(c['at'])and number(c['completed'])and e['at']<=c['at']<=c['completed']<=b['at']
 assert v[0]['chooser']['id']==v[1]['chooser']['id'] and click['at']<=v[0]['at']<=v[1]['at'];return True
def modal_delta(a,b):
 assert exact(a['modals'],b['modals'][:len(a['modals'])]);rows=b['modals'][len(a['modals']):]
 for z in rows:
  assert z['url']==a['url']==b['url'] and z['timeOrigin']==a['timeOrigin']==b['timeOrigin']and z['owner']is True and z['error'] is None and number(z['at'])and number(z['afterAt'])and a['at']<=z['at']<=z['afterAt']<=b['at']
 return rows
def consent_terminal(p,z,owner,commit):
 a,o,b=z['before'],z['open'],z['after'];assert a['dom']['dialog']is False and o['dom']['dialog']is True and b['dom']['dialog']is False
 same(a,o);assert exclusive(a)==exclusive(o)==exclusive(b);events=native_events(o,b);e=native_click_rows(events,owner);opened=modal_delta(a,o);closed=modal_delta(o,b)
 assert len(opened)==len(closed)==1 and opened[0]['method']=='showModal'and opened[0]['openBefore']is False and opened[0]['openAfter']is True and closed[0]['method']=='close'and closed[0]['openBefore']is True and closed[0]['openAfter']is False and e['at']<=closed[0]['at']
 assert opened[0]['raw']==a['raw']and opened[0]['writes']==len(a['writes'])
 if commit:
  assert len(b['writes'])==len(o['writes'])+1 and exact(b['writes'][:-1],o['writes']);w=b['writes'][-1];assert w['prior']==o['raw']and w['raw']==b['raw']==body(p,z['input']).decode()and w['error']is None and number(w['at'])and e['at']<=w['at']<=b['at']
 else:same(o,b)
 return True
def rosters(case):
 fixed={
 'normal':(['initial-exclusive','native-Sealed_reticle','report-10','native-Controller_magnification_dial','native-Controller_capture_key','report-20','focus-refused','journal'],['initial','raster-replay-initial','before-Sealed_reticle','Sealed_reticle','raster-replay-10-measured','before-Controller_magnification_dial','Controller_magnification_dial','before-Controller_capture_key','Controller_capture_key','raster-replay-20-measured','focus-refused','recover']),
 'pointer':(['actual-drag-no-write','actual-right-no-write','actual-history-passive'],['pointer-source','pointer-right-source','historical-passive']),
 'consent':([*[f'invalid-before-consent-{i}'for i in range(4)],'native-cancel','native-affirm','identical-refused'],['affirm']),
 'custody':(['read-only-competitor','peer-sticky-withdraw','exact-forensic-repair'],['repair']),
 'gl':(['synthetic-gl-refused','native-loss-withdraw','native-restore-stays-withdrawn','explicit-reopen'],['reopened']),
 'integrity':(['same-length-source-poison','verified-source-reopen'],['verified']),
 'lifecycle':(['native-pagehide-reopen'],['lifecycle-reopen'])}
 if case in fixed:return fixed[case]
 assert case.startswith(('visual_','narrow_'));groups=[];models=[]
 for theme in ('light','dark'):
  views=['whole','front','rear','side','top','oculars','controls','reticle','nosepiece']if case.startswith('visual_')else['whole','controls','reticle']
  assets=[case.split('_')[1]]if case.startswith('visual_')else['direct','history']
  for asset in assets:
   for view in views:
    n=theme+'-'+asset+'-'+view;groups.append('visual-'+n);models.append(n)
  groups.append('raster-'+theme);models.append('raster-replay-'+theme+'-raster');groups.extend('text-'+theme+'-'+n for n in ('head','data','scope','rights','records'))
 return groups,models
def context_event(a,b,kind,trusted):
 rows=native_events(a,b);v=[e for e in rows if e['type']==kind];assert len(v)==1
 e=v[0];assert e['trusted']is trusted and e['owner']is e['canvas']is e['currentWindow']is True and e['tag']=='CANVAS'and e['target']=='ti2-model';return e
def withdrawn(a):
 assert a['dom']['phase']=='unknown'and a['dom']['authority']==a['dom']['graphics']=='false'and a['dom']['canvasHidden']is a['dom']['chartHidden']is True and a['lease']['held']==a['lease']['pending']==[]
def storage_change(a,b,old,new):
 assert exact(a['storage'],b['storage'][:len(a['storage'])]);v=[x for x in b['storage'][len(a['storage']):]if x['key']==KEY];assert len(v)==1
 x=v[0];assert x['trusted']is x['currentWindow']is True and x['area']=='local'and x['url']==a['url']==b['url']and x['timeOrigin']==a['timeOrigin']==b['timeOrigin'] and x['oldValue']==old and x['newValue']==x['raw']==new and number(x['at'])and number(x['eventTime'])and a['at']<=x['at']<=b['at'] and x['eventTime']<=x['at'];return True
def integrity_proof(z,a):
 withdrawn(z);assert type(z['attachCount'])is int and z['attachCount']==0 and not z['writes'] and z['frame']is None and z['dom']['values']['status']=='Verified original Ti2 source unavailable. Reopen explicitly.';exclusive(a);assert a['raw']==z['raw'] and not a['writes'] and a['page']=='verified-reopen' and a['timeOrigin']!=z['timeOrigin'];return True
def verify_case(root,case):
 p=root/'browser';r=read(p/'result.json');assert r['verified']is True and r['error']is None and r['case']==case and r['headless']is False
 rows=read(p/'groups.json');g={x['name']:x for x in rows};assert len(g)==len(rows)and list(g)==r['groups'];groupsExpected,modelsExpected=rosters(case);assert list(g)==groupsExpected
 original=read(p/'model-input.json');actual=read(root/'model22.json');assert (root/'model22.json').read_bytes()==(root/'model24.json').read_bytes()
 assert len(actual)==len(original) and [a['name']for a in original]==modelsExpected;model={a['name']:a for a in actual};assert len(model)==len(actual)and [a['name']for a in actual]==[a['name']for a in original]
 raw_results={a['raw']:a for a in actual if 'rasterSHA'in a}
 rasters=read(p/'rasters.json');rnames=['initial','10-measured','20-measured']if case=='normal'else ['light-raster','dark-raster']if case.startswith(('visual_','narrow_'))else []
 assert [x['name']for x in rasters]==rnames
 for x in rasters:
  a,b=x['before'],x['after'];same(a,b);assert exclusive(a)==exclusive(b);assert x['raw']==a['raw']==b['raw'] and a['dom']['chartHidden']is False and b['dom']['chartHidden']is False
  exactrow=model['raster-replay-'+x['name']];assert exactrow['raw']==x['raw'] and exactrow['rasterSHA']==raw_results[x['raw']]['rasterSHA']
  if case=='normal':assert 'png'in x and x['png']['raw']==x['raw'];assert download_proof(p,x['png'],'#ti2-image-out')
  raster_proof(p,x,raw_results)
 if case=='normal':
  exclusive(g['initial-exclusive']['audit']);assert g['initial-exclusive']['audit']['raw']is None
  for n in ['Sealed_reticle','Controller_magnification_dial','Controller_capture_key']:source_tap(g['native-'+n],model)
  for n in ['10','20']:
   r0=g['report-'+n]['report'];assert download_proof(p,r0,'#ti2-report');v=json.loads(body(p,r0));assert v==raw_results[r0['raw']]['report'];assert v['authoritative']is False
  a=g['focus-refused']['audit'];assert json.loads(a['raw'])['checkpoint']['measured']is False and a['dom']['controls']['ti2-report']['disabled']is True
  q=g['journal']['receipt'];assert download_proof(p,q,'#ti2-download')and body(p,q)==q['raw'].encode()
 elif case=='pointer':
  for n in ['actual-drag-no-write','actual-right-no-write','actual-history-passive']:
   a,b=g[n]['before'],g[n]['after'];r0=same(a,b);assert exclusive(a)==exclusive(b);physical=[x for x in r0 if x['trusted']and x['type']in ['pointerdown','pointermove','pointerup','pointercancel']];p0=g[n]['point'];drag=n=='actual-drag-no-write';right=n=='actual-right-no-write';button=2 if right else 0;mask=2 if right else 1
   pm=model['pointer-source'if drag else 'pointer-right-source'if right else 'historical-passive'];assert pm['raw']==a['raw'] and pm['view']=='controls'and current_frame(pm['frame'],a['frame'],model=True)
   ph=pm['hits'][-1]if drag or right else next(h for h in pm['hits']if h is not None);assert ph is not None and exact(ph['point'],p0) and (pm['asset']=='direct'and ph['source']=='Controller_magnification_dial'and ph['action']=='toggle'if drag or right else pm['asset']=='history'and ph['action']is None)
   want=[('pointerdown',button,mask,p0)]+([('pointermove',-1,mask,[p0[0]+30,p0[1]+10]),('pointermove',-1,mask,p0)]if drag else [])+[('pointerup',button,0,p0)];assert len(physical)==len(want)
   for e,(kind,key,buttons,point) in zip(physical,want):
    assert e['type']==kind and e['canvas']is e['owner']is e['primary']is e['currentWindow']is True and e['target']=='ti2-model'and e['tag']=='CANVAS'and e['pointerType']=='mouse'and integer(e['pointerId'])and e['pointerId']==physical[0]['pointerId'] and type(e['button'])is type(e['buttons'])is int and e['button']==key and e['buttons']==buttons and exact([e['x'],e['y']],point)
   capture=[e for e in r0 if e['type']in ('gotpointercapture','lostpointercapture')];assert [(e['type'],e['pointerId'])for e in capture]in ([],[('gotpointercapture',physical[0]['pointerId']),('lostpointercapture',physical[0]['pointerId'])]);assert all(e['trusted']is e['canvas']is e['owner']is True for e in capture)
 elif case=='consent':
  good=body(p,g['native-affirm']['input']);assert body(p,g['native-cancel']['input'])==body(p,g['identical-refused']['input'])==good;assert json.loads(good.decode())['events']==[{'action':'measure','value':None}]
  for i,payload in enumerate([b'\xef\xbb\xbf'+good,b'\xc3\x28',good+b' ',b'{}']):
   z=g['invalid-before-consent-'+str(i)];assert body(p,z['input'])==payload and z['input']['name']=='bad-'+str(i)+'.dat'
  for n in [*[f'invalid-before-consent-{i}'for i in range(4)],'identical-refused']:
   z=g[n];a,b=z['before'],z['after'];same(a,b);assert a['dom']['dialog']is b['dom']['dialog']is False and not modal_delta(a,b) and chooser_proof(p,z)
  assert chooser_proof(p,g['native-cancel'])and consent_terminal(p,g['native-cancel'],'ti2-cancel',False)
  assert chooser_proof(p,g['native-affirm'])and consent_terminal(p,g['native-affirm'],'ti2-affirm',True)
 elif case=='custody':
  z=g['read-only-competitor'];w,d=z['writer'],z['reader'];assert d['page']=='competing'and w['page']=='writer' and d['dom']['authority']=='false'and d['dom']['phase']=='ready'and w['raw']==d['raw']and w['lease']==d['lease']and not d['writes'];exclusive(w)
  z=g['peer-sticky-withdraw'];a,b,c,v,p0,p1=z['before'],z['writer'],z['reader'],z['readerBefore'],z['peerBefore'],z['peerAfter'];assert a['raw']==v['raw']==p0['raw'] and p0['page']==p1['page']=='peer'and p0['url']==p1['url']and p0['timeOrigin']==p1['timeOrigin'] and b['raw']==c['raw']==p1['raw']=='foreign-corrupt' and a['writes']==b['writes']and v['writes']==c['writes'] and len(p1['writes'])==len(p0['writes'])+1 and exact(p0['writes'],p1['writes'][:-1]);w1=p1['writes'][-1];assert w1['prior']==p0['raw']and w1['raw']=='foreign-corrupt'and w1['error'] is None and number(w1['at'])and p0['at']<=w1['at']<=p1['at'];assert storage_change(a,b,a['raw'],'foreign-corrupt')and storage_change(v,c,v['raw'],'foreign-corrupt');withdrawn(b);withdrawn(c)
  z=g['exact-forensic-repair'];assert download_proof(p,z['forensic'],'#ti2-download')and body(p,z['forensic'])=='foreign-corrupt'.encode('utf-16-le')
  a,o,b=z['before'],z['consent'],z['after'];assert a['raw']==o['raw']=='foreign-corrupt' and a['dom']['phase']=='corrupt'and a['dom']['authority']=='false'and o['dom']['dialog']is True and b['dom']['dialog']is False and a['lease']==o['lease']==b['lease'];same(a,o);native_click_rows(native_events(a,o),'ti2-repair');e=native_click_rows(native_events(o,b),'ti2-affirm');assert len(modal_delta(a,o))==len(modal_delta(o,b))==1 and len(b['writes'])==len(o['writes'])+1 and exact(o['writes'],b['writes'][:-1]);w=b['writes'][-1];assert w['prior']==o['raw']and w['raw']==b['raw'] and w['error'] is None and e['at']<=w['at']<=b['at'] and json.loads(b['raw'])['events']==[];exclusive(b)
 elif case=='gl':
  z=g['synthetic-gl-refused'];a,b=z['before'],z['after'];same(a,b);assert exclusive(a)==exclusive(b) and a['frame']['contextLost']is b['frame']['contextLost']is False;context_event(a,b,'webglcontextlost',False)
  z=g['native-loss-withdraw'];c,d=z['before'],z['after'];assert exact(c,b);same(c,d);context_event(c,d,'webglcontextlost',True);assert c['frame']['contextLost']is False and d['frame']['contextLost']is True;withdrawn(d)
  z=g['native-restore-stays-withdrawn'];c,e=z['before'],z['after'];assert exact(c,d);same(c,e);context_event(c,e,'webglcontextrestored',True);assert c['frame']['contextLost']is True and e['frame']['contextLost']is False;withdrawn(e)
  z=g['explicit-reopen']['after'];exclusive(z);assert not z['writes'] and z['raw']==a['raw'] and z['page']=='gl-explicit-reopen' and z['timeOrigin']!=a['timeOrigin']
 elif case=='integrity':
  integrity_proof(g['same-length-source-poison']['audit'],g['verified-source-reopen']['audit'])
 elif case=='lifecycle':
  z=g['native-pagehide-reopen'];a,b,e=z['before'],z['after'],z['event'];c=e['capture'];assert a['raw']==b['raw']==e['raw']==c['raw']and e['trusted']is e['currentWindow']is c['trusted']is c['currentWindow']is True and c['type']=='pagehide'and e['target']==c['target']and e['target']in ('Window','Document') and e['url']==c['url']==a['url']and e['timeOrigin']==c['timeOrigin']==a['timeOrigin'] and integer(c['id'])and c['id']>(a['events'][-1]['id']if a['events']else 0) and c['eventTime']==e['eventTime']and a['at']<=c['at']<=e['at'] and e['phase']=='unknown'and e['authority']==e['graphics']=='false'and e['hidden']is True and exact(e['writes'],a['writes'])and c['writes']==len(a['writes']) and not b['writes']and b['page']=='lifecycle-reopen'and b['timeOrigin']!=a['timeOrigin'];exclusive(b)
 else:
  for z in rows:
   if z['name'].startswith('visual-'):pixel_canvas(p,z,model)
   elif z['name'].startswith('text-'):
    a=shot_state(z);assert z['name'].split('-')[1]==a['dom']['theme'];text_proof(p,z)
   elif z['name'].startswith('raster-'):
    a=shot_state(z);theme=z['name'].split('-')[1];assert theme==a['dom']['theme']and z['rasterName']==theme+'-raster';v=next(x for x in rasters if x['name']==z['rasterName']);assert v['raw']==a['raw']and v['before']['dom']['theme']==theme;image(p,z['shot'])
   else:raise AssertionError(z['name'])
  want=18 if case.startswith('visual_')else 12;assert len([x for x in rows if x['name'].startswith('visual-')])==want
 publication=verify_publication(root)
 return {'groups':len(g),'model':len(actual),'network':network_proof(p,r['base'],publication,read(p/'server.json'),case,[*rows,*rasters])}
def inventory_identity(inv,case,run,head):
 assert inv['case']==case and inv['external']=={'GITHUB_RUN_ID':run,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':head,'GITHUB_REF':'refs/heads/equipment/qa-12-02-ti2e-typography-native-second'}
 return True
def main():
 ap=argparse.ArgumentParser();ap.add_argument('root',type=pathlib.Path);ap.add_argument('--run',required=True);ap.add_argument('--head',required=True);a=ap.parse_args()
 result={};assert {p.name for p in a.root.iterdir()if p.is_dir()}=={'ti2e-1202-'+c for c in CASES}
 for c in CASES:
  root=a.root/('ti2e-1202-'+c);inv=read(root/'inventory.json');assert inventory_identity(inv,c,a.run,a.head)
  got={str(p.relative_to(root)):{'bytes':p.stat().st_size,'sha256':H(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p!=root/'inventory.json'};assert got==inv['files'];result[c]=verify_case(root,c)
 print(json.dumps({'scope':'Actual bounded standalone documentary Ti2-E and original separate synthetic raster; not physical/Palace/Quest/formal engineering or deployment','cases':result},indent=2))
if __name__=='__main__':main()
